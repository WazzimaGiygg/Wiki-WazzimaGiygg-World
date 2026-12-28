import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

interface ServiceAccountCreds {
  client_email: string;
  private_key: string;
  project_id?: string;
  token_uri?: string;
}

type FirestoreRestValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreRestValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreRestValue> } };

interface FirestoreRestDoc {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
}

let cachedConfig: FirebaseAppletConfig | null = null;
let cachedAccessToken: { token: string; expiresAt: number } | null = null;

function loadAppletConfig(): FirebaseAppletConfig {
  if (cachedConfig) return cachedConfig;
  const candidates = [
    path.resolve(__dirname, '..', 'firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf8');
        cachedConfig = JSON.parse(raw) as FirebaseAppletConfig;
        return cachedConfig;
      }
    } catch {
      // keep trying
    }
  }
  cachedConfig = {};
  return cachedConfig;
}

export function getFirebaseProjectId(): string {
  const fromEnv = process.env.FIREBASE_PROJECT_ID?.trim();
  if (fromEnv) return fromEnv;
  const cfg = loadAppletConfig();
  return cfg.projectId?.trim() || 'wzzm-ce3fc';
}

export function getFirestoreDatabaseId(): string {
  const fromEnv = process.env.FIRESTORE_DATABASE_ID?.trim();
  if (fromEnv) return fromEnv;
  const cfg = loadAppletConfig();
  return cfg.firestoreDatabaseId?.trim() || '(default)';
}

function getServiceAccountCreds(): ServiceAccountCreds | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as Partial<ServiceAccountCreds>;
      if (
        typeof parsed.client_email === 'string' &&
        typeof parsed.private_key === 'string' &&
        parsed.private_key.includes('BEGIN PRIVATE KEY')
      ) {
        return {
          client_email: parsed.client_email,
          private_key: parsed.private_key.replace(/\\n/g, '\n'),
          project_id: parsed.project_id,
          token_uri: parsed.token_uri || 'https://oauth2.googleapis.com/token',
        };
      }
    } catch {
      return null;
    }
  }

  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (credPath && fs.existsSync(credPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(credPath, 'utf8')) as Partial<ServiceAccountCreds>;
      if (
        typeof parsed.client_email === 'string' &&
        typeof parsed.private_key === 'string' &&
        parsed.private_key.includes('BEGIN PRIVATE KEY')
      ) {
        return {
          client_email: parsed.client_email,
          private_key: parsed.private_key.replace(/\\n/g, '\n'),
          project_id: parsed.project_id,
          token_uri: parsed.token_uri || 'https://oauth2.googleapis.com/token',
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function isServerAdminFirestoreConfigured(): boolean {
  return getServiceAccountCreds() !== null;
}

function buildDocumentUrl(collectionPath: string, docId: string): string {
  const projectId = encodeURIComponent(getFirebaseProjectId());
  const dbId = encodeURIComponent(getFirestoreDatabaseId());
  const safeCol = collectionPath
    .split('/')
    .map(seg => encodeURIComponent(seg))
    .join('/');
  const safeId = encodeURIComponent(docId);
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/${safeCol}/${safeId}`;
}

export function encodeFirestoreValue(value: unknown): FirestoreRestValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return { integerValue: String(value) };
    }
    return { doubleValue: value };
  }
  if (typeof value === 'string') {
    return { stringValue: value };
  }
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.map(item => encodeFirestoreValue(item)),
      },
    };
  }
  if (typeof value === 'object') {
    const fields: Record<string, FirestoreRestValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function decodeFirestoreValue(val: FirestoreRestValue | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map(item => decodeFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      obj[k] = decodeFirestoreValue(v);
    }
    return obj;
  }
  return undefined;
}

export function decodeFirestoreDoc<T = Record<string, unknown>>(doc: FirestoreRestDoc): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = decodeFirestoreValue(v);
  }
  return out as T;
}

function encodeFirestoreFields(data: Record<string, unknown>): Record<string, FirestoreRestValue> {
  const fields: Record<string, FirestoreRestValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  return fields;
}

function extractBearerToken(authorizationHeader: string | undefined): string {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    throw new Error('Cabeçalho Authorization Bearer ausente.');
  }
  return authorizationHeader.slice('Bearer '.length).trim();
}

async function getServiceAccountAccessToken(): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && cachedAccessToken.expiresAt > nowSec + 60) {
    return cachedAccessToken.token;
  }

  const creds = getServiceAccountCreds();
  if (!creds) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON não está configurado no servidor.');
  }

  const tokenUri = creds.token_uri || 'https://oauth2.googleapis.com/token';
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' }), 'utf8').toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      iss: creds.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: tokenUri,
      iat: nowSec,
      exp: nowSec + 3600,
    }),
    'utf8'
  ).toString('base64url');

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  signer.end();
  const signature = signer.sign(creds.private_key, 'base64url');
  const assertion = `${header}.${payload}.${signature}`;

  const response = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!response.ok) {
    throw new Error(`Falha ao autenticar conta de serviço no Google OAuth (${response.status}).`);
  }

  const body = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) {
    throw new Error('Resposta OAuth sem access_token.');
  }

  cachedAccessToken = {
    token: body.access_token,
    expiresAt: nowSec + (typeof body.expires_in === 'number' ? body.expires_in : 3600),
  };
  return body.access_token;
}

/**
 * Reads a Firestore document using the caller's Firebase ID Token.
 * Enforces Firestore Security Rules identically to client SDK reads,
 * ensuring the server verifies authoritative DB state rather than trusting request body fields.
 */
export async function fetchFirestoreDocAsUser<T = Record<string, unknown>>(
  collectionPath: string,
  docId: string,
  authorizationHeader: string | undefined
): Promise<T | null> {
  const token = extractBearerToken(authorizationHeader);
  const url = buildDocumentUrl(collectionPath, docId);
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Falha ao consultar ${collectionPath}/${docId} (${response.status}).`);
  }

  const docJson = (await response.json()) as FirestoreRestDoc;
  return decodeFirestoreDoc<T>(docJson);
}

/**
 * Writes a Firestore document with server service-account credentials.
 * Only available when FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS is configured.
 */
export async function setFirestoreDocAsServer(
  collectionPath: string,
  docId: string,
  data: Record<string, unknown>,
  merge = false
): Promise<void> {
  const token = await getServiceAccountAccessToken();
  let url = buildDocumentUrl(collectionPath, docId);
  if (merge) {
    const maskParams = Object.keys(data)
      .filter(k => data[k] !== undefined)
      .map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
      .join('&');
    if (maskParams) {
      url = `${url}?${maskParams}`;
    }
  }

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      fields: encodeFirestoreFields(data),
    }),
  });

  if (!response.ok) {
    throw new Error(`Falha ao gravar ${collectionPath}/${docId} pelo servidor (${response.status}).`);
  }
}

export async function getFirestoreDocAsServer<T = Record<string, unknown>>(
  collectionPath: string,
  docId: string
): Promise<T | null> {
  const token = await getServiceAccountAccessToken();
  const url = buildDocumentUrl(collectionPath, docId);
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Falha ao ler ${collectionPath}/${docId} pelo servidor (${response.status}).`);
  }

  const docJson = (await response.json()) as FirestoreRestDoc;
  return decodeFirestoreDoc<T>(docJson);
}

export async function deleteFirestoreDocAsServer(
  collectionPath: string,
  docId: string
): Promise<void> {
  const token = await getServiceAccountAccessToken();
  const url = buildDocumentUrl(collectionPath, docId);
  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok && response.status !== 404) {
    throw new Error(`Falha ao remover ${collectionPath}/${docId} pelo servidor (${response.status}).`);
  }
}

/**
 * Checks whether a user's `user_roles/{uid}` document grants blocked/suspended status.
 * Uses server service account when configured, otherwise caller's own ID Token (owner read allowed).
 */
export async function readUserRoleGroupsOnServer(
  uid: string,
  authorizationHeader: string | undefined
): Promise<string[]> {
  try {
    const roleDoc = isServerAdminFirestoreConfigured()
      ? await getFirestoreDocAsServer<{ groups?: unknown }>('user_roles', uid)
      : await fetchFirestoreDocAsUser<{ groups?: unknown }>('user_roles', uid, authorizationHeader);
    if (!roleDoc || !Array.isArray(roleDoc.groups)) return [];
    return roleDoc.groups.filter((g): g is string => typeof g === 'string');
  } catch {
    return [];
  }
}
