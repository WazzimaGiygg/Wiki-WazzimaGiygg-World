import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  TwoFactorAccountOrigin,
  UserTwoFactorRecord,
} from '../types/wiki';
import { slugify } from '../core/parser';
import { recordAdminAuditLog } from './firebaseAdminService';
import { notifyUserTalkPage } from './userNotificationService';
import {
  buildClientOtpAuthUri,
  checkClientTotpRateLimit,
  clearClientSessionVerified,
  clearClientTotpFailures,
  generateClientQrDataUrl,
  generateClientRecoveryCodes,
  generateClientTotpSecret,
  getClientSessionVerified,
  markClientSessionVerified,
  recordClientTotpFailure,
  verifyClientRecoveryCode,
  verifyClientTotpCode,
} from '../utils/totpClientFallback';

const USER_TWO_FACTOR_COLLECTION = 'user_two_factor';
const WIKI_PAGES_COLLECTION = 'wiki_pages';
const USER_ROLES_COLLECTION = 'user_roles';
const USER_WATCHLISTS_COLLECTION = 'user_watchlists';

// Cached in memory when the deployment serves static files without /api/auth/totp/* (HTTP 404/405/HTML)
let serverTotpApiUnavailable = false;

async function safeParseJson<T>(res: Response): Promise<{ okJson: boolean; data: T | null }> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return { okJson: false, data: null };
  }
  try {
    const data = (await res.json()) as T;
    return { okJson: true, data };
  } catch {
    return { okJson: false, data: null };
  }
}

function isApiRouteMissing(res: Response, okJson: boolean): boolean {
  return res.status === 404 || res.status === 405 || (!okJson && res.status >= 200 && res.status < 300);
}

export interface TotpSetupResponse {
  secret: string;
  otpauthUri: string;
  qrDataUrl: string;
  recoveryCodes: string[];
  recoveryCodeHashes: string[];
}

export interface TotpVerifyResponse {
  valid: boolean;
  verifiedAt: string;
  usedRecoveryIndex: number;
}

async function getCurrentIdToken(userOverride?: User | null, forceRefresh = false): Promise<string> {
  const targetUser = userOverride || auth.currentUser;
  if (!targetUser || targetUser.isAnonymous) {
    throw new Error('É necessário estar autenticado com uma conta Google.');
  }
  return targetUser.getIdToken(forceRefresh);
}

export async function getUserTwoFactorRecord(uid: string): Promise<UserTwoFactorRecord | null> {
  if (!uid) return null;
  try {
    const ref = doc(db, USER_TWO_FACTOR_COLLECTION, uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return snap.data() as UserTwoFactorRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${USER_TWO_FACTOR_COLLECTION}/${uid}`);
    return null;
  }
}

/**
 * Determines whether a signed-in Google account without a 2FA document is an
 * existing ("antigo") Wiki user or a brand-new user.
 */
export async function detectIsLegacyAccount(params: {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  creationTime?: string;
}): Promise<boolean> {
  const { uid, displayName, email, creationTime } = params;

  try {
    const roleSnap = await getDoc(doc(db, USER_ROLES_COLLECTION, uid));
    if (roleSnap.exists()) return true;
  } catch {
    // ignore read failure
  }

  try {
    const watchlistSnap = await getDoc(doc(db, USER_WATCHLISTS_COLLECTION, uid));
    if (watchlistSnap.exists()) return true;
  } catch {
    // ignore
  }

  try {
    const pagesQuery = query(
      collection(db, WIKI_PAGES_COLLECTION),
      where('authorId', '==', uid),
      limit(1)
    );
    const pagesSnap = await getDocs(pagesQuery);
    if (!pagesSnap.empty) return true;
  } catch {
    // ignore
  }

  const baseName = (displayName || email?.split('@')[0] || '').trim();
  if (baseName) {
    const candidateSlugs = [
      slugify(`Usuário:${baseName}`),
      slugify(`Discussão_Usuário:${baseName}`),
      slugify(`Usuário:${baseName} (${uid})`),
    ];
    for (const candidateSlug of candidateSlugs) {
      try {
        const snap = await getDoc(doc(db, WIKI_PAGES_COLLECTION, candidateSlug));
        if (snap.exists()) {
          const data = snap.data() as { authorId?: string };
          if (!data.authorId || data.authorId === uid) {
            return true;
          }
        }
      } catch {
        // ignore
      }
    }
  }

  if (creationTime) {
    const createdMs = Date.parse(creationTime);
    if (!Number.isNaN(createdMs) && Date.now() - createdMs > 5 * 60 * 1000) {
      return true;
    }
  }

  return false;
}

async function buildClientSetupResponse(
  accountLabel?: string,
  userOverride?: User | null
): Promise<TotpSetupResponse> {
  const targetUser = userOverride || auth.currentUser;
  const cleanLabel =
    (accountLabel || targetUser?.email || targetUser?.displayName || targetUser?.uid || 'usuario')
      .trim()
      .slice(0, 120) || 'usuario';
  const secret = generateClientTotpSecret(20);
  const otpauthUri = buildClientOtpAuthUri({
    issuer: 'WikiWazzimaGiygg',
    accountLabel: cleanLabel,
    secret,
  });
  const qrDataUrl = await generateClientQrDataUrl(otpauthUri);
  const { plainCodes, hashedCodes } = await generateClientRecoveryCodes(8);

  return {
    secret,
    otpauthUri,
    qrDataUrl,
    recoveryCodes: plainCodes,
    recoveryCodeHashes: hashedCodes,
  };
}

export async function requestTotpSetup(
  accountLabel?: string,
  userOverride?: User | null
): Promise<TotpSetupResponse> {
  if (serverTotpApiUnavailable) {
    return buildClientSetupResponse(accountLabel, userOverride);
  }

  let token = await getCurrentIdToken(userOverride);
  const doFetch = (idToken: string) =>
    fetch('/api/auth/totp/setup', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        issuer: 'WikiWazzimaGiygg',
        accountLabel: accountLabel || undefined,
      }),
    });

  let res: Response;
  try {
    res = await doFetch(token);
    if (res.status === 401) {
      token = await getCurrentIdToken(userOverride, true);
      res = await doFetch(token);
    }
  } catch {
    serverTotpApiUnavailable = true;
    return buildClientSetupResponse(accountLabel, userOverride);
  }

  const parsed = await safeParseJson<TotpSetupResponse & { error?: string }>(res);
  if (isApiRouteMissing(res, parsed.okJson)) {
    serverTotpApiUnavailable = true;
    return buildClientSetupResponse(accountLabel, userOverride);
  }

  if (!res.ok || !parsed.data) {
    throw new Error(parsed.data?.error || 'Falha ao gerar chave e QR Code do Google Autenticador.');
  }
  return parsed.data;
}

async function verifyCodeLocally(params: {
  secret?: string;
  code?: string;
  recoveryCode?: string;
  recoveryCodeHashes?: string[];
  userOverride?: User | null;
}): Promise<TotpVerifyResponse> {
  const targetUser = params.userOverride || auth.currentUser;
  const uid = targetUser?.uid || '';
  if (!uid || targetUser?.isAnonymous) {
    throw new Error('É necessário estar autenticado com uma conta Google.');
  }

  const rate = checkClientTotpRateLimit(uid);
  if (!rate.allowed) {
    throw new Error(
      `Muitas tentativas incorretas. Aguarde ${rate.retryAfterSeconds}s antes de tentar novamente.`
    );
  }

  let valid = false;
  let usedRecoveryIndex = -1;

  if (typeof params.recoveryCode === 'string' && params.recoveryCode.trim().length > 0) {
    usedRecoveryIndex = await verifyClientRecoveryCode(
      params.recoveryCode,
      Array.isArray(params.recoveryCodeHashes) ? params.recoveryCodeHashes : []
    );
    valid = usedRecoveryIndex >= 0;
  } else if (typeof params.secret === 'string' && typeof params.code === 'string') {
    valid = await verifyClientTotpCode(params.secret, params.code, 2);
  } else {
    throw new Error('Informe o código de 6 dígitos ou código de recuperação.');
  }

  if (!valid) {
    const failState = recordClientTotpFailure(uid);
    if (failState.locked) {
      throw new Error(
        `Código incorreto. Limite de tentativas atingido; aguarde ${failState.retryAfterSeconds}s.`
      );
    }
    throw new Error(
      typeof params.recoveryCode === 'string' && params.recoveryCode.trim().length > 0
        ? 'Código de recuperação inválido ou já utilizado.'
        : 'Código do Google Autenticador inválido ou expirado. Verifique o horário do dispositivo e tente novamente.'
    );
  }

  clearClientTotpFailures(uid);
  const verifiedAt = new Date().toISOString();
  markClientSessionVerified(uid, verifiedAt);
  return {
    valid: true,
    verifiedAt,
    usedRecoveryIndex,
  };
}

async function verifyCodeWithServer(params: {
  secret?: string;
  code?: string;
  recoveryCode?: string;
  recoveryCodeHashes?: string[];
  userOverride?: User | null;
}): Promise<TotpVerifyResponse> {
  if (serverTotpApiUnavailable) {
    return verifyCodeLocally(params);
  }

  let token = await getCurrentIdToken(params.userOverride);
  const doFetch = (idToken: string) =>
    fetch('/api/auth/totp/verify', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        secret: params.secret,
        code: params.code,
        recoveryCode: params.recoveryCode,
        recoveryCodeHashes: params.recoveryCodeHashes,
      }),
    });

  let res: Response;
  try {
    res = await doFetch(token);
    if (res.status === 401) {
      token = await getCurrentIdToken(params.userOverride, true);
      res = await doFetch(token);
    }
  } catch {
    serverTotpApiUnavailable = true;
    return verifyCodeLocally(params);
  }

  const parsed = await safeParseJson<TotpVerifyResponse & { error?: string }>(res);
  if (isApiRouteMissing(res, parsed.okJson)) {
    serverTotpApiUnavailable = true;
    return verifyCodeLocally(params);
  }

  if (!res.ok || !parsed.data?.valid) {
    throw new Error(parsed.data?.error || 'Código de verificação inválido.');
  }
  const targetUid = (params.userOverride || auth.currentUser)?.uid;
  if (targetUid) {
    markClientSessionVerified(targetUid, parsed.data.verifiedAt || new Date().toISOString());
  }
  return parsed.data;
}

function buildSanitizedTwoFactorDoc(params: {
  uid: string;
  username: string;
  email?: string | null;
  accountOrigin: TwoFactorAccountOrigin;
  secret: string;
  recoveryCodeHashes: string[];
  enrolledAt: string;
  lastVerifiedAt: string;
  updatedAt: string;
}): UserTwoFactorRecord {
  const cleanSecret = params.secret.toUpperCase().replace(/[^A-Z2-7=]/g, '').slice(0, 128);
  const cleanHashes = params.recoveryCodeHashes
    .filter(h => typeof h === 'string' && /^[0-9a-f]{64}$/i.test(h))
    .slice(0, 16);

  const docData: UserTwoFactorRecord = {
    uid: params.uid.slice(0, 128),
    username: (params.username.trim() || 'Usuário').slice(0, 100),
    enabled: true,
    accountOrigin: params.accountOrigin,
    secret: cleanSecret,
    recoveryCodeHashes: cleanHashes,
    enrolledAt: params.enrolledAt,
    lastVerifiedAt: params.lastVerifiedAt,
    updatedAt: params.updatedAt,
  };

  if (params.email && params.email.trim()) {
    docData.email = params.email.trim().slice(0, 200);
  }

  return docData;
}

export async function completeTotpEnrollment(params: {
  user: User;
  secret: string;
  code: string;
  recoveryCodeHashes: string[];
  accountOrigin: TwoFactorAccountOrigin;
}): Promise<UserTwoFactorRecord> {
  const verification = await verifyCodeWithServer({
    secret: params.secret,
    code: params.code,
    userOverride: params.user,
  });

  const now = verification.verifiedAt || new Date().toISOString();
  const payload = buildSanitizedTwoFactorDoc({
    uid: params.user.uid,
    username: params.user.displayName || params.user.email?.split('@')[0] || 'Usuário',
    email: params.user.email,
    accountOrigin: params.accountOrigin,
    secret: params.secret,
    recoveryCodeHashes: params.recoveryCodeHashes,
    enrolledAt: now,
    lastVerifiedAt: now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, USER_TWO_FACTOR_COLLECTION, params.user.uid), payload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${USER_TWO_FACTOR_COLLECTION}/${params.user.uid}`
    );
  }

  return payload;
}

export async function verifyTotpForLogin(params: {
  user: User;
  record: UserTwoFactorRecord;
  code?: string;
  recoveryCode?: string;
}): Promise<UserTwoFactorRecord> {
  const isRecovery = Boolean(params.recoveryCode && params.recoveryCode.trim().length > 0);
  const verification = await verifyCodeWithServer({
    secret: isRecovery ? undefined : params.record.secret,
    code: isRecovery ? undefined : params.code,
    recoveryCode: isRecovery ? params.recoveryCode : undefined,
    recoveryCodeHashes: isRecovery ? params.record.recoveryCodeHashes : undefined,
    userOverride: params.user,
  });

  const now = verification.verifiedAt || new Date().toISOString();
  const existingHashes = Array.isArray(params.record.recoveryCodeHashes)
    ? params.record.recoveryCodeHashes
    : [];
  const nextHashes =
    verification.usedRecoveryIndex >= 0
      ? existingHashes.filter((_, idx) => idx !== verification.usedRecoveryIndex)
      : existingHashes;

  const updatedRecord = buildSanitizedTwoFactorDoc({
    uid: params.record.uid,
    username: params.user.displayName || params.record.username || 'Usuário',
    email: params.user.email || params.record.email,
    accountOrigin: params.record.accountOrigin,
    secret: params.record.secret,
    recoveryCodeHashes: nextHashes,
    enrolledAt: params.record.enrolledAt,
    lastVerifiedAt: now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, USER_TWO_FACTOR_COLLECTION, params.user.uid), updatedRecord);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${USER_TWO_FACTOR_COLLECTION}/${params.user.uid}`
    );
  }

  return updatedRecord;
}

export async function rotateTotpSecret(params: {
  user: User;
  existingRecord: UserTwoFactorRecord;
  newSecret: string;
  newCode: string;
  newRecoveryCodeHashes: string[];
}): Promise<UserTwoFactorRecord> {
  const verification = await verifyCodeWithServer({
    secret: params.newSecret,
    code: params.newCode,
    userOverride: params.user,
  });

  const now = verification.verifiedAt || new Date().toISOString();
  const updatedRecord = buildSanitizedTwoFactorDoc({
    uid: params.user.uid,
    username: params.user.displayName || params.existingRecord.username || 'Usuário',
    email: params.user.email || params.existingRecord.email,
    accountOrigin: params.existingRecord.accountOrigin,
    secret: params.newSecret,
    recoveryCodeHashes: params.newRecoveryCodeHashes,
    enrolledAt: params.existingRecord.enrolledAt || now,
    lastVerifiedAt: now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, USER_TWO_FACTOR_COLLECTION, params.user.uid), updatedRecord);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${USER_TWO_FACTOR_COLLECTION}/${params.user.uid}`
    );
  }

  return updatedRecord;
}

export async function regenerateRecoveryCodes(params: {
  user: User;
  existingRecord: UserTwoFactorRecord;
  currentTotpCode: string;
}): Promise<{ record: UserTwoFactorRecord; plainCodes: string[] }> {
  // First verify the user possesses their active Google Authenticator
  const verification = await verifyCodeWithServer({
    secret: params.existingRecord.secret,
    code: params.currentTotpCode,
    userOverride: params.user,
  });

  // Request a fresh set of recovery codes/hashes from the server
  const freshSetup = await requestTotpSetup(
    params.user.email || params.user.displayName || params.user.uid,
    params.user
  );

  const now = verification.verifiedAt || new Date().toISOString();
  const updatedRecord = buildSanitizedTwoFactorDoc({
    uid: params.user.uid,
    username: params.user.displayName || params.existingRecord.username || 'Usuário',
    email: params.user.email || params.existingRecord.email,
    accountOrigin: params.existingRecord.accountOrigin,
    secret: params.existingRecord.secret,
    recoveryCodeHashes: freshSetup.recoveryCodeHashes,
    enrolledAt: params.existingRecord.enrolledAt || now,
    lastVerifiedAt: now,
    updatedAt: now,
  });

  try {
    await setDoc(doc(db, USER_TWO_FACTOR_COLLECTION, params.user.uid), updatedRecord);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${USER_TWO_FACTOR_COLLECTION}/${params.user.uid}`
    );
  }

  return {
    record: updatedRecord,
    plainCodes: freshSetup.recoveryCodes,
  };
}

export async function checkTwoFactorServerSession(
  userOverride?: User | null
): Promise<{ verified: boolean; verifiedAt?: string }> {
  const targetUser = userOverride || auth.currentUser;
  if (!targetUser || targetUser.isAnonymous) {
    return { verified: false };
  }

  if (serverTotpApiUnavailable) {
    return getClientSessionVerified(targetUser.uid);
  }

  try {
    const token = await getCurrentIdToken(targetUser);
    const res = await fetch('/api/auth/totp/session', {
      method: 'GET',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const parsed = await safeParseJson<{ verified?: boolean; verifiedAt?: string }>(res);
    if (isApiRouteMissing(res, parsed.okJson)) {
      serverTotpApiUnavailable = true;
      return getClientSessionVerified(targetUser.uid);
    }
    if (!res.ok || !parsed.data) return { verified: false };
    return { verified: Boolean(parsed.data.verified), verifiedAt: parsed.data.verifiedAt };
  } catch {
    serverTotpApiUnavailable = true;
    return getClientSessionVerified(targetUser.uid);
  }
}

export async function clearTwoFactorServerSession(): Promise<void> {
  clearClientSessionVerified();
  if (serverTotpApiUnavailable) return;
  try {
    const res = await fetch('/api/auth/totp/logout', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-Requested-With': 'WikiWazzimaGiygg',
      },
    });
    if (res.status === 404 || res.status === 405) {
      serverTotpApiUnavailable = true;
    }
  } catch {
    // ignore cookie cleanup failure on offline logout
  }
}

/**
 * Allows a verified Bureaucrat to reset a user's Google Authenticator binding
 * (e.g., lost phone), forcing re-enrollment on the user's next login.
 */
export async function resetUserTwoFactorByBureaucrat(params: {
  targetUid: string;
  targetUsername: string;
  reason: string;
  performedBy: string;
  performedByUid: string;
}): Promise<void> {
  const cleanTargetUid = params.targetUid.trim();
  if (!cleanTargetUid || !/^[a-zA-Z0-9_-]+$/.test(cleanTargetUid)) {
    throw new Error('UID de usuário inválido para redefinição de 2FA.');
  }

  try {
    await deleteDoc(doc(db, USER_TWO_FACTOR_COLLECTION, cleanTargetUid));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${USER_TWO_FACTOR_COLLECTION}/${cleanTargetUid}`
    );
  }

  await recordAdminAuditLog({
    action: 'two_factor_reset',
    target: `user_two_factor/${cleanTargetUid}`,
    details: `Google Autenticador (2FA) de "${params.targetUsername}" (${cleanTargetUid}) redefinido por Burocrata. Motivo: ${params.reason.trim() || 'Recuperação administrativa de acesso'}.`,
    performedBy: params.performedBy,
    performedByUid: params.performedByUid,
  });

  await notifyUserTalkPage({
    targetUsername: params.targetUsername,
    targetUid: cleanTargetUid,
    category: 'acao_administrativa',
    topicTitle: 'Redefinição do Google Autenticador (2FA)',
    details: `O vínculo do Google Autenticador da sua conta (${params.targetUsername}) foi redefinido pela burocracia. No próximo login será necessário configurar novamente o Google Autenticador.`,
    reason: params.reason.trim() || 'Solicitação de recuperação de acesso 2FA',
    performedBy: params.performedBy,
    performedByUid: params.performedByUid,
    performedByRole: 'Burocrata',
  }).catch(() => {});
}
