import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { getFirebaseProjectId } from './firestoreServerClient';

const GOOGLE_X509_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const TWO_FACTOR_COOKIE_NAME = 'wzm_2fa_session';
export const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours
export const ENROLLMENT_TOKEN_TTL_SECONDS = 10 * 60; // 10 minutes
export const DEFAULT_TOTP_WINDOW_STEPS = 1; // Strict RFC 6238 +/-30s tolerance

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 32;
const SCRYPT_PREFIX = 'scrypt$';
const ENVELOPE_PREFIX = 'v1.';

// Process-scoped random fallback secret when TOTP_SESSION_SECRET env var is omitted
const EPHEMERAL_MASTER_SECRET = crypto.randomBytes(32);

function getMasterSecretBytes(): Buffer {
  const configured = process.env.TOTP_SESSION_SECRET?.trim();
  if (configured && configured.length >= 24) {
    return Buffer.from(configured, 'utf8');
  }
  return EPHEMERAL_MASTER_SECRET;
}

function deriveSubkey(purpose: string): Buffer {
  const explicitEncKey =
    purpose === 'totp-secret-envelope' ? process.env.TOTP_ENCRYPTION_KEY?.trim() : undefined;
  const ikm =
    explicitEncKey && explicitEncKey.length >= 24
      ? Buffer.from(explicitEncKey, 'utf8')
      : getMasterSecretBytes();
  const derived = crypto.hkdfSync(
    'sha256',
    ikm,
    Buffer.from('WikiWazzimaGiygg-2FA-KDF-v2', 'utf8'),
    Buffer.from(purpose, 'utf8'),
    32
  );
  return Buffer.from(derived);
}

function getSessionSigningKey(): Buffer {
  return deriveSubkey('totp-session-hmac');
}

function getEnrollmentSigningKey(): Buffer {
  return deriveSubkey('totp-enrollment-hmac');
}

function getSecretEncryptionKey(): Buffer {
  return deriveSubkey('totp-secret-envelope');
}

function getAttestationSigningKey(): Buffer {
  return deriveSubkey('totp-attestation-hmac');
}

// ============================================================================
// STRUCTURED SECURITY EVENT LOG (BOUNDED IN-MEMORY RING, NO SECRETS)
// ============================================================================

export type SecurityEventType =
  | 'totp_setup'
  | 'totp_enroll_success'
  | 'totp_enroll_failed'
  | 'totp_verify_success'
  | 'totp_verify_failed'
  | 'totp_replay_blocked'
  | 'totp_rate_limited'
  | 'totp_recovery_used'
  | 'totp_recovery_regenerated'
  | 'totp_rotated'
  | 'totp_logout'
  | 'auth_token_rejected'
  | 'blocked_user_api_denied'
  | 'server_store_unconfigured';

export interface SecurityEventEntry {
  timestamp: string;
  event: SecurityEventType;
  uidMasked: string;
  ip?: string;
  detail?: string;
}

const MAX_SECURITY_EVENTS = 250;
const securityEventRing: SecurityEventEntry[] = [];

function maskUid(uid: string | undefined): string {
  if (!uid) return 'anon';
  if (uid.length <= 6) return '***';
  return `${uid.slice(0, 3)}***${uid.slice(-3)}`;
}

export function logSecurityEvent(params: {
  event: SecurityEventType;
  uid?: string;
  ip?: string;
  detail?: string;
}): void {
  const entry: SecurityEventEntry = {
    timestamp: new Date().toISOString(),
    event: params.event,
    uidMasked: maskUid(params.uid),
    ...(params.ip ? { ip: params.ip.slice(0, 48) } : {}),
    ...(params.detail ? { detail: params.detail.slice(0, 200) } : {}),
  };
  securityEventRing.push(entry);
  if (securityEventRing.length > MAX_SECURITY_EVENTS) {
    securityEventRing.shift();
  }
  console.info(`[SECURITY] ${entry.event} uid=${entry.uidMasked}${entry.detail ? ` detail="${entry.detail}"` : ''}`);
}

export function getRecentSecurityEvents(maxCount = 50): SecurityEventEntry[] {
  return securityEventRing.slice(-Math.max(1, Math.min(maxCount, MAX_SECURITY_EVENTS))).reverse();
}

// ============================================================================
// GOOGLE PUBLIC CERT CACHE & FIREBASE ID TOKEN VERIFICATION
// ============================================================================

interface CachedCerts {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CachedCerts | null = null;

async function fetchGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && now < certCache.expiresAt) {
    return certCache.certs;
  }

  const response = await fetch(GOOGLE_X509_CERTS_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Falha ao obter certificados públicos do Google (${response.status}).`);
  }

  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;

  certCache = {
    certs,
    expiresAt: now + maxAgeSec * 1000,
  };
  return certs;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  authTime: number;
  provider: string | null;
}

interface JwtHeader {
  alg?: string;
  kid?: string;
  typ?: string;
}

interface FirebaseJwtPayload {
  iss?: string;
  aud?: string;
  sub?: string;
  user_id?: string;
  exp?: number;
  iat?: number;
  auth_time?: number;
  email?: string;
  email_verified?: boolean;
  name?: string;
  firebase?: {
    sign_in_provider?: string;
  };
}

function decodeBase64UrlJson<T>(segment: string): T {
  const decoded = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(decoded) as T;
}

export function validateFirebaseTokenStructure(authorizationHeader: string | undefined): {
  encodedHeader: string;
  encodedPayload: string;
  encodedSignature: string;
  header: JwtHeader;
  payload: FirebaseJwtPayload;
} {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    throw new Error('Cabeçalho Authorization Bearer ausente.');
  }

  const token = authorizationHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some(p => p.length === 0)) {
    throw new Error('Token Firebase inválido.');
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  let header: JwtHeader;
  let payload: FirebaseJwtPayload;

  try {
    header = decodeBase64UrlJson<JwtHeader>(encodedHeader);
    payload = decodeBase64UrlJson<FirebaseJwtPayload>(encodedPayload);
  } catch {
    throw new Error('Estrutura JWT inválida.');
  }

  if (header.alg !== 'RS256' || !header.kid || typeof header.kid !== 'string') {
    throw new Error('Algoritmo ou identificador de chave JWT não suportado.');
  }

  return { encodedHeader, encodedPayload, encodedSignature, header, payload };
}

export async function verifyFirebaseIdToken(
  authorizationHeader: string | undefined
): Promise<VerifiedFirebaseUser> {
  const { encodedHeader, encodedPayload, encodedSignature, header, payload } =
    validateFirebaseTokenStructure(authorizationHeader);

  const kid = header.kid!;
  let certs = await fetchGooglePublicCerts(false);
  let pem = certs[kid];
  if (!pem) {
    certs = await fetchGooglePublicCerts(true);
    pem = certs[kid];
  }
  if (!pem) {
    throw new Error('Chave pública de assinatura do token não reconhecida.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${encodedHeader}.${encodedPayload}`);
  verifier.end();

  const signatureBytes = Buffer.from(encodedSignature, 'base64url');
  const isSignatureValid = verifier.verify(pem, signatureBytes);
  if (!isSignatureValid) {
    throw new Error('Assinatura do token Firebase inválida.');
  }

  const projectId = getFirebaseProjectId();
  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (payload.aud !== projectId) {
    throw new Error('Audiência do token não corresponde a este projeto.');
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error('Emissor do token inválido.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Sessão Firebase expirada. Faça login novamente.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Carimbo de emissão do token inválido.');
  }
  if (
    typeof payload.sub !== 'string' ||
    payload.sub.trim().length === 0 ||
    payload.sub.length > 128 ||
    !/^[a-zA-Z0-9_-]+$/.test(payload.sub.trim())
  ) {
    throw new Error('Identificador de usuário ausente ou inválido no token.');
  }
  if (payload.firebase?.sign_in_provider === 'anonymous') {
    throw new Error('Contas anônimas não são permitidas na verificação 2FA.');
  }
  if (payload.email_verified !== true) {
    throw new Error('É necessário ter um e-mail verificado no Firebase Authentication.');
  }

  const authTime =
    typeof payload.auth_time === 'number' && payload.auth_time > 0
      ? payload.auth_time
      : payload.iat;

  return {
    uid: payload.sub.trim(),
    email: typeof payload.email === 'string' ? payload.email : null,
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === 'string' ? payload.name : null,
    authTime,
    provider: payload.firebase?.sign_in_provider || null,
  };
}

// ============================================================================
// AES-256-GCM TOTP SECRET ENVELOPE (NO PLAINTEXT SECRETS AT REST)
// ============================================================================

export function encryptTotpSecret(plainSecret: string, uid: string): string {
  const key = getSecretEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(uid, 'utf8'));
  const encrypted = Buffer.concat([cipher.update(plainSecret, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENVELOPE_PREFIX}${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptTotpSecret(envelope: string, uid: string): string {
  if (typeof envelope !== 'string' || !envelope.startsWith(ENVELOPE_PREFIX)) {
    throw new Error('Envelope criptográfico TOTP inválido.');
  }
  const parts = envelope.slice(ENVELOPE_PREFIX.length).split('.');
  if (parts.length !== 3) {
    throw new Error('Estrutura do envelope TOTP malformada.');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64, 'base64url');
  const tag = Buffer.from(tagB64, 'base64url');
  const data = Buffer.from(dataB64, 'base64url');
  if (iv.length !== 12 || tag.length !== 16 || data.length === 0) {
    throw new Error('Parâmetros do envelope AES-256-GCM inválidos.');
  }
  const key = getSecretEncryptionKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from(uid, 'utf8'));
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString('utf8');
}

export function isEncryptedSecretEnvelope(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(ENVELOPE_PREFIX);
}

// ============================================================================
// RFC 6238 TOTP, BASE32 & REPLAY PROTECTION
// ============================================================================

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function base32Decode(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[\s=-]+/g, '');
  if (!cleaned) {
    throw new Error('Chave secreta Base32 vazia.');
  }

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      throw new Error('Caractere inválido na chave Base32.');
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

export function generateTotpSecret(byteLength = 20): string {
  return base32Encode(crypto.randomBytes(byteLength));
}

export function computeTotpForCounter(secret: string, counter: number): string {
  const key = base32Decode(secret);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter));

  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 1_000_000;
  return otp.toString().padStart(6, '0');
}

const lastAcceptedTotpCounters = new Map<string, number>();
const MAX_COUNTER_ENTRIES = 10_000;

function pruneCounterMap(): void {
  if (lastAcceptedTotpCounters.size < MAX_COUNTER_ENTRIES) return;
  const minRelevant = Math.floor(Date.now() / 1000 / 30) - 10;
  for (const [k, counter] of lastAcceptedTotpCounters.entries()) {
    if (counter < minRelevant) {
      lastAcceptedTotpCounters.delete(k);
    }
  }
  while (lastAcceptedTotpCounters.size >= MAX_COUNTER_ENTRIES) {
    const oldest = lastAcceptedTotpCounters.keys().next().value;
    if (!oldest) break;
    lastAcceptedTotpCounters.delete(oldest);
  }
}

export function resetReplayCacheForTest(): void {
  lastAcceptedTotpCounters.clear();
  consumedJtis.clear();
  revokedSessionJtis.clear();
  attemptMap.clear();
}

export interface TotpVerifyResult {
  valid: boolean;
  replayed: boolean;
  matchedCounter: number | null;
}

export function verifyTotpCodeWithReplayGuard(params: {
  uid: string;
  secret: string;
  code: string;
  windowSteps?: number;
  lastUsedCounter?: number;
  recordCounter?: boolean;
  nowMs?: number;
}): TotpVerifyResult {
  const windowSteps = params.windowSteps ?? DEFAULT_TOTP_WINDOW_STEPS;
  const normalizedSecret = typeof params.secret === 'string' ? params.secret.trim() : '';
  if (!normalizedSecret || normalizedSecret.length > 128) {
    return { valid: false, replayed: false, matchedCounter: null };
  }
  const normalizedCode = typeof params.code === 'string' ? params.code.replace(/\s+/g, '') : '';
  if (!/^\d{6}$/.test(normalizedCode)) {
    return { valid: false, replayed: false, matchedCounter: null };
  }

  try {
    const nowMs = params.nowMs ?? Date.now();
    const currentCounter = Math.floor(nowMs / 1000 / 30);
    const candidateBuf = Buffer.from(normalizedCode, 'utf8');
    let matchedCounter: number | null = null;

    for (let offset = -windowSteps; offset <= windowSteps; offset++) {
      const stepCounter = currentCounter + offset;
      const expected = computeTotpForCounter(normalizedSecret, stepCounter);
      const expectedBuf = Buffer.from(expected, 'utf8');
      if (
        expectedBuf.length === candidateBuf.length &&
        crypto.timingSafeEqual(expectedBuf, candidateBuf)
      ) {
        matchedCounter = stepCounter;
      }
    }

    if (matchedCounter === null) {
      return { valid: false, replayed: false, matchedCounter: null };
    }

    const memCounter = lastAcceptedTotpCounters.get(params.uid) ?? -1;
    const dbCounter = typeof params.lastUsedCounter === 'number' ? params.lastUsedCounter : -1;
    const highestUsed = Math.max(memCounter, dbCounter);

    if (matchedCounter <= highestUsed) {
      return { valid: false, replayed: true, matchedCounter };
    }

    if (params.recordCounter !== false) {
      pruneCounterMap();
      lastAcceptedTotpCounters.set(params.uid, matchedCounter);
    }

    return { valid: true, replayed: false, matchedCounter };
  } catch {
    return { valid: false, replayed: false, matchedCounter: null };
  }
}

export function verifyTotpCode(
  secret: string,
  code: string,
  windowSteps = DEFAULT_TOTP_WINDOW_STEPS
): boolean {
  return verifyTotpCodeWithReplayGuard({
    uid: '__stateless__',
    secret,
    code,
    windowSteps,
    recordCounter: false,
  }).valid;
}

// ============================================================================
// RECOVERY CODES — SALTED SCRYPT HASHING (LEGACY SHA-256 COMPAT + MIGRATION)
// ============================================================================

function normalizeRecoveryCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function hashRecoveryCodeScrypt(raw: string): string {
  const clean = normalizeRecoveryCode(raw);
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(clean, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `${SCRYPT_PREFIX}${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function hashRecoveryCodeLegacySha256(normalizedOrRaw: string): string {
  const clean = normalizeRecoveryCode(normalizedOrRaw);
  return crypto.createHash('sha256').update(clean, 'utf8').digest('hex');
}

export function isScryptRecoveryHash(value: string): boolean {
  return /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{64}$/i.test(value);
}

export function generateRecoveryCodes(count = 8): {
  plainCodes: string[];
  hashedCodes: string[];
} {
  const plainCodes: string[] = [];
  const hashedCodes: string[] = [];

  for (let i = 0; i < count; i++) {
    let raw = '';
    for (let j = 0; j < 8; j++) {
      const idx = crypto.randomInt(0, RECOVERY_ALPHABET.length);
      raw += RECOVERY_ALPHABET[idx];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plainCodes.push(formatted);
    hashedCodes.push(hashRecoveryCodeScrypt(formatted));
  }

  return { plainCodes, hashedCodes };
}

export function verifyRecoveryCode(
  candidate: string,
  hashedCodes: string[]
): { index: number; usedLegacyHash: boolean } {
  const normalized = normalizeRecoveryCode(candidate);
  if (normalized.length !== 8 || !Array.isArray(hashedCodes) || hashedCodes.length === 0) {
    return { index: -1, usedLegacyHash: false };
  }

  let legacyCandidateBuf: Buffer | null = null;

  for (let i = 0; i < hashedCodes.length; i++) {
    const stored = hashedCodes[i];
    if (typeof stored !== 'string') continue;

    if (isScryptRecoveryHash(stored)) {
      const withoutPrefix = stored.slice(SCRYPT_PREFIX.length);
      const [saltHex, hashHex] = withoutPrefix.split('$');
      const salt = Buffer.from(saltHex, 'hex');
      const storedHash = Buffer.from(hashHex, 'hex');
      const derived = crypto.scryptSync(normalized, salt, SCRYPT_KEYLEN, {
        N: SCRYPT_N,
        r: SCRYPT_R,
        p: SCRYPT_P,
      });
      if (storedHash.length === derived.length && crypto.timingSafeEqual(storedHash, derived)) {
        return { index: i, usedLegacyHash: false };
      }
    } else if (/^[0-9a-f]{64}$/i.test(stored)) {
      // Backward compatibility for existing accounts created prior to scrypt migration
      if (!legacyCandidateBuf) {
        legacyCandidateBuf = Buffer.from(hashRecoveryCodeLegacySha256(normalized), 'hex');
      }
      const storedBuf = Buffer.from(stored, 'hex');
      if (
        storedBuf.length === legacyCandidateBuf.length &&
        crypto.timingSafeEqual(storedBuf, legacyCandidateBuf)
      ) {
        return { index: i, usedLegacyHash: true };
      }
    }
  }

  return { index: -1, usedLegacyHash: false };
}

// ============================================================================
// SIGNED SINGLE-USE PENDING ENROLLMENT / ROTATION TOKEN
// ============================================================================

export type EnrollmentPurpose = 'enroll' | 'rotate';

interface PendingEnrollmentPayload {
  uid: string;
  purpose: EnrollmentPurpose;
  encryptedSecret: string;
  recoveryCodeHashes: string[];
  iat: number;
  exp: number;
  jti: string;
}

const consumedJtis = new Map<string, number>();

function pruneConsumedJtis(nowSec: number): void {
  if (consumedJtis.size < 2000) return;
  for (const [jti, exp] of consumedJtis.entries()) {
    if (exp <= nowSec) consumedJtis.delete(jti);
  }
}

export function signPendingEnrollmentToken(params: {
  uid: string;
  purpose: EnrollmentPurpose;
  plainSecret: string;
  recoveryCodeHashes: string[];
}): { token: string; expiresAt: string; encryptedSecret: string } {
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = nowSec + ENROLLMENT_TOKEN_TTL_SECONDS;
  const encryptedSecret = encryptTotpSecret(params.plainSecret, params.uid);
  const payload: PendingEnrollmentPayload = {
    uid: params.uid,
    purpose: params.purpose,
    encryptedSecret,
    recoveryCodeHashes: params.recoveryCodeHashes,
    iat: nowSec,
    exp,
    jti: crypto.randomBytes(16).toString('base64url'),
  };

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getEnrollmentSigningKey())
    .update(encoded)
    .digest('base64url');

  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(exp * 1000).toISOString(),
    encryptedSecret,
  };
}

export function verifyAndConsumePendingEnrollmentToken(params: {
  token: string;
  expectedUid: string;
  expectedPurpose?: EnrollmentPurpose;
  consume?: boolean;
}): {
  uid: string;
  purpose: EnrollmentPurpose;
  plainSecret: string;
  encryptedSecret: string;
  recoveryCodeHashes: string[];
} {
  if (typeof params.token !== 'string') {
    throw new Error('Token de ativação 2FA ausente.');
  }
  const dotIdx = params.token.indexOf('.');
  if (dotIdx <= 0) {
    throw new Error('Token de ativação 2FA malformado.');
  }
  const encoded = params.token.slice(0, dotIdx);
  const sig = params.token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac('sha256', getEnrollmentSigningKey())
    .update(encoded)
    .digest('base64url');

  const providedBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    throw new Error('Assinatura do token de ativação 2FA inválida.');
  }

  const payload = decodeBase64UrlJson<PendingEnrollmentPayload>(encoded);
  const nowSec = Math.floor(Date.now() / 1000);

  if (payload.uid !== params.expectedUid) {
    throw new Error('Token de ativação 2FA não pertence ao usuário autenticado.');
  }
  if (params.expectedPurpose && payload.purpose !== params.expectedPurpose) {
    throw new Error('Finalidade do token de ativação 2FA inválida.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token de ativação 2FA expirado. Gere um novo QR Code.');
  }
  if (!payload.jti || consumedJtis.has(payload.jti)) {
    throw new Error('Este token de ativação 2FA já foi utilizado. Gere um novo QR Code.');
  }

  const plainSecret = decryptTotpSecret(payload.encryptedSecret, payload.uid);
  if (params.consume !== false) {
    pruneConsumedJtis(nowSec);
    consumedJtis.set(payload.jti, payload.exp);
  }

  return {
    uid: payload.uid,
    purpose: payload.purpose,
    plainSecret,
    encryptedSecret: payload.encryptedSecret,
    recoveryCodeHashes: Array.isArray(payload.recoveryCodeHashes) ? payload.recoveryCodeHashes : [],
  };
}

export function signServerAttestation(params: {
  uid: string;
  secretEnvelope: string;
  recoveryCodeHashes: string[];
  enrolledAt: string;
  lastVerifiedAt: string;
}): string {
  const hashesDigest = crypto
    .createHash('sha256')
    .update(params.recoveryCodeHashes.join('|'), 'utf8')
    .digest('hex');
  const body = JSON.stringify({
    v: 2,
    uid: params.uid,
    env: crypto.createHash('sha256').update(params.secretEnvelope, 'utf8').digest('hex'),
    rec: hashesDigest,
    enr: params.enrolledAt,
    ver: params.lastVerifiedAt,
  });
  return crypto
    .createHmac('sha256', getAttestationSigningKey())
    .update(body)
    .digest('base64url');
}

// ============================================================================
// OTPAUTH URI & LOCAL QR CODE GENERATION
// ============================================================================

export function buildOtpAuthUri(params: {
  issuer: string;
  accountLabel: string;
  secret: string;
}): string {
  const cleanIssuer = params.issuer.trim() || 'WikiWazzimaGiygg';
  const cleanAccount = params.accountLabel.trim() || 'usuario';
  const label = `${encodeURIComponent(cleanIssuer)}:${encodeURIComponent(cleanAccount)}`;
  const search = new URLSearchParams({
    secret: params.secret,
    issuer: cleanIssuer,
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  });
  return `otpauth://totp/${label}?${search.toString()}`;
}

export async function generateQrDataUrl(otpauthUri: string): Promise<string> {
  return QRCode.toDataURL(otpauthUri, {
    errorCorrectionLevel: 'M',
    width: 220,
    margin: 2,
    color: {
      dark: '#111827',
      light: '#ffffff',
    },
  });
}

// ============================================================================
// BRUTE-FORCE RATE LIMITING (PROGRESSIVE BACKOFF PER UID & PER IP)
// ============================================================================

interface AttemptState {
  fails: number;
  windowStart: number;
  lockedUntil: number;
  lockCount: number;
}

const attemptMap = new Map<string, AttemptState>();
const MAX_FAILS = 5;
const WINDOW_MS = 10 * 60 * 1000;
const BASE_LOCK_MS = 5 * 60 * 1000; // 5m -> 15m -> 30m -> 60m
const MAX_LOCK_MS = 60 * 60 * 1000;
const MAX_TRACKED_ATTEMPT_KEYS = 8000;

function computeLockDurationMs(lockCount: number): number {
  const multipliers = [1, 3, 6, 12];
  const mult = multipliers[Math.min(Math.max(0, lockCount - 1), multipliers.length - 1)];
  return Math.min(BASE_LOCK_MS * mult, MAX_LOCK_MS);
}

function pruneAttemptMap(now: number): void {
  if (attemptMap.size < MAX_TRACKED_ATTEMPT_KEYS) return;
  for (const [key, state] of attemptMap.entries()) {
    if (state.lockedUntil <= now && now - state.windowStart > WINDOW_MS * 2) {
      attemptMap.delete(key);
    }
  }
  while (attemptMap.size >= MAX_TRACKED_ATTEMPT_KEYS) {
    const oldestKey = attemptMap.keys().next().value;
    if (!oldestKey) break;
    attemptMap.delete(oldestKey);
  }
}

export function checkTotpRateLimit(key: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const state = attemptMap.get(key);
  if (!state) return { allowed: true };

  if (state.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((state.lockedUntil - now) / 1000),
    };
  }

  if (now - state.windowStart > WINDOW_MS && state.lockedUntil <= now) {
    attemptMap.set(key, {
      fails: 0,
      windowStart: now,
      lockedUntil: 0,
      lockCount: state.lockCount,
    });
  }

  return { allowed: true };
}

export function recordTotpFailure(key: string): {
  locked: boolean;
  retryAfterSeconds?: number;
  remainingAttempts: number;
} {
  const now = Date.now();
  pruneAttemptMap(now);
  const prev = attemptMap.get(key);
  if (!prev || (now - prev.windowStart > WINDOW_MS && prev.lockedUntil <= now)) {
    const nextLockCount = prev?.lockCount || 0;
    attemptMap.set(key, { fails: 1, windowStart: now, lockedUntil: 0, lockCount: nextLockCount });
    return { locked: false, remainingAttempts: MAX_FAILS - 1 };
  }

  const nextFails = prev.fails + 1;
  if (nextFails >= MAX_FAILS) {
    const nextLockCount = prev.lockCount + 1;
    const lockDurationMs = computeLockDurationMs(nextLockCount);
    const lockedUntil = now + lockDurationMs;
    attemptMap.set(key, {
      fails: 0,
      windowStart: now,
      lockedUntil,
      lockCount: nextLockCount,
    });
    return {
      locked: true,
      retryAfterSeconds: Math.ceil(lockDurationMs / 1000),
      remainingAttempts: 0,
    };
  }

  attemptMap.set(key, { ...prev, fails: nextFails });
  return { locked: false, remainingAttempts: Math.max(0, MAX_FAILS - nextFails) };
}

export function clearTotpFailures(key: string): void {
  attemptMap.delete(key);
}

// ============================================================================
// SIGNED HTTPONLY 2FA SESSION COOKIE (BOUND TO UID, AUTH_TIME & REVOCABLE JTI)
// ============================================================================

interface SessionCookiePayload {
  uid: string;
  verifiedAt: number;
  authTime?: number;
  exp: number;
  jti: string;
}

const revokedSessionJtis = new Map<string, number>();

function pruneRevokedSessions(nowSec: number): void {
  if (revokedSessionJtis.size < 2000) return;
  for (const [jti, exp] of revokedSessionJtis.entries()) {
    if (exp <= nowSec) revokedSessionJtis.delete(jti);
  }
}

export function signTwoFactorSessionCookie(uid: string, authTime?: number): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: SessionCookiePayload = {
    uid,
    verifiedAt: nowSec,
    ...(typeof authTime === 'number' && authTime > 0 ? { authTime } : {}),
    exp: nowSec + SESSION_TTL_SECONDS,
    jti: crypto.randomBytes(16).toString('base64url'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIdx = pair.indexOf('=');
    if (eqIdx === -1) continue;
    const key = pair.slice(0, eqIdx).trim();
    const val = pair.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function revokeTwoFactorSessionCookie(cookieHeader: string | undefined): void {
  const cookies = parseCookies(cookieHeader);
  const raw = cookies[TWO_FACTOR_COOKIE_NAME];
  if (!raw) return;
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return;
  try {
    const payload = decodeBase64UrlJson<SessionCookiePayload>(raw.slice(0, dotIdx));
    if (payload.jti && typeof payload.exp === 'number') {
      const nowSec = Math.floor(Date.now() / 1000);
      pruneRevokedSessions(nowSec);
      revokedSessionJtis.set(payload.jti, payload.exp);
    }
  } catch {
    // ignore malformed cookie on logout
  }
}

export function verifyTwoFactorSessionCookie(
  cookieHeader: string | undefined,
  expectedUid: string,
  expectedAuthTime?: number
): { verified: boolean; verifiedAt?: string } {
  const cookies = parseCookies(cookieHeader);
  const raw = cookies[TWO_FACTOR_COOKIE_NAME];
  if (!raw) return { verified: false };

  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return { verified: false };

  const encodedPayload = raw.slice(0, dotIdx);
  const providedSig = raw.slice(dotIdx + 1);

  const expectedSig = crypto
    .createHmac('sha256', getSessionSigningKey())
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { verified: false };
  }

  try {
    const payload = decodeBase64UrlJson<SessionCookiePayload>(encodedPayload);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.jti || revokedSessionJtis.has(payload.jti)) {
      return { verified: false };
    }
    if (
      typeof expectedAuthTime === 'number' &&
      expectedAuthTime > 0 &&
      typeof payload.authTime === 'number' &&
      payload.authTime !== expectedAuthTime
    ) {
      return { verified: false };
    }
    if (
      payload.uid === expectedUid &&
      typeof payload.exp === 'number' &&
      payload.exp > nowSec
    ) {
      return {
        verified: true,
        verifiedAt: new Date((payload.verifiedAt || nowSec) * 1000).toISOString(),
      };
    }
  } catch {
    return { verified: false };
  }

  return { verified: false };
}

export function buildTwoFactorCookieHeader(
  value: string,
  maxAgeSeconds: number,
  isHttps: boolean
): string {
  const parts = [
    `${TWO_FACTOR_COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/api',
    'HttpOnly',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`,
  ];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}
