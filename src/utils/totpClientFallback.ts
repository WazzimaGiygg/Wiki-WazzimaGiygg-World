import QRCode from 'qrcode';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const MAX_FAILS = 5;
const WINDOW_MS = 5 * 60 * 1000;
const LOCK_MS = 5 * 60 * 1000;

interface AttemptState {
  fails: number;
  windowStart: number;
  lockedUntil: number;
}

const attemptMap = new Map<string, AttemptState>();
const inMemoryVerifiedSessions = new Map<string, string>();

function normalizeRecoveryCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function constantTimeEqualStrings(a: string, b: string): boolean {
  const enc = new TextEncoder();
  return constantTimeEqual(enc.encode(a), enc.encode(b));
}

function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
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

function base32Decode(input: string): Uint8Array {
  const cleaned = input.toUpperCase().replace(/[\s=-]+/g, '');
  if (!cleaned) {
    throw new Error('Chave secreta Base32 vazia.');
  }

  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) {
      throw new Error('Caractere inválido na chave Base32.');
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new Uint8Array(out);
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function generateClientTotpSecret(byteLength = 20): string {
  const bytes = new Uint8Array(byteLength);
  window.crypto.getRandomValues(bytes);
  return base32Encode(bytes);
}

export async function generateClientRecoveryCodes(count = 8): Promise<{
  plainCodes: string[];
  hashedCodes: string[];
}> {
  const plainCodes: string[] = [];
  const hashedCodes: string[] = [];

  for (let i = 0; i < count; i++) {
    const rand = new Uint8Array(8);
    window.crypto.getRandomValues(rand);
    let raw = '';
    for (let j = 0; j < 8; j++) {
      raw += RECOVERY_ALPHABET[rand[j] % RECOVERY_ALPHABET.length];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plainCodes.push(formatted);
    hashedCodes.push(await sha256Hex(normalizeRecoveryCode(formatted)));
  }

  return { plainCodes, hashedCodes };
}

export function buildClientOtpAuthUri(params: {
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

export async function generateClientQrDataUrl(otpauthUri: string): Promise<string> {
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

async function computeTotpForCounter(secret: string, counter: number): Promise<string> {
  const keyBytes = base32Decode(secret);
  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  const high = Math.floor(counter / 0x1_0000_0000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const cryptoKey = await window.crypto.subtle.importKey(
    'raw',
    keyBytes.buffer.slice(keyBytes.byteOffset, keyBytes.byteOffset + keyBytes.byteLength) as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const sig = new Uint8Array(await window.crypto.subtle.sign('HMAC', cryptoKey, counterBuf));
  const offset = sig[sig.length - 1] & 0x0f;
  const binary =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);

  return (binary % 1_000_000).toString().padStart(6, '0');
}

export function checkClientTotpRateLimit(uid: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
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

export function recordClientTotpFailure(uid: string): {
  locked: boolean;
  retryAfterSeconds?: number;
} {
  const now = Date.now();
  const prev = attemptMap.get(uid);
  if (!prev || now - prev.windowStart > WINDOW_MS) {
    attemptMap.set(uid, { fails: 1, windowStart: now, lockedUntil: 0 });
    return { locked: false };
  }
  const nextFails = prev.fails + 1;
  if (nextFails >= MAX_FAILS) {
    attemptMap.set(uid, {
      fails: nextFails,
      windowStart: prev.windowStart,
      lockedUntil: now + LOCK_MS,
    });
    return { locked: true, retryAfterSeconds: Math.ceil(LOCK_MS / 1000) };
  }
  attemptMap.set(uid, { ...prev, fails: nextFails });
  return { locked: false };
}

export function clearClientTotpFailures(uid: string): void {
  attemptMap.delete(uid);
}

export async function verifyClientTotpCode(
  secret: string,
  code: string,
  windowSteps = 2
): Promise<boolean> {
  const normalizedSecret = typeof secret === 'string' ? secret.trim() : '';
  if (!normalizedSecret || normalizedSecret.length > 128) return false;
  const normalizedCode = typeof code === 'string' ? code.replace(/\s+/g, '') : '';
  if (!/^\d{6}$/.test(normalizedCode)) return false;

  try {
    const currentCounter = Math.floor(Date.now() / 1000 / 30);
    let matched = false;
    for (let offset = -windowSteps; offset <= windowSteps; offset++) {
      const expected = await computeTotpForCounter(normalizedSecret, currentCounter + offset);
      if (constantTimeEqualStrings(expected, normalizedCode)) {
        matched = true;
      }
    }
    return matched;
  } catch {
    return false;
  }
}

export async function verifyClientRecoveryCode(
  candidate: string,
  hashedCodes: string[]
): Promise<number> {
  const normalized = normalizeRecoveryCode(candidate);
  if (normalized.length !== 8 || !Array.isArray(hashedCodes) || hashedCodes.length === 0) {
    return -1;
  }
  const candidateHex = await sha256Hex(normalized);
  const candidateBytes = hexToBytes(candidateHex);

  for (let i = 0; i < hashedCodes.length; i++) {
    const stored = hashedCodes[i];
    if (typeof stored !== 'string' || !/^[0-9a-f]{64}$/i.test(stored)) continue;
    const storedBytes = hexToBytes(stored);
    if (constantTimeEqual(candidateBytes, storedBytes)) {
      return i;
    }
  }
  return -1;
}

export function markClientSessionVerified(uid: string, verifiedAt: string): void {
  if (!uid) return;
  inMemoryVerifiedSessions.set(uid, verifiedAt);
}

export function getClientSessionVerified(uid: string): {
  verified: boolean;
  verifiedAt?: string;
} {
  const verifiedAt = inMemoryVerifiedSessions.get(uid);
  return verifiedAt ? { verified: true, verifiedAt } : { verified: false };
}

export function clearClientSessionVerified(uid?: string): void {
  if (uid) {
    inMemoryVerifiedSessions.delete(uid);
  } else {
    inMemoryVerifiedSessions.clear();
  }
}
