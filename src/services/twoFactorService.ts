import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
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

const USER_TWO_FACTOR_COLLECTION = 'user_two_factor';
const WIKI_PAGES_COLLECTION = 'wiki_pages';
const USER_ROLES_COLLECTION = 'user_roles';
const USER_WATCHLISTS_COLLECTION = 'user_watchlists';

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

export interface TotpSetupResponse {
  secret: string;
  otpauthUri: string;
  qrDataUrl: string;
  recoveryCodes: string[];
  pendingEnrollmentToken: string;
  expiresAt: string;
  purpose: 'enroll' | 'rotate';
  serverPersistenceAvailable: boolean;
}

export interface TotpVerifyResponse {
  valid: boolean;
  verifiedAt: string;
  usedRecoveryCode: boolean;
  remainingRecoveryCodes: number;
  serverPersistenceAvailable: boolean;
}

export interface TotpSessionStatus {
  verified: boolean;
  verifiedAt?: string;
  isBlocked?: boolean;
  serverPersistenceAvailable?: boolean;
}

async function getCurrentIdToken(userOverride?: User | null, forceRefresh = false): Promise<string> {
  const targetUser = userOverride || auth.currentUser;
  if (!targetUser || targetUser.isAnonymous) {
    throw new Error('É necessário estar autenticado com uma conta Google verificada.');
  }
  return targetUser.getIdToken(forceRefresh);
}

/**
 * Reads the current user's 2FA enrollment metadata from Firestore.
 * Direct client writes to user_two_factor are strictly forbidden by firestore.rules.
 */
export async function getUserTwoFactorRecord(uid: string): Promise<UserTwoFactorRecord | null> {
  if (!uid) return null;
  try {
    const ref = doc(db, USER_TWO_FACTOR_COLLECTION, uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const raw = snap.data() as UserTwoFactorRecord;
    return {
      ...raw,
      recoveryCodeHashes: Array.isArray(raw.recoveryCodeHashes) ? raw.recoveryCodeHashes : [],
      recoveryCodeCount:
        typeof raw.recoveryCodeCount === 'number'
          ? raw.recoveryCodeCount
          : Array.isArray(raw.recoveryCodeHashes)
          ? raw.recoveryCodeHashes.length
          : 0,
    };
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

/**
 * Requests a server-generated TOTP secret, QR Code, recovery codes, and a single-use
 * signed pendingEnrollmentToken. Fails closed if the trusted server API is unavailable.
 */
export async function requestTotpSetup(
  accountLabel?: string,
  userOverride?: User | null,
  purpose: 'enroll' | 'rotate' = 'enroll'
): Promise<TotpSetupResponse> {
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
        purpose,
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
    throw new Error(
      'O servidor de autenticação 2FA está indisponível no momento. Tente novamente em instantes.'
    );
  }

  const parsed = await safeParseJson<TotpSetupResponse & { error?: string }>(res);
  if (!parsed.okJson || !res.ok || !parsed.data || !parsed.data.pendingEnrollmentToken) {
    throw new Error(
      parsed.data?.error ||
        'Não foi possível iniciar a configuração segura do Google Autenticador no servidor.'
    );
  }
  return parsed.data;
}

/**
 * Completes initial 2FA enrollment exclusively on the trusted server using the single-use
 * pendingEnrollmentToken and a valid 6-digit TOTP code. Never writes directly from the client.
 */
export async function completeTotpEnrollment(params: {
  user: User;
  pendingEnrollmentToken: string;
  code: string;
  accountOrigin: TwoFactorAccountOrigin;
}): Promise<UserTwoFactorRecord> {
  let token = await getCurrentIdToken(params.user);
  const doFetch = (idToken: string) =>
    fetch('/api/auth/totp/enroll', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        pendingEnrollmentToken: params.pendingEnrollmentToken,
        code: params.code,
        accountOrigin: params.accountOrigin,
        username: params.user.displayName || params.user.email?.split('@')[0] || 'Usuário',
      }),
    });

  let res: Response;
  try {
    res = await doFetch(token);
    if (res.status === 401) {
      token = await getCurrentIdToken(params.user, true);
      res = await doFetch(token);
    }
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor para ativar o Google Autenticador.'
    );
  }

  const parsed = await safeParseJson<{
    valid?: boolean;
    record?: UserTwoFactorRecord;
    error?: string;
    code?: string;
  }>(res);

  if (!parsed.okJson || !res.ok || !parsed.data?.valid || !parsed.data.record) {
    throw new Error(
      parsed.data?.error || 'Falha ao validar e ativar o Google Autenticador no servidor.'
    );
  }

  return parsed.data.record;
}

/**
 * Verifies a 6-digit TOTP code or a single-use recovery code exclusively on the server.
 * The client sends ONLY the user's code (never the secret or stored recovery hashes).
 */
export async function verifyTotpForLogin(params: {
  user: User;
  record: UserTwoFactorRecord;
  code?: string;
  recoveryCode?: string;
}): Promise<UserTwoFactorRecord> {
  const isRecovery = Boolean(params.recoveryCode && params.recoveryCode.trim().length > 0);
  if (!isRecovery && (!params.code || !params.code.trim())) {
    throw new Error('Informe o código de 6 dígitos do Google Autenticador.');
  }

  let token = await getCurrentIdToken(params.user);
  const doFetch = (idToken: string) =>
    fetch('/api/auth/totp/verify', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(
        isRecovery
          ? { recoveryCode: params.recoveryCode!.trim() }
          : { code: params.code!.trim() }
      ),
    });

  let res: Response;
  try {
    res = await doFetch(token);
    if (res.status === 401) {
      token = await getCurrentIdToken(params.user, true);
      res = await doFetch(token);
    }
  } catch {
    throw new Error(
      'Servidor de verificação 2FA inacessível. A validação local está desabilitada por segurança.'
    );
  }

  const parsed = await safeParseJson<TotpVerifyResponse & { error?: string }>(res);
  if (!parsed.okJson || !res.ok || !parsed.data?.valid) {
    throw new Error(parsed.data?.error || 'Código de verificação inválido.');
  }

  const now = parsed.data.verifiedAt || new Date().toISOString();
  return {
    ...params.record,
    lastVerifiedAt: now,
    updatedAt: now,
    recoveryCodeCount: parsed.data.remainingRecoveryCodes,
    serverVerified: true,
  };
}

/**
 * Rotates the user's Google Authenticator binding on the server.
 * Requires proving possession of BOTH the current active TOTP code and the new TOTP code.
 */
export async function rotateTotpSecret(params: {
  user: User;
  existingRecord: UserTwoFactorRecord;
  pendingEnrollmentToken: string;
  currentCode: string;
  newCode: string;
}): Promise<UserTwoFactorRecord> {
  let token = await getCurrentIdToken(params.user);
  const doFetch = (idToken: string) =>
    fetch('/api/auth/totp/enroll', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        pendingEnrollmentToken: params.pendingEnrollmentToken,
        currentCode: params.currentCode,
        code: params.newCode,
        accountOrigin: params.existingRecord.accountOrigin,
        username: params.user.displayName || params.existingRecord.username || 'Usuário',
      }),
    });

  let res: Response;
  try {
    res = await doFetch(token);
    if (res.status === 401) {
      token = await getCurrentIdToken(params.user, true);
      res = await doFetch(token);
    }
  } catch {
    throw new Error('Não foi possível conectar ao servidor para rotacionar a chave 2FA.');
  }

  const parsed = await safeParseJson<{
    valid?: boolean;
    record?: UserTwoFactorRecord;
    error?: string;
  }>(res);

  if (!parsed.okJson || !res.ok || !parsed.data?.valid || !parsed.data.record) {
    throw new Error(parsed.data?.error || 'Falha ao atualizar a chave do Google Autenticador.');
  }

  return parsed.data.record;
}

/**
 * Generates and persists 8 fresh salted scrypt recovery codes on the server
 * after verifying the user's active Google Authenticator code.
 */
export async function regenerateRecoveryCodes(params: {
  user: User;
  existingRecord: UserTwoFactorRecord;
  currentTotpCode: string;
}): Promise<{ record: UserTwoFactorRecord; plainCodes: string[] }> {
  let token = await getCurrentIdToken(params.user);
  const doFetch = (idToken: string) =>
    fetch('/api/auth/totp/regenerate-recovery', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        currentTotpCode: params.currentTotpCode,
      }),
    });

  let res: Response;
  try {
    res = await doFetch(token);
    if (res.status === 401) {
      token = await getCurrentIdToken(params.user, true);
      res = await doFetch(token);
    }
  } catch {
    throw new Error('Não foi possível conectar ao servidor para regenerar códigos de recuperação.');
  }

  const parsed = await safeParseJson<{
    plainCodes?: string[];
    remainingRecoveryCodes?: number;
    updatedAt?: string;
    error?: string;
  }>(res);

  if (!parsed.okJson || !res.ok || !Array.isArray(parsed.data?.plainCodes)) {
    throw new Error(parsed.data?.error || 'Falha ao regenerar códigos de recuperação.');
  }

  const updatedAt = parsed.data.updatedAt || new Date().toISOString();
  return {
    record: {
      ...params.existingRecord,
      recoveryCodeHashes: [],
      recoveryCodeCount: parsed.data.remainingRecoveryCodes ?? parsed.data.plainCodes.length,
      lastVerifiedAt: updatedAt,
      updatedAt,
      serverVerified: true,
    },
    plainCodes: parsed.data.plainCodes,
  };
}

/**
 * Checks whether the current browser holds a valid server-signed HttpOnly 2FA session cookie
 * bound to the Firebase UID and auth_time. Fails closed on network/server errors.
 */
export async function checkTwoFactorServerSession(
  userOverride?: User | null
): Promise<TotpSessionStatus> {
  const targetUser = userOverride || auth.currentUser;
  if (!targetUser || targetUser.isAnonymous) {
    return { verified: false };
  }

  const token = await getCurrentIdToken(targetUser);
  const res = await fetch('/api/auth/totp/session', {
    method: 'GET',
    credentials: 'include',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const parsed = await safeParseJson<TotpSessionStatus & { error?: string }>(res);
  if (!parsed.okJson || !res.ok || !parsed.data) {
    return { verified: false };
  }
  return {
    verified: Boolean(parsed.data.verified),
    verifiedAt: parsed.data.verifiedAt,
    isBlocked: Boolean(parsed.data.isBlocked),
    serverPersistenceAvailable: Boolean(parsed.data.serverPersistenceAvailable),
  };
}

export async function clearTwoFactorServerSession(): Promise<void> {
  try {
    await fetch('/api/auth/totp/logout', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-Requested-With': 'WikiWazzimaGiygg',
      },
    });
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
