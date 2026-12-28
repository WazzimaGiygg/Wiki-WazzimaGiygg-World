import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, Plus, Scale, ShieldAlert } from 'lucide-react';
import type {
  GovernanceAppeal,
  GovernanceAppealStatus,
  GovernanceAppealTargetKind,
} from '../../types/wiki';
import {
  APPEAL_STATUS_LABELS,
  APPEAL_TARGET_KIND_LABELS,
  evaluateConflictOfInterest,
  formatGovernanceDate,
  GOVERNANCE_POLICY_OPTIONS,
  isFinalAppealStatus,
  resolvePrimaryGovernanceRoleLabel,
} from '../../utils/governance';
import { reviewGovernanceAppeal, submitGovernanceAppeal } from '../../services/governanceService';

export interface PrefilledAppealTarget {
  targetKind: GovernanceAppealTargetKind;
  targetRefId: string;
  targetTitle: string;
  originalActorUid?: string;
  originalActorName?: string;
}

interface AppealsTabProps {
  appeals: GovernanceAppeal[];
  isStaff: boolean;
  isBureaucrat: boolean;
  isFounder: boolean;
  isSignedIn: boolean;
  currentUserName: string;
  currentUid?: string;
  prefilledTarget: PrefilledAppealTarget | null;
  onClearPrefilled: () => void;
  onLogin: () => void;
}

const APPEAL_BADGE: Record<GovernanceAppealStatus, string> = {
  aberto: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
  triagem_coi: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  em_revisao: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
  deferido: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  parcialmente_deferido: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800',
  indeferido: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  arquivado: 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
};

export const AppealsTab: React.FC<AppealsTabProps> = ({
  appeals,
  isStaff,
  isBureaucrat,
  isFounder,
  isSignedIn,
  currentUserName,
  currentUid,
  prefilledTarget,
  onClearPrefilled,
  onLogin,
}) => {
  const [showForm, setShowForm] = useState(Boolean(prefilledTarget));
  const [targetKind, setTargetKind] = useState<GovernanceAppealTargetKind>('sanction');
  const [targetRefId, setTargetRefId] = useState('');
  const [targetTitle, setTargetTitle] = useState('');
  const [originalActorUid, setOriginalActorUid] = useState('');
  const [originalActorName, setOriginalActorName] = useState('');
  const [grounds, setGrounds] = useState('');
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [requestedOutcome, setRequestedOutcome] = useState('Revisão independente e revogação/ajuste da medida');
  const [submitting, setSubmitting] = useState(false);

  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState<GovernanceAppealStatus>('em_revisao');
  const [outcomeRationale, setOutcomeRationale] = useState('');
  const [policyCited, setPolicyCited] = useState('Wiki:Conselho_de_Arbitragem');
  const [humanConfirmed, setHumanConfirmed] = useState(false);
  const [publishPublic, setPublishPublic] = useState(true);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    if (prefilledTarget) {
      setShowForm(true);
      setTargetKind(prefilledTarget.targetKind);
      setTargetRefId(prefilledTarget.targetRefId);
      setTargetTitle(prefilledTarget.targetTitle);
      setOriginalActorUid(prefilledTarget.originalActorUid || '');
      setOriginalActorName(prefilledTarget.originalActorName || '');
    }
  }, [prefilledTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await submitGovernanceAppeal({
        targetKind,
        targetRefId,
        targetTitle,
        appellantName: currentUserName,
        originalActorUid: originalActorUid.trim() || undefined,
        originalActorName: originalActorName.trim() || undefined,
        grounds,
        evidenceSummary: evidenceSummary.trim() || undefined,
        requestedOutcome,
      });
      setGrounds('');
      setEvidenceSummary('');
      setTargetRefId('');
      setTargetTitle('');
      setOriginalActorUid('');
      setOriginalActorName('');
      setShowForm(false);
      onClearPrefilled();
      setFeedback({
        type: 'ok',
        msg: 'Recurso protocolado com sucesso. Um revisor independente (distinto do autor da ação original) fará a análise.',
      });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Erro ao protocolar recurso.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (e: React.FormEvent, appeal: GovernanceAppeal) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await reviewGovernanceAppeal({
        appealId: appeal.id,
        newStatus: reviewStatus,
        outcomeRationale,
        policyCited,
        reviewerName: currentUserName,
        reviewerRole: resolvePrimaryGovernanceRoleLabel({ isFounder, isBureaucrat, isAdmin: isStaff }),
        isFounderBureaucrat: isFounder,
        humanConfirmed,
        publishPublicSummary: publishPublic,
      });
      setReviewingId(null);
      setOutcomeRationale('');
      setHumanConfirmed(false);
      setFeedback({ type: 'ok', msg: 'Parecer de recurso salvo e trilha de participação registrada.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Erro ao atualizar recurso.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#f8f9fa] dark:bg-gray-900/70 border border-[#a2a9b1] dark:border-gray-700 rounded p-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff]" />
            <span>Sistema de Recursos e Contestações</span>
          </h2>
          <p className="text-[11px] text-gray-600 dark:text-gray-300">
            Privacidade preservada: apenas você e revisores autorizados veem os detalhes do recurso. O autor da ação
            original é impedido pelas regras de julgar o próprio recurso (salvo intervenção excepcional do Burocrata Fundador).
          </p>
        </div>

        {isSignedIn ? (
          <button
            type="button"
            onClick={() => setShowForm(prev => !prev)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showForm ? 'Fechar formulário' : 'Novo recurso'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onLogin}
            className="shrink-0 px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-xs font-medium cursor-pointer"
          >
            Entrar para recorrer
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-2.5 rounded border text-xs ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-300'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {showForm && isSignedIn && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded p-4 space-y-3"
        >
          <div className="text-xs font-bold border-b border-gray-200 dark:border-gray-800 pb-2">
            Protocolar Recurso Formal (Contas bloqueadas também podem recorrer)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Objeto do recurso</span>
              <select
                value={targetKind}
                onChange={e => setTargetKind(e.target.value as GovernanceAppealTargetKind)}
                className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              >
                {Object.entries(APPEAL_TARGET_KIND_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Código / ID de referência *</span>
              <input
                type="text"
                required
                value={targetRefId}
                onChange={e => setTargetRefId(e.target.value)}
                placeholder="Ex.: SAN-2026-XXXXXX"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Autor da decisão original (opcional)</span>
              <input
                type="text"
                value={originalActorName}
                onChange={e => setOriginalActorName(e.target.value)}
                placeholder="Ajuda a evitar conflito de interesse"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium">Título / identificação da decisão contestada *</span>
            <input
              type="text"
              required
              value={targetTitle}
              onChange={e => setTargetTitle(e.target.value)}
              placeholder="Ex.: Recurso contra bloqueio temporário por guerra de edições"
              className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium">Fundamentos da contestação (mínimo 20 caracteres) *</span>
            <textarea
              required
              minLength={20}
              rows={4}
              value={grounds}
              onChange={e => setGrounds(e.target.value)}
              placeholder="Explique objetivamente por que entende que a decisão merece revisão, citando contexto, políticas e fatos..."
              className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Links / resumo de evidências (confidencial)</span>
              <textarea
                rows={2}
                value={evidenceSummary}
                onChange={e => setEvidenceSummary(e.target.value)}
                placeholder="Revisões, diffs, páginas de discussão relevantes..."
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Resultado solicitado *</span>
              <textarea
                required
                rows={2}
                value={requestedOutcome}
                onChange={e => setRequestedOutcome(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                onClearPrefilled();
              }}
              className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-3.5 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
            >
              {submitting ? 'Protocolando...' : 'Protocolar recurso'}
            </button>
          </div>
        </form>
      )}

      {!isSignedIn ? (
        <div className="border border-dashed border-gray-300 dark:border-gray-700 rounded p-8 text-center text-gray-500 dark:text-gray-400">
          Faça login com conta verificada para consultar ou protocolar seus recursos.
        </div>
      ) : appeals.length === 0 ? (
        <div className="border border-dashed border-gray-300 dark:border-gray-700 rounded p-8 text-center text-gray-500 dark:text-gray-400">
          {isStaff ? 'Nenhum recurso registrado no momento.' : 'Você ainda não protocolou nenhum recurso.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {appeals.map(ap => {
            const coi = evaluateConflictOfInterest({
              reviewerUid: currentUid,
              reviewerName: currentUserName,
              originalActorUid: ap.originalActorUid,
              originalActorName: ap.originalActorName,
              partyUids: [ap.appellantUid],
              partyNames: [ap.appellantName],
              isFounderBureaucrat: isFounder,
            });
            return (
              <article
                key={ap.id}
                className="bg-white dark:bg-gray-900 border border-[#c8ccd1] dark:border-gray-700 rounded p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#0645ad] dark:text-[#6ba4ff] tabular-nums">
                        {ap.code}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                        {APPEAL_TARGET_KIND_LABELS[ap.targetKind]}
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${APPEAL_BADGE[ap.status]}`}>
                        {APPEAL_STATUS_LABELS[ap.status]}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                        <Lock className="w-3 h-3" />
                        Acesso restrito
                      </span>
                    </div>
                    <h3 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100">
                      {ap.targetTitle}
                    </h3>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      Recorrente: <strong>{ap.appellantName}</strong> · Ref: <span className="font-mono">{ap.targetRefId}</span>
                      {ap.originalActorName && <> · Ação original: {ap.originalActorName}</>}
                    </div>
                  </div>

                  <span className="text-[10px] text-gray-500 dark:text-gray-400 tabular-nums">
                    {formatGovernanceDate(ap.createdAt)}
                  </span>
                </div>

                <div className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  <strong className="text-gray-800 dark:text-gray-100">Fundamentos: </strong>
                  {ap.grounds}
                </div>

                {ap.evidenceSummary && (
                  <div className="text-[11px] text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-950/60 p-2 rounded border border-gray-200 dark:border-gray-800">
                    <strong>Evidências: </strong>{ap.evidenceSummary}
                  </div>
                )}

                <div className="text-[11px] text-gray-600 dark:text-gray-400">
                  <strong>Resultado solicitado: </strong>{ap.requestedOutcome}
                </div>

                {ap.outcomeRationale && (
                  <div className="p-2.5 rounded bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 text-xs text-gray-800 dark:text-gray-200 space-y-1">
                    <div className="font-bold flex items-center gap-1 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Parecer ({ap.assignedReviewer || 'Revisor independente'}):</span>
                    </div>
                    <p className="whitespace-pre-wrap">{ap.outcomeRationale}</p>
                    {ap.policyCited && <div className="text-[10px] text-gray-600 dark:text-gray-400">Base: {ap.policyCited}</div>}
                  </div>
                )}

                {isStaff && (
                  <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
                    {coi.hasConflict && (
                      <div className="flex items-start gap-2 p-2 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200">
                        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <strong>Alerta de Conflito de Interesse (COI):</strong> {coi.reasons.join(' ')}
                          {!coi.canDecide && ' — Você não pode emitir veredito final neste recurso.'}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setReviewingId(prev => (prev === ap.id ? null : ap.id));
                          setReviewStatus(ap.status === 'aberto' ? 'em_revisao' : 'deferido');
                        }}
                        className="px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] font-medium cursor-pointer"
                      >
                        {reviewingId === ap.id ? 'Fechar análise' : 'Analisar / Decidir'}
                      </button>
                    </div>

                    {reviewingId === ap.id && (
                      <form
                        onSubmit={e => handleReview(e, ap)}
                        className="bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 rounded p-3 space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select
                            value={reviewStatus}
                            onChange={e => setReviewStatus(e.target.value as GovernanceAppealStatus)}
                            className="px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                          >
                            {Object.entries(APPEAL_STATUS_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>
                                {label}
                              </option>
                            ))}
                          </select>
                          <input
                            list="appeal-policy-options"
                            value={policyCited}
                            onChange={e => setPolicyCited(e.target.value)}
                            placeholder="Política / regimento"
                            className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                          />
                          <datalist id="appeal-policy-options">
                            {GOVERNANCE_POLICY_OPTIONS.map(opt => (
                              <option key={opt} value={opt} />
                            ))}
                          </datalist>
                        </div>

                        <textarea
                          required={isFinalAppealStatus(reviewStatus)}
                          minLength={isFinalAppealStatus(reviewStatus) ? 15 : 0}
                          rows={3}
                          value={outcomeRationale}
                          onChange={e => setOutcomeRationale(e.target.value)}
                          placeholder="Fundamentação do parecer humano independente..."
                          className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                        />

                        {isFinalAppealStatus(reviewStatus) && (
                          <div className="space-y-1.5 text-[11px]">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={humanConfirmed}
                                onChange={e => setHumanConfirmed(e.target.checked)}
                              />
                              <span>Confirmo revisão humana independente sem conflito de interesse.</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={publishPublic}
                                onChange={e => setPublishPublic(e.target.checked)}
                              />
                              <span>Publicar resumo sanitizado no livro de decisões (sem evidências confidenciais).</span>
                            </label>
                          </div>
                        )}

                        {isFinalAppealStatus(reviewStatus) && !coi.canDecide && (
                          <div className="text-[11px] text-rose-700 dark:text-rose-400 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Decisão final bloqueada por conflito de interesse (autor original).</span>
                          </div>
                        )}

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReviewingId(null)}
                            className="px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 text-[11px] cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={submitting || (isFinalAppealStatus(reviewStatus) && !coi.canDecide)}
                            className="px-3 py-1 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white text-[11px] font-medium cursor-pointer"
                          >
                            Salvar parecer
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
