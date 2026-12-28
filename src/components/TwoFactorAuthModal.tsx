import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  KeyRound,
  Copy,
  Check,
  Download,
  Loader2,
  LogOut,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import {
  requestTotpSetup,
  completeTotpEnrollment,
  verifyTotpForLogin,
  TotpSetupResponse,
} from '../services/twoFactorService';

export const TwoFactorAuthModal: React.FC = () => {
  const {
    twoFactorGate,
    twoFactorError,
    retryTwoFactorCheck,
    twoFactorRecord,
    twoFactorPendingUser,
    firebaseAuthUser,
    completeTwoFactorVerification,
    cancelTwoFactorLogin,
    settings,
  } = useWiki();

  const isVisible =
    twoFactorGate === 'checking' ||
    twoFactorGate === 'error' ||
    twoFactorGate === 'needs_enrollment_new' ||
    twoFactorGate === 'needs_enrollment_legacy' ||
    twoFactorGate === 'needs_verification';

  const isEnrollment =
    twoFactorGate === 'needs_enrollment_new' || twoFactorGate === 'needs_enrollment_legacy';
  const isLegacyEnrollment = twoFactorGate === 'needs_enrollment_legacy';

  const [setupData, setSetupData] = useState<TotpSetupResponse | null>(null);
  const [loadingSetup, setLoadingSetup] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [codeInput, setCodeInput] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [useRecoveryMode, setUseRecoveryMode] = useState(false);
  const [savedCodesConfirmed, setSavedCodesConfirmed] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadEnrollmentSetup = async () => {
    if (!firebaseAuthUser || firebaseAuthUser.isAnonymous) return;
    setLoadingSetup(true);
    setSetupError(null);
    setSavedCodesConfirmed(false);
    setCodeInput('');
    setSubmitError(null);
    try {
      const label =
        firebaseAuthUser.email || firebaseAuthUser.displayName || firebaseAuthUser.uid;
      const data = await requestTotpSetup(label, firebaseAuthUser, 'enroll');
      setSetupData(data);
    } catch (err: unknown) {
      setSetupError(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o QR Code do Google Autenticador.'
      );
    } finally {
      setLoadingSetup(false);
    }
  };

  useEffect(() => {
    setCodeInput('');
    setRecoveryInput('');
    setUseRecoveryMode(false);
    setSubmitError(null);
    setCopiedSecret(false);
    setCopiedCodes(false);
    setSavedCodesConfirmed(false);

    if (isEnrollment && firebaseAuthUser && !firebaseAuthUser.isAnonymous) {
      loadEnrollmentSetup();
    } else {
      setSetupData(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [twoFactorGate, firebaseAuthUser?.uid]);

  if (!isVisible) return null;

  const handleCopySecret = async () => {
    if (!setupData?.secret) return;
    try {
      await navigator.clipboard.writeText(setupData.secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleCopyRecoveryCodes = async () => {
    if (!setupData?.recoveryCodes.length) return;
    try {
      await navigator.clipboard.writeText(setupData.recoveryCodes.join('\n'));
      setCopiedCodes(true);
      setTimeout(() => setCopiedCodes(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleDownloadRecoveryCodes = () => {
    if (!setupData?.recoveryCodes.length) return;
    const accountLabel =
      twoFactorPendingUser?.email || twoFactorPendingUser?.username || 'usuario';
    const content = [
      `WikiWazzimaGiygg - Códigos de Recuperação (Google Autenticador 2FA)`,
      `Conta: ${accountLabel}`,
      `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
      ``,
      `Guarde estes códigos em local seguro. Cada código pode ser usado apenas uma vez:`,
      ...setupData.recoveryCodes.map((c, idx) => `${idx + 1}. ${c}`),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wikiwazzimagiygg-codigos-2fa-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleEnrollmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseAuthUser || !setupData) return;

    const cleanCode = codeInput.replace(/\D+/g, '');
    if (cleanCode.length !== 6) {
      setSubmitError('Digite os 6 dígitos exibidos no Google Autenticador.');
      return;
    }
    if (!savedCodesConfirmed) {
      setSubmitError(
        'Confirme que você salvou os códigos de recuperação antes de concluir a ativação.'
      );
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const savedRecord = await completeTotpEnrollment({
        user: firebaseAuthUser,
        pendingEnrollmentToken: setupData.pendingEnrollmentToken,
        code: cleanCode,
        accountOrigin: isLegacyEnrollment ? 'legacy_migrated' : 'new',
      });
      completeTwoFactorVerification(savedRecord);
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Falha ao validar código do Google Autenticador.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseAuthUser || !twoFactorRecord) return;

    if (useRecoveryMode) {
      const cleanRec = recoveryInput.trim();
      if (cleanRec.replace(/[^a-zA-Z0-9]/g, '').length < 8) {
        setSubmitError('Informe um código de recuperação válido (formato XXXX-XXXX).');
        return;
      }
    } else {
      const cleanCode = codeInput.replace(/\D+/g, '');
      if (cleanCode.length !== 6) {
        setSubmitError('Informe o código de 6 dígitos do Google Autenticador.');
        return;
      }
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const updatedRecord = await verifyTotpForLogin({
        user: firebaseAuthUser,
        record: twoFactorRecord,
        code: useRecoveryMode ? undefined : codeInput.replace(/\D+/g, ''),
        recoveryCode: useRecoveryMode ? recoveryInput.trim() : undefined,
      });
      completeTwoFactorVerification(updatedRecord);
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Código de verificação inválido.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="two-factor-modal-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded-md shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#f8f9fa] dark:bg-gray-900 border-b border-[#a2a9b1] dark:border-gray-700 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded bg-blue-100 dark:bg-blue-950 text-[#0645ad] dark:text-[#6ba4ff] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="two-factor-modal-title"
                className="font-serif font-bold text-base sm:text-lg text-gray-900 dark:text-gray-100 leading-tight"
              >
                {twoFactorGate === 'checking'
                  ? 'Verificando segurança da conta'
                  : twoFactorGate === 'error'
                  ? 'Não foi possível validar sua sessão 2FA'
                  : isLegacyEnrollment
                  ? 'Inserção obrigatória do Google Autenticador'
                  : isEnrollment
                  ? 'Ativar Google Autenticador para concluir cadastro'
                  : 'Verificação em Duas Etapas (Google Autenticador)'}
              </h2>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                {settings.sitename} · Proteção obrigatória de acesso via TOTP
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={cancelTwoFactorLogin}
            className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-xs font-medium text-gray-700 dark:text-gray-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            title="Cancelar login e sair da conta Google"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>

        {/* Account summary bar */}
        {twoFactorPendingUser && (
          <div className="px-5 py-2.5 bg-blue-50/70 dark:bg-blue-950/25 border-b border-blue-200 dark:border-blue-900/60 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              {twoFactorPendingUser.avatarUrl ? (
                <img
                  src={twoFactorPendingUser.avatarUrl}
                  alt={twoFactorPendingUser.username}
                  className="w-7 h-7 rounded-full border border-blue-300 dark:border-blue-800 shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-blue-200 dark:bg-blue-900 flex items-center justify-center font-bold text-blue-800 dark:text-blue-200 shrink-0">
                  {twoFactorPendingUser.username.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                  {twoFactorPendingUser.username}
                </div>
                {twoFactorPendingUser.email && (
                  <div className="text-[11px] text-gray-600 dark:text-gray-400 truncate">
                    {twoFactorPendingUser.email}
                  </div>
                )}
              </div>
            </div>

            <span
              className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide shrink-0 ${
                twoFactorGate === 'needs_enrollment_legacy'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                  : twoFactorGate === 'needs_enrollment_new'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                  : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300 dark:border-blue-800'
              }`}
            >
              {twoFactorGate === 'needs_enrollment_legacy'
                ? 'Conta antiga sem 2FA'
                : twoFactorGate === 'needs_enrollment_new'
                ? 'Novo usuário'
                : twoFactorGate === 'needs_verification'
                ? '2FA Ativo'
                : 'Verificando'}
            </span>
          </div>
        )}

        {/* Body */}
        <div className="p-5 space-y-4 text-xs text-gray-800 dark:text-gray-200 max-h-[78vh] overflow-y-auto">
          {twoFactorGate === 'checking' && (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#3366cc]" />
              <div className="font-medium text-sm">
                Verificando vínculo do Google Autenticador no servidor...
              </div>
              <p className="text-gray-500 dark:text-gray-400 max-w-md">
                Aguarde um instante enquanto validamos o status de autenticação em duas etapas da sua conta.
              </p>
            </div>
          )}

          {twoFactorGate === 'error' && (
            <div className="p-4 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 space-y-3">
              <div className="flex items-start gap-2.5 font-semibold">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div>Verificação de segurança bloqueada por precaução</div>
                  <p className="font-normal text-xs opacity-90">
                    {twoFactorError ||
                      'Não foi possível consultar seu registro de autenticação em duas etapas no servidor. Por segurança, o acesso permanece bloqueado.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={retryTwoFactorCheck}
                  className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-700 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Tentar novamente</span>
                </button>
                <button
                  type="button"
                  onClick={cancelTwoFactorLogin}
                  className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair da conta</span>
                </button>
              </div>
            </div>
          )}

          {/* ENROLLMENT FLOW (NEW USERS & LEGACY ACCOUNTS WITHOUT 2FA) */}
          {isEnrollment && (
            <>
              <div
                className={`p-3.5 rounded border flex items-start gap-2.5 ${
                  isLegacyEnrollment
                    ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                    : 'bg-blue-50 dark:bg-blue-950/35 border-blue-300 dark:border-blue-800 text-blue-950 dark:text-blue-200'
                }`}
              >
                <ShieldAlert
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isLegacyEnrollment
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-[#0645ad] dark:text-[#6ba4ff]'
                  }`}
                />
                <div className="space-y-1 leading-relaxed">
                  <div className="font-bold">
                    {isLegacyEnrollment
                      ? 'Sua conta antiga ainda não possui Google Autenticador configurado.'
                      : 'Ativação obrigatória do Google Autenticador para novos usuários.'}
                  </div>
                  <p>
                    {isLegacyEnrollment
                      ? 'Para continuar entrando no WikiWazzimaGiygg com sua conta existente, é obrigatório inserir e vincular o aplicativo Google Autenticador agora.'
                      : 'Todos os logins no WikiWazzimaGiygg exigem autenticação em duas etapas. Configure o Google Autenticador abaixo para liberar seu acesso.'}
                  </p>
                </div>
              </div>

              {loadingSetup ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-gray-500">
                  <Loader2 className="w-7 h-7 animate-spin text-[#3366cc]" />
                  <span>Gerando chave secreta TOTP e QR Code seguro...</span>
                </div>
              ) : setupError ? (
                <div className="p-4 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 space-y-3">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{setupError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={loadEnrollmentSetup}
                    className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-700 text-white font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Tentar novamente</span>
                  </button>
                </div>
              ) : setupData ? (
                <form onSubmit={handleEnrollmentSubmit} className="space-y-4">
                  {!setupData.serverPersistenceAvailable && (
                    <div className="p-3 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-950 dark:text-amber-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        A gravação definitiva de novos vínculos 2FA requer a variável de servidor{' '}
                        <code className="font-mono font-semibold">FIREBASE_SERVICE_ACCOUNT_JSON</code>{' '}
                        configurada no ambiente (compatível com o plano gratuito Spark).
                      </span>
                    </div>
                  )}
                  {/* Step 1: QR Code + Manual Secret */}
                  <div className="p-3.5 rounded border border-gray-200 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 space-y-3">
                    <div className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff]" />
                      <span>1. Escaneie o QR Code no aplicativo Google Autenticador</span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="p-2 bg-white rounded border border-gray-300 shrink-0 shadow-2xs">
                        <img
                          src={setupData.qrDataUrl}
                          alt="QR Code do Google Autenticador"
                          className="w-44 h-44 object-contain"
                        />
                      </div>

                      <div className="flex-1 space-y-2.5 w-full">
                        <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
                          Abra o app <strong>Google Autenticador</strong> no celular, toque em{' '}
                          <strong>+</strong> e escolha <strong>Ler um código QR</strong>. Se preferir,
                          insira a chave de configuração manualmente:
                        </p>

                        <div>
                          <div className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold mb-1">
                            Chave manual (Base32 · TOTP 30s)
                          </div>
                          <div className="flex items-center gap-1.5">
                            <code className="flex-1 px-2.5 py-1.5 rounded bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 font-mono text-xs tracking-wider break-all select-all">
                              {setupData.secret}
                            </code>
                            <button
                              type="button"
                              onClick={handleCopySecret}
                              className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                              title="Copiar chave secreta"
                            >
                              {copiedSecret ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Copiada</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copiar</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Recovery Codes */}
                  <div className="p-3.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-amber-600" />
                        <span>2. Salve seus códigos de recuperação de emergência</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCopyRecoveryCodes}
                          className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 inline-flex items-center gap-1 text-[11px] cursor-pointer"
                        >
                          {copiedCodes ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Copiados</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadRecoveryCodes}
                          className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 inline-flex items-center gap-1 text-[11px] cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Baixar .txt</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] text-gray-600 dark:text-gray-400">
                      Cada código abaixo pode ser usado uma única vez caso você perca acesso ao seu celular.
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {setupData.recoveryCodes.map(code => (
                        <code
                          key={code}
                          className="px-2 py-1 rounded bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 font-mono text-center text-xs font-semibold tracking-wider select-all"
                        >
                          {code}
                        </code>
                      ))}
                    </div>

                    <label className="flex items-center gap-2 pt-1 cursor-pointer text-[11px] font-medium text-gray-800 dark:text-gray-200">
                      <input
                        type="checkbox"
                        checked={savedCodesConfirmed}
                        onChange={e => setSavedCodesConfirmed(e.target.checked)}
                        className="rounded text-[#3366cc]"
                      />
                      <span>
                        Confirmo que salvei meus códigos de recuperação em um local seguro.
                      </span>
                    </label>
                  </div>

                  {/* Step 3: Verify 6-digit code */}
                  <div className="p-3.5 rounded border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 space-y-2.5">
                    <label
                      htmlFor="totp-enroll-code"
                      className="block font-bold text-gray-900 dark:text-gray-100"
                    >
                      3. Digite o código de 6 dígitos exibido no Google Autenticador:
                    </label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <input
                        id="totp-enroll-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={codeInput}
                        onChange={e => setCodeInput(e.target.value.replace(/\D+/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="w-full sm:w-44 px-3 py-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 font-mono text-lg tracking-[0.35em] text-center focus:outline-hidden focus:border-[#3366cc]"
                        autoFocus
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 px-4 py-2.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Validando e ativando...</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-4 h-4" />
                            <span>Ativar Google Autenticador e entrar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {submitError && (
                    <div className="p-3 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{submitError}</span>
                    </div>
                  )}
                </form>
              ) : null}
            </>
          )}

          {/* RETURNING USER VERIFICATION FLOW */}
          {twoFactorGate === 'needs_verification' && (
            <form onSubmit={handleVerifySubmit} className="space-y-4">
              <div className="p-3.5 rounded border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/25 flex items-start gap-2.5 text-blue-950 dark:text-blue-200">
                <Smartphone className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff] shrink-0 mt-0.5" />
                <div className="space-y-1 leading-relaxed">
                  <div className="font-bold">Confirme sua identidade para liberar o acesso</div>
                  <p>
                    {useRecoveryMode
                      ? 'Insira um dos seus códigos de recuperação de 8 caracteres (uso único) para acessar sua conta.'
                      : 'Abra o aplicativo Google Autenticador no seu dispositivo e digite o código atual de 6 dígitos para esta conta.'}
                  </p>
                </div>
              </div>

              {!useRecoveryMode ? (
                <div className="space-y-2">
                  <label
                    htmlFor="totp-verify-code"
                    className="block font-semibold text-gray-800 dark:text-gray-200"
                  >
                    Código do Google Autenticador (6 dígitos):
                  </label>
                  <input
                    id="totp-verify-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={codeInput}
                    onChange={e => setCodeInput(e.target.value.replace(/\D+/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full px-4 py-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 font-mono text-2xl tracking-[0.45em] text-center focus:outline-hidden focus:border-[#3366cc]"
                    autoFocus
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label
                    htmlFor="totp-recovery-code"
                    className="block font-semibold text-gray-800 dark:text-gray-200"
                  >
                    Código de recuperação (8 caracteres):
                  </label>
                  <input
                    id="totp-recovery-code"
                    type="text"
                    maxLength={12}
                    value={recoveryInput}
                    onChange={e => setRecoveryInput(e.target.value.toUpperCase())}
                    placeholder="XXXX-XXXX"
                    className="w-full px-4 py-2.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 font-mono text-lg tracking-widest text-center uppercase focus:outline-hidden focus:border-[#3366cc]"
                    autoFocus
                  />
                </div>
              )}

              {submitError && (
                <div className="p-3 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setUseRecoveryMode(prev => !prev);
                    setSubmitError(null);
                  }}
                  className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-medium cursor-pointer"
                >
                  {useRecoveryMode
                    ? 'Usar código de 6 dígitos do Google Autenticador'
                    : `Usar código de recuperação (${twoFactorRecord?.recoveryCodeCount ?? twoFactorRecord?.recoveryCodeHashes?.length ?? 0} disponíveis)`}
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verificando...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Verificar e entrar</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
