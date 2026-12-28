/**
 * Testes automatizados do Sistema de Governança Comunitária
 * (Wiki WazzimaGiygg World).
 *
 * Verifica:
 * 1. Sanitização de PII (e-mail, IP, telefone, CPF) em resumos públicos.
 * 2. Validação de justificativa mínima, política citada e revisão humana obrigatória.
 * 3. Detecção de conflito de interesse (COI) e bloqueio de auto-revisão de recurso.
 * 4. Separação de permissões por papel (nenhum cargo apaga auditoria).
 * 5. Agregação transparente de participação administrativa.
 * 6. Auditoria estática de firestore.rules confirmando imutabilidade, sigilo e independência.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  aggregateAdminParticipation,
  evaluateConflictOfInterest,
  getGovernanceRolePermissions,
  isFinalAppealStatus,
  redactPiiFromPublicText,
  validateAdministrativeRationale,
} from '../src/utils/governance';

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

test('redactPiiFromPublicText remove e-mails, IPs, telefones e CPFs', () => {
  const raw =
    'Contato usuario@exemplo.com.br, IP 192.168.1.44, tel (11) 98765-4321 e CPF 123.456.789-01.';
  const clean = redactPiiFromPublicText(raw);
  assert.ok(!clean.includes('usuario@exemplo.com.br'), 'e-mail deve ser omitido');
  assert.ok(!clean.includes('192.168.1.44'), 'IP deve ser omitido');
  assert.ok(!clean.includes('98765-4321'), 'telefone deve ser omitido');
  assert.ok(!clean.includes('123.456.789-01'), 'CPF deve ser omitido');
  assert.ok(clean.includes('[e-mail omitido]'));
  assert.ok(clean.includes('[IP omitido]'));
});

test('validateAdministrativeRationale exige revisão humana, justificativa e política', () => {
  assert.equal(
    validateAdministrativeRationale({
      rationale: 'Justificativa suficientemente detalhada para auditoria.',
      policyCited: 'Wiki:Política_de_Bloqueio',
      humanConfirmed: false,
    }).ok,
    false,
    'sem revisão humana deve recusar'
  );

  assert.equal(
    validateAdministrativeRationale({
      rationale: 'Curto',
      policyCited: 'Wiki:Política_de_Bloqueio',
      humanConfirmed: true,
    }).ok,
    false,
    'justificativa curta deve recusar'
  );

  assert.equal(
    validateAdministrativeRationale({
      rationale: 'Justificativa objetiva e suficientemente detalhada.',
      policyCited: '',
      humanConfirmed: true,
    }).ok,
    false,
    'sem política citada deve recusar'
  );

  assert.equal(
    validateAdministrativeRationale({
      rationale: 'Justificativa objetiva e suficientemente detalhada.',
      policyCited: 'Wiki:Política_de_Bloqueio',
      humanConfirmed: true,
    }).ok,
    true,
    'decisão válida deve passar'
  );
});

test('evaluateConflictOfInterest impede autor original de decidir próprio recurso', () => {
  const adminSelf = evaluateConflictOfInterest({
    reviewerUid: 'admin-1',
    reviewerName: 'AdminUm',
    originalActorUid: 'admin-1',
    originalActorName: 'AdminUm',
    isFounderBureaucrat: false,
  });
  assert.equal(adminSelf.hasConflict, true);
  assert.equal(adminSelf.canDecide, false);

  const otherAdmin = evaluateConflictOfInterest({
    reviewerUid: 'admin-2',
    reviewerName: 'AdminDois',
    originalActorUid: 'admin-1',
    originalActorName: 'AdminUm',
    isFounderBureaucrat: false,
  });
  assert.equal(otherAdmin.hasConflict, false);
  assert.equal(otherAdmin.canDecide, true);

  const recused = evaluateConflictOfInterest({
    reviewerUid: 'arb-3',
    reviewerName: 'ArbTres',
    recusedUids: ['arb-3'],
    isFounderBureaucrat: false,
  });
  assert.equal(recused.hasConflict, true);
  assert.equal(recused.canDecide, false);

  assert.equal(isFinalAppealStatus('deferido'), true);
  assert.equal(isFinalAppealStatus('em_revisao'), false);
});

test('getGovernanceRolePermissions separa funções e proíbe exclusão de auditoria', () => {
  const blocked = getGovernanceRolePermissions(['bloqueado'], false);
  assert.equal(blocked.canSubmitAppeal, true, 'bloqueado pode recorrer');
  assert.equal(blocked.canSubmitProtectionRequest, false);
  assert.equal(blocked.canRecordSanction, false);
  assert.equal(blocked.canDeleteAuditRecords, false);

  const admin = getGovernanceRolePermissions(['administrador'], false);
  assert.equal(admin.canRecordSanction, true);
  assert.equal(admin.canRevokeSanction, false, 'somente burocrata revoga sanção');
  assert.equal(admin.canResolveUnblock, false, 'somente burocrata resolve desbloqueio');
  assert.equal(admin.canDeleteAuditRecords, false);

  const founder = getGovernanceRolePermissions(['burocrata'], true);
  assert.equal(founder.canResolveUnblock, true);
  assert.equal(founder.canDeleteAuditRecords, false, 'nem fundador apaga auditoria via UI');
});

test('aggregateAdminParticipation consolida ações e recusas de COI', () => {
  const summary = aggregateAdminParticipation([
    {
      id: '1',
      actorName: 'SysopA',
      actorUid: 'u1',
      actorRole: 'Administrador',
      actionType: 'protecao_decisao',
      relatedKind: 'protection',
      relatedId: 'p1',
      summary: 'Proteção aprovada',
      createdAt: '2026-12-01T10:00:00.000Z',
    },
    {
      id: '2',
      actorName: 'SysopA',
      actorUid: 'u1',
      actorRole: 'Administrador',
      actionType: 'coi_recusa',
      relatedKind: 'appeal',
      relatedId: 'a1',
      summary: 'Recusa COI',
      createdAt: '2026-12-02T10:00:00.000Z',
    },
    {
      id: '3',
      actorName: 'BurocrataB',
      actorUid: 'u2',
      actorRole: 'Burocrata',
      actionType: 'desbloqueio_revisao',
      relatedKind: 'unblock',
      relatedId: 'ub1',
      summary: 'Revisão concluída',
      createdAt: '2026-12-03T10:00:00.000Z',
    },
  ]);

  assert.equal(summary.length, 2);
  assert.equal(summary[0].actorName, 'SysopA');
  assert.equal(summary[0].totalActions, 2);
  assert.equal(summary[0].coiRecusalCount, 1);
  assert.equal(summary[1].actorName, 'BurocrataB');
  assert.equal(summary[1].totalActions, 1);
});

test('firestore.rules protege registros de governança contra exclusão e auto-julgamento', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf8');

  const extractBlock = (matchName: string) => {
    const idx = rules.indexOf(`match /${matchName}/`);
    assert.ok(idx >= 0, `Coleção ${matchName} deve existir em firestore.rules`);
    const endIdx = rules.indexOf('\n    }', idx);
    return endIdx > idx ? rules.slice(idx, endIdx + 6) : rules.slice(idx, idx + 3500);
  };

  for (const col of [
    'unblock_requests',
    'arbcom_cases',
    'ucoc_reports',
    'governance_decisions',
    'sanction_records',
    'governance_appeals',
    'protection_requests',
    'conflict_of_interest_declarations',
    'admin_participation_logs',
  ]) {
    const block = extractBlock(col);
    assert.ok(
      block.includes('allow delete: if false;') || block.includes('allow update, delete: if false;'),
      `${col} deve proibir exclusão`
    );
  }

  for (const immutableCol of [
    'governance_decisions',
    'conflict_of_interest_declarations',
    'admin_participation_logs',
  ]) {
    const block = extractBlock(immutableCol);
    assert.ok(
      block.includes('allow update, delete: if false;'),
      `${immutableCol} deve ser estritamente append-only`
    );
  }

  const appealsBlock = extractBlock('governance_appeals');
  assert.ok(
    appealsBlock.includes("request.auth.uid != resource.data.get('originalActorUid', '')"),
    'governance_appeals deve impedir autor original de julgar próprio recurso'
  );
  assert.ok(
    appealsBlock.includes('resource.data.appellantUid == request.auth.uid'),
    'governance_appeals deve manter leitura restrita ao recorrente e equipe'
  );

  const ucocBlock = extractBlock('ucoc_reports');
  assert.ok(
    ucocBlock.includes('allow read: if isAdminOrBureaucrat() || (isSignedIn() && resource.data.reporterUid == request.auth.uid);'),
    'ucoc_reports deve permanecer confidencial'
  );
});

test('wikiService não vaza denúncias UCoC em páginas públicas de discussão', () => {
  const servicePath = path.resolve(process.cwd(), 'src/services/wikiService.ts');
  const src = fs.readFileSync(servicePath, 'utf8');
  const fnStart = src.indexOf('export async function createUCoCReport');
  const fnEnd = src.indexOf('export async function resolveUCoCReport');
  assert.ok(fnStart >= 0 && fnEnd > fnStart);
  const createBody = src.slice(fnStart, fnEnd);
  assert.ok(
    !createBody.includes('notifyUserTalkPage'),
    'createUCoCReport não deve publicar descrição/denunciante em página de discussão pública'
  );
});

console.log(`\nResumo: ${passed} teste(s) de governança executado(s) com sucesso.`);
process.exit(process.exitCode ?? 0);
