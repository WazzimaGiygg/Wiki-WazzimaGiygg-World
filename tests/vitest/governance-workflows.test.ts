import { describe, expect, it, vi, beforeEach } from 'vitest';

const { mockStore, batchWrites, mockBatch, mockAuthState } = vi.hoisted(() => {
  const store = new Map<string, any>();
  const writes: Array<{ ref: { path: string }; data: any }> = [];
  const batch = {
    set: vi.fn((ref: { path: string }, data: any) => {
      writes.push({ ref, data });
      store.set(ref.path, { ...(store.get(ref.path) || {}), ...data });
    }),
    commit: vi.fn(async () => undefined),
  };
  return {
    mockStore: store,
    batchWrites: writes,
    mockBatch: batch,
    mockAuthState: { currentUser: null as any },
  };
});

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db: any, path: string) => ({ path })),
  doc: vi.fn((colOrDb: any, ...segments: string[]) => {
    const base = typeof colOrDb?.path === 'string' ? colOrDb.path : '';
    if (segments.length === 0) return { path: `${base}/auto_${batchWrites.length + 1}` };
    return { path: base ? `${base}/${segments.join('/')}` : segments.join('/') };
  }),
  getDoc: vi.fn(async (ref: { path: string }) => {
    const data = mockStore.get(ref.path);
    return { exists: () => data !== undefined, data: () => data };
  }),
  getDocs: vi.fn(async () => ({ empty: true, size: 0, docs: [] })),
  setDoc: vi.fn(async (ref: { path: string }, data: any, opts?: { merge?: boolean }) => {
    mockStore.set(ref.path, opts?.merge ? { ...(mockStore.get(ref.path) || {}), ...data } : data);
  }),
  addDoc: vi.fn(async (col: { path: string }, data: any) => {
    const id = `id_${mockStore.size + 1}`;
    mockStore.set(`${col.path}/${id}`, data);
    return { id };
  }),
  writeBatch: vi.fn(() => mockBatch),
  runTransaction: vi.fn(async (_db: any, fn: (tx: any) => Promise<void>) => {
    const tx = {
      get: async (ref: { path: string }) => {
        const data = mockStore.get(ref.path);
        return { exists: () => data !== undefined, data: () => data };
      },
      set: (ref: { path: string }, data: any, opts?: { merge?: boolean }) => {
        mockStore.set(ref.path, opts?.merge ? { ...(mockStore.get(ref.path) || {}), ...data } : data);
      },
    };
    await fn(tx);
  }),
  query: vi.fn((col: any) => col),
  orderBy: vi.fn(() => ({})),
  limit: vi.fn(() => ({})),
  where: vi.fn(() => ({})),
  startAfter: vi.fn(() => ({})),
  documentId: vi.fn(() => '__name__'),
  onSnapshot: vi.fn(() => () => {}),
}));

vi.mock('../../src/services/firebase', () => ({
  db: {},
  auth: mockAuthState,
  OperationType: { CREATE: 'create', UPDATE: 'update', DELETE: 'delete', LIST: 'list', GET: 'get', WRITE: 'write' },
  handleFirestoreError: vi.fn((err: unknown) => {
    throw err;
  }),
}));

vi.mock('../../src/services/userNotificationService', () => ({
  notifyUserTalkPage: vi.fn(async () => undefined),
  notifyArticleCreatorOnAction: vi.fn(async () => undefined),
}));

vi.mock('../../src/services/governanceService', () => ({
  recordGovernanceAuditBestEffort: vi.fn(async () => undefined),
}));

import {
  createUnblockRequest,
  voteOnUnblockRequest,
  resolveUnblockRequest,
  createArbComCase,
  updateArbComCase,
} from '../../src/services/wikiService';
import {
  aggregateAdminParticipation,
  evaluateConflictOfInterest,
  redactPiiFromPublicText,
  validateAdministrativeRationale,
} from '../../src/utils/governance';

describe('10. Pedidos de Desbloqueio (Unblock Requests)', () => {
  beforeEach(() => {
    mockStore.clear();
    batchWrites.length = 0;
    mockAuthState.currentUser = {
      uid: 'uid_blocked',
      displayName: 'UsuarioBloqueado',
      emailVerified: true,
      isAnonymous: false,
    };
  });

  it('cria pedido de desbloqueio com status inicial pendente e lista de votos vazia', async () => {
    const id = await createUnblockRequest({
      userName: 'UsuarioBloqueado',
      userUid: 'uid_blocked',
      blockReason: 'Guerra de edições',
      appealReason: 'Reconheço o erro e comprometo-me a respeitar as políticas.',
    });

    const created = mockStore.get(`unblock_requests/${id}`);
    expect(created.status).toBe('pendente');
    expect(created.votes).toEqual([]);
    expect(created.userUid).toBe('uid_blocked');
  });

  it('transação de voto impede duplicação por UID, muda status para em_discussao e bloqueia voto em caso encerrado', async () => {
    mockStore.set('unblock_requests/req_1', {
      userName: 'UsuarioBloqueado',
      userUid: 'uid_blocked',
      blockReason: 'Motivo',
      appealReason: 'Recurso',
      status: 'pendente',
      votes: [],
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });

    mockAuthState.currentUser = { uid: 'voter_1', emailVerified: true, isAnonymous: false };
    await voteOnUnblockRequest('req_1', {
      user: 'Revisor1',
      vote: 'neutro',
      comment: 'Aguardando mais contexto.',
      timestamp: '2026-12-02T00:00:00.000Z',
    });
    await voteOnUnblockRequest('req_1', {
      user: 'Revisor1',
      vote: 'desbloquear',
      comment: 'Mudou para favorável após justificativa.',
      timestamp: '2026-12-02T01:00:00.000Z',
    });

    const updated = mockStore.get('unblock_requests/req_1');
    expect(updated.status).toBe('em_discussao');
    expect(updated.votes).toHaveLength(1);
    expect(updated.votes[0].vote).toBe('desbloquear');

    mockStore.set('unblock_requests/req_1', { ...updated, status: 'recusado' });
    await expect(
      voteOnUnblockRequest('req_1', {
        user: 'Revisor2',
        vote: 'desbloquear',
        comment: 'Voto tardio',
        timestamp: '2026-12-03T00:00:00.000Z',
      })
    ).rejects.toThrow(/encerrado/i);
  });

  it('aprovar desbloqueio remove grupo bloqueado atomicamente e registra bureaucrat_logs', async () => {
    mockStore.set('unblock_requests/req_2', {
      userName: 'UsuarioBloqueado',
      userUid: 'uid_blocked',
      blockReason: 'Teste',
      appealReason: 'Desculpas formais.',
      status: 'em_discussao',
      votes: [],
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    mockStore.set('user_roles/uid_blocked', {
      uid: 'uid_blocked',
      username: 'UsuarioBloqueado',
      groups: ['bloqueado'],
      updatedAt: '2026-11-01T00:00:00.000Z',
      updatedBy: 'AdminAnterior',
      updatedByUid: 'uid_admin_1',
    });

    mockAuthState.currentUser = { uid: 'uid_bureaucrat_2', emailVerified: true, isAnonymous: false };
    await resolveUnblockRequest('req_2', 'aprovado', 'Recurso procedente após análise independente.', 'BurocrataDois');

    expect(mockStore.get('unblock_requests/req_2').status).toBe('aprovado');
    expect(mockStore.get('user_roles/uid_blocked').groups).not.toContain('bloqueado');
    expect(mockStore.get('user_roles/uid_blocked').groups).toContain('confirmado');
    expect(batchWrites.some(w => w.ref.path.startsWith('bureaucrat_logs/'))).toBe(true);
  });
});

describe('11. Conselho de Arbitragem (ArbCom) e Governança Transparente', () => {
  beforeEach(() => {
    mockStore.clear();
    batchWrites.length = 0;
    mockAuthState.currentUser = {
      uid: 'uid_plaintiff',
      displayName: 'AutorCaso',
      emailVerified: true,
      isAnonymous: false,
    };
  });

  it('bloqueia abertura de caso ArbCom por conta não verificada e força plaintiffUid do token autenticado', async () => {
    mockAuthState.currentUser = { uid: 'anon', emailVerified: false, isAnonymous: true };
    await expect(
      createArbComCase({
        title: 'Disputa Editorial',
        plaintiff: 'Anon',
        respondent: 'Outro',
        status: 'aberto',
      })
    ).rejects.toThrow(/autenticação verificada/i);

    mockAuthState.currentUser = { uid: 'uid_plaintiff', emailVerified: true, isAnonymous: false };
    const caseId = await createArbComCase({
      title: 'Disputa Editorial',
      plaintiff: 'AutorCaso',
      plaintiffUid: 'spoofed_uid',
      respondent: 'Requerido',
      status: 'admissibilidade',
    });

    const saved = mockStore.get(`arbcom_cases/${caseId}`);
    expect(saved.plaintiffUid).toBe('uid_plaintiff');
    expect(saved.status).toBe('admissibilidade');
  });

  it('atualiza deliberação do caso ArbCom e aplica sanitização/COI/revisão humana', async () => {
    mockStore.set('arbcom_cases/case_1', {
      title: 'Conflito de Edição',
      plaintiff: 'AutorCaso',
      respondent: 'Requerido',
      status: 'aberto',
      summary: 'Resumo inicial',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });

    await updateArbComCase('case_1', {
      status: 'decidido',
      decision: 'Advertência educativa sem bloqueio.',
      remedies: ['Pausa de 7 dias no tópico'],
    });
    expect(mockStore.get('arbcom_cases/case_1').status).toBe('decidido');

    expect(
      validateAdministrativeRationale({
        rationale: 'Motivo objetivo e completo para auditoria.',
        policyCited: 'Wiki:Conselho_de_Arbitragem',
        humanConfirmed: false,
      }).ok
    ).toBe(false);

    expect(
      evaluateConflictOfInterest({
        reviewerUid: 'admin_a',
        originalActorUid: 'admin_a',
        isFounderBureaucrat: false,
      }).canDecide
    ).toBe(false);

    const clean = redactPiiFromPublicText('E-mail teste@exemplo.com, IP 10.0.0.5, CPF 111.222.333-44');
    expect(clean).not.toContain('teste@exemplo.com');
    expect(clean).not.toContain('10.0.0.5');
    expect(clean).not.toContain('111.222.333-44');

    const agg = aggregateAdminParticipation([
      {
        id: 'p1',
        actorName: 'ArbUm',
        actorUid: 'u_arb1',
        actorRole: 'ArbCom',
        actionType: 'arbcom_decisao',
        relatedKind: 'arbcom',
        relatedId: 'case_1',
        summary: 'Decisão publicada',
        createdAt: '2026-12-10T10:00:00.000Z',
      },
    ]);
    expect(agg[0].totalActions).toBe(1);
  });
});
