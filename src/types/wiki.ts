export type PageNamespace = 
  | 'Main' 
  | 'Talk' 
  | 'Special' 
  | 'Help' 
  | 'Manual' 
  | 'Template' 
  | 'Category' 
  | 'User'
  | 'File'
  | 'Wiki';

export type PageProtectionLevel = 'unprotected' | 'semi_protected' | 'locked';

export interface PageProtectionLogEntry {
  id?: string;
  pageSlug: string;
  pageTitle: string;
  action: 'protect' | 'unprotect' | 'modify';
  previousLevel: PageProtectionLevel;
  newLevel: PageProtectionLevel;
  reason: string;
  expiry: string;
  performedBy: string;
  performedByUid: string;
  timestamp: string;
}

export interface WikiPage {
  slug: string;
  title: string;
  titleLower?: string;
  namespace: PageNamespace;
  content: string; // Wikitext
  summary: string;
  author: string;
  authorId: string;
  revisionCount: number;
  latestRevisionId: string;
  categories: string[];
  createdAt: string;
  updatedAt: string;
  isLocked?: boolean;
  protectionLevel?: PageProtectionLevel;
  protectionReason?: string;
  protectedBy?: string;
  protectedByUid?: string;
  protectedAt?: string;
  protectionExpiry?: string;
}

export interface PageRevision {
  revId: string;
  pageId: string; // slug
  pageTitle: string;
  content: string; // Wikitext snapshot
  summary: string;
  timestamp: string;
  author: string;
  authorId: string;
  byteSize: number;
  minorEdit: boolean;
}

export interface RecentChange {
  id?: string;
  pageId: string;
  pageTitle: string;
  author: string;
  authorId: string;
  summary: string;
  timestamp: string;
  oldLen: number;
  newLen: number;
  revId: string;
  minorEdit: boolean;
}

export interface TalkComment {
  id: string;
  pageId: string;
  topicTitle: string;
  content: string;
  author: string;
  timestamp: string;
  parentId?: string;
}

export interface WikiUser {
  uid: string;
  username: string;
  email?: string;
  isAnonymous: boolean;
  avatarUrl?: string;
  editCount: number;
  joinedAt: string;
  userPageSlug?: string;
  userTalkSlug?: string;
  userPageTitle?: string;
  userTalkTitle?: string;
  groups?: UserGroup[];
  isBureaucrat?: boolean;
  isAdmin?: boolean;
  isBlocked?: boolean;
  twoFactorEnabled?: boolean;
}

export type UserGroup =
  | 'burocrata'
  | 'administrador'
  | 'eliminador'
  | 'reversor'
  | 'autorrevisor'
  | 'bot'
  | 'confirmado'
  | 'bloqueado';

export interface UserRightsRecord {
  uid: string;
  username: string;
  email?: string;
  groups: UserGroup[];
  updatedAt: string;
  updatedBy: string;
  updatedByUid: string;
}

export interface BureaucratLogEntry {
  id?: string;
  timestamp: string;
  bureaucratUid: string;
  bureaucratName: string;
  targetUid: string;
  targetName: string;
  addedGroups: UserGroup[];
  removedGroups: UserGroup[];
  reason: string;
  expiry: string;
}

export interface WikiExtensionInfo {
  id: string;
  name: string;
  category: 'parser' | 'media' | 'admin' | 'skin' | 'api';
  version: string;
  authors: string[];
  description: string;
  url: string;
  gitTag?: string;
  license: string;
  hooks: string[];
  exampleWikitext?: string;
  isActive: boolean;
}

export interface TOCItem {
  id: string;
  level: number;
  text: string;
  number: string;
}

export type WikiSkin = 'vector-modern' | 'vector-legacy' | 'dark-mode';

export interface WikiSettings {
  sitename: string;
  languageCode: string;
  allowAnonymousEditing: boolean;
  enableLivePreview: boolean;
  defaultSkin: WikiSkin;
  maxRecentChanges: number;
  repositoryUrl: string;
  lgpdDpoContact?: string;
  marcoCivilRetentionMonths?: number;
  requireExplicitConsent?: boolean;
  hideEmailOnUserPages?: boolean;
  siteNotice?: string;
  siteNoticeLevel?: 'info' | 'warning' | 'alert';
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
}

// 1. Verificação de Contas (CheckUser / Fantoches)
export type CheckUserStatus =
  | 'aberto'
  | 'investigando'
  | 'confirmado_fantoche'
  | 'inocente'
  | 'inconclusivo'
  | 'encerrado';

export type CheckUserCategory =
  | 'evasao_bloqueio'
  | 'manipulacao_votacao'
  | 'guerra_edicoes'
  | 'edicao_nao_declarada'
  | 'analise_comportamental';

export interface CheckUserCase {
  id: string;
  title?: string;
  suspectedMaster: string;
  primarySuspect?: string;
  suspectedPuppets: string[];
  status: CheckUserStatus;
  checkType?: CheckUserCategory;
  confidenceLevel?: 'deterministica' | 'alta' | 'media' | 'baixa' | 'insuficiente';
  correlationScore?: number;
  forensicSnapshot?: string;
  evidence: string;
  reason?: string;
  requestedBy?: string;
  requestedByUid?: string;
  openedBy?: string;
  openedByUid?: string;
  verdict?: string;
  verdictNotes?: string;
  verifiedBy?: string;
  investigatedBy?: string;
  timestamp: string;
  updatedAt?: string;
}

// 2. Discussão de Desbloqueio (Unblock Request)
export type UnblockStatus =
  | 'pendente'
  | 'em_discussao'
  | 'aprovado'
  | 'recusado'
  | 'rejeitado'
  | 'encerrado';

export interface UnblockVote {
  user: string;
  userUid?: string;
  role?: string;
  vote: 'desbloquear' | 'manter_bloqueio' | 'neutro';
  comment: string;
  timestamp: string;
  coiNote?: string;
}

export interface UnblockRequest {
  id: string;
  username?: string;
  userName?: string;
  userUid?: string;
  blockedBy?: string;
  blockedByUid?: string;
  sanctionId?: string;
  blockReason: string;
  appealReason: string;
  status: UnblockStatus;
  verdictNote?: string;
  policyCited?: string;
  reviewedBy?: string;
  reviewedByUid?: string;
  coiChecked?: boolean;
  recusedStaff?: string[];
  votes: UnblockVote[];
  createdAt: string;
  updatedAt: string;
}

// 3. Conselho de Arbitragem (ArbCom)
export type ArbComStatus =
  | 'admissibilidade'
  | 'instrucao'
  | 'deliberacao'
  | 'aberto'
  | 'em_deliberacao'
  | 'decidido'
  | 'rejeitado'
  | 'arquivado'
  | 'encerrado';

export interface ArbComCase {
  id: string;
  caseNumber?: string;
  title: string;
  plaintiff: string;
  plaintiffUid?: string;
  respondent: string;
  respondentUid?: string;
  respondentStatement?: string;
  status: ArbComStatus;
  summary?: string;
  description?: string;
  evidence?: string;
  arbitrators?: string[];
  recusedArbitrators?: string[];
  coiChecked?: boolean;
  policyCited?: string;
  publicSummary?: string;
  confidentialNote?: string;
  decision?: string;
  finalDecision?: string;
  decidedBy?: string;
  decidedByUid?: string;
  appealDeadline?: string;
  remedies?: string[];
  createdAt: string;
  updatedAt: string;
}

// 4. Código Universal de Conduta (UCoC)
export type UCoCCategory =
  | 'assedio'
  | 'assedio_perseguicao'
  | 'discriminacao'
  | 'discriminacao_odio'
  | 'abuso_de_poder'
  | 'guerra_de_edicoes'
  | 'incitacao_ao_odio'
  | 'vandalismo_psicologico'
  | 'doxxing'
  | 'outros';

export type UCoCStatus =
  | 'pendente'
  | 'sob_analise'
  | 'em_analise'
  | 'sancionado'
  | 'resolvido'
  | 'improcedente'
  | 'arquivado';

export interface UCoCReport {
  id: string;
  reportedUser: string;
  reportedUserUid?: string;
  reporter?: string;
  reporterUser?: string;
  reporterUid?: string;
  category: UCoCCategory;
  description: string;
  evidence?: string;
  pageRelated?: string;
  status: UCoCStatus;
  resolution?: string;
  sanitizedSummary?: string;
  policyCited?: string;
  confidentialNotes?: string;
  coiRecusedUids?: string[];
  handledBy?: string;
  handledByUid?: string;
  humanReviewedBy?: string;
  humanReviewedByUid?: string;
  createdAt: string;
  updatedAt?: string;
}

// 5. LGPD (Lei 13.709/2018) & Marco Civil da Internet (Lei 12.965/2014)
export type PrivacyRequestType =
  | 'lgpd_acesso'
  | 'lgpd_retificacao'
  | 'lgpd_anonimizacao_eliminacao'
  | 'lgpd_portabilidade'
  | 'lgpd_revogacao_consentimento'
  | 'marco_civil_art19'
  | 'marco_civil_art21';

export type PrivacyRequestStatus =
  | 'recebida'
  | 'em_analise'
  | 'atendida'
  | 'indeferida';

export interface PrivacyRequestRecord {
  id: string;
  requesterUid: string;
  requesterName: string;
  requesterEmail?: string;
  type: PrivacyRequestType;
  targetUrlOrPage?: string;
  details: string;
  status: PrivacyRequestStatus;
  responseNote?: string;
  handledBy?: string;
  createdAt: string;
  updatedAt: string;
}

// 6. Auditoria Administrativa Centralizada (Firebase Firestore)
export type AdminAuditAction =
  | 'page_delete'
  | 'site_notice_update'
  | 'maintenance_toggle'
  | 'backup_export'
  | 'backup_import'
  | 'article_import'
  | 'general_data_import'
  | 'bot_patrol'
  | 'user_notify'
  | 'two_factor_reset'
  | 'system_resync'
  | 'settings_update'
  | 'spam_ignored'
  | 'admin_notification'
  | 'admin_dossier'
  | 'admin_policy'
  | 'admin_snapshot';

export interface AdminAuditLogEntry {
  id?: string;
  action: AdminAuditAction;
  target: string;
  details: string;
  performedBy: string;
  performedByUid: string;
  timestamp: string;
}

// 7. Área de Discussão Interna de Administradores e Burocratas
export type AdminDiscussionCategory =
  | 'geral'
  | 'bloqueios'
  | 'seguranca'
  | 'politicas'
  | 'tecnico';

export type AdminDiscussionStatus =
  | 'aberto'
  | 'em_votacao'
  | 'resolvido'
  | 'arquivado';

export interface AdminDiscussionReply {
  id: string;
  author: string;
  authorUid: string;
  authorRole: string;
  content: string;
  createdAt: string;
}

export interface AdminDiscussionTopic {
  id: string;
  title: string;
  category: AdminDiscussionCategory;
  content: string;
  author: string;
  authorUid: string;
  authorRole: string;
  status: AdminDiscussionStatus;
  replies: AdminDiscussionReply[];
  createdAt: string;
  updatedAt: string;
}

// 8. Autenticação de Dois Fatores (Google Autenticador / TOTP)
export type TwoFactorAccountOrigin = 'new' | 'legacy_migrated';

export type TwoFactorGateStatus =
  | 'idle'
  | 'checking'
  | 'needs_enrollment_new'
  | 'needs_enrollment_legacy'
  | 'needs_verification'
  | 'verified'
  | 'error';

export interface UserTwoFactorRecord {
  uid: string;
  email?: string;
  username: string;
  enabled: boolean;
  accountOrigin: TwoFactorAccountOrigin;
  secret?: string;
  secretEnvelope?: string;
  recoveryCodeHashes: string[];
  recoveryCodeCount?: number;
  serverVerified?: boolean;
  enrolledAt: string;
  lastVerifiedAt: string;
  updatedAt: string;
}

// 9. Notificações Administrativas e de Burocrata (WZW.18.C.1236.7EA / WZW.18.C.123742.7EA)
export type AdminNotificationType =
  | 'spam_ignored'
  | 'bot_alert'
  | 'moderation_flag'
  | 'security_event'
  | 'policy_review'
  | 'system_notice';

export type AdminNotificationSeverity = 'baixa' | 'media' | 'alta' | 'critica';

export type AdminNotificationStatus =
  | 'pendente'
  | 'em_analise'
  | 'resolvida'
  | 'arquivada';

export interface AdminNotificationRecord {
  id: string;
  type: AdminNotificationType;
  severity: AdminNotificationSeverity;
  status: AdminNotificationStatus;
  title: string;
  message: string;
  pageSlug?: string;
  pageTitle?: string;
  targetUser?: string;
  botNames?: string[];
  updateId?: string;
  createdBy: string;
  createdByUid: string;
  handledBy?: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminInternalNote {
  id: string;
  content: string;
  author: string;
  authorUid: string;
  authorRole: string;
  createdAt: string;
}

// 10. Fila de Moderação Exclusiva da Administração
export type AdminModerationQueueStatus =
  | 'aberto'
  | 'em_revisao'
  | 'concluido'
  | 'descartado';

export type AdminModerationPriority = 'baixa' | 'normal' | 'alta' | 'urgente';

export interface AdminModerationQueueItem {
  id: string;
  kind: 'spam_suspeito' | 'wikimedia_alerta' | 'conteudo_revisao' | 'pedido_admin';
  priority: AdminModerationPriority;
  status: AdminModerationQueueStatus;
  title: string;
  reason: string;
  pageSlug?: string;
  pageTitle?: string;
  submittedBy: string;
  submittedByUid: string;
  assignedTo?: string;
  decisionNote?: string;
  createdAt: string;
  updatedAt: string;
}

// 11. Dossiês Administrativos Confidenciais (com subcoleções entries e attachments)
export type AdminDossierCategory =
  | 'investigacao'
  | 'seguranca'
  | 'governanca'
  | 'auditoria'
  | 'incidente';

export type AdminDossierStatus = 'ativo' | 'em_sigilo' | 'encerrado' | 'arquivado';

export interface AdminDossierRecord {
  id: string;
  code: string;
  title: string;
  category: AdminDossierCategory;
  status: AdminDossierStatus;
  summary: string;
  createdBy: string;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDossierEntry {
  id: string;
  entryType: 'nota' | 'evidencia' | 'decisao' | 'registro';
  content: string;
  author: string;
  authorUid: string;
  authorRole: string;
  createdAt: string;
}

export interface AdminDossierAttachment {
  id: string;
  label: string;
  referenceType: 'pagina_wiki' | 'arquivo_json' | 'caso_interno' | 'link_externo';
  referenceValue: string;
  notes?: string;
  addedBy: string;
  addedByUid: string;
  createdAt: string;
}

// 12. Políticas Internas da Administração (com subcoleção revisions)
export type AdminInternalPolicyScope =
  | 'administracao'
  | 'burocracia'
  | 'moderacao'
  | 'bots_antispam'
  | 'seguranca_dados';

export type AdminInternalPolicyStatus = 'rascunho' | 'vigente' | 'revogada';

export interface AdminInternalPolicyRecord {
  id: string;
  code: string;
  title: string;
  scope: AdminInternalPolicyScope;
  status: AdminInternalPolicyStatus;
  content: string;
  version: number;
  updatedBy: string;
  updatedByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminInternalPolicyRevision {
  id: string;
  version: number;
  content: string;
  changeSummary: string;
  author: string;
  authorUid: string;
  createdAt: string;
}

// 13. Snapshots Internos do Sistema (exclusivo Burocrata)
export interface AdminSystemSnapshotRecord {
  id: string;
  label: string;
  summary: string;
  wikiVersion: string;
  totalCollections: number;
  totalDocuments: number;
  countsJson: string;
  createdBy: string;
  createdByUid: string;
  createdAt: string;
}

// 14. Governança Comunitária Transparente & Auditável
export type GovernanceDecisionKind =
  | 'arbcom'
  | 'unblock'
  | 'ucoc_public'
  | 'sanction'
  | 'protection'
  | 'appeal'
  | 'policy'
  | 'role_change'
  | 'conflict_recusal';

export type GovernanceDecisionStatus =
  | 'vigente'
  | 'em_recurso'
  | 'revogada'
  | 'cumprida'
  | 'arquivada';

export interface GovernanceDecision {
  id: string;
  code: string;
  kind: GovernanceDecisionKind;
  title: string;
  summary: string;
  basisPolicy: string;
  relatedCollection: string;
  relatedId: string;
  targetUsername?: string;
  targetUid?: string;
  status: GovernanceDecisionStatus;
  decidedBy: string;
  decidedByUid: string;
  decidedByRole: string;
  coiChecked: boolean;
  recusedStaff: string[];
  createdAt: string;
}

export type SanctionType =
  | 'advertencia'
  | 'bloqueio_temporario'
  | 'bloqueio_indefinido'
  | 'restricao_topico'
  | 'restricao_pagina'
  | 'revogacao_privilegio'
  | 'outro';

export type SanctionStatus =
  | 'ativa'
  | 'suspensa_recurso'
  | 'encerrada'
  | 'revogada';

export interface SanctionRecord {
  id: string;
  code: string;
  type: SanctionType;
  status: SanctionStatus;
  targetUsername: string;
  targetUid?: string;
  publicRationale: string;
  policyCited: string;
  durationLabel: string;
  expiresAt?: string;
  humanReviewedBy: string;
  humanReviewedByUid: string;
  humanReviewedByRole: string;
  relatedCaseId?: string;
  appealCount?: number;
  createdAt: string;
  updatedAt: string;
}

export type GovernanceAppealTargetKind =
  | 'sanction'
  | 'block'
  | 'decision'
  | 'protection'
  | 'arbcom';

export type GovernanceAppealStatus =
  | 'aberto'
  | 'triagem_coi'
  | 'em_revisao'
  | 'deferido'
  | 'parcialmente_deferido'
  | 'indeferido'
  | 'arquivado';

export interface GovernanceAppeal {
  id: string;
  code: string;
  targetKind: GovernanceAppealTargetKind;
  targetRefId: string;
  targetTitle: string;
  appellantName: string;
  appellantUid: string;
  originalActorUid?: string;
  originalActorName?: string;
  grounds: string;
  evidenceSummary?: string;
  requestedOutcome: string;
  status: GovernanceAppealStatus;
  assignedReviewer?: string;
  assignedReviewerUid?: string;
  outcomeRationale?: string;
  policyCited?: string;
  decidedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type PageProtectionRequestType =
  | 'semi_protecao'
  | 'protecao_total'
  | 'desprotecao'
  | 'reducao';

export type PageProtectionRequestStatus =
  | 'pendente'
  | 'em_analise'
  | 'aprovado'
  | 'indeferido';

export interface PageProtectionRequest {
  id: string;
  pageSlug: string;
  pageTitle: string;
  requestType: PageProtectionRequestType;
  justification: string;
  evidenceLinks?: string;
  requestedDuration?: string;
  requesterName: string;
  requesterUid: string;
  status: PageProtectionRequestStatus;
  decisionRationale?: string;
  decidedBy?: string;
  decidedByUid?: string;
  decidedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type ConflictOfInterestCaseKind =
  | 'arbcom'
  | 'ucoc'
  | 'unblock'
  | 'appeal'
  | 'sanction'
  | 'protection'
  | 'geral';

export type ConflictOfInterestRelationship =
  | 'envolvido_direto'
  | 'editor_afetado'
  | 'relacao_pessoal'
  | 'autor_acao_original'
  | 'historico_conflito'
  | 'outro';

export type ConflictOfInterestAction =
  | 'impedido_recusa'
  | 'ciencia_publica'
  | 'encaminhado_burocrata';

export interface ConflictOfInterestDeclaration {
  id: string;
  declarantName: string;
  declarantUid: string;
  declarantRole: string;
  caseKind: ConflictOfInterestCaseKind;
  caseId?: string;
  relationshipType: ConflictOfInterestRelationship;
  declarationText: string;
  actionTaken: ConflictOfInterestAction;
  isPublic: boolean;
  createdAt: string;
}

export type AdminParticipationActionType =
  | 'arbcom_decisao'
  | 'arbcom_voto'
  | 'desbloqueio_revisao'
  | 'ucoc_triagem'
  | 'protecao_decisao'
  | 'sancao_aplicada'
  | 'recurso_analise'
  | 'coi_recusa'
  | 'decisao_publicada';

export interface AdminParticipationLog {
  id: string;
  actorName: string;
  actorUid: string;
  actorRole: string;
  actionType: AdminParticipationActionType;
  relatedKind: string;
  relatedId: string;
  summary: string;
  createdAt: string;
}
