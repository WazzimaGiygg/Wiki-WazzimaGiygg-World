import crypto from 'node:crypto';
import QRCode from 'qrcode';

const FIREBASE_PROJECT_ID = 'wzzm-ce3fc';
const GOOGLE_X509_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const TWO_FACTOR_COOKIE_NAME = 'wzm_2fa_session';
const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours

// Process-scoped random fallback secret when TOTP_SESSION_SECRET env var is omitted
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32);

function getSessionSigningKey(): string | Buffer {
  const configured = process.env.TOTP_SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  return EPHEMERAL_SESSION_SECRET;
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
  name: string | null;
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
  name?: string;
  firebase?: {
    sign_in_provider?: string;
  };
}

function decodeBase64UrlJson<T>(segment: string): T {
  const decoded = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(decoded) as T;
}

export async function verifyFirebaseIdToken(
  authorizationHeader: string | undefined
): Promise<VerifiedFirebaseUser> {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    throw new Error('Cabeçalho Authorization Bearer ausente.');
  }

  const token = authorizationHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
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

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Algoritmo ou identificador de chave JWT não suportado.');
  }

  let certs = await fetchGooglePublicCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    certs = await fetchGooglePublicCerts(true);
    pem = certs[header.kid];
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

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

  if (payload.aud !== FIREBASE_PROJECT_ID) {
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
  if (typeof payload.sub !== 'string' || payload.sub.trim().length === 0 || payload.sub.length > 128) {
    throw new Error('Identificador de usuário ausente no token.');
  }
  if (payload.firebase?.sign_in_provider === 'anonymous') {
    throw new Error('Contas anônimas não são permitidas na verificação 2FA.');
  }

  return {
    uid: payload.sub.trim(),
    email: typeof payload.email === 'string' ? payload.email : null,
    name: typeof payload.name === 'string' ? payload.name : null,
  };
}

// ============================================================================
// RFC 6238 TOTP & BASE32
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

export function verifyTotpCode(secret: string, code: string, windowSteps = 1): boolean {
  const normalizedSecret = typeof secret === 'string' ? secret.trim() : '';
  if (!normalizedSecret || normalizedSecret.length > 128) {
    return false;
  }
  const normalizedCode = typeof code === 'string' ? code.replace(/\s+/g, '') : '';
  if (!/^\d{6}$/.test(normalizedCode)) {
    return false;
  }

  try {
    const currentCounter = Math.floor(Date.now() / 1000 / 30);
    const candidateBuf = Buffer.from(normalizedCode, 'utf8');
    let matched = false;

    for (let offset = -windowSteps; offset <= windowSteps; offset++) {
      const expected = computeTotpForCounter(normalizedSecret, currentCounter + offset);
      const expectedBuf = Buffer.from(expected, 'utf8');
      if (
        expectedBuf.length === candidateBuf.length &&
        crypto.timingSafeEqual(expectedBuf, candidateBuf)
      ) {
        matched = true;
      }
    }

    return matched;
  } catch {
    return false;
  }
}

// ============================================================================
// RECOVERY CODES
// ============================================================================

function normalizeRecoveryCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function hashRecoveryCode(normalizedOrRaw: string): string {
  const clean = normalizeRecoveryCode(normalizedOrRaw);
  return crypto.createHash('sha256').update(clean, 'utf8').digest('hex');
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
    hashedCodes.push(hashRecoveryCode(formatted));
  }

  return { plainCodes, hashedCodes };
}

export function verifyRecoveryCode(candidate: string, hashedCodes: string[]): number {
  const normalized = normalizeRecoveryCode(candidate);
  if (normalized.length !== 8 || !Array.isArray(hashedCodes) || hashedCodes.length === 0) {
    return -1;
  }

  const candidateHashBuf = Buffer.from(hashRecoveryCode(normalized), 'hex');
  for (let i = 0; i < hashedCodes.length; i++) {
    const stored = hashedCodes[i];
    if (typeof stored !== 'string' || !/^[0-9a-f]{64}$/i.test(stored)) continue;
    const storedBuf = Buffer.from(stored, 'hex');
    if (
      storedBuf.length === candidateHashBuf.length &&
      crypto.timingSafeEqual(storedBuf, candidateHashBuf)
    ) {
      return i;
    }
  }

  return -1;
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
// BRUTE-FORCE RATE LIMITING (IN-MEMORY PER UID)
// ============================================================================

interface AttemptState {
  fails: number;
  windowStart: number;
  lockedUntil: number;
}

const attemptMap = new Map<string, AttemptState>();
const MAX_FAILS = 5;
const WINDOW_MS = 5 * 60 * 1000;
const LOCK_MS = 5 * 60 * 1000;
const MAX_TRACKED_ATTEMPT_KEYS = 5000;

function pruneAttemptMap(now: number): void {
  if (attemptMap.size < MAX_TRACKED_ATTEMPT_KEYS) return;
  for (const [key, state] of attemptMap.entries()) {
    if (state.lockedUntil <= now && now - state.windowStart > WINDOW_MS) {
      attemptMap.delete(key);
    }
  }
  while (attemptMap.size >= MAX_TRACKED_ATTEMPT_KEYS) {
    const oldestKey = attemptMap.keys().next().value;
    if (!oldestKey) break;
    attemptMap.delete(oldestKey);
  }
}

export function checkTotpRateLimit(uid: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const state = attemptMap.get(uid);
  if (!state) return { allowed: true };

  if (state.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((state.lockedUntil - now) / 1000),
    };
  }

  if (now - state.windowStart > WINDOW_MS) {
    attemptMap.delete(uid);
  }

  return { allowed: true };
}

export function recordTotpFailure(uid: string): { locked: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  pruneAttemptMap(now);
  const prev = attemptMap.get(uid);
  if (!prev || now - prev.windowStart > WINDOW_MS) {
    attemptMap.set(uid, { fails: 1, windowStart: now, lockedUntil: 0 });
    return { locked: false };
  }

  const nextFails = prev.fails + 1;
  if (nextFails >= MAX_FAILS) {
    const lockedUntil = now + LOCK_MS;
    attemptMap.set(uid, { fails: nextFails, windowStart: prev.windowStart, lockedUntil });
    return { locked: true, retryAfterSeconds: Math.ceil(LOCK_MS / 1000) };
  }

  attemptMap.set(uid, { ...prev, fails: nextFails });
  return { locked: false };
}

export function clearTotpFailures(uid: string): void {
  attemptMap.delete(uid);
}

// ============================================================================
// SIGNED HTTPONLY 2FA SESSION COOKIE
// ============================================================================

interface SessionCookiePayload {
  uid: string;
  verifiedAt: number;
  exp: number;
}

export function signTwoFactorSessionCookie(uid: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: SessionCookiePayload = {
    uid,
    verifiedAt: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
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

export function verifyTwoFactorSessionCookie(
  cookieHeader: string | undefined,
  expectedUid: string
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

export { SESSION_TTL_SECONDS };
