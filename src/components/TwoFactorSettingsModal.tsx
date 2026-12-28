import React, { useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Smartphone,
  X,
  Copy,
  Check,
  Download,
  RefreshCw,
  Loader2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import {
  regenerateRecoveryCodes,
  requestTotpSetup,
  rotateTotpSecret,
  TotpSetupResponse,
} from '../services/twoFactorService';

export const TwoFactorSettingsModal: React.FC = () => {
  const {
    isTwoFactorSecurityOpen,
    closeTwoFactorSecurity,
    twoFactorRecord,
    firebaseAuthUser,
    currentUser,
    updateTwoFactorRecordState,
  } = useWiki();

  const [regenCode, setRegenCode] = useState('');
  const [newRecoveryCodes, setNewRecoveryCodes] = useState<string[] | null>(null);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const [rotateSetup, setRotateSetup] = useState<TotpSetupResponse | null>(null);
  const [rotateCurrentCode, setRotateCurrentCode] = useState('');
  const [rotateVerifyCode, setRotateVerifyCode] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);

  const [busyAction, setBusyAction] = useState<'regen' | 'setup_rotate' | 'confirm_rotate' | null>(
    null
  );
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!isTwoFactorSecurityOpen || currentUser.isAnonymous || !twoFactorRecord || !firebaseAuthUser) {
    return null;
  }

  const handleClose = () => {
    setRegenCode('');
    setNewRecoveryCodes(null);
    setRotateSetup(null);
    setRotateCurrentCode('');
    setRotateVerifyCode('');
    setFeedback(null);
    closeTwoFactorSecurity();
  };

  const handleRegenerateCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = regenCode.replace(/\D+/g, '');
    if (clean.length !== 6) {
      setFeedback({
        type: 'err',
        text: 'Informe o código atual de 6 dígitos do Google Autenticador para gerar novos códigos de recuperação.',
      });
      return;
    }

    setBusyAction('regen');
    setFeedback(null);
    try {
      const result = await regenerateRecoveryCodes({
        user: firebaseAuthUser,
        existingRecord: twoFactorRecord,
        currentTotpCode: clean,
      });
      updateTwoFactorRecordState(result.record);
      setNewRecoveryCodes(result.plainCodes);
      setRegenCode('');
      setFeedback({
        type: 'ok',
        text: 'Novos códigos de recuperação gerados e salvos. Os códigos anteriores foram invalidados.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao regenerar códigos de recuperação.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleStartRotate = async () => {
    setBusyAction('setup_rotate');
    setFeedback(null);
    try {
      const setup = await requestTotpSetup(
        firebaseAuthUser.email || firebaseAuthUser.displayName || firebaseAuthUser.uid,
        firebaseAuthUser,
        'rotate'
      );
      setRotateSetup(setup);
      setRotateCurrentCode('');
      setRotateVerifyCode('');
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Não foi possível preparar a nova chave 2FA.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmRotate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rotateSetup) return;
    const cleanCurrent = rotateCurrentCode.replace(/\D+/g, '');
    const cleanNew = rotateVerifyCode.replace(/\D+/g, '');
    if (cleanCurrent.length !== 6) {
      setFeedback({
        type: 'err',
        text: 'Digite o código atual de 6 dígitos do Google Autenticador antigo para autorizar a troca.',
      });
      return;
    }
    if (cleanNew.length !== 6) {
      setFeedback({
        type: 'err',
        text: 'Digite o código de 6 dígitos gerado no novo dispositivo.',
      });
      return;
    }

    setBusyAction('confirm_rotate');
    setFeedback(null);
    try {
      const updated = await rotateTotpSecret({
        user: firebaseAuthUser,
        existingRecord: twoFactorRecord,
        pendingEnrollmentToken: rotateSetup.pendingEnrollmentToken,
        currentCode: cleanCurrent,
        newCode: cleanNew,
      });
      updateTwoFactorRecordState(updated);
      setNewRecoveryCodes(rotateSetup.recoveryCodes);
      setRotateSetup(null);
      setRotateCurrentCode('');
      setRotateVerifyCode('');
      setFeedback({
        type: 'ok',
        text: 'Chave do Google Autenticador atualizada com sucesso! Salve os novos códigos de recuperação exibidos abaixo.',
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Código de confirmação inválido.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadCodes = (codes: string[]) => {
    const content = [
      `WikiWazzimaGiygg - Códigos de Recuperação (Google Autenticador 2FA)`,
      `Usuário: ${currentUser.username}`,
      `Atualizado em: ${new Date().toLocaleString('pt-BR')}`,
      ``,
      ...codes.map((c, i) => `${i + 1}. ${c}`),
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wikiwazzimagiygg-2fa-recuperacao-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="two-factor-settings-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded-md shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-3.5 bg-[#f8f9fa] dark:bg-gray-900 border-b border-[#a2a9b1] dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2
              id="two-factor-settings-title"
              className="font-serif font-bold text-base text-gray-900 dark:text-gray-100"
            >
              Segurança da Conta · Google Autenticador (2FA)
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 rounded cursor-pointer"
            aria-label="Fechar janela de segurança 2FA"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-gray-800 dark:text-gray-200 max-h-[78vh] overflow-y-auto">
          {feedback && (
            <div
              className={`p-3 rounded border flex items-start gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Status summary */}
          <div className="p-3.5 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/20 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Google Autenticador Ativo e Obrigatório</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-mono text-[10px]">
                {twoFactorRecord.accountOrigin === 'legacy_migrated'
                  ? 'Conta antiga migrada'
                  : 'Conta nova verificada'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] text-gray-600 dark:text-gray-300">
              <div>
                <span className="text-gray-500 block">Ativado em:</span>
                <strong>{new Date(twoFactorRecord.enrolledAt).toLocaleDateString('pt-BR')}</strong>
              </div>
              <div>
                <span className="text-gray-500 block">Última verificação:</span>
                <strong>{new Date(twoFactorRecord.lastVerifiedAt).toLocaleString('pt-BR')}</strong>
              </div>
              <div>
                <span className="text-gray-500 block">Códigos de recuperação:</span>
                <strong>{twoFactorRecord.recoveryCodeCount ?? twoFactorRecord.recoveryCodeHashes.length} restantes</strong>
              </div>
            </div>
          </div>

          {newRecoveryCodes && (
            <div className="p-3.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-amber-950 dark:text-amber-200">
                  Novos códigos de recuperação (uso único):
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(newRecoveryCodes.join('\n'));
                      setCopiedCodes(true);
                      setTimeout(() => setCopiedCodes(false), 2000);
                    }}
                    className="px-2 py-1 rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-900 inline-flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    {copiedCodes ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCodes ? 'Copiados' : 'Copiar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadCodes(newRecoveryCodes)}
                    className="px-2 py-1 rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-900 inline-flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Baixar .txt</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {newRecoveryCodes.map(c => (
                  <code
                    key={c}
                    className="px-2 py-1 rounded bg-white dark:bg-gray-950 border border-amber-200 dark:border-amber-800 font-mono text-center font-semibold select-all"
                  >
                    {c}
                  </code>
                ))}
              </div>
            </div>
          )}

          {/* Regenerate recovery codes */}
          <form
            onSubmit={handleRegenerateCodes}
            className="p-3.5 rounded border border-gray-200 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 space-y-2.5"
          >
            <div className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-600" />
              <span>Gerar novos códigos de recuperação</span>
            </div>
            <p className="text-[11px] text-gray-600 dark:text-gray-400">
              Substitui os códigos antigos por 8 novos códigos de emergência. Confirme com o código atual de 6 dígitos do Google Autenticador.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={regenCode}
                onChange={e => setRegenCode(e.target.value.replace(/\D+/g, '').slice(0, 6))}
                placeholder="Código 6 dígitos"
                className="w-36 px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 font-mono text-center tracking-widest"
              />
              <button
                type="submit"
                disabled={busyAction !== null}
                className="px-3.5 py-1.5 rounded bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {busyAction === 'regen' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Regenerar códigos</span>
              </button>
            </div>
          </form>

          {/* Rotate device / re-enroll authenticator */}
          <div className="p-3.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff]" />
                  <span>Trocar dispositivo / Reconfigurar Google Autenticador</span>
                </div>
                <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-0.5">
                  Gere um novo QR Code caso deseje vincular um novo celular ao seu perfil.
                </p>
              </div>
              {!rotateSetup && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleStartRotate}
                  className="px-3 py-1.5 rounded border border-[#3366cc] text-[#0645ad] dark:text-[#6ba4ff] hover:bg-blue-50 dark:hover:bg-blue-950/30 font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {busyAction === 'setup_rotate' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Smartphone className="w-3.5 h-3.5" />
                  )}
                  <span>Gerar novo QR Code</span>
                </button>
              )}
            </div>

            {rotateSetup && (
              <form
                onSubmit={handleConfirmRotate}
                className="p-3 rounded border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 space-y-3"
              >
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="p-1.5 bg-white rounded border border-gray-300 shrink-0">
                    <img
                      src={rotateSetup.qrDataUrl}
                      alt="Novo QR Code 2FA"
                      className="w-32 h-32 object-contain"
                    />
                  </div>
                  <div className="flex-1 space-y-2 w-full">
                    <div className="text-[11px] text-gray-700 dark:text-gray-300">
                      Leia este novo QR Code no Google Autenticador e informe o código de 6 dígitos gerado para substituir o vínculo anterior:
                    </div>
                    <div className="flex items-center gap-1.5">
                      <code className="flex-1 px-2 py-1 rounded bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 font-mono text-[11px] break-all select-all">
                        {rotateSetup.secret}
                      </code>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(rotateSetup.secret);
                          setCopiedSecret(true);
                          setTimeout(() => setCopiedSecret(false), 2000);
                        }}
                        className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-[11px] cursor-pointer"
                      >
                        {copiedSecret ? 'Copiada' : 'Copiar'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={rotateCurrentCode}
                    onChange={e => setRotateCurrentCode(e.target.value.replace(/\D+/g, '').slice(0, 6))}
                    placeholder="Código atual (6 dígitos)"
                    className="w-44 px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 font-mono text-center tracking-widest"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={rotateVerifyCode}
                    onChange={e => setRotateVerifyCode(e.target.value.replace(/\D+/g, '').slice(0, 6))}
                    placeholder="Novo código (6 dígitos)"
                    className="w-44 px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 font-mono text-center tracking-widest"
                  />
                  <button
                    type="submit"
                    disabled={busyAction !== null}
                    className="px-3.5 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white font-semibold cursor-pointer"
                  >
                    {busyAction === 'confirm_rotate' ? 'Confirmando...' : 'Confirmar nova chave'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRotateSetup(null);
                      setRotateCurrentCode('');
                      setRotateVerifyCode('');
                    }}
                    className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
