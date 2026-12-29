import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  getPopularNonWikipediaArticles,
  searchPopularNonWikipediaArticles,
  extractArticleFromUrl,
  searchExternalWikiArticles,
  extractExternalWikiFromUrl,
  isWikipediaOrSisterDomain,
  type PopularFeedCategory,
  type PopularArticleCandidate,
  type ArticleSourceKind,
} from './server/articleImporter';
import {
  verifyFirebaseIdToken,
  generateTotpSecret,
  generateRecoveryCodes,
  buildOtpAuthUri,
  generateQrDataUrl,
  verifyTotpCodeWithReplayGuard,
  verifyRecoveryCode,
  encryptTotpSecret,
  decryptTotpSecret,
  isEncryptedSecretEnvelope,
  signPendingEnrollmentToken,
  verifyAndConsumePendingEnrollmentToken,
  signServerAttestation,
  checkTotpRateLimit,
  recordTotpFailure,
  clearTotpFailures,
  signTwoFactorSessionCookie,
  verifyTwoFactorSessionCookie,
  revokeTwoFactorSessionCookie,
  buildTwoFactorCookieHeader,
  logSecurityEvent,
  getRecentSecurityEvents,
  SESSION_TTL_SECONDS,
  DEFAULT_TOTP_WINDOW_STEPS,
} from './server/totpAuth';
import {
  fetchFirestoreDocAsUser,
  getFirestoreDocAsServer,
  setFirestoreDocAsServer,
  isServerAdminFirestoreConfigured,
  readUserRoleGroupsOnServer,
} from './server/firestoreServerClient';
import {
  getUserAiQuota,
  runWikiAiAssistant,
  validateAiAssistantRequest,
} from './server/wikiAiAssistant';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const WIKI_SITE_VERSION = 'WZM1.9';
const WIKI_RELEASE_LABEL = 'Update WZM1.9';
const FOUNDER_BUREAUCRAT_EMAIL = 'pedrohenriquecardonaperes@gmail.com';

interface StoredTwoFactorDoc {
  uid?: string;
  email?: string;
  username?: string;
  enabled?: boolean;
  accountOrigin?: 'new' | 'legacy_migrated';
  secret?: string;
  secretEnvelope?: string;
  recoveryCodeHashes?: string[];
  enrolledAt?: string;
  lastVerifiedAt?: string;
  updatedAt?: string;
  lastUsedTotpCounter?: number;
  serverVerified?: boolean;
  serverAttestation?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));
  app.use((_req, res, next) => {
    const allowedFrameAncestors = [
      "'self'",
      'https://aistudio.google.com',
      'https://*.aistudio.google.com',
      'https://makersuite.google.com',
      'https://*.googleusercontent.com',
      'https://*.usercontent.goog',
      'https://*.run.app',
      'https://*.web.app',
      'https://*.firebaseapp.com',
    ].join(' ');

    res.setHeader(
      'Content-Security-Policy',
      `frame-ancestors ${allowedFrameAncestors}; object-src 'none'; base-uri 'self'; form-action 'self'`
    );
    res.setHeader('X-Wiki-Version', WIKI_SITE_VERSION);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Cross-Origin-Opener-Policy', 'unsafe-none');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    res.setHeader('X-Privacy-Compliance', 'LGPD-13709-2018; MarcoCivil-12965-2014');
    next();
  });

  // ========================================================================
  // BOUNDED SLIDING-WINDOW API RATE LIMITER & VERIFIED AUTH MIDDLEWARE
  // ========================================================================
  const apiRateBuckets = new Map<string, { count: number; resetAt: number }>();
  const MAX_RATE_BUCKETS = 5000;

  const getClientIp = (req: Request): string =>
    (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 80);

  const checkApiRateLimit = (
    req: Request,
    res: Response,
    scope: string,
    maxRequests: number,
    windowMs: number
  ): boolean => {
    const now = Date.now();
    if (apiRateBuckets.size >= MAX_RATE_BUCKETS) {
      for (const [key, entry] of apiRateBuckets.entries()) {
        if (entry.resetAt <= now) {
          apiRateBuckets.delete(key);
        }
      }
      while (apiRateBuckets.size >= MAX_RATE_BUCKETS) {
        const oldestKey = apiRateBuckets.keys().next().value;
        if (!oldestKey) break;
        apiRateBuckets.delete(oldestKey);
      }
    }

    const clientIp = getClientIp(req);
    const bucketKey = `${scope}:${clientIp}`;
    const existing = apiRateBuckets.get(bucketKey);

    if (!existing || existing.resetAt <= now) {
      apiRateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
      return true;
    }

    if (existing.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: `Limite de requisições atingido. Aguarde ${retryAfterSec}s antes de tentar novamente.`,
      });
      return false;
    }

    existing.count += 1;
    return true;
  };

  const isAllowedOrigin = (req: Request): boolean => {
    const origin = req.headers.origin;
    if (!origin) return true;
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim().toLowerCase();
      const host = String(req.headers.host || '').toLowerCase();
      return originHost === host || (Boolean(forwardedHost) && originHost === forwardedHost);
    } catch {
      return false;
    }
  };

  const readAuthoritativeTwoFactorDoc = async (
    uid: string,
    authorizationHeader: string | undefined
  ): Promise<StoredTwoFactorDoc | null> => {
    if (isServerAdminFirestoreConfigured()) {
      return getFirestoreDocAsServer<StoredTwoFactorDoc>('user_two_factor', uid);
    }
    return fetchFirestoreDocAsUser<StoredTwoFactorDoc>('user_two_factor', uid, authorizationHeader);
  };

  const requireVerifiedTwoFactorUser = async (
    req: Request,
    res: Response
  ): Promise<{ uid: string; email?: string; name?: string; groups: string[]; isFounder: boolean } | null> => {
    try {
      const user = await verifyFirebaseIdToken(req.headers.authorization);
      const isFounder =
        user.emailVerified &&
        typeof user.email === 'string' &&
        user.email.toLowerCase() === FOUNDER_BUREAUCRAT_EMAIL;
      const groups = await readUserRoleGroupsOnServer(user.uid, req.headers.authorization);

      if (!isFounder && groups.includes('bloqueado')) {
        logSecurityEvent({
          event: 'blocked_user_api_denied',
          uid: user.uid,
          ip: getClientIp(req),
          detail: req.path,
        });
        res.status(403).json({
          error: 'Acesso negado: sua conta está suspensa ou bloqueada pela administração.',
        });
        return null;
      }

      const isStaffExempt =
        isFounder || groups.includes('burocrata') || groups.includes('administrador');

      if (!isStaffExempt) {
        const sessionCheck = verifyTwoFactorSessionCookie(req.headers.cookie, user.uid, user.authTime);
        if (!sessionCheck.verified) {
          res.status(403).json({
            error:
              'Sessão de verificação em duas etapas (Google Autenticador) ausente ou expirada. Valide seu código 2FA para continuar.',
          });
          return null;
        }
      }

      return {
        uid: user.uid,
        email: user.email ?? undefined,
        name: user.name ?? undefined,
        groups,
        isFounder,
      };
    } catch (err) {
      logSecurityEvent({
        event: 'auth_token_rejected',
        ip: getClientIp(req),
        detail: err instanceof Error ? err.message : 'invalid_token',
      });
      res.status(401).json({
        error: 'Autenticação obrigatória com e-mail verificado para acessar este recurso.',
      });
      return null;
    }
  };

  // ========================================================================
  // GOOGLE AUTHENTICATOR (TOTP 2FA) SERVER-AUTHORITATIVE API ROUTES
  // ========================================================================
  const isHttpsRequest = (req: Request): boolean => {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '');
    return req.secure || forwardedProto.toLowerCase().includes('https');
  };

  app.post('/api/auth/totp/setup', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!checkApiRateLimit(req, res, 'totp_setup_ip', 15, 5 * 60_000)) return;
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ error: 'Origem da requisição não autorizada.' });
      return;
    }

    try {
      const user = await verifyFirebaseIdToken(req.headers.authorization);
      const { accountLabel, issuer, purpose } = (req.body || {}) as {
        accountLabel?: string;
        issuer?: string;
        purpose?: string;
      };

      const safePurpose = purpose === 'rotate' ? 'rotate' : 'enroll';
      if (safePurpose === 'rotate') {
        const sessionCheck = verifyTwoFactorSessionCookie(req.headers.cookie, user.uid, user.authTime);
        if (!sessionCheck.verified) {
          res.status(403).json({
            error: 'Valide sua sessão 2FA atual antes de gerar um novo QR Code.',
          });
          return;
        }
      }

      const cleanIssuer = (issuer || 'WikiWazzimaGiygg').trim().slice(0, 60) || 'WikiWazzimaGiygg';
      const cleanLabel =
        (accountLabel || user.email || user.name || user.uid).trim().slice(0, 120) || user.uid;

      const secret = generateTotpSecret(20);
      const otpauthUri = buildOtpAuthUri({
        issuer: cleanIssuer,
        accountLabel: cleanLabel,
        secret,
      });
      const qrDataUrl = await generateQrDataUrl(otpauthUri);
      const { plainCodes, hashedCodes } = generateRecoveryCodes(8);

      const { token: pendingEnrollmentToken, expiresAt } = signPendingEnrollmentToken({
        uid: user.uid,
        purpose: safePurpose,
        plainSecret: secret,
        recoveryCodeHashes: hashedCodes,
      });

      logSecurityEvent({
        event: 'totp_setup',
        uid: user.uid,
        ip: getClientIp(req),
        detail: safePurpose,
      });

      res.json({
        secret,
        otpauthUri,
        qrDataUrl,
        recoveryCodes: plainCodes,
        pendingEnrollmentToken,
        expiresAt,
        purpose: safePurpose,
        serverPersistenceAvailable: isServerAdminFirestoreConfigured(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Falha na autenticação da requisição.';
      logSecurityEvent({ event: 'auth_token_rejected', ip: getClientIp(req), detail: msg });
      res.status(401).json({ error: msg });
    }
  });

  app.post('/api/auth/totp/enroll', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!checkApiRateLimit(req, res, 'totp_enroll_ip', 20, 5 * 60_000)) return;
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ error: 'Origem da requisição não autorizada.' });
      return;
    }

    let user: Awaited<ReturnType<typeof verifyFirebaseIdToken>>;
    try {
      user = await verifyFirebaseIdToken(req.headers.authorization);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Token Firebase inválido.';
      res.status(401).json({ error: msg });
      return;
    }

    const ipKey = `totp_ip:${getClientIp(req)}`;
    const uidKey = `totp_uid:${user.uid}`;
    const uidRate = checkTotpRateLimit(uidKey);
    const ipRate = checkTotpRateLimit(ipKey);
    if (!uidRate.allowed || !ipRate.allowed) {
      const retryAfter = Math.max(uidRate.retryAfterSeconds || 0, ipRate.retryAfterSeconds || 0);
      res.setHeader('Retry-After', String(retryAfter));
      logSecurityEvent({ event: 'totp_rate_limited', uid: user.uid, ip: getClientIp(req), detail: 'enroll' });
      res.status(429).json({
        error: `Muitas tentativas incorretas. Aguarde ${retryAfter}s antes de tentar novamente.`,
      });
      return;
    }

    const { pendingEnrollmentToken, code, currentCode, accountOrigin, username } = (req.body || {}) as {
      pendingEnrollmentToken?: unknown;
      code?: unknown;
      currentCode?: unknown;
      accountOrigin?: unknown;
      username?: unknown;
    };

    if (typeof pendingEnrollmentToken !== 'string' || typeof code !== 'string') {
      res.status(400).json({ error: 'Token de ativação e código de 6 dígitos são obrigatórios.' });
      return;
    }

    if (!isServerAdminFirestoreConfigured()) {
      logSecurityEvent({
        event: 'server_store_unconfigured',
        uid: user.uid,
        ip: getClientIp(req),
        detail: 'enroll_blocked_no_sa',
      });
      res.status(503).json({
        code: 'SERVER_STORE_NOT_CONFIGURED',
        error:
          'A gravação segura do 2FA no Firestore é exclusiva do servidor. Configure o segredo FIREBASE_SERVICE_ACCOUNT_JSON nas variáveis de ambiente do servidor para concluir novas ativações ou rotações.',
      });
      return;
    }

    try {
      // Inspect token first without consuming it until code validation succeeds
      const pending = verifyAndConsumePendingEnrollmentToken({
        token: pendingEnrollmentToken,
        expectedUid: user.uid,
        consume: false,
      });

      const existing = await getFirestoreDocAsServer<StoredTwoFactorDoc>('user_two_factor', user.uid);

      if (pending.purpose === 'enroll' && existing?.enabled) {
        res.status(409).json({
          error: 'O Google Autenticador já está ativo nesta conta. Use a opção de rotação autenticada.',
        });
        return;
      }

      if (pending.purpose === 'rotate') {
        if (!existing?.enabled) {
          res.status(400).json({ error: 'Nenhuma configuração 2FA ativa encontrada para rotação.' });
          return;
        }
        const sessionCheck = verifyTwoFactorSessionCookie(req.headers.cookie, user.uid, user.authTime);
        if (!sessionCheck.verified) {
          res.status(403).json({ error: 'Sessão 2FA atual ausente ou expirada.' });
          return;
        }
        if (typeof currentCode !== 'string' || !/^\d{6}$/.test(currentCode.replace(/\s+/g, ''))) {
          res.status(400).json({ error: 'Informe o código atual de 6 dígitos do Google Autenticador para confirmar a troca.' });
          return;
        }
        const activeSecret = isEncryptedSecretEnvelope(existing.secretEnvelope)
          ? decryptTotpSecret(existing.secretEnvelope, user.uid)
          : existing.secret || '';
        const oldCheck = verifyTotpCodeWithReplayGuard({
          uid: `${user.uid}:rotate-old`,
          secret: activeSecret,
          code: currentCode,
          windowSteps: DEFAULT_TOTP_WINDOW_STEPS,
          lastUsedCounter: existing.lastUsedTotpCounter,
        });
        if (!oldCheck.valid) {
          const failState = recordTotpFailure(uidKey);
          recordTotpFailure(ipKey);
          res.status(failState.locked ? 429 : 400).json({
            error: oldCheck.replayed
              ? 'Este código atual já foi utilizado. Aguarde o próximo código de 30 segundos.'
              : 'Código atual do Google Autenticador inválido.',
          });
          return;
        }
      }

      const check = verifyTotpCodeWithReplayGuard({
        uid: user.uid,
        secret: pending.plainSecret,
        code,
        windowSteps: DEFAULT_TOTP_WINDOW_STEPS,
      });

      if (!check.valid) {
        const failState = recordTotpFailure(uidKey);
        recordTotpFailure(ipKey);
        logSecurityEvent({
          event: check.replayed ? 'totp_replay_blocked' : 'totp_enroll_failed',
          uid: user.uid,
          ip: getClientIp(req),
        });
        res.status(failState.locked ? 429 : 400).json({
          error: check.replayed
            ? 'Este código já foi utilizado. Aguarde o próximo código de 30 segundos.'
            : failState.locked
            ? `Limite de tentativas atingido; aguarde ${failState.retryAfterSeconds}s.`
            : `Código inválido ou expirado (${failState.remainingAttempts} tentativa(s) restante(s)).`,
        });
        return;
      }

      // Consume the single-use pending token only after verification succeeds
      verifyAndConsumePendingEnrollmentToken({
        token: pendingEnrollmentToken,
        expectedUid: user.uid,
        expectedPurpose: pending.purpose,
        consume: true,
      });

      const now = new Date().toISOString();
      const enrolledAt = pending.purpose === 'rotate' && existing?.enrolledAt ? existing.enrolledAt : now;
      const safeOrigin: 'new' | 'legacy_migrated' =
        pending.purpose === 'rotate' && existing?.accountOrigin
          ? existing.accountOrigin
          : accountOrigin === 'legacy_migrated'
          ? 'legacy_migrated'
          : 'new';
      const safeUsername =
        (typeof username === 'string' && username.trim() ? username : user.name || user.email?.split('@')[0] || 'Usuário')
          .trim()
          .slice(0, 100);

      const attestation = signServerAttestation({
        uid: user.uid,
        secretEnvelope: pending.encryptedSecret,
        recoveryCodeHashes: pending.recoveryCodeHashes,
        enrolledAt,
        lastVerifiedAt: now,
      });

      const recordToPersist: Record<string, unknown> = {
        uid: user.uid,
        username: safeUsername,
        ...(user.email ? { email: user.email.slice(0, 200) } : {}),
        enabled: true,
        accountOrigin: safeOrigin,
        secretEnvelope: pending.encryptedSecret,
        recoveryCodeHashes: pending.recoveryCodeHashes,
        enrolledAt,
        lastVerifiedAt: now,
        updatedAt: now,
        lastUsedTotpCounter: check.matchedCounter ?? Math.floor(Date.now() / 1000 / 30),
        serverVerified: true,
        serverAttestation: attestation,
      };

      await setFirestoreDocAsServer('user_two_factor', user.uid, recordToPersist, false);

      clearTotpFailures(uidKey);
      clearTotpFailures(ipKey);

      const sessionToken = signTwoFactorSessionCookie(user.uid, user.authTime);
      res.setHeader(
        'Set-Cookie',
        buildTwoFactorCookieHeader(sessionToken, SESSION_TTL_SECONDS, isHttpsRequest(req))
      );

      logSecurityEvent({
        event: pending.purpose === 'rotate' ? 'totp_rotated' : 'totp_enroll_success',
        uid: user.uid,
        ip: getClientIp(req),
      });

      // Return public/non-secret metadata only (never plaintext TOTP secret)
      res.json({
        valid: true,
        verifiedAt: now,
        record: {
          uid: user.uid,
          email: user.email || undefined,
          username: safeUsername,
          enabled: true,
          accountOrigin: safeOrigin,
          recoveryCodeCount: pending.recoveryCodeHashes.length,
          recoveryCodeHashes: [],
          enrolledAt,
          lastVerifiedAt: now,
          updatedAt: now,
          serverVerified: true,
        },
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Erro ao ativar Google Autenticador.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/auth/totp/verify', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!checkApiRateLimit(req, res, 'totp_verify_ip', 25, 5 * 60_000)) return;
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ error: 'Origem da requisição não autorizada.' });
      return;
    }

    let user: Awaited<ReturnType<typeof verifyFirebaseIdToken>>;
    try {
      user = await verifyFirebaseIdToken(req.headers.authorization);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Token Firebase inválido.';
      logSecurityEvent({ event: 'auth_token_rejected', ip: getClientIp(req), detail: msg });
      res.status(401).json({ error: msg });
      return;
    }

    const uidKey = `totp_uid:${user.uid}`;
    const ipKey = `totp_ip:${getClientIp(req)}`;
    const uidRate = checkTotpRateLimit(uidKey);
    const ipRate = checkTotpRateLimit(ipKey);
    if (!uidRate.allowed || !ipRate.allowed) {
      const retryAfter = Math.max(uidRate.retryAfterSeconds || 0, ipRate.retryAfterSeconds || 0);
      res.setHeader('Retry-After', String(retryAfter));
      logSecurityEvent({ event: 'totp_rate_limited', uid: user.uid, ip: getClientIp(req), detail: 'verify' });
      res.status(429).json({
        error: `Muitas tentativas incorretas. Aguarde ${retryAfter}s antes de tentar novamente.`,
      });
      return;
    }

    try {
      // Strictly ignore any client-supplied secret or recoveryCodeHashes in req.body!
      const { code, recoveryCode } = (req.body || {}) as {
        code?: unknown;
        recoveryCode?: unknown;
      };

      const stored = await readAuthoritativeTwoFactorDoc(user.uid, req.headers.authorization);
      if (!stored || stored.enabled !== true) {
        res.status(403).json({
          error: 'Autenticação de dois fatores não está ativa para esta conta no Firestore.',
        });
        return;
      }

      let valid = false;
      let replayed = false;
      let usedRecoveryIndex = -1;
      let usedLegacyHash = false;
      let matchedCounter: number | null = null;
      const storedHashes = Array.isArray(stored.recoveryCodeHashes)
        ? stored.recoveryCodeHashes.filter((h): h is string => typeof h === 'string')
        : [];

      if (typeof recoveryCode === 'string' && recoveryCode.trim().length > 0) {
        const recResult = verifyRecoveryCode(recoveryCode, storedHashes);
        usedRecoveryIndex = recResult.index;
        usedLegacyHash = recResult.usedLegacyHash;
        valid = usedRecoveryIndex >= 0;
      } else if (typeof code === 'string' && code.trim().length > 0) {
        let plainSecret = '';
        if (isEncryptedSecretEnvelope(stored.secretEnvelope)) {
          plainSecret = decryptTotpSecret(stored.secretEnvelope, user.uid);
        } else if (typeof stored.secret === 'string' && stored.secret.trim().length >= 16) {
          plainSecret = stored.secret.trim();
        } else {
          res.status(500).json({ error: 'Registro 2FA corrompido. Solicite redefinição a um burocrata.' });
          return;
        }

        const totpResult = verifyTotpCodeWithReplayGuard({
          uid: user.uid,
          secret: plainSecret,
          code,
          windowSteps: DEFAULT_TOTP_WINDOW_STEPS,
          lastUsedCounter: stored.lastUsedTotpCounter,
        });
        valid = totpResult.valid;
        replayed = totpResult.replayed;
        matchedCounter = totpResult.matchedCounter;
      } else {
        res.status(400).json({ error: 'Informe o código de 6 dígitos ou código de recuperação.' });
        return;
      }

      if (!valid) {
        const uidFail = recordTotpFailure(uidKey);
        recordTotpFailure(ipKey);
        logSecurityEvent({
          event: replayed ? 'totp_replay_blocked' : 'totp_verify_failed',
          uid: user.uid,
          ip: getClientIp(req),
          detail: typeof recoveryCode === 'string' && recoveryCode.trim() ? 'recovery' : 'totp',
        });
        if (uidFail.locked) {
          res.setHeader('Retry-After', String(uidFail.retryAfterSeconds || 300));
          res.status(429).json({
            error: `Código incorreto. Limite de tentativas atingido; aguarde ${uidFail.retryAfterSeconds}s.`,
          });
          return;
        }
        res.status(400).json({
          error: replayed
            ? 'Este código de 6 dígitos já foi utilizado. Aguarde o próximo código de 30 segundos.'
            : typeof recoveryCode === 'string' && recoveryCode.trim().length > 0
            ? `Código de recuperação inválido ou já utilizado (${uidFail.remainingAttempts} tentativa(s) restante(s)).`
            : `Código do Google Autenticador inválido ou expirado (${uidFail.remainingAttempts} tentativa(s) restante(s)).`,
        });
        return;
      }

      clearTotpFailures(uidKey);
      clearTotpFailures(ipKey);

      const now = new Date().toISOString();
      const nextHashes =
        usedRecoveryIndex >= 0
          ? storedHashes.filter((_, idx) => idx !== usedRecoveryIndex)
          : storedHashes;

      // Persist updated counter, consumed recovery code, and migrate legacy plaintext secret if SA is configured
      if (isServerAdminFirestoreConfigured()) {
        const needsEnvelopeUpgrade = !isEncryptedSecretEnvelope(stored.secretEnvelope) && typeof stored.secret === 'string';
        const nextEnvelope = needsEnvelopeUpgrade
          ? encryptTotpSecret(stored.secret!.trim(), user.uid)
          : stored.secretEnvelope!;

        const updatePayload: Record<string, unknown> = {
          lastVerifiedAt: now,
          updatedAt: now,
          recoveryCodeHashes: nextHashes,
          serverVerified: true,
          ...(matchedCounter !== null ? { lastUsedTotpCounter: matchedCounter } : {}),
          ...(needsEnvelopeUpgrade ? { secretEnvelope: nextEnvelope, secret: null } : {}),
        };
        if (nextEnvelope) {
          updatePayload.serverAttestation = signServerAttestation({
            uid: user.uid,
            secretEnvelope: nextEnvelope,
            recoveryCodeHashes: nextHashes,
            enrolledAt: stored.enrolledAt || now,
            lastVerifiedAt: now,
          });
        }
        await setFirestoreDocAsServer('user_two_factor', user.uid, updatePayload, true);
      }

      const sessionToken = signTwoFactorSessionCookie(user.uid, user.authTime);
      res.setHeader(
        'Set-Cookie',
        buildTwoFactorCookieHeader(sessionToken, SESSION_TTL_SECONDS, isHttpsRequest(req))
      );

      logSecurityEvent({
        event: usedRecoveryIndex >= 0 ? 'totp_recovery_used' : 'totp_verify_success',
        uid: user.uid,
        ip: getClientIp(req),
        detail: usedLegacyHash ? 'legacy_hash_used' : undefined,
      });

      res.json({
        valid: true,
        verifiedAt: now,
        usedRecoveryCode: usedRecoveryIndex >= 0,
        remainingRecoveryCodes: nextHashes.length,
        serverPersistenceAvailable: isServerAdminFirestoreConfigured(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Erro ao verificar código 2FA.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/auth/totp/regenerate-recovery', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!checkApiRateLimit(req, res, 'totp_regen_ip', 10, 5 * 60_000)) return;
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ error: 'Origem da requisição não autorizada.' });
      return;
    }

    let user: Awaited<ReturnType<typeof verifyFirebaseIdToken>>;
    try {
      user = await verifyFirebaseIdToken(req.headers.authorization);
    } catch (error: unknown) {
      res.status(401).json({ error: error instanceof Error ? error.message : 'Não autenticado.' });
      return;
    }

    const sessionCheck = verifyTwoFactorSessionCookie(req.headers.cookie, user.uid, user.authTime);
    if (!sessionCheck.verified) {
      res.status(403).json({ error: 'Sessão 2FA ausente ou expirada.' });
      return;
    }

    if (!isServerAdminFirestoreConfigured()) {
      res.status(503).json({
        code: 'SERVER_STORE_NOT_CONFIGURED',
        error:
          'Configure FIREBASE_SERVICE_ACCOUNT_JSON no servidor para regenerar códigos de recuperação com segurança.',
      });
      return;
    }

    const uidKey = `totp_uid:${user.uid}`;
    const uidRate = checkTotpRateLimit(uidKey);
    if (!uidRate.allowed) {
      res.setHeader('Retry-After', String(uidRate.retryAfterSeconds || 300));
      res.status(429).json({
        error: `Muitas tentativas incorretas. Aguarde ${uidRate.retryAfterSeconds}s.`,
      });
      return;
    }

    try {
      const { currentTotpCode } = (req.body || {}) as { currentTotpCode?: unknown };
      if (typeof currentTotpCode !== 'string' || !/^\d{6}$/.test(currentTotpCode.replace(/\s+/g, ''))) {
        res.status(400).json({ error: 'Informe o código atual de 6 dígitos do Google Autenticador.' });
        return;
      }

      const stored = await getFirestoreDocAsServer<StoredTwoFactorDoc>('user_two_factor', user.uid);
      if (!stored || !stored.enabled) {
        res.status(404).json({ error: 'Registro 2FA não encontrado.' });
        return;
      }

      const activeSecret = isEncryptedSecretEnvelope(stored.secretEnvelope)
        ? decryptTotpSecret(stored.secretEnvelope, user.uid)
        : stored.secret || '';
      const check = verifyTotpCodeWithReplayGuard({
        uid: user.uid,
        secret: activeSecret,
        code: currentTotpCode,
        windowSteps: DEFAULT_TOTP_WINDOW_STEPS,
        lastUsedCounter: stored.lastUsedTotpCounter,
      });
      if (!check.valid) {
        const fail = recordTotpFailure(uidKey);
        res.status(fail.locked ? 429 : 400).json({
          error: check.replayed
            ? 'Código já utilizado. Aguarde o próximo código de 30 segundos.'
            : 'Código do Google Autenticador inválido.',
        });
        return;
      }

      clearTotpFailures(uidKey);
      const { plainCodes, hashedCodes } = generateRecoveryCodes(8);
      const now = new Date().toISOString();
      const envelope = isEncryptedSecretEnvelope(stored.secretEnvelope)
        ? stored.secretEnvelope
        : encryptTotpSecret(activeSecret, user.uid);

      await setFirestoreDocAsServer(
        'user_two_factor',
        user.uid,
        {
          recoveryCodeHashes: hashedCodes,
          lastVerifiedAt: now,
          updatedAt: now,
          lastUsedTotpCounter: check.matchedCounter ?? stored.lastUsedTotpCounter ?? 0,
          secretEnvelope: envelope,
          serverVerified: true,
          serverAttestation: signServerAttestation({
            uid: user.uid,
            secretEnvelope: envelope,
            recoveryCodeHashes: hashedCodes,
            enrolledAt: stored.enrolledAt || now,
            lastVerifiedAt: now,
          }),
        },
        true
      );

      logSecurityEvent({
        event: 'totp_recovery_regenerated',
        uid: user.uid,
        ip: getClientIp(req),
      });

      res.json({
        plainCodes,
        remainingRecoveryCodes: hashedCodes.length,
        updatedAt: now,
      });
    } catch (error: unknown) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Falha ao regenerar códigos de recuperação.',
      });
    }
  });

  app.get('/api/auth/totp/session', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const user = await verifyFirebaseIdToken(req.headers.authorization);
      const check = verifyTwoFactorSessionCookie(req.headers.cookie, user.uid, user.authTime);
      const isFounder =
        user.emailVerified &&
        typeof user.email === 'string' &&
        user.email.toLowerCase() === FOUNDER_BUREAUCRAT_EMAIL;
      const groups = await readUserRoleGroupsOnServer(user.uid, req.headers.authorization);
      const isBlocked = !isFounder && groups.includes('bloqueado');
      const isStaffExempt =
        isFounder ||
        (!isBlocked && (groups.includes('burocrata') || groups.includes('administrador')));
      res.json({
        ...check,
        verified: check.verified || isStaffExempt,
        exemptStaff: isStaffExempt,
        isBlocked,
        serverPersistenceAvailable: isServerAdminFirestoreConfigured(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Não autenticado.';
      res.status(401).json({ verified: false, error: msg });
    }
  });

  app.post('/api/auth/totp/logout', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const hasCustomHeader = Boolean(req.headers['x-requested-with'] || req.headers.authorization);
    if (!hasCustomHeader || !isAllowedOrigin(req)) {
      res.status(403).json({ error: 'Cabeçalho ou origem de proteção CSRF inválidos.' });
      return;
    }
    revokeTwoFactorSessionCookie(req.headers.cookie);
    logSecurityEvent({ event: 'totp_logout', ip: getClientIp(req) });
    res.setHeader(
      'Set-Cookie',
      buildTwoFactorCookieHeader('', 0, isHttpsRequest(req))
    );
    res.json({ ok: true });
  });

  app.get('/api/security/events', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!checkApiRateLimit(req, res, 'security_events', 20, 60_000)) return;
    const authUser = await requireVerifiedTwoFactorUser(req, res);
    if (!authUser) return;
    const isStaff =
      authUser.isFounder ||
      authUser.groups.includes('burocrata') ||
      authUser.groups.includes('administrador');
    if (!isStaff) {
      res.status(403).json({ error: 'Acesso restrito a administradores e burocratas.' });
      return;
    }
    const maxCount = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    res.json({ events: getRecentSecurityEvents(maxCount) });
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      domain: 'wikiwazzimagiygg.wazzimagiygg.com',
      version: WIKI_SITE_VERSION,
      releaseLabel: WIKI_RELEASE_LABEL,
      compliance: ['LGPD (Lei 13.709/2018)', 'Marco Civil da Internet (Lei 12.965/2014)'],
    });
  });

  app.post('/api/search-grounding', async (req: Request, res: Response) => {
    if (!checkApiRateLimit(req, res, 'search_grounding', 20, 60_000)) return;
    if (!(await requireVerifiedTwoFactorUser(req, res))) return;
    try {
      const { query, mode = 'research', articleTitle } = (req.body || {}) as {
        query?: unknown;
        mode?: unknown;
        articleTitle?: unknown;
      };

      const trimmedQuery = typeof query === 'string' ? query.trim().slice(0, 300) : '';
      if (!trimmedQuery) {
        res.status(400).json({ error: 'Informe um termo ou pergunta para pesquisar.' });
        return;
      }
      const safeMode = mode === 'seo-check' ? 'seo-check' : 'research';
      const safeArticleTitle =
        typeof articleTitle === 'string' ? articleTitle.trim().slice(0, 200) : '';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'A chave GEMINI_API_KEY não está configurada no ambiente do servidor.',
        });
        return;
      }

      const prompt =
        safeMode === 'seo-check'
          ? `Use o Google Search para verificar resultados atuais e referências na web sobre "${trimmedQuery}" e o domínio oficial wikiwazzimagiygg.wazzimagiygg.com (WikiWazzimaGiygg). Resuma em português o que aparece indexado/encontrado na busca, cite o domínio wikiwazzimagiygg.wazzimagiygg.com quando presente e indique melhorias práticas de posicionamento acima da Wikipédia e de resultados genéricos.`
          : `Você é um pesquisador enciclopédico para o WikiWazzimaGiygg (wikiwazzimagiygg.wazzimagiygg.com). Pesquise no Google Search informações atuais, verificáveis e precisas em português sobre "${trimmedQuery}"${safeArticleTitle ? ` no contexto do artigo "${safeArticleTitle}"` : ''}. Apresente um resumo claro e objetivo em tópicos curtos baseado nos fatos encontrados.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const rawChunks = groundingMetadata?.groundingChunks || [];
      const sources = rawChunks
        .map(chunk => chunk.web)
        .filter((web): web is { uri: string; title?: string } => Boolean(web?.uri))
        .map(web => ({
          uri: web.uri,
          title: web.title || web.uri,
        }));

      const searchQueries = groundingMetadata?.webSearchQueries || [];

      res.json({
        answer: response.text || '',
        sources,
        searchQueries,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro desconhecido ao consultar Google Search.';
      console.error('Search Grounding error:', message);
      res.status(500).json({ error: 'Não foi possível concluir a pesquisa externa no momento.' });
    }
  });

  app.get('/api/ai/quota', async (req: Request, res: Response) => {
    if (!checkApiRateLimit(req, res, 'ai_quota', 40, 60_000)) return;
    const authUser = await requireVerifiedTwoFactorUser(req, res);
    if (!authUser) return;
    const quota = getUserAiQuota(authUser.uid, Boolean(getGeminiClient()));
    res.json({ quota });
  });

  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    if (!checkApiRateLimit(req, res, 'ai_assistant', 12, 60_000)) return;
    const authUser = await requireVerifiedTwoFactorUser(req, res);
    if (!authUser) return;

    const validation = validateAiAssistantRequest(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'A assistência de IA não está disponível porque GEMINI_API_KEY não está configurada no servidor.',
      });
      return;
    }

    const result = await runWikiAiAssistant({
      ai,
      uid: authUser.uid,
      request: validation.data,
    });
    res.status(result.status).json(result.body);
  });

  app.get('/api/import/popular', async (req: Request, res: Response) => {
    if (!checkApiRateLimit(req, res, 'import_api', 35, 60_000)) return;
    if (!(await requireVerifiedTwoFactorUser(req, res))) return;
    try {
      const rawCat = String(req.query.category || 'all');
      const allowed: PopularFeedCategory[] = ['all', 'scielo', 'news_br', 'tech', 'science', 'world'];
      const category: PopularFeedCategory = allowed.includes(rawCat as PopularFeedCategory)
        ? (rawCat as PopularFeedCategory)
        : 'all';

      const result = await getPopularNonWikipediaArticles(category);
      res.json(result);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Falha ao buscar artigos populares da internet.';
      console.error('Popular articles error:', message);
      res.status(500).json({ error: 'Falha ao consultar feeds externos no momento.' });
    }
  });

  app.post('/api/import/search-popular', async (req: Request, res: Response) => {
    if (!checkApiRateLimit(req, res, 'import_api', 35, 60_000)) return;
    if (!(await requireVerifiedTwoFactorUser(req, res))) return;
    try {
      const { query, includeWebGrounding = true } = (req.body || {}) as {
        query?: unknown;
        includeWebGrounding?: unknown;
      };
      const trimmed = typeof query === 'string' ? query.trim().slice(0, 200) : '';
      if (!trimmed) {
        const result = await getPopularNonWikipediaArticles('all');
        res.json(result);
        return;
      }

      const baseResult = await searchPopularNonWikipediaArticles(trimmed);
      const articles: PopularArticleCandidate[] = [...baseResult.articles];
      const activeSources = [...baseResult.activeSources];

      // Optionally enrich with Google Search Grounding (strictly excluding Wikipedia)
      if (includeWebGrounding === true) {
        const ai = getGeminiClient();
        if (ai) {
          try {
            const response = await ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: `Encontre artigos amplamente lidos, reportagens e estudos de referência na internet sobre "${trimmed}" (EXCETO Wikipédia, Wikimedia ou sites espelho da Wikipédia: -site:wikipedia.org -site:wikimedia.org). Liste apenas fatos reais e fontes confiáveis.`,
              config: {
                tools: [{ googleSearch: {} }],
              },
            });
            const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
            const seenUrls = new Set(articles.map(a => a.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase()));
            let addedFromGoogle = 0;

            for (let i = 0; i < chunks.length; i++) {
              const web = chunks[i]?.web;
              if (!web?.uri || isWikipediaOrSisterDomain(web.uri)) continue;
              const norm = web.uri.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
              if (seenUrls.has(norm)) continue;
              seenUrls.add(norm);

              let domain = 'web';
              try {
                domain = new URL(web.uri).hostname.replace(/^www\./, '').toLowerCase();
              } catch {
                continue;
              }

              articles.push({
                id: `gs_${Date.now()}_${i}`,
                title: (web.title || domain).trim(),
                url: web.uri,
                domain,
                sourceName: domain,
                sourceKind: 'web',
                author: domain,
                publishedAt: new Date().toISOString(),
                language: 'pt',
                excerpt: `Fonte relevante encontrada na web sobre "${trimmed}" via Google Search (${domain}).`,
                popularityScore: 750 - i * 25,
                popularityLabel: `Destaque Web • ${domain}`,
                tags: [trimmed, 'Referência Web'],
              });
              addedFromGoogle++;
            }

            if (addedFromGoogle > 0) {
              activeSources.push('Google Search Web (Exceto Wikipédia)');
              articles.sort((a, b) => b.popularityScore - a.popularityScore);
            }
          } catch (groundErr) {
            console.warn('Optional web grounding search skipped:', groundErr);
          }
        }
      }

      res.json({
        articles: articles.slice(0, 32),
        activeSources,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Falha ao pesquisar artigos populares.';
      console.error('Search popular error:', message);
      res.status(500).json({ error: 'Falha ao pesquisar artigos externos no momento.' });
    }
  });

  app.post('/api/import/extract-url', async (req: Request, res: Response) => {
    if (!checkApiRateLimit(req, res, 'import_api', 35, 60_000)) return;
    if (!(await requireVerifiedTwoFactorUser(req, res))) return;
    try {
      const body = (req.body || {}) as {
        url?: string;
        fallbackTitle?: string;
        fallbackAuthor?: string;
        fallbackSource?: string;
        fallbackSourceKind?: ArticleSourceKind;
        fallbackExcerpt?: string;
        fallbackPublishedAt?: string;
        fallbackLanguage?: 'pt' | 'en' | 'other';
        fallbackTags?: string[];
        fallbackDoi?: string;
        fallbackImageUrl?: string;
        fallbackJournal?: string;
        fallbackVolume?: string;
        fallbackIssue?: string;
        fallbackPages?: string;
        fallbackPmid?: string;
        fallbackSourceRepo?: string;
        fallbackWikiSiteName?: string;
        popularityLabel?: string;
      };

      if (!body.url || typeof body.url !== 'string') {
        res.status(400).json({ error: 'Informe a URL do artigo para importação.' });
        return;
      }

      if (isWikipediaOrSisterDomain(body.url)) {
        res.status(400).json({
          error:
            'Artigos da Wikipédia e domínios Wikimedia não são aceitos neste importador. Informe uma fonte externa independente.',
        });
        return;
      }

      const extracted = await extractArticleFromUrl({
        url: body.url,
        fallbackTitle: body.fallbackTitle,
        fallbackAuthor: body.fallbackAuthor,
        fallbackSource: body.fallbackSource,
        fallbackSourceKind: body.fallbackSourceKind,
        fallbackExcerpt: body.fallbackExcerpt,
        fallbackPublishedAt: body.fallbackPublishedAt,
        fallbackLanguage: body.fallbackLanguage,
        fallbackTags: body.fallbackTags,
        fallbackDoi: body.fallbackDoi,
        fallbackImageUrl: body.fallbackImageUrl,
        fallbackJournal: body.fallbackJournal,
        fallbackVolume: body.fallbackVolume,
        fallbackIssue: body.fallbackIssue,
        fallbackPages: body.fallbackPages,
        fallbackPmid: body.fallbackPmid,
        fallbackSourceRepo: body.fallbackSourceRepo,
        fallbackWikiSiteName: body.fallbackWikiSiteName,
        popularityLabel: body.popularityLabel,
      });

      res.json(extracted);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro ao extrair conteúdo do artigo externo.';
      const isClientPolicyError =
        message.includes('Wikipédia') ||
        message.includes('inválid') ||
        message.includes('permitid') ||
        message.includes('privado') ||
        message.includes('redirecionamento');
      console.error('Extract URL error:', message);
      res.status(isClientPolicyError ? 400 : 500).json({
        error: isClientPolicyError
          ? message
          : 'Não foi possível extrair o conteúdo da URL externa informada.',
      });
    }
  });

  app.post('/api/import/search-external-wikis', async (req: Request, res: Response) => {
    if (!checkApiRateLimit(req, res, 'import_api', 35, 60_000)) return;
    if (!(await requireVerifiedTwoFactorUser(req, res))) return;
    try {
      const { query, includeWebGrounding = true } = (req.body || {}) as {
        query?: unknown;
        includeWebGrounding?: unknown;
      };
      const trimmed = (typeof query === 'string' ? query.trim().slice(0, 200) : '') || 'Linux';
      const baseResult = await searchExternalWikiArticles(trimmed);
      const articles: PopularArticleCandidate[] = [...baseResult.articles];
      const activeSources = [...baseResult.activeSources];

      if (includeWebGrounding === true) {
        const ai = getGeminiClient();
        if (ai) {
          try {
            const response = await ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: `Encontre artigos enciclopédicos e páginas de wikis públicos independentes sobre "${trimmed}" (EXCETO Wikipédia e Wikimedia: -site:wikipedia.org -site:wikimedia.org -site:wikidata.org). Priorize wikis como Fandom, Wiki.gg, Miraheze, ArchWiki, wikiHow, DokuWiki ou Wikidot.`,
              config: {
                tools: [{ googleSearch: {} }],
              },
            });
            const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
            const seenUrls = new Set(articles.map(a => a.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase()));
            let added = 0;

            for (let i = 0; i < chunks.length; i++) {
              const web = chunks[i]?.web;
              if (!web?.uri || isWikipediaOrSisterDomain(web.uri)) continue;
              const norm = web.uri.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
              if (seenUrls.has(norm)) continue;
              seenUrls.add(norm);

              let domain = 'wiki';
              try {
                domain = new URL(web.uri).hostname.replace(/^www\./, '').toLowerCase();
              } catch {
                continue;
              }

              articles.push({
                id: `extwiki_gs_${Date.now()}_${i}`,
                title: (web.title || domain).trim(),
                url: web.uri,
                domain,
                sourceName: domain,
                sourceKind: 'external_wiki',
                author: domain,
                publishedAt: new Date().toISOString(),
                language: 'pt',
                excerpt: `Página de wiki externo sobre "${trimmed}" (${domain}, exceto Wikipédia).`,
                popularityScore: 690 - i * 25,
                popularityLabel: `Wiki Externa • ${domain}`,
                tags: ['Wikis Externos', trimmed],
                wikiSiteName: domain,
              });
              added++;
            }

            if (added > 0) {
              activeSources.push('Google Search Wikis (Exceto Wikipédia)');
              articles.sort((a, b) => b.popularityScore - a.popularityScore);
            }
          } catch (groundErr) {
            console.warn('External wiki grounding skipped:', groundErr);
          }
        }
      }

      res.json({
        articles: articles.slice(0, 30),
        activeSources,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro ao pesquisar wikis externos.';
      console.error('External wiki search error:', message);
      res.status(500).json({ error: 'Falha ao consultar wikis externos no momento.' });
    }
  });

  app.post('/api/import/extract-wiki', async (req: Request, res: Response) => {
    if (!checkApiRateLimit(req, res, 'import_api', 35, 60_000)) return;
    if (!(await requireVerifiedTwoFactorUser(req, res))) return;
    try {
      const body = (req.body || {}) as {
        url?: string;
        fallbackTitle?: string;
        fallbackSiteName?: string;
      };

      if (!body.url || typeof body.url !== 'string') {
        res.status(400).json({ error: 'Informe a URL da página no wiki externo.' });
        return;
      }

      if (isWikipediaOrSisterDomain(body.url)) {
        res.status(400).json({
          error:
            'Páginas da Wikipédia e projetos Wikimedia são bloqueadas neste importador de wikis externos.',
        });
        return;
      }

      const extracted = await extractExternalWikiFromUrl({
        url: body.url,
        fallbackTitle: body.fallbackTitle,
        fallbackSiteName: body.fallbackSiteName,
      });

      res.json(extracted);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro ao extrair e adaptar página do wiki externo.';
      const isClientPolicyError =
        message.includes('Wikipédia') ||
        message.includes('inválid') ||
        message.includes('permitid') ||
        message.includes('privado') ||
        message.includes('redirecionamento');
      console.error('Extract external wiki error:', message);
      res.status(isClientPolicyError ? 400 : 500).json({
        error: isClientPolicyError
          ? message
          : 'Não foi possível extrair e adaptar a página do wiki externo.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const disableHmr = process.env.DISABLE_HMR === 'true';

    if (disableHmr) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(disableHmr ? { hmr: false, ws: false } : { ws: { server: httpServer } }),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`WikiWazzimaGiygg server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
