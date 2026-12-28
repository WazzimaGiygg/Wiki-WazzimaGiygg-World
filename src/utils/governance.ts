/**
 * Utilitários puros de governança comunitária do Wiki WazzimaGiygg World.
 * Regras aplicadas:
 * - Revisão humana obrigatória para decisões e sanções (sem punição automática).
 * - Sanitização de dados pessoais/e-mails em resumos públicos.
 * - Verificação de conflito de interesse (COI) e impedimento de auto-revisão.
 * - Separação clara de permissões por função.
 */

import type {
  AdminParticipationActionType,
  AdminParticipationLog,
  GovernanceDecisionKind,
  GovernanceAppealTargetKind,
  GovernanceAppealStatus,
  SanctionType,
  SanctionStatus,
  PageProtectionRequestType,
  PageProtectionRequestStatus,
  ConflictOfInterestRelationship,
  ConflictOfInterestAction,
  ConflictOfInterestCaseKind,
  UserGroup,
} from '../types/wiki';

export const GOVERNANCE_LIMITS = {
  MIN_RATIONALE_LENGTH: 15,
  MIN_APPEAL_GROUNDS_LENGTH: 20,
  MIN_PROTECTION_JUSTIFICATION_LENGTH: 15,
  MIN_COI_TEXT_LENGTH: 10,
  MAX_PUBLIC_SUMMARY_LENGTH: 3000,
  MAX_POLICY_CITED_LENGTH: 250,
  MAX_RECUSED_STAFF: 20,
} as const;

export const GOVERNANCE_POLICY_OPTIONS: string[] = [
  'Wiki:Código_Universal_de_Conduta',
  'Wiki:Conselho_de_Arbitragem',
  'Wiki:Política_de_Bloqueio',
  'Wiki:Política_de_Proteção_de_Páginas',
  'Wiki:Conflito_de_Interesse',
  'Wiki:Normas_de_Conduta_e_Civilidade',
  'Wiki:Política_de_Privacidade',
  'Wiki:Termos_de_Uso',
  'Wiki:Guerra_de_Edições',
  'Wiki:Verificabilidade_e_Fontes',
];

export const DECISION_KIND_LABELS: Record<GovernanceDecisionKind, string> = {
  arbcom: 'Acórdão ArbCom',
  unblock: 'Revisão de Desbloqueio',
  ucoc_public: 'Deliberação UCoC (Pública)',
  sanction: 'Aplicação/Revisão de Sanção',
  protection: 'Proteção de Página',
  appeal: 'Decisão em Recurso',
  policy: 'Política / Diretriz',
  role_change: 'Alteração de Privilégio',
  conflict_recusal: 'Declaração de Impedimento (COI)',
};

export const SANCTION_TYPE_LABELS: Record<SanctionType, string> = {
  advertencia: 'Advertência Formal',
  bloqueio_temporario: 'Bloqueio Temporário',
  bloqueio_indefinido: 'Bloqueio Indefinido',
  restricao_topico: 'Restrição de Tópico',
  restricao_pagina: 'Restrição de Página',
  revogacao_privilegio: 'Revogação de Privilégio',
  outro: 'Outra Medida Administrativa',
};

export const SANCTION_STATUS_LABELS: Record<SanctionStatus, string> = {
  ativa: 'Ativa',
  suspensa_recurso: 'Suspensa por Recurso',
  encerrada: 'Cumprida / Encerrada',
  revogada: 'Revogada',
};

export const APPEAL_TARGET_KIND_LABELS: Record<GovernanceAppealTargetKind, string> = {
  sanction: 'Sanção Formal',
  block: 'Bloqueio de Conta',
  decision: 'Decisão Administrativa',
  protection: 'Proteção de Página',
  arbcom: 'Deliberação ArbCom',
};

export const APPEAL_STATUS_LABELS: Record<GovernanceAppealStatus, string> = {
  aberto: 'Aberto',
  triagem_coi: 'Triagem de Impedimento (COI)',
  em_revisao: 'Em Revisão Humana',
  deferido: 'Deferido',
  parcialmente_deferido: 'Parcialmente Deferido',
  indeferido: 'Indeferido',
  arquivado: 'Arquivado',
};

export const PROTECTION_REQUEST_TYPE_LABELS: Record<PageProtectionRequestType, string> = {
  semi_protecao: 'Semiproteção',
  protecao_total: 'Proteção Total',
  desprotecao: 'Desproteção',
  reducao: 'Redução de Nível',
};

export const PROTECTION_REQUEST_STATUS_LABELS: Record<PageProtectionRequestStatus, string> = {
  pendente: 'Pendente',
  em_analise: 'Em Análise',
  aprovado: 'Aprovado',
  indeferido: 'Indeferido',
};

export const COI_CASE_KIND_LABELS: Record<ConflictOfInterestCaseKind, string> = {
  arbcom: 'Conselho de Arbitragem (ArbCom)',
  ucoc: 'Denúncia UCoC',
  unblock: 'Pedido de Desbloqueio',
  appeal: 'Recurso Formal',
  sanction: 'Registro de Sanção',
  protection: 'Proteção de Página',
  geral: 'Declaração Geral',
};

export const COI_RELATIONSHIP_LABELS: Record<ConflictOfInterestRelationship, string> = {
  envolvido_direto: 'Envolvido diretamente na disputa',
  editor_afetado: 'Editor principal do artigo afetado',
  relacao_pessoal: 'Relação pessoal / externa com parte',
  autor_acao_original: 'Autor da ação administrativa original',
  historico_conflito: 'Histórico recente de conflito com parte',
  outro: 'Outro motivo de impedimento',
};

export const COI_ACTION_LABELS: Record<ConflictOfInterestAction, string> = {
  impedido_recusa: 'Impedido — Recusa formal do caso',
  ciencia_publica: 'Ciência pública (sem atuação decisória)',
  encaminhado_burocrata: 'Encaminhado a revisor independente',
};

export const PARTICIPATION_ACTION_LABELS: Record<AdminParticipationActionType, string> = {
  arbcom_decisao: 'Decisão ArbCom',
  arbcom_voto: 'Movimentação ArbCom',
  desbloqueio_revisao: 'Revisão de Desbloqueio',
  ucoc_triagem: 'Triagem/Resolução UCoC',
  protecao_decisao: 'Decisão de Proteção',
  sancao_aplicada: 'Registro de Sanção',
  recurso_analise: 'Análise/Decisão de Recurso',
  coi_recusa: 'Declaração de COI',
  decisao_publicada: 'Publicação de Decisão',
};

/**
 * Remove e-mails, telefones prováveis e endereços IP de textos destinados à transparência pública.
 */
export function redactPiiFromPublicText(input: string): string {
  if (!input) return '';
  return input
    // E-mails
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[e-mail omitido]')
    // IPv4
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[IP omitido]')
    // Telefones (BR/Intl comuns com DDD ou código de país)
    .replace(/(?:\+?\d{1,3}[\s-]?)?\(?\d{2}\)?[\s-]?\d{4,5}[\s-]?\d{4}\b/g, '[telefone omitido]')
    // CPF
    .replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, '[documento omitido]')
    .trim();
}

/**
 * Gera um código legível e determinístico no formato PREFIXO-AAAA-XXXXXX.
 */
export function generateGovernanceCode(prefix: string, date = new Date()): string {
  const year = date.getUTCFullYear();
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0');
  return `${prefix}-${year}-${suffix}`;
}

/**
 * Valida que uma decisão administrativa possui justificativa suficiente e política citada.
 */
export function validateAdministrativeRationale(params: {
  rationale: string;
  policyCited: string;
  humanConfirmed: boolean;
  minLength?: number;
}): { ok: true } | { ok: false; error: string } {
  const minLen = params.minLength ?? GOVERNANCE_LIMITS.MIN_RATIONALE_LENGTH;
  const trimmedRationale = (params.rationale || '').trim();
  const trimmedPolicy = (params.policyCited || '').trim();

  if (!params.humanConfirmed) {
    return {
      ok: false,
      error: 'A confirmação explícita de revisão humana é obrigatória. Não há punições automáticas.',
    };
  }
  if (trimmedRationale.length < minLen) {
    return {
      ok: false,
      error: `A justificativa deve conter pelo menos ${minLen} caracteres para garantir transparência.`,
    };
  }
  if (trimmedPolicy.length < 3) {
    return {
      ok: false,
      error: 'Informe a política, regra ou regimento que fundamenta esta decisão.',
    };
  }
  if (trimmedPolicy.length > GOVERNANCE_LIMITS.MAX_POLICY_CITED_LENGTH) {
    return {
      ok: false,
      error: `A referência de política não pode exceder ${GOVERNANCE_LIMITS.MAX_POLICY_CITED_LENGTH} caracteres.`,
    };
  }
  return { ok: true };
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  reasons: string[];
  canDecide: boolean;
}

/**
 * Verifica se o revisor possui potencial conflito de interesse em relação a um caso ou recurso.
 * Regra: o autor da ação original não pode julgar o próprio recurso (salvo burocrata fundador em emergência).
 */
export function evaluateConflictOfInterest(params: {
  reviewerUid?: string;
  reviewerName?: string;
  originalActorUid?: string;
  originalActorName?: string;
  partyUids?: Array<string | undefined>;
  partyNames?: Array<string | undefined>;
  recusedUids?: string[];
  recusedNames?: string[];
  isFounderBureaucrat?: boolean;
}): ConflictCheckResult {
  const reasons: string[] = [];
  const uid = (params.reviewerUid || '').trim();
  const nameLower = (params.reviewerName || '').trim().toLowerCase();

  if (uid && params.originalActorUid && uid === params.originalActorUid) {
    reasons.push('Você é o autor registrado da ação administrativa original.');
  } else if (nameLower && params.originalActorName && nameLower === params.originalActorName.trim().toLowerCase()) {
    reasons.push('Seu nome de usuário coincide com o autor da ação original.');
  }

  if (uid && params.partyUids?.some(p => p && p === uid)) {
    reasons.push('Sua conta consta como uma das partes envolvidas no caso.');
  } else if (nameLower && params.partyNames?.some(p => p && p.trim().toLowerCase() === nameLower)) {
    reasons.push('Seu nome de usuário consta como uma das partes envolvidas.');
  }

  if (
    (uid && params.recusedUids?.includes(uid)) ||
    (nameLower && params.recusedNames?.some(n => n.trim().toLowerCase() === nameLower))
  ) {
    reasons.push('Existe declaração prévia de impedimento (COI) registrada para este caso.');
  }

  const hasConflict = reasons.length > 0;
  return {
    hasConflict,
    reasons,
    canDecide: !hasConflict || Boolean(params.isFounderBureaucrat),
  };
}

/**
 * Verifica se uma transição de status de recurso exige independência do revisor.
 */
export function isFinalAppealStatus(status: GovernanceAppealStatus): boolean {
  return status === 'deferido' || status === 'parcialmente_deferido' || status === 'indeferido';
}

/**
 * Retorna matriz de permissões de governança conforme o papel do usuário.
 */
export function getGovernanceRolePermissions(groups: UserGroup[], isFounder = false) {
  const isBlocked = groups.includes('bloqueado');
  const isBureaucrat = isFounder || (!isBlocked && groups.includes('burocrata'));
  const isAdmin = isBureaucrat || (!isBlocked && groups.includes('administrador'));

  return {
    canReadPublicTransparency: true,
    canSubmitAppeal: true, // Usuários bloqueados também podem recorrer da própria sanção
    canSubmitProtectionRequest: !isBlocked,
    canSubmitArbComOrReport: !isBlocked,
    canDeclareCoi: true,
    canReviewProtectionRequest: isAdmin,
    canRecordSanction: isAdmin,
    canRevokeSanction: isBureaucrat,
    canResolveAppeal: isAdmin, // Independência de originalActorUid verificada adicionalmente
    canResolveUnblock: isBureaucrat,
    canDeleteAuditRecords: false, // Nenhum cargo (nem fundador) apaga registros de auditoria/decisão pela UI
    canManageRoles: isBureaucrat,
  };
}

export interface StaffParticipationSummary {
  actorUid: string;
  actorName: string;
  actorRole: string;
  totalActions: number;
  byActionType: Partial<Record<AdminParticipationActionType, number>>;
  lastActionAt: string;
  coiRecusalCount: number;
}

/**
 * Agrega métricas transparentes de participação administrativa a partir de logs limitados.
 */
export function aggregateAdminParticipation(
  logs: AdminParticipationLog[]
): StaffParticipationSummary[] {
  const byActor = new Map<string, StaffParticipationSummary>();

  for (const entry of logs) {
    const key = entry.actorUid || entry.actorName;
    if (!key) continue;

    let current = byActor.get(key);
    if (!current) {
      current = {
        actorUid: entry.actorUid,
        actorName: entry.actorName,
        actorRole: entry.actorRole,
        totalActions: 0,
        byActionType: {},
        lastActionAt: entry.createdAt,
        coiRecusalCount: 0,
      };
      byActor.set(key, current);
    }

    current.totalActions += 1;
    current.byActionType[entry.actionType] = (current.byActionType[entry.actionType] ?? 0) + 1;
    if (entry.actionType === 'coi_recusa') {
      current.coiRecusalCount += 1;
    }
    if (entry.createdAt > current.lastActionAt) {
      current.lastActionAt = entry.createdAt;
    }
  }

  return Array.from(byActor.values()).sort((a, b) => {
    if (b.totalActions !== a.totalActions) return b.totalActions - a.totalActions;
    return b.lastActionAt.localeCompare(a.lastActionAt);
  });
}

/**
 * Determina rótulo legível do cargo principal para exibição nos registros públicos.
 */
export function resolvePrimaryGovernanceRoleLabel(params: {
  isFounder?: boolean;
  isBureaucrat?: boolean;
  isAdmin?: boolean;
}): string {
  if (params.isFounder) return 'Burocrata Fundador';
  if (params.isBureaucrat) return 'Burocrata';
  if (params.isAdmin) return 'Administrador';
  return 'Comunidade';
}

export function formatGovernanceDate(iso?: string): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}
