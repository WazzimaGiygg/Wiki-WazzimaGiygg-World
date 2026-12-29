import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  DEFAULT_TOTP_WINDOW_STEPS,
  TWO_FACTOR_COOKIE_NAME,
  checkTotpRateLimit,
  clearTotpFailures,
  computeTotpForCounter,
  decryptTotpSecret,
  encryptTotpSecret,
  generateRecoveryCodes,
  generateTotpSecret,
  isScryptRecoveryHash,
  recordTotpFailure,
  resetReplayCacheForTest,
  revokeTwoFactorSessionCookie,
  signPendingEnrollmentToken,
  signTwoFactorSessionCookie,
  validateFirebaseTokenStructure,
  verifyAndConsumePendingEnrollmentToken,
  verifyRecoveryCode,
  verifyTotpCodeWithReplayGuard,
  verifyTwoFactorSessionCookie,
} from '../../server/totpAuth';

const mockLoginWithGoogle = vi.fn();
const mockLogout = vi.fn();
const mockSetSkin = vi.fn();
const mockSetSidebarOpen = vi.fn();
const mockNavigateToPage = vi.fn();
const mockOpenCreateArticleModal = vi.fn();
const mockOpenTwoFactorSecurity = vi.fn();

const mockWikiState: Record<string, any> = {
  currentUser: {
    uid: 'anon_1',
    username: 'Visitante',
    isAnonymous: true,
    editCount: 0,
    joinedAt: '2026-01-01T00:00:00.000Z',
  },
  loginWithGoogle: mockLoginWithGoogle,
  logout: mockLogout,
  skin: 'vector-modern',
  setSkin: mockSetSkin,
  navigateToPage: mockNavigateToPage,
  settings: {
    sitename: 'WikiWazzimaGiygg',
    languageCode: 'pt-br',
    allowAnonymousEditing: false,
    enableLivePreview: true,
    defaultSkin: 'vector-modern',
    maxRecentChanges: 50,
    repositoryUrl: 'https://example.invalid/repo',
  },
  sidebarOpen: false,
  setSidebarOpen: mockSetSidebarOpen,
  isBureaucrat: false,
  isAdmin: false,
  isExtensionActive: () => true,
  unreadAlertsCount: 0,
  notificationPermission: 'default',
  openCreateArticleModal: mockOpenCreateArticleModal,
  openTwoFactorSecurity: mockOpenTwoFactorSecurity,
};

vi.mock('../../src/context/WikiContext', () => ({
  useWiki: () => mockWikiState,
}));

vi.mock('../../src/services/firebase', () => ({
  db: {},
  auth: { currentUser: null },
  OperationType: { CREATE: 'create', UPDATE: 'update', DELETE: 'delete', LIST: 'list', GET: 'get', WRITE: 'write' },
  handleFirestoreError: vi.fn((err: unknown) => {
    throw err;
  }),
  testConnection: vi.fn(async () => true),
}));

vi.mock('../../src/services/wikiService', () => ({
  getCachedRecentPages: vi.fn(async () => []),
  searchWikiPages: vi.fn(async () => []),
  canUserEditPage: vi.fn(),
}));

vi.mock('../../src/services/groundingService', () => ({
  queryGoogleSearchGrounding: vi.fn(),
}));

vi.mock('../../src/components/PWAInstallButton', () => ({
  PWAInstallButton: () => null,
}));

import { Header } from '../../src/components/Header';
import { getGovernanceRolePermissions } from '../../src/utils/governance';

describe('1. Login e Logout (UI sem credenciais reais)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockWikiState.currentUser = {
      uid: 'anon_1',
      username: 'Visitante',
      isAnonymous: true,
      editCount: 0,
      joinedAt: '2026-01-01T00:00:00.000Z',
    };
    mockWikiState.isBureaucrat = false;
    mockWikiState.isAdmin = false;
  });

  it('exibe botão de login Google para visitante anônimo e aciona loginWithGoogle', () => {
    render(<Header onOpenSettings={vi.fn()} />);
    const loginBtn = screen.getByRole('button', { name: /entrar com conta google/i });
    fireEvent.click(loginBtn);
    expect(mockLoginWithGoogle).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /sair da conta/i })).not.toBeInTheDocument();
  });

  it('exibe perfil, ação de logout e acesso 2FA quando autenticado', () => {
    mockWikiState.currentUser = {
      uid: 'user_test_1',
      username: 'EditorTeste',
      email: 'editor@example.invalid',
      isAnonymous: false,
      editCount: 5,
      joinedAt: '2026-01-01T00:00:00.000Z',
      isBureaucrat: false,
      isAdmin: false,
    };

    render(<Header onOpenSettings={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /entrar com conta google/i })).not.toBeInTheDocument();

    const logoutBtn = screen.getByRole('button', { name: /sair da conta/i });
    fireEvent.click(logoutBtn);
    expect(mockLogout).toHaveBeenCalledTimes(1);

    const profileBtn = screen.getByRole('button', { name: /abrir menu da conta editorteste/i });
    fireEvent.click(profileBtn);
    fireEvent.click(screen.getByText(/google autenticador \(2fa\)/i));
    expect(mockOpenTwoFactorSecurity).toHaveBeenCalledTimes(1);
  });

  it('exibe selo de Burocrata apenas para usuários burocratas', () => {
    mockWikiState.currentUser = {
      uid: 'bureaucrat_1',
      username: 'BurocrataTeste',
      isAnonymous: false,
      isBureaucrat: true,
      editCount: 40,
      joinedAt: '2026-01-01T00:00:00.000Z',
    };
    mockWikiState.isBureaucrat = true;

    render(<Header onOpenSettings={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Burocrata' }));
    expect(mockNavigateToPage).toHaveBeenCalledWith('Especial:Administração');
  });
});

describe('2. Autenticação de Dois Fatores (TOTP, códigos de recuperação, sessão e rate limit)', () => {
  beforeEach(() => {
    resetReplayCacheForTest();
  });

  it('valida código TOTP RFC 6238 na janela ±1 e bloqueia replay', () => {
    expect(DEFAULT_TOTP_WINDOW_STEPS).toBe(1);
    const secret = generateTotpSecret(20);
    const nowMs = 1_735_000_000_000;
    const counter = Math.floor(nowMs / 1000 / 30);
    const valid = computeTotpForCounter(secret, counter);

    expect(verifyTotpCodeWithReplayGuard({ uid: 'u1', secret, code: valid, nowMs }).valid).toBe(true);
    expect(verifyTotpCodeWithReplayGuard({ uid: 'u1', secret, code: valid, nowMs }).replayed).toBe(true);

    const expired = computeTotpForCounter(secret, counter - 2);
    expect(verifyTotpCodeWithReplayGuard({ uid: 'u2', secret, code: expired, nowMs }).valid).toBe(false);
  });

  it('protege segredo com AES-256-GCM vinculado ao UID e gera códigos de recuperação com scrypt', () => {
    const secret = generateTotpSecret(20);
    const envelope = encryptTotpSecret(secret, 'uid_alice');
    expect(envelope).not.toContain(secret);
    expect(decryptTotpSecret(envelope, 'uid_alice')).toBe(secret);
    expect(() => decryptTotpSecret(envelope, 'uid_bob')).toThrow();

    const { plainCodes, hashedCodes } = generateRecoveryCodes(4);
    expect(hashedCodes.every(h => isScryptRecoveryHash(h))).toBe(true);
    expect(verifyRecoveryCode(plainCodes[1], hashedCodes).index).toBe(1);
    expect(verifyRecoveryCode('INVALID-0000', hashedCodes).index).toBe(-1);
  });

  it('impede reutilização de token de ativação e revoga cookie HttpOnly no logout', () => {
    const secret = generateTotpSecret(20);
    const { hashedCodes } = generateRecoveryCodes(2);
    const { token } = signPendingEnrollmentToken({
      uid: 'uid_enroll',
      purpose: 'enroll',
      plainSecret: secret,
      recoveryCodeHashes: hashedCodes,
    });

    expect(() =>
      verifyAndConsumePendingEnrollmentToken({ token, expectedUid: 'other', expectedPurpose: 'enroll' })
    ).toThrow();
    expect(
      verifyAndConsumePendingEnrollmentToken({ token, expectedUid: 'uid_enroll', expectedPurpose: 'enroll', consume: true }).plainSecret
    ).toBe(secret);
    expect(() =>
      verifyAndConsumePendingEnrollmentToken({ token, expectedUid: 'uid_enroll', expectedPurpose: 'enroll', consume: true })
    ).toThrow();

    const authTime = 1_735_000_000;
    const signed = signTwoFactorSessionCookie('uid_sess', authTime);
    const header = `${TWO_FACTOR_COOKIE_NAME}=${encodeURIComponent(signed)}`;
    expect(verifyTwoFactorSessionCookie(header, 'uid_sess', authTime).verified).toBe(true);
    revokeTwoFactorSessionCookie(header);
    expect(verifyTwoFactorSessionCookie(header, 'uid_sess', authTime).verified).toBe(false);
  });

  it('aplica rate limit progressivo contra força bruta e rejeita JWT sem RS256', () => {
    const key = 'vitest_bf_key';
    for (let i = 0; i < 4; i++) {
      expect(recordTotpFailure(key).locked).toBe(false);
    }
    expect(recordTotpFailure(key).locked).toBe(true);
    expect(checkTotpRateLimit(key).allowed).toBe(false);
    clearTotpFailures(key);
    expect(checkTotpRateLimit(key).allowed).toBe(true);

    const fakeHs = Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url');
    const fakePayload = Buffer.from(JSON.stringify({ sub: 'x' })).toString('base64url');
    expect(() => validateFirebaseTokenStructure(`Bearer ${fakeHs}.${fakePayload}.sig`)).toThrow();
  });
});

describe('3. Permissões de Usuários (matriz RBAC)', () => {
  it('separa corretamente permissões entre bloqueado, administrador e burocrata', () => {
    const blocked = getGovernanceRolePermissions(['bloqueado'], false);
    expect(blocked.canSubmitAppeal).toBe(true);
    expect(blocked.canSubmitProtectionRequest).toBe(false);
    expect(blocked.canRecordSanction).toBe(false);
    expect(blocked.canManageRoles).toBe(false);
    expect(blocked.canDeleteAuditRecords).toBe(false);

    const admin = getGovernanceRolePermissions(['administrador'], false);
    expect(admin.canReviewProtectionRequest).toBe(true);
    expect(admin.canRecordSanction).toBe(true);
    expect(admin.canRevokeSanction).toBe(false);
    expect(admin.canResolveUnblock).toBe(false);
    expect(admin.canManageRoles).toBe(false);
    expect(admin.canDeleteAuditRecords).toBe(false);

    const bureaucrat = getGovernanceRolePermissions(['burocrata'], false);
    expect(bureaucrat.canRevokeSanction).toBe(true);
    expect(bureaucrat.canResolveUnblock).toBe(true);
    expect(bureaucrat.canManageRoles).toBe(true);
    expect(bureaucrat.canDeleteAuditRecords).toBe(false);
  });
});
