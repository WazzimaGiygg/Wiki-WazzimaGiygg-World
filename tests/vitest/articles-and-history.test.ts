import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { WikiPage, WikiUser } from '../../src/types/wiki';

const { batchWrites, mockBatch, mockStore, mockAuthState } = vi.hoisted(() => {
  const writes: Array<{ type: string; ref: { path: string }; data: any }> = [];
  const batch = {
    set: vi.fn((ref: { path: string }, data: any) => {
      writes.push({ type: 'set', ref, data });
    }),
    commit: vi.fn(async () => undefined),
  };
  return {
    batchWrites: writes,
    mockBatch: batch,
    mockStore: new Map<string, any>(),
    mockAuthState: { currentUser: null as any },
  };
});

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db: any, path: string) => ({ path })),
  doc: vi.fn((colOrDb: any, ...segments: string[]) => {
    const base = typeof colOrDb?.path === 'string' ? colOrDb.path : '';
    if (segments.length === 0) {
      return { path: `${base}/auto_${batchWrites.length + 1}` };
    }
    const full = base ? `${base}/${segments.join('/')}` : segments.join('/');
    return { path: full };
  }),
  getDoc: vi.fn(async (ref: { path: string }) => {
    const data = mockStore.get(ref.path);
    return {
      exists: () => data !== undefined,
      data: () => data,
    };
  }),
  getDocs: vi.fn(async (q: any) => {
    const rows: Array<{ id: string; data: () => any }> = q?._mockDocs ?? [];
    return {
      empty: rows.length === 0,
      size: rows.length,
      docs: rows,
    };
  }),
  setDoc: vi.fn(async (ref: { path: string }, data: any) => {
    mockStore.set(ref.path, data);
  }),
  addDoc: vi.fn(async (col: { path: string }, data: any) => {
    const id = `doc_${Date.now()}`;
    mockStore.set(`${col.path}/${id}`, data);
    return { id };
  }),
  writeBatch: vi.fn(() => mockBatch),
  runTransaction: vi.fn(),
  query: vi.fn((col: any, ...constraints: any[]) => ({ ...col, constraints })),
  orderBy: vi.fn(() => ({ type: 'orderBy' })),
  limit: vi.fn((n: number) => ({ type: 'limit', n })),
  where: vi.fn(() => ({ type: 'where' })),
  startAfter: vi.fn(() => ({ type: 'startAfter' })),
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
  canUserEditPage,
  getEffectiveProtectionLevel,
  isPageProtectionActive,
  savePage,
  setPageProtection,
  fetchPageRevisionsPage,
} from '../../src/services/wikiService';
import { getDocs } from 'firebase/firestore';
import { computeDiffStats, computeRevisionDiff } from '../../src/core/diff';
import { extractCategoriesFromWikitext } from '../../src/utils/wikitextHelpers';

const verifiedUser: WikiUser = {
  uid: 'uid_editor',
  username: 'EditorVerificado',
  email: 'editor@example.invalid',
  isAnonymous: false,
  editCount: 1,
  joinedAt: '2026-01-01T00:00:00.000Z',
  groups: ['confirmado'],
};

const unconfirmedUser: WikiUser = {
  uid: 'uid_new',
  username: 'UsuarioNovo',
  isAnonymous: false,
  editCount: 0,
  joinedAt: '2026-12-01T00:00:00.000Z',
  groups: [],
};

const blockedUser: WikiUser = {
  uid: 'uid_blocked',
  username: 'UsuarioBloqueado',
  isAnonymous: false,
  isBlocked: true,
  editCount: 2,
  joinedAt: '2026-01-01T00:00:00.000Z',
  groups: ['bloqueado'],
};

const adminUser: WikiUser = {
  uid: 'uid_admin',
  username: 'AdminTeste',
  isAnonymous: false,
  isAdmin: true,
  editCount: 20,
  joinedAt: '2026-01-01T00:00:00.000Z',
  groups: ['administrador'],
};

describe('4 & 5. Criação e edição de artigos (savePage)', () => {
  beforeEach(() => {
    batchWrites.length = 0;
    mockStore.clear();
    mockBatch.commit.mockClear();
    mockAuthState.currentUser = {
      uid: 'uid_editor',
      emailVerified: true,
      isAnonymous: false,
    };
  });

  it('cria novo artigo gravando página, revisão inicial e mudança recente em lote atômico', async () => {
    const saved = await savePage({
      slug: 'Ciência Aberta',
      title: 'Ciência Aberta',
      content: '== Introdução ==\nConteúdo livre.\n[[Categoria:Ciência]]\n<nowiki>[[Categoria:Ignorada]]</nowiki>',
      summary: 'Criação inicial',
      author: 'EditorVerificado',
      authorId: 'spoofed_uid_should_be_overridden',
      user: verifiedUser,
    });

    expect(saved.slug).toBe('Ciência_Aberta');
    expect(saved.revisionCount).toBe(1);
    expect(saved.authorId).toBe('uid_editor');
    expect(saved.categories).toEqual(['Ciência']);
    expect(mockBatch.commit).toHaveBeenCalledTimes(1);
    expect(batchWrites).toHaveLength(3);
    expect(batchWrites[0].ref.path).toBe('wiki_pages/Ciência_Aberta');
    expect(batchWrites[1].ref.path).toContain('wiki_pages/Ciência_Aberta/revisions/');
    expect(batchWrites[2].ref.path).toContain('recent_changes/');
  });

  it('rejeita criação/edição por usuário anônimo ou com e-mail não verificado', async () => {
    mockAuthState.currentUser = { uid: 'anon', emailVerified: false, isAnonymous: true };
    await expect(
      savePage({
        slug: 'Teste_Bloqueado',
        title: 'Teste Bloqueado',
        content: 'Conteúdo',
        summary: 'Tentativa anônima',
        author: 'Anon',
        authorId: 'anon',
      })
    ).rejects.toThrow(/obrigatório fazer login/i);
  });

  it('preserva metadados de proteção ao editar artigo existente (não remove cadeado)', async () => {
    const existing: WikiPage = {
      slug: 'Pagina_Semi',
      title: 'Página Semi',
      namespace: 'Main',
      content: 'Versão 1',
      summary: 'Inicial',
      author: 'AdminTeste',
      authorId: 'uid_admin',
      revisionCount: 3,
      latestRevisionId: 'rev_3',
      categories: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
      protectionLevel: 'semi_protected',
      isLocked: false,
      protectionReason: 'Prevenção de vandalismo',
      protectedBy: 'AdminTeste',
      protectedByUid: 'uid_admin',
    };
    mockStore.set('wiki_pages/Pagina_Semi', existing);

    const updated = await savePage({
      slug: 'Pagina_Semi',
      title: 'Página Semi',
      content: 'Versão 2 atualizada.\n[[Categoria:Geral]]',
      summary: 'Atualização autorizada',
      author: 'EditorVerificado',
      authorId: 'uid_editor',
      user: verifiedUser,
    });

    expect(updated.revisionCount).toBe(4);
    expect(updated.protectionLevel).toBe('semi_protected');
    expect(updated.protectionReason).toBe('Prevenção de vandalismo');
    expect(updated.protectedByUid).toBe('uid_admin');
    expect(extractCategoriesFromWikitext(updated.content)).toEqual(['Geral']);
  });
});

describe('6 & 7. Histórico de revisões, comparação e recuperação de versões', () => {
  beforeEach(() => {
    batchWrites.length = 0;
    mockStore.clear();
    mockAuthState.currentUser = {
      uid: 'uid_editor',
      emailVerified: true,
      isAnonymous: false,
    };
  });

  it('pagina revisões com cursor e sinaliza hasMore corretamente', async () => {
    const fakeDocs = Array.from({ length: 3 }, (_, idx) => ({
      id: `rev_${idx}`,
      data: () => ({
        revId: `rev_${idx}`,
        pageId: 'Artigo_Teste',
        pageTitle: 'Artigo Teste',
        content: `Conteúdo ${idx}`,
        summary: `Revisão ${idx}`,
        timestamp: `2026-12-0${3 - idx}T12:00:00.000Z`,
        author: 'EditorVerificado',
        authorId: 'uid_editor',
        byteSize: 20,
        minorEdit: false,
      }),
    }));

    vi.mocked(getDocs).mockResolvedValueOnce({
      empty: false,
      size: 3,
      docs: fakeDocs,
    } as any);

    const res = await fetchPageRevisionsPage('Artigo_Teste', { limitCount: 2 });
    expect(res.items).toHaveLength(2);
    expect(res.hasMore).toBe(true);
    expect(res.lastDoc?.id).toBe('rev_1');
  });

  it('recuperar versão anterior calcula diff e cria nova revisão progressiva preservando histórico', async () => {
    const oldContent = 'Linha 1\nVersão original estável\nLinha 3';
    const currentContent = 'Linha 1\nTexto incorreto\nLinha 3\nLinha vandalizada';

    const rows = computeRevisionDiff(oldContent, currentContent);
    const stats = computeDiffStats(rows);
    expect(stats.added).toBeGreaterThanOrEqual(1);
    expect(stats.modified).toBeGreaterThanOrEqual(1);

    mockStore.set('wiki_pages/Artigo_Reversao', {
      slug: 'Artigo_Reversao',
      title: 'Artigo Reversão',
      namespace: 'Main',
      content: currentContent,
      summary: 'Edição ruim',
      author: 'Outro',
      authorId: 'uid_other',
      revisionCount: 5,
      latestRevisionId: 'rev_5',
      categories: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });

    const reverted = await savePage({
      slug: 'Artigo_Reversao',
      title: 'Artigo Reversão',
      content: oldContent,
      summary: 'Reversão para a revisão rev_4',
      author: 'EditorVerificado',
      authorId: 'uid_editor',
      user: verifiedUser,
    });

    expect(reverted.content).toBe(oldContent);
    expect(reverted.revisionCount).toBe(6);
    expect(reverted.latestRevisionId).not.toBe('rev_5');
    expect(batchWrites[1].data.content).toBe(oldContent);
  });
});

describe('8 & 9. Proteção de páginas e bloqueios de usuários', () => {
  const lockedPage: WikiPage = {
    slug: 'Pagina_Bloqueada',
    title: 'Página Bloqueada',
    namespace: 'Main',
    content: 'Protegida',
    summary: 'Protegida',
    author: 'AdminTeste',
    authorId: 'uid_admin',
    revisionCount: 1,
    latestRevisionId: 'rev_1',
    categories: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    protectionLevel: 'locked',
    isLocked: true,
    protectionExpiry: 'infinity',
  };

  beforeEach(() => {
    batchWrites.length = 0;
    mockStore.clear();
    mockAuthState.currentUser = {
      uid: 'uid_admin',
      emailVerified: true,
      isAnonymous: false,
    };
  });

  it('bloqueia edição de visitante anônimo, conta bloqueada, página trancada e semiprotegida', () => {
    expect(canUserEditPage(null, { ...unconfirmedUser, isAnonymous: true }).allowed).toBe(false);
    expect(canUserEditPage(null, blockedUser).allowed).toBe(false);
    expect(canUserEditPage(lockedPage, verifiedUser).allowed).toBe(false);
    expect(canUserEditPage(lockedPage, adminUser).allowed).toBe(true);

    const semiPage: WikiPage = { ...lockedPage, protectionLevel: 'semi_protected', isLocked: false };
    expect(canUserEditPage(semiPage, unconfirmedUser).allowed).toBe(false);
    expect(canUserEditPage(semiPage, verifiedUser).allowed).toBe(true);
  });

  it('reconhece proteção expirada no cliente', () => {
    const expiredPage: WikiPage = {
      ...lockedPage,
      protectionExpiry: '2020-01-01T00:00:00.000Z',
    };
    expect(isPageProtectionActive(expiredPage)).toBe(false);
    expect(getEffectiveProtectionLevel(expiredPage)).toBe('unprotected');
    expect(canUserEditPage(expiredPage, unconfirmedUser).allowed).toBe(true);
  });

  it('setPageProtection grava atualização e logs de proteção e burocracia atomicamente', async () => {
    mockStore.set('wiki_pages/Alvo_Prot', {
      ...lockedPage,
      slug: 'Alvo_Prot',
      title: 'Alvo Prot',
      protectionLevel: 'unprotected',
      isLocked: false,
    });

    await setPageProtection({
      pageSlug: 'Alvo_Prot',
      level: 'locked',
      reason: 'Guerra de edições recorrente',
      expiry: 'infinity',
      bureaucrat: { uid: 'uid_admin', username: 'AdminTeste' },
    });

    expect(batchWrites).toHaveLength(3);
    expect(batchWrites[0].ref.path).toBe('wiki_pages/Alvo_Prot');
    expect(batchWrites[0].data.protectionLevel).toBe('locked');
    expect(batchWrites[0].data.isLocked).toBe(true);
    expect(batchWrites[1].ref.path).toContain('page_protection_logs/');
    expect(batchWrites[2].ref.path).toContain('bureaucrat_logs/');
  });
});
