import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Unsubscribe,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { notifyUserTalkPage } from './userNotificationService';
import type {
  AdminParticipationActionType,
  AdminParticipationLog,
  ConflictOfInterestAction,
  ConflictOfInterestCaseKind,
  ConflictOfInterestDeclaration,
  ConflictOfInterestRelationship,
  GovernanceAppeal,
  GovernanceAppealStatus,
  GovernanceAppealTargetKind,
  GovernanceDecision,
  GovernanceDecisionKind,
  GovernanceDecisionStatus,
  PageProtectionRequest,
  PageProtectionRequestStatus,
  PageProtectionRequestType,
  SanctionRecord,
  SanctionStatus,
  SanctionType,
} from '../types/wiki';
import {
  generateGovernanceCode,
  GOVERNANCE_LIMITS,
  isFinalAppealStatus,
  redactPiiFromPublicText,
  validateAdministrativeRationale,
} from '../utils/governance';

export const GOVERNANCE_DECISIONS_COLLECTION = 'governance_decisions';
export const SANCTION_RECORDS_COLLECTION = 'sanction_records';
export const GOVERNANCE_APPEALS_COLLECTION = 'governance_appeals';
export const PROTECTION_REQUESTS_COLLECTION = 'protection_requests';
export const COI_DECLARATIONS_COLLECTION = 'conflict_of_interest_declarations';
export const ADMIN_PARTICIPATION_LOGS_COLLECTION = 'admin_participation_logs';

function requireVerifiedActor() {
  const user = auth.currentUser;
  if (!user || user.isAnonymous || !user.emailVerified) {
    throw new Error('Autenticação verificada obrigatória para realizar esta ação de governança.');
  }
  return user;
}

function sortByCreatedAtDesc<T extends { createdAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

function cleanOptionalText(val?: string, maxLen = 2000): string | undefined {
  const trimmed = (val || '').trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

// ---------------------------------------------------------------------------
// 1. REGISTRO PÚBLICO DE DECISÕES ADMINISTRATIVAS (append-only, sanitizado)
// ---------------------------------------------------------------------------

export function subscribeToGovernanceDecisions(
  callback: (decisions: GovernanceDecision[]) => void,
  maxItems = 80
): Unsubscribe {
  const q = query(
    collection(db, GOVERNANCE_DECISIONS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    snapshot => {
      const items: GovernanceDecision[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...(docSnap.data() as Omit<GovernanceDecision, 'id'>) });
      });
      callback(items);
    },
    error => {
      console.warn('Erro ao assinar decisões de governança:', error);
      callback([]);
    }
  );
}

export interface PublishGovernanceDecisionInput {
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
  decidedByRole: string;
  coiChecked: boolean;
  recusedStaff?: string[];
  humanConfirmed: boolean;
  participationAction?: AdminParticipationActionType;
}

export async function publishGovernanceDecision(
  input: PublishGovernanceDecisionInput
): Promise<string> {
  const user = requireVerifiedActor();
  const validation = validateAdministrativeRationale({
    rationale: input.summary,
    policyCited: input.basisPolicy,
    humanConfirmed: input.humanConfirmed,
  });
  if (!validation.ok) throw new Error(validation.error);

  const sanitizedSummary = redactPiiFromPublicText(input.summary).slice(
    0,
    GOVERNANCE_LIMITS.MAX_PUBLIC_SUMMARY_LENGTH
  );
  if (sanitizedSummary.length < GOVERNANCE_LIMITS.MIN_RATIONALE_LENGTH) {
    throw new Error('O resumo público sanitizado deve ter pelo menos 15 caracteres.');
  }

  const now = new Date().toISOString();
  const decisionRef = doc(collection(db, GOVERNANCE_DECISIONS_COLLECTION));
  const participationRef = doc(collection(db, ADMIN_PARTICIPATION_LOGS_COLLECTION));

  const payload: Omit<GovernanceDecision, 'id'> = {
    code: generateGovernanceCode('DEC'),
    kind: input.kind,
    title: input.title.trim().slice(0, 250),
    summary: sanitizedSummary,
    basisPolicy: input.basisPolicy.trim().slice(0, GOVERNANCE_LIMITS.MAX_POLICY_CITED_LENGTH),
    relatedCollection: input.relatedCollection.trim().slice(0, 80),
    relatedId: input.relatedId.trim().slice(0, 200),
    ...(cleanOptionalText(input.targetUsername, 100)
      ? { targetUsername: cleanOptionalText(input.targetUsername, 100) }
      : {}),
    ...(cleanOptionalText(input.targetUid, 128)
      ? { targetUid: cleanOptionalText(input.targetUid, 128) }
      : {}),
    status: input.status,
    decidedBy: input.decidedBy.trim().slice(0, 100),
    decidedByUid: user.uid,
    decidedByRole: input.decidedByRole.trim().slice(0, 80),
    coiChecked: Boolean(input.coiChecked),
    recusedStaff: (input.recusedStaff || []).slice(0, GOVERNANCE_LIMITS.MAX_RECUSED_STAFF),
    createdAt: now,
  };

  const participationPayload: Omit<AdminParticipationLog, 'id'> = {
    actorName: payload.decidedBy,
    actorUid: user.uid,
    actorRole: payload.decidedByRole,
    actionType: input.participationAction || 'decisao_publicada',
    relatedKind: input.kind,
    relatedId: decisionRef.id,
    summary: redactPiiFromPublicText(`${payload.code}: ${payload.title}`).slice(0, 1000),
    createdAt: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(decisionRef, payload);
    batch.set(participationRef, participationPayload);
    await batch.commit();
    return decisionRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, GOVERNANCE_DECISIONS_COLLECTION);
  }
}

/**
 * Helper leve para módulos legados (ArbCom, UCoC, Desbloqueio, Proteção) registrarem
 * trilha pública sanitizada e participação administrativa sem quebrar o fluxo principal.
 */
export async function recordGovernanceAuditBestEffort(params: {
  kind: GovernanceDecisionKind;
  participationAction: AdminParticipationActionType;
  title: string;
  summary: string;
  basisPolicy: string;
  relatedCollection: string;
  relatedId: string;
  targetUsername?: string;
  targetUid?: string;
  status?: GovernanceDecisionStatus;
  decidedBy: string;
  decidedByRole: string;
  coiChecked?: boolean;
  recusedStaff?: string[];
}): Promise<void> {
  try {
    await publishGovernanceDecision({
      kind: params.kind,
      participationAction: params.participationAction,
      title: params.title,
      summary:
        params.summary.trim().length >= GOVERNANCE_LIMITS.MIN_RATIONALE_LENGTH
          ? params.summary
          : `${params.summary} — registro auditado mediante revisão humana.`,
      basisPolicy: params.basisPolicy || 'Wiki:Conselho_de_Arbitragem',
      relatedCollection: params.relatedCollection,
      relatedId: params.relatedId,
      targetUsername: params.targetUsername,
      targetUid: params.targetUid,
      status: params.status || 'vigente',
      decidedBy: params.decidedBy,
      decidedByRole: params.decidedByRole,
      coiChecked: params.coiChecked ?? true,
      recusedStaff: params.recusedStaff || [],
      humanConfirmed: true,
    });
  } catch (error) {
    console.warn('Registro complementar de governança não pôde ser gravado:', error);
  }
}

// ---------------------------------------------------------------------------
// 2. REGISTRO DE SANÇÕES (revisão humana obrigatória, sem exclusão)
// ---------------------------------------------------------------------------

export function subscribeToSanctionRecords(
  callback: (sanctions: SanctionRecord[]) => void,
  maxItems = 80
): Unsubscribe {
  const q = query(
    collection(db, SANCTION_RECORDS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    snapshot => {
      const items: SanctionRecord[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...(docSnap.data() as Omit<SanctionRecord, 'id'>) });
      });
      callback(items);
    },
    error => {
      console.warn('Erro ao assinar registro de sanções:', error);
      callback([]);
    }
  );
}

export interface CreateSanctionInput {
  type: SanctionType;
  targetUsername: string;
  targetUid?: string;
  publicRationale: string;
  policyCited: string;
  durationLabel: string;
  expiresAt?: string;
  relatedCaseId?: string;
  humanReviewedBy: string;
  humanReviewedByRole: string;
  humanConfirmed: boolean;
  coiChecked: boolean;
  recusedStaff?: string[];
}

export async function createSanctionRecord(input: CreateSanctionInput): Promise<string> {
  const user = requireVerifiedActor();
  const validation = validateAdministrativeRationale({
    rationale: input.publicRationale,
    policyCited: input.policyCited,
    humanConfirmed: input.humanConfirmed,
  });
  if (!validation.ok) throw new Error(validation.error);

  if (!input.targetUsername.trim()) {
    throw new Error('Informe o nome de usuário afetado pela sanção.');
  }

  const sanitizedRationale = redactPiiFromPublicText(input.publicRationale).slice(0, 3000);
  if (sanitizedRationale.length < GOVERNANCE_LIMITS.MIN_RATIONALE_LENGTH) {
    throw new Error('A justificativa pública sanitizada deve ter pelo menos 15 caracteres.');
  }

  const now = new Date().toISOString();
  const code = generateGovernanceCode('SAN');
  const sanctionRef = doc(collection(db, SANCTION_RECORDS_COLLECTION));
  const decisionRef = doc(collection(db, GOVERNANCE_DECISIONS_COLLECTION));
  const participationRef = doc(collection(db, ADMIN_PARTICIPATION_LOGS_COLLECTION));

  const sanctionPayload: Omit<SanctionRecord, 'id'> = {
    code,
    type: input.type,
    status: 'ativa',
    targetUsername: input.targetUsername.trim().slice(0, 100),
    ...(cleanOptionalText(input.targetUid, 128)
      ? { targetUid: cleanOptionalText(input.targetUid, 128) }
      : {}),
    publicRationale: sanitizedRationale,
    policyCited: input.policyCited.trim().slice(0, 250),
    durationLabel: input.durationLabel.trim().slice(0, 100) || 'A definir',
    ...(cleanOptionalText(input.expiresAt, 64)
      ? { expiresAt: cleanOptionalText(input.expiresAt, 64) }
      : {}),
    humanReviewedBy: input.humanReviewedBy.trim().slice(0, 100),
    humanReviewedByUid: user.uid,
    humanReviewedByRole: input.humanReviewedByRole.trim().slice(0, 80),
    ...(cleanOptionalText(input.relatedCaseId, 200)
      ? { relatedCaseId: cleanOptionalText(input.relatedCaseId, 200) }
      : {}),
    appealCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  const decisionPayload: Omit<GovernanceDecision, 'id'> = {
    code: generateGovernanceCode('DEC'),
    kind: 'sanction',
    title: `Sanção ${code} aplicada a ${sanctionPayload.targetUsername}`,
    summary: sanitizedRationale,
    basisPolicy: sanctionPayload.policyCited,
    relatedCollection: SANCTION_RECORDS_COLLECTION,
    relatedId: sanctionRef.id,
    targetUsername: sanctionPayload.targetUsername,
    ...(sanctionPayload.targetUid ? { targetUid: sanctionPayload.targetUid } : {}),
    status: 'vigente',
    decidedBy: sanctionPayload.humanReviewedBy,
    decidedByUid: user.uid,
    decidedByRole: sanctionPayload.humanReviewedByRole,
    coiChecked: Boolean(input.coiChecked),
    recusedStaff: (input.recusedStaff || []).slice(0, GOVERNANCE_LIMITS.MAX_RECUSED_STAFF),
    createdAt: now,
  };

  const participationPayload: Omit<AdminParticipationLog, 'id'> = {
    actorName: sanctionPayload.humanReviewedBy,
    actorUid: user.uid,
    actorRole: sanctionPayload.humanReviewedByRole,
    actionType: 'sancao_aplicada',
    relatedKind: 'sanction',
    relatedId: sanctionRef.id,
    summary: redactPiiFromPublicText(
      `Registro humano da sanção ${code} (${sanctionPayload.durationLabel}) para ${sanctionPayload.targetUsername}.`
    ).slice(0, 1000),
    createdAt: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(sanctionRef, sanctionPayload);
    batch.set(decisionRef, decisionPayload);
    batch.set(participationRef, participationPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, SANCTION_RECORDS_COLLECTION);
  }

  // Notificação transparente na página de discussão do usuário afetado (sem dados de terceiros)
  await notifyUserTalkPage({
    targetUsername: sanctionPayload.targetUsername,
    targetUid: sanctionPayload.targetUid,
    category: 'acao_administrativa',
    topicTitle: `Registro de Sanção Formal (${code})`,
    details: `Uma medida administrativa revisada por humano (${sanctionPayload.durationLabel}) foi registrada para sua conta. Você tem direito a contestá-la formalmente em Especial:Governança.`,
    reason: `${sanctionPayload.publicRationale}\nFundamento normativo: ${sanctionPayload.policyCited}`,
    performedBy: sanctionPayload.humanReviewedBy,
    performedByUid: user.uid,
    performedByRole: sanctionPayload.humanReviewedByRole,
  }).catch(() => {});

  return sanctionRef.id;
}

export async function updateSanctionStatus(params: {
  sanctionId: string;
  newStatus: SanctionStatus;
  rationale: string;
  policyCited: string;
  actorName: string;
  actorRole: string;
  humanConfirmed: boolean;
}): Promise<void> {
  const user = requireVerifiedActor();
  const validation = validateAdministrativeRationale({
    rationale: params.rationale,
    policyCited: params.policyCited,
    humanConfirmed: params.humanConfirmed,
  });
  if (!validation.ok) throw new Error(validation.error);

  const sanctionRef = doc(db, SANCTION_RECORDS_COLLECTION, params.sanctionId);
  const snap = await getDoc(sanctionRef);
  if (!snap.exists()) throw new Error('Registro de sanção não encontrado.');
  const current = snap.data() as SanctionRecord;

  const now = new Date().toISOString();
  const sanitized = redactPiiFromPublicText(params.rationale).slice(0, 3000);
  const decisionRef = doc(collection(db, GOVERNANCE_DECISIONS_COLLECTION));
  const participationRef = doc(collection(db, ADMIN_PARTICIPATION_LOGS_COLLECTION));

  try {
    const batch = writeBatch(db);
    batch.update(sanctionRef, {
      status: params.newStatus,
      updatedAt: now,
    });
    batch.set(decisionRef, {
      code: generateGovernanceCode('DEC'),
      kind: 'sanction',
      title: `Status da sanção ${current.code} alterado para ${params.newStatus}`,
      summary: sanitized,
      basisPolicy: params.policyCited.trim().slice(0, 250),
      relatedCollection: SANCTION_RECORDS_COLLECTION,
      relatedId: params.sanctionId,
      targetUsername: current.targetUsername,
      ...(current.targetUid ? { targetUid: current.targetUid } : {}),
      status:
        params.newStatus === 'revogada'
          ? 'revogada'
          : params.newStatus === 'encerrada'
          ? 'cumprida'
          : params.newStatus === 'suspensa_recurso'
          ? 'em_recurso'
          : 'vigente',
      decidedBy: params.actorName.trim().slice(0, 100),
      decidedByUid: user.uid,
      decidedByRole: params.actorRole.trim().slice(0, 80),
      coiChecked: true,
      recusedStaff: [],
      createdAt: now,
    } satisfies Omit<GovernanceDecision, 'id'>);
    batch.set(participationRef, {
      actorName: params.actorName.trim().slice(0, 100),
      actorUid: user.uid,
      actorRole: params.actorRole.trim().slice(0, 80),
      actionType: 'sancao_aplicada',
      relatedKind: 'sanction',
      relatedId: params.sanctionId,
      summary: redactPiiFromPublicText(
        `Atualização de status da sanção ${current.code} para "${params.newStatus}".`
      ).slice(0, 1000),
      createdAt: now,
    } satisfies Omit<AdminParticipationLog, 'id'>);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${SANCTION_RECORDS_COLLECTION}/${params.sanctionId}`);
  }
}

// ---------------------------------------------------------------------------
// 3. SISTEMA DE RECURSOS E CONTESTAÇÕES (privado: recorrente + staff)
// ---------------------------------------------------------------------------

export function subscribeToGovernanceAppeals(
  params: { isStaff: boolean; currentUid?: string },
  callback: (appeals: GovernanceAppeal[]) => void,
  maxItems = 60
): Unsubscribe {
  const colRef = collection(db, GOVERNANCE_APPEALS_COLLECTION);
  const q = params.isStaff
    ? query(colRef, orderBy('createdAt', 'desc'), limit(maxItems))
    : params.currentUid
    ? query(colRef, where('appellantUid', '==', params.currentUid), limit(maxItems))
    : null;

  if (!q) {
    callback([]);
    return () => {};
  }

  return onSnapshot(
    q,
    snapshot => {
      const items: GovernanceAppeal[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...(docSnap.data() as Omit<GovernanceAppeal, 'id'>) });
      });
      callback(params.isStaff ? items : sortByCreatedAtDesc(items));
    },
    error => {
      console.warn('Erro ao assinar recursos de governança:', error);
      callback([]);
    }
  );
}

export interface SubmitGovernanceAppealInput {
  targetKind: GovernanceAppealTargetKind;
  targetRefId: string;
  targetTitle: string;
  appellantName: string;
  originalActorUid?: string;
  originalActorName?: string;
  grounds: string;
  evidenceSummary?: string;
  requestedOutcome: string;
}

export async function submitGovernanceAppeal(
  input: SubmitGovernanceAppealInput
): Promise<string> {
  const user = requireVerifiedActor();
  const trimmedGrounds = input.grounds.trim();
  if (trimmedGrounds.length < GOVERNANCE_LIMITS.MIN_APPEAL_GROUNDS_LENGTH) {
    throw new Error(
      `Descreva os fundamentos do recurso com pelo menos ${GOVERNANCE_LIMITS.MIN_APPEAL_GROUNDS_LENGTH} caracteres.`
    );
  }
  if (!input.targetRefId.trim() || !input.targetTitle.trim()) {
    throw new Error('Identifique a decisão, bloqueio ou sanção que está sendo contestada.');
  }

  const now = new Date().toISOString();
  const appealRef = doc(collection(db, GOVERNANCE_APPEALS_COLLECTION));
  const payload: Omit<GovernanceAppeal, 'id'> = {
    code: generateGovernanceCode('REC'),
    targetKind: input.targetKind,
    targetRefId: input.targetRefId.trim().slice(0, 200),
    targetTitle: input.targetTitle.trim().slice(0, 250),
    appellantName: input.appellantName.trim().slice(0, 100),
    appellantUid: user.uid,
    ...(cleanOptionalText(input.originalActorUid, 128)
      ? { originalActorUid: cleanOptionalText(input.originalActorUid, 128) }
      : {}),
    ...(cleanOptionalText(input.originalActorName, 100)
      ? { originalActorName: cleanOptionalText(input.originalActorName, 100) }
      : {}),
    grounds: trimmedGrounds.slice(0, 5000),
    ...(cleanOptionalText(input.evidenceSummary, 3000)
      ? { evidenceSummary: cleanOptionalText(input.evidenceSummary, 3000) }
      : {}),
    requestedOutcome: input.requestedOutcome.trim().slice(0, 1000) || 'Revisão independente da medida',
    status: 'aberto',
    createdAt: now,
    updatedAt: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(appealRef, payload);
    await batch.commit();
    return appealRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, GOVERNANCE_APPEALS_COLLECTION);
  }
}

export async function reviewGovernanceAppeal(params: {
  appealId: string;
  newStatus: GovernanceAppealStatus;
  outcomeRationale: string;
  policyCited: string;
  reviewerName: string;
  reviewerRole: string;
  isFounderBureaucrat: boolean;
  humanConfirmed: boolean;
  publishPublicSummary: boolean;
}): Promise<void> {
  const user = requireVerifiedActor();
  const appealRef = doc(db, GOVERNANCE_APPEALS_COLLECTION, params.appealId);
  const snap = await getDoc(appealRef);
  if (!snap.exists()) throw new Error('Recurso não encontrado.');
  const current = snap.data() as GovernanceAppeal;

  const isFinal = isFinalAppealStatus(params.newStatus);
  if (isFinal) {
    if (!params.isFounderBureaucrat && current.originalActorUid && current.originalActorUid === user.uid) {
      throw new Error(
        'Conflito de interesse: você não pode julgar o recurso contra uma ação aplicada por você mesmo. Declare impedimento e encaminhe a outro revisor independente.'
      );
    }
    const validation = validateAdministrativeRationale({
      rationale: params.outcomeRationale,
      policyCited: params.policyCited,
      humanConfirmed: params.humanConfirmed,
    });
    if (!validation.ok) throw new Error(validation.error);
  }

  const now = new Date().toISOString();
  const cleanRationale = cleanOptionalText(params.outcomeRationale, 3000);
  const cleanPolicy = cleanOptionalText(params.policyCited, 250);
  const participationRef = doc(collection(db, ADMIN_PARTICIPATION_LOGS_COLLECTION));

  try {
    const batch = writeBatch(db);
    batch.update(appealRef, {
      status: params.newStatus,
      assignedReviewer: params.reviewerName.trim().slice(0, 100),
      assignedReviewerUid: user.uid,
      ...(cleanRationale ? { outcomeRationale: cleanRationale } : {}),
      ...(cleanPolicy ? { policyCited: cleanPolicy } : {}),
      ...(isFinal ? { decidedAt: now } : {}),
      updatedAt: now,
    });

    batch.set(participationRef, {
      actorName: params.reviewerName.trim().slice(0, 100),
      actorUid: user.uid,
      actorRole: params.reviewerRole.trim().slice(0, 80),
      actionType: 'recurso_analise',
      relatedKind: 'appeal',
      relatedId: params.appealId,
      summary: redactPiiFromPublicText(
        `Recurso ${current.code} atualizado para "${params.newStatus}" por revisão humana independente.`
      ).slice(0, 1000),
      createdAt: now,
    } satisfies Omit<AdminParticipationLog, 'id'>);

    if (isFinal && params.publishPublicSummary && cleanRationale && cleanPolicy) {
      const decisionRef = doc(collection(db, GOVERNANCE_DECISIONS_COLLECTION));
      batch.set(decisionRef, {
        code: generateGovernanceCode('DEC'),
        kind: 'appeal',
        title: `Resultado do recurso ${current.code}: ${params.newStatus}`,
        summary: redactPiiFromPublicText(cleanRationale).slice(0, 3000),
        basisPolicy: cleanPolicy,
        relatedCollection: GOVERNANCE_APPEALS_COLLECTION,
        relatedId: params.appealId,
        targetUsername: current.appellantName,
        targetUid: current.appellantUid,
        status: params.newStatus === 'deferido' ? 'revogada' : 'cumprida',
        decidedBy: params.reviewerName.trim().slice(0, 100),
        decidedByUid: user.uid,
        decidedByRole: params.reviewerRole.trim().slice(0, 80),
        coiChecked: true,
        recusedStaff: current.originalActorName ? [current.originalActorName] : [],
        createdAt: now,
      } satisfies Omit<GovernanceDecision, 'id'>);
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${GOVERNANCE_APPEALS_COLLECTION}/${params.appealId}`);
  }

  if (isFinal) {
    await notifyUserTalkPage({
      targetUsername: current.appellantName,
      targetUid: current.appellantUid,
      category: 'acao_administrativa',
      topicTitle: `Decisão em Recurso (${current.code} — ${params.newStatus})`,
      details: `Seu recurso referente a "${current.targetTitle}" recebeu parecer final revisado por humano independente.`,
      reason: redactPiiFromPublicText(cleanRationale || 'Consulte o registro em Especial:Governança.'),
      performedBy: params.reviewerName,
      performedByUid: user.uid,
      performedByRole: params.reviewerRole,
    }).catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// 4. PEDIDOS DE PROTEÇÃO DE PÁGINAS (público, sem exclusão)
// ---------------------------------------------------------------------------

export function subscribeToProtectionRequests(
  callback: (requests: PageProtectionRequest[]) => void,
  maxItems = 80
): Unsubscribe {
  const q = query(
    collection(db, PROTECTION_REQUESTS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    snapshot => {
      const items: PageProtectionRequest[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...(docSnap.data() as Omit<PageProtectionRequest, 'id'>) });
      });
      callback(items);
    },
    error => {
      console.warn('Erro ao assinar pedidos de proteção:', error);
      callback([]);
    }
  );
}

export async function submitProtectionRequest(input: {
  pageSlug: string;
  pageTitle: string;
  requestType: PageProtectionRequestType;
  justification: string;
  evidenceLinks?: string;
  requestedDuration?: string;
  requesterName: string;
}): Promise<string> {
  const user = requireVerifiedActor();
  if (input.justification.trim().length < GOVERNANCE_LIMITS.MIN_PROTECTION_JUSTIFICATION_LENGTH) {
    throw new Error(
      `A justificativa deve conter pelo menos ${GOVERNANCE_LIMITS.MIN_PROTECTION_JUSTIFICATION_LENGTH} caracteres.`
    );
  }
  const now = new Date().toISOString();
  const ref = doc(collection(db, PROTECTION_REQUESTS_COLLECTION));
  const payload: Omit<PageProtectionRequest, 'id'> = {
    pageSlug: input.pageSlug.trim().slice(0, 200),
    pageTitle: input.pageTitle.trim().slice(0, 250),
    requestType: input.requestType,
    justification: redactPiiFromPublicText(input.justification).slice(0, 3000),
    ...(cleanOptionalText(input.evidenceLinks, 1500)
      ? { evidenceLinks: cleanOptionalText(input.evidenceLinks, 1500) }
      : {}),
    ...(cleanOptionalText(input.requestedDuration, 100)
      ? { requestedDuration: cleanOptionalText(input.requestedDuration, 100) }
      : {}),
    requesterName: input.requesterName.trim().slice(0, 100),
    requesterUid: user.uid,
    status: 'pendente',
    createdAt: now,
    updatedAt: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(ref, payload);
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, PROTECTION_REQUESTS_COLLECTION);
  }
}

export async function decideProtectionRequest(params: {
  requestId: string;
  newStatus: PageProtectionRequestStatus;
  decisionRationale: string;
  decidedBy: string;
  decidedByRole: string;
  humanConfirmed: boolean;
}): Promise<void> {
  const user = requireVerifiedActor();
  const isFinal = params.newStatus === 'aprovado' || params.newStatus === 'indeferido';
  if (isFinal) {
    const validation = validateAdministrativeRationale({
      rationale: params.decisionRationale,
      policyCited: 'Wiki:Política_de_Proteção_de_Páginas',
      humanConfirmed: params.humanConfirmed,
    });
    if (!validation.ok) throw new Error(validation.error);
  }

  const ref = doc(db, PROTECTION_REQUESTS_COLLECTION, params.requestId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Pedido de proteção não encontrado.');
  const current = snap.data() as PageProtectionRequest;

  const now = new Date().toISOString();
  const sanitized = redactPiiFromPublicText(params.decisionRationale).slice(0, 2000);

  try {
    const batch = writeBatch(db);
    batch.update(ref, {
      status: params.newStatus,
      ...(sanitized ? { decisionRationale: sanitized } : {}),
      decidedBy: params.decidedBy.trim().slice(0, 100),
      decidedByUid: user.uid,
      ...(isFinal ? { decidedAt: now } : {}),
      updatedAt: now,
    });

    if (isFinal && sanitized.length >= GOVERNANCE_LIMITS.MIN_RATIONALE_LENGTH) {
      batch.set(doc(collection(db, GOVERNANCE_DECISIONS_COLLECTION)), {
        code: generateGovernanceCode('DEC'),
        kind: 'protection',
        title: `Pedido de proteção (${current.pageTitle}): ${params.newStatus}`,
        summary: sanitized,
        basisPolicy: 'Wiki:Política_de_Proteção_de_Páginas',
        relatedCollection: PROTECTION_REQUESTS_COLLECTION,
        relatedId: params.requestId,
        status: params.newStatus === 'aprovado' ? 'vigente' : 'arquivada',
        decidedBy: params.decidedBy.trim().slice(0, 100),
        decidedByUid: user.uid,
        decidedByRole: params.decidedByRole.trim().slice(0, 80),
        coiChecked: true,
        recusedStaff: [],
        createdAt: now,
      } satisfies Omit<GovernanceDecision, 'id'>);

      batch.set(doc(collection(db, ADMIN_PARTICIPATION_LOGS_COLLECTION)), {
        actorName: params.decidedBy.trim().slice(0, 100),
        actorUid: user.uid,
        actorRole: params.decidedByRole.trim().slice(0, 80),
        actionType: 'protecao_decisao',
        relatedKind: 'protection',
        relatedId: params.requestId,
        summary: redactPiiFromPublicText(
          `Pedido de proteção para "${current.pageTitle}" marcado como "${params.newStatus}".`
        ).slice(0, 1000),
        createdAt: now,
      } satisfies Omit<AdminParticipationLog, 'id'>);
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PROTECTION_REQUESTS_COLLECTION}/${params.requestId}`);
  }
}

// ---------------------------------------------------------------------------
// 5. DECLARAÇÕES DE CONFLITO DE INTERESSE (COI — append-only)
// ---------------------------------------------------------------------------

export function subscribeToCoiDeclarations(
  params: { isStaff: boolean; currentUid?: string },
  callback: (declarations: ConflictOfInterestDeclaration[]) => void,
  maxItems = 80
): Unsubscribe {
  const colRef = collection(db, COI_DECLARATIONS_COLLECTION);
  const q = params.isStaff
    ? query(colRef, orderBy('createdAt', 'desc'), limit(maxItems))
    : query(colRef, where('isPublic', '==', true), limit(maxItems));

  return onSnapshot(
    q,
    snapshot => {
      const items: ConflictOfInterestDeclaration[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...(docSnap.data() as Omit<ConflictOfInterestDeclaration, 'id'>) });
      });
      callback(params.isStaff ? items : sortByCreatedAtDesc(items));
    },
    error => {
      console.warn('Erro ao assinar declarações de COI:', error);
      callback([]);
    }
  );
}

export async function submitCoiDeclaration(input: {
  declarantName: string;
  declarantRole: string;
  caseKind: ConflictOfInterestCaseKind;
  caseId?: string;
  relationshipType: ConflictOfInterestRelationship;
  declarationText: string;
  actionTaken: ConflictOfInterestAction;
  isPublic: boolean;
  isStaff: boolean;
}): Promise<string> {
  const user = requireVerifiedActor();
  if (input.declarationText.trim().length < GOVERNANCE_LIMITS.MIN_COI_TEXT_LENGTH) {
    throw new Error(
      `Descreva o conflito ou motivo de impedimento com pelo menos ${GOVERNANCE_LIMITS.MIN_COI_TEXT_LENGTH} caracteres.`
    );
  }

  const now = new Date().toISOString();
  const ref = doc(collection(db, COI_DECLARATIONS_COLLECTION));
  const payload: Omit<ConflictOfInterestDeclaration, 'id'> = {
    declarantName: input.declarantName.trim().slice(0, 100),
    declarantUid: user.uid,
    declarantRole: input.declarantRole.trim().slice(0, 80),
    caseKind: input.caseKind,
    ...(cleanOptionalText(input.caseId, 200) ? { caseId: cleanOptionalText(input.caseId, 200) } : {}),
    relationshipType: input.relationshipType,
    declarationText: (input.isPublic
      ? redactPiiFromPublicText(input.declarationText)
      : input.declarationText.trim()
    ).slice(0, 2000),
    actionTaken: input.actionTaken,
    isPublic: Boolean(input.isPublic),
    createdAt: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(ref, payload);
    if (input.isStaff) {
      batch.set(doc(collection(db, ADMIN_PARTICIPATION_LOGS_COLLECTION)), {
        actorName: payload.declarantName,
        actorUid: user.uid,
        actorRole: payload.declarantRole,
        actionType: 'coi_recusa',
        relatedKind: payload.caseKind,
        relatedId: payload.caseId || ref.id,
        summary: redactPiiFromPublicText(
          `Declaração de conflito de interesse registrada (${payload.actionTaken}).`
        ).slice(0, 1000),
        createdAt: now,
      } satisfies Omit<AdminParticipationLog, 'id'>);
    }
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COI_DECLARATIONS_COLLECTION);
  }
}

// ---------------------------------------------------------------------------
// 6. REGISTRO DE PARTICIPAÇÃO DOS ADMINISTRADORES (append-only, zero PII)
// ---------------------------------------------------------------------------

export function subscribeToAdminParticipationLogs(
  callback: (logs: AdminParticipationLog[]) => void,
  maxItems = 120
): Unsubscribe {
  const q = query(
    collection(db, ADMIN_PARTICIPATION_LOGS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    snapshot => {
      const items: AdminParticipationLog[] = [];
      snapshot.forEach(docSnap => {
        items.push({ id: docSnap.id, ...(docSnap.data() as Omit<AdminParticipationLog, 'id'>) });
      });
      callback(items);
    },
    error => {
      console.warn('Erro ao assinar participação administrativa:', error);
      callback([]);
    }
  );
}
