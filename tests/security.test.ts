import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TWO_FACTOR_COOKIE_NAME,
  DEFAULT_TOTP_WINDOW_STEPS,
  generateTotpSecret,
  computeTotpForCounter,
  verifyTotpCodeWithReplayGuard,
  encryptTotpSecret,
  decryptTotpSecret,
  isEncryptedSecretEnvelope,
  generateRecoveryCodes,
  hashRecoveryCodeLegacySha256,
  isScryptRecoveryHash,
  verifyRecoveryCode,
  signPendingEnrollmentToken,
  verifyAndConsumePendingEnrollmentToken,
  signTwoFactorSessionCookie,
  verifyTwoFactorSessionCookie,
  revokeTwoFactorSessionCookie,
  checkTotpRateLimit,
  recordTotpFailure,
  clearTotpFailures,
  validateFirebaseTokenStructure,
  signServerAttestation,
  resetReplayCacheForTest,
} from '../server/totpAuth';

let passed = 0;

function test(name: string, fn: () => void): void {
  resetReplayCacheForTest();
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// ============================================================================
// 1. TOTP RFC 6238 WINDOW & REPLAY PROTECTION
// ============================================================================

test('TOTP aceita código válido no contador atual e rejeita código errado', () => {
  const secret = generateTotpSecret(20);
  const nowMs = 1_735_000_000_000;
  const counter = Math.floor(nowMs / 1000 / 30);
  const validCode = computeTotpForCounter(secret, counter);

  const ok = verifyTotpCodeWithReplayGuard({
    uid: 'user_a',
    secret,
    code: validCode,
    nowMs,
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.replayed, false);
  assert.equal(ok.matchedCounter, counter);

  const badCode = validCode === '000000' ? '111111' : '000000';
  const bad = verifyTotpCodeWithReplayGuard({
    uid: 'user_a',
    secret,
    code: badCode,
    nowMs: nowMs + 60_000,
  });
  assert.equal(bad.valid, false);
  assert.equal(bad.replayed, false);
});

test('TOTP rejeita códigos com mais de ±30s de defasagem (windowSteps=1)', () => {
  assert.equal(DEFAULT_TOTP_WINDOW_STEPS, 1);
  const secret = generateTotpSecret(20);
  const nowMs = 1_735_000_000_000;
  const counter = Math.floor(nowMs / 1000 / 30);
  const oldCode = computeTotpForCounter(secret, counter - 2);
  const futureCode = computeTotpForCounter(secret, counter + 2);

  assert.equal(
    verifyTotpCodeWithReplayGuard({ uid: 'u1', secret, code: oldCode, nowMs }).valid,
    false
  );
  assert.equal(
    verifyTotpCodeWithReplayGuard({ uid: 'u2', secret, code: futureCode, nowMs }).valid,
    false
  );
});

test('TOTP bloqueia replay do mesmo código (em memória e via lastUsedCounter persistido)', () => {
  const secret = generateTotpSecret(20);
  const nowMs = 1_735_000_000_000;
  const counter = Math.floor(nowMs / 1000 / 30);
  const code = computeTotpForCounter(secret, counter);

  const first = verifyTotpCodeWithReplayGuard({ uid: 'replay_u', secret, code, nowMs });
  assert.equal(first.valid, true);

  const second = verifyTotpCodeWithReplayGuard({ uid: 'replay_u', secret, code, nowMs });
  assert.equal(second.valid, false);
  assert.equal(second.replayed, true);

  resetReplayCacheForTest();
  const afterRestart = verifyTotpCodeWithReplayGuard({
    uid: 'replay_u',
    secret,
    code,
    nowMs,
    lastUsedCounter: counter,
  });
  assert.equal(afterRestart.valid, false);
  assert.equal(afterRestart.replayed, true);
});

// ============================================================================
// 2. AES-256-GCM SECRET ENVELOPE (AAD BOUND TO UID)
// ============================================================================

test('Envelope AES-256-GCM cifra/decifra e rejeita adulteração ou troca de UID', () => {
  const secret = generateTotpSecret(20);
  const envelope = encryptTotpSecret(secret, 'uid_owner');

  assert.equal(isEncryptedSecretEnvelope(envelope), true);
  assert.ok(!envelope.includes(secret), 'segredo em texto plano nunca deve aparecer no envelope');
  assert.equal(decryptTotpSecret(envelope, 'uid_owner'), secret);

  assert.throws(() => decryptTotpSecret(envelope, 'uid_attacker'));

  const parts = envelope.split('.');
  const tamperedTag = Buffer.from(parts[3], 'base64url');
  assert.ok(tamperedTag.length > 0, 'auth tag deve conter bytes');
  tamperedTag[0] ^= 0xff;
  const tampered = `${parts[0]}.${parts[1]}.${parts[2]}.${tamperedTag.toString('base64url')}`;
  assert.throws(() => decryptTotpSecret(tampered, 'uid_owner'));
});

// ============================================================================
// 3. RECOVERY CODES — SALTED SCRYPT & LEGACY MIGRATION
// ============================================================================

test('Códigos de recuperação usam scrypt com salt único por código', () => {
  const { plainCodes, hashedCodes } = generateRecoveryCodes(4);
  assert.equal(plainCodes.length, 4);
  assert.equal(hashedCodes.length, 4);

  for (const h of hashedCodes) {
    assert.equal(isScryptRecoveryHash(h), true);
    assert.equal(h.length > 64, true);
  }

  const hit = verifyRecoveryCode(plainCodes[2], hashedCodes);
  assert.equal(hit.index, 2);
  assert.equal(hit.usedLegacyHash, false);

  const normalizedHit = verifyRecoveryCode(plainCodes[2].toLowerCase().replace('-', ' '), hashedCodes);
  assert.equal(normalizedHit.index, 2);

  const miss = verifyRecoveryCode('ZZZZ-ZZZZ', hashedCodes);
  assert.equal(miss.index, -1);
});

test('Códigos legados SHA-256 continuam validáveis e sinalizam migração', () => {
  const legacyHash = hashRecoveryCodeLegacySha256('ABCD-2345');
  const hit = verifyRecoveryCode('ABCD-2345', [legacyHash]);
  assert.equal(hit.index, 0);
  assert.equal(hit.usedLegacyHash, true);
});

// ============================================================================
// 4. SINGLE-USE SIGNED PENDING ENROLLMENT TOKEN
// ============================================================================

test('Token de ativação 2FA bloqueia falsificação, troca de UID, troca de finalidade e reutilização', () => {
  const secret = generateTotpSecret(20);
  const { hashedCodes } = generateRecoveryCodes(2);
  const { token } = signPendingEnrollmentToken({
    uid: 'user_legit',
    purpose: 'enroll',
    plainSecret: secret,
    recoveryCodeHashes: hashedCodes,
  });

  // Troca de UID
  assert.throws(() =>
    verifyAndConsumePendingEnrollmentToken({
      token,
      expectedUid: 'user_attacker',
      expectedPurpose: 'enroll',
      consume: false,
    })
  );

  // Troca de finalidade
  assert.throws(() =>
    verifyAndConsumePendingEnrollmentToken({
      token,
      expectedUid: 'user_legit',
      expectedPurpose: 'rotate',
      consume: false,
    })
  );

  // Adulteração da assinatura
  const tamperedToken = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a');
  assert.throws(() =>
    verifyAndConsumePendingEnrollmentToken({
      token: tamperedToken,
      expectedUid: 'user_legit',
      expectedPurpose: 'enroll',
      consume: false,
    })
  );

  // Primeiro consumo válido
  const ok = verifyAndConsumePendingEnrollmentToken({
    token,
    expectedUid: 'user_legit',
    expectedPurpose: 'enroll',
    consume: true,
  });
  assert.equal(ok.plainSecret, secret);
  assert.equal(ok.purpose, 'enroll');

  // Replay bloqueado
  assert.throws(() =>
    verifyAndConsumePendingEnrollmentToken({
      token,
      expectedUid: 'user_legit',
      expectedPurpose: 'enroll',
      consume: true,
    })
  );
});

test('Assinatura de atestação do servidor varia se o envelope ou hashes mudarem', () => {
  const env1 = encryptTotpSecret(generateTotpSecret(20), 'uid_1');
  const env2 = encryptTotpSecret(generateTotpSecret(20), 'uid_1');
  const a1 = signServerAttestation({
    uid: 'uid_1',
    secretEnvelope: env1,
    recoveryCodeHashes: ['scrypt$0000$1111'],
    enrolledAt: '2026-01-01T00:00:00.000Z',
    lastVerifiedAt: '2026-01-01T00:00:00.000Z',
  });
  const a2 = signServerAttestation({
    uid: 'uid_1',
    secretEnvelope: env2,
    recoveryCodeHashes: ['scrypt$0000$1111'],
    enrolledAt: '2026-01-01T00:00:00.000Z',
    lastVerifiedAt: '2026-01-01T00:00:00.000Z',
  });
  assert.notEqual(a1, a2);
});

// ============================================================================
// 5. SIGNED HTTPONLY 2FA SESSION COOKIE & REVOCATION
// ============================================================================

test('Cookie 2FA rejeita falsificação, outro UID, auth_time divergente e revogação no logout', () => {
  const authTime = 1_735_000_000;
  const signed = signTwoFactorSessionCookie('uid_real', authTime);
  const cookieHeader = `${TWO_FACTOR_COOKIE_NAME}=${encodeURIComponent(signed)}`;

  assert.equal(verifyTwoFactorSessionCookie(cookieHeader, 'uid_real', authTime).verified, true);
  assert.equal(verifyTwoFactorSessionCookie(cookieHeader, 'uid_other', authTime).verified, false);
  assert.equal(verifyTwoFactorSessionCookie(cookieHeader, 'uid_real', authTime + 100).verified, false);

  const forgedCookie = `${TWO_FACTOR_COOKIE_NAME}=${encodeURIComponent(signed.slice(0, -1) + (signed.endsWith('x') ? 'y' : 'x'))}`;
  assert.equal(verifyTwoFactorSessionCookie(forgedCookie, 'uid_real', authTime).verified, false);

  revokeTwoFactorSessionCookie(cookieHeader);
  assert.equal(verifyTwoFactorSessionCookie(cookieHeader, 'uid_real', authTime).verified, false);
});

// ============================================================================
// 6. PROGRESSIVE BRUTE-FORCE RATE LIMITING
// ============================================================================

test('Rate limit bloqueia na 5ª falha consecutiva e libera após clearTotpFailures', () => {
  const key = 'totp_uid:brute_force_target';
  for (let i = 1; i <= 4; i++) {
    const res = recordTotpFailure(key);
    assert.equal(res.locked, false);
    assert.equal(res.remainingAttempts, 5 - i);
    assert.equal(checkTotpRateLimit(key).allowed, true);
  }

  const fifth = recordTotpFailure(key);
  assert.equal(fifth.locked, true);
  assert.equal((fifth.retryAfterSeconds ?? 0) >= 290, true);

  const blocked = checkTotpRateLimit(key);
  assert.equal(blocked.allowed, false);

  clearTotpFailures(key);
  assert.equal(checkTotpRateLimit(key).allowed, true);
});

// ============================================================================
// 7. FIREBASE ID TOKEN STRUCTURAL GUARD
// ============================================================================

test('Validador JWT rejeita tokens ausentes, malformados ou com alg != RS256', () => {
  assert.throws(() => validateFirebaseTokenStructure(undefined));
  assert.throws(() => validateFirebaseTokenStructure('Basic abc123'));
  assert.throws(() => validateFirebaseTokenStructure('Bearer invalid.token'));

  const hsHeader = Buffer.from(JSON.stringify({ alg: 'HS256', kid: 'k1' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: 'attacker' })).toString('base64url');
  assert.throws(() => validateFirebaseTokenStructure(`Bearer ${hsHeader}.${payload}.sig`));

  const noneHeader = Buffer.from(JSON.stringify({ alg: 'none', kid: 'k1' })).toString('base64url');
  assert.throws(() => validateFirebaseTokenStructure(`Bearer ${noneHeader}.${payload}.sig`));
});

// ============================================================================
// 8. STATIC SECURITY POLICY ASSERTIONS (RULES, SERVICE, SERVER)
// ============================================================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

test('firestore.rules impede usuário comum de criar/editar user_two_factor', () => {
  const rules = fs.readFileSync(path.join(repoRoot, 'firestore.rules'), 'utf8');
  const match = rules.match(/match \/user_two_factor\/\{userId\}\s*\{([\s\S]*?)\}/);
  assert.ok(match, 'Bloco user_two_factor ausente');
  const block = match[1];
  assert.match(block, /allow list:\s*if false;/);
  assert.match(block, /allow create, update:\s*if false;/);
  assert.match(block, /allow delete:\s*if isBureaucrat\(\) && hasActiveTwoFactor\(\)/);
  assert.match(block, /request\.auth\.uid == userId/);
});

test('firestore.rules impede auto-promoção e bloqueia usuário suspenso de virar admin/burocrata', () => {
  const rules = fs.readFileSync(path.join(repoRoot, 'firestore.rules'), 'utf8');
  assert.match(rules, /function isVerifiedUser\(\)/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /function isBureaucrat\(\)[\s\S]*?isVerifiedUser\(\)[\s\S]*?isNotBlocked\(\)/);
  assert.match(rules, /function isAdminOrBureaucrat\(\)[\s\S]*?isVerifiedUser\(\)[\s\S]*?isNotBlocked\(\)/);
  assert.match(rules, /isAllowedUserGroupList/);
  assert.match(rules, /isFounderBureaucrat\(\) \|\| request\.auth\.uid != userId/);
  assert.match(rules, /isFounderBureaucrat\(\) \|\| !request\.resource\.data\.groups\.hasAny\(\['burocrata'\]\)/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('firestore.rules restringe logs administrativos a staff e impede falsificação de ator', () => {
  const rules = fs.readFileSync(path.join(repoRoot, 'firestore.rules'), 'utf8');
  const burLog = rules.match(/match \/bureaucrat_logs\/\{logId\}\s*\{([\s\S]*?)\}/);
  assert.ok(burLog);
  assert.match(burLog[1], /allow read:\s*if isAdminOrBureaucrat\(\);/);
  assert.match(burLog[1], /request\.resource\.data\.bureaucratUid == request\.auth\.uid/);
  assert.match(burLog[1], /allow update, delete:\s*if false;/);

  const protLog = rules.match(/match \/page_protection_logs\/\{logId\}\s*\{([\s\S]*?)\}/);
  assert.ok(protLog);
  assert.match(protLog[1], /allow read:\s*if isAdminOrBureaucrat\(\);/);
  assert.match(protLog[1], /request\.resource\.data\.performedByUid == request\.auth\.uid/);

  const adminLog = rules.match(/function isValidAdminAuditLog\(data\)\s*\{([\s\S]*?)\}/);
  assert.ok(adminLog);
  assert.match(adminLog[1], /data\.performedByUid == request\.auth\.uid/);
  assert.ok(!adminLog[1].includes('isBureaucrat() || data.performedByUid'));
});

test('firestore.rules protege casos confidenciais e páginas protegidas', () => {
  const rules = fs.readFileSync(path.join(repoRoot, 'firestore.rules'), 'utf8');
  assert.match(rules, /match \/checkuser_cases\/\{caseId\}\s*\{[\s\S]*?allow read:\s*if isAdminOrBureaucrat\(\);/);
  assert.match(rules, /match \/ucoc_reports\/\{reportId\}\s*\{[\s\S]*?allow read:\s*if isAdminOrBureaucrat\(\)/);
  assert.match(rules, /match \/arbcom_cases\/\{caseId\}\s*\{[\s\S]*?allow read:\s*if isAdminOrBureaucrat\(\)/);
  assert.match(rules, /existsAfter\(\/databases\/\$\(database\)\/documents\/wiki_pages\/\$\(pageId\)\)/);
  assert.match(rules, /'protectionLevel', 'isLocked', 'protectionReason'/);
});

test('Frontend 2FA não contém fallback cliente nem escrita direta em user_two_factor', () => {
  assert.equal(
    fs.existsSync(path.join(repoRoot, 'src/utils/totpClientFallback.ts')),
    false,
    'totpClientFallback.ts deve permanecer removido'
  );
  const svc = fs.readFileSync(path.join(repoRoot, 'src/services/twoFactorService.ts'), 'utf8');
  assert.ok(!svc.includes('totpClientFallback'));
  assert.ok(!svc.includes('serverTotpApiUnavailable'));
  assert.ok(!svc.includes('setDoc('));
  assert.ok(!svc.includes('verifyCodeLocally'));
});

test('server.ts protege /api/search-grounding, /api/security/events e bloqueia escrita 2FA sem SA', () => {
  const serverSrc = fs.readFileSync(path.join(repoRoot, 'server.ts'), 'utf8');
  assert.match(serverSrc, /app\.post\('\/api\/search-grounding'[\s\S]*?requireVerifiedTwoFactorUser\(req, res\)/);
  assert.match(serverSrc, /app\.get\('\/api\/security\/events'[\s\S]*?requireVerifiedTwoFactorUser\(req, res\)/);
  assert.match(serverSrc, /SERVER_STORE_NOT_CONFIGURED/);
  assert.match(serverSrc, /isAllowedOrigin\(req\)/);
  assert.match(serverSrc, /blocked_user_api_denied/);
});

test('2FA está desabilitado para administradores e burocratas não bloqueados, mantendo exigência para usuários comuns', () => {
  const rules = fs.readFileSync(path.join(repoRoot, 'firestore.rules'), 'utf8');
  const has2faFn = rules.match(/function hasActiveTwoFactor\(\)\s*\{([\s\S]*?)\n\s*\}/);
  assert.ok(has2faFn, 'Função hasActiveTwoFactor ausente');
  assert.match(has2faFn[1], /return isAdminOrBureaucrat\(\) \|\| \(/);
  assert.match(has2faFn[1], /user_two_factor\/\$\(request\.auth\.uid\)/);

  const serverSrc = fs.readFileSync(path.join(repoRoot, 'server.ts'), 'utf8');
  assert.match(serverSrc, /const isStaffExempt =[\s\S]*?isFounder \|\| groups\.includes\('burocrata'\) \|\| groups\.includes\('administrador'\)/);
  assert.match(serverSrc, /if \(!isStaffExempt\)[\s\S]*?verifyTwoFactorSessionCookie/);

  const ctxSrc = fs.readFileSync(path.join(repoRoot, 'src/context/WikiContext.tsx'), 'utf8');
  assert.match(ctxSrc, /getUserRightsOnce\(user\.uid\)/);
  assert.match(ctxSrc, /const isStaffExempt =[\s\S]*?!isBlockedAccount && \(groups\.includes\('burocrata'\) \|\| groups\.includes\('administrador'\)\)/);
  assert.match(ctxSrc, /if \(isStaffExempt\)[\s\S]*?setTwoFactorGate\('verified'\)/);
});

console.log(`\nTodos os ${passed} testes de segurança passaram com sucesso.`);
