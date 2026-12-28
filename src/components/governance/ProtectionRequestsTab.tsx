import React, { useState } from 'react';
import { ExternalLink, Lock, Plus, Shield } from 'lucide-react';
import type {
  PageProtectionRequest,
  PageProtectionRequestStatus,
  PageProtectionRequestType,
} from '../../types/wiki';
import {
  formatGovernanceDate,
  PROTECTION_REQUEST_STATUS_LABELS,
  PROTECTION_REQUEST_TYPE_LABELS,
  resolvePrimaryGovernanceRoleLabel,
} from '../../utils/governance';
import { decideProtectionRequest, submitProtectionRequest } from '../../services/governanceService';
import { slugify } from '../../core/parser';

interface ProtectionRequestsTabProps {
  requests: PageProtectionRequest[];
  isStaff: boolean;
  isBureaucrat: boolean;
  isFounder: boolean;
  isSignedIn: boolean;
  currentUserName: string;
  onNavigateToPage: (slug: string) => void;
  onLogin: () => void;
}

const REQ_BADGE: Record<PageProtectionRequestStatus, string> = {
  pendente: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  em_analise: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
  aprovado: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  indeferido: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
};

export const ProtectionRequestsTab: React.FC<ProtectionRequestsTabProps> = ({
  requests,
  isStaff,
  isBureaucrat,
  isFounder,
  isSignedIn,
  currentUserName,
  onNavigateToPage,
  onLogin,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [pageTitle, setPageTitle] = useState('');
  const [requestType, setRequestType] = useState<PageProtectionRequestType>('semi_protecao');
  const [requestedDuration, setRequestedDuration] = useState('7 dias');
  const [justification, setJustification] = useState('');
  const [evidenceLinks, setEvidenceLinks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [decisionStatus, setDecisionStatus] = useState<PageProtectionRequestStatus>('aprovado');
  const [decisionRationale, setDecisionRationale] = useState('');
  const [humanConfirmed, setHumanConfirmed] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const cleanTitle = pageTitle.trim();
      await submitProtectionRequest({
        pageSlug: slugify(cleanTitle),
        pageTitle: cleanTitle,
        requestType,
        justification,
        evidenceLinks: evidenceLinks.trim() || undefined,
        requestedDuration: requestedDuration.trim() || undefined,
        requesterName: currentUserName,
      });
      setPageTitle('');
      setJustification('');
      setEvidenceLinks('');
      setShowForm(false);
      setFeedback({ type: 'ok', msg: 'Pedido de proteção enviado para análise pública dos administradores.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Erro ao enviar pedido.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecide = async (e: React.FormEvent, requestId: string) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await decideProtectionRequest({
        requestId,
        newStatus: decisionStatus,
        decisionRationale,
        decidedBy: currentUserName,
        decidedByRole: resolvePrimaryGovernanceRoleLabel({ isFounder, isBureaucrat, isAdmin: isStaff }),
        humanConfirmed,
      });
      setDecidingId(null);
      setDecisionRationale('');
      setHumanConfirmed(false);
      setFeedback({
        type: 'ok',
        msg: 'Parecer salvo. Caso aprovado, aplique também o nível de proteção desejado em Especial:Páginas_protegidas.',
      });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Erro ao decidir pedido.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#f8f9fa] dark:bg-gray-900/70 border border-[#a2a9b1] dark:border-gray-700 rounded p-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff]" />
            <span>Pedidos de Proteção e Desproteção de Páginas</span>
          </h2>
          <p className="text-[11px] text-gray-600 dark:text-gray-300">
            Solicite semiproteção, proteção total, redução ou desproteção de artigos com justificativa verificável.
            Todas as deliberações ficam registradas permanentemente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateToPage('Especial:Páginas_protegidas')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-medium text-[#0645ad] dark:text-[#6ba4ff] cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Páginas protegidas</span>
          </button>

          {isSignedIn ? (
            <button
              type="button"
              onClick={() => setShowForm(prev => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showForm ? 'Fechar' : 'Solicitar proteção'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogin}
              className="px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-xs font-medium cursor-pointer"
            >
              Entrar para solicitar
            </button>
          )}
        </div>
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block md:col-span-1">
              <span className="text-[11px] font-medium">Título da página *</span>
              <input
                type="text"
                required
                value={pageTitle}
                onChange={e => setPageTitle(e.target.value)}
                placeholder="Ex.: Página principal"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Tipo de pedido</span>
              <select
                value={requestType}
                onChange={e => setRequestType(e.target.value as PageProtectionRequestType)}
                className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              >
                {Object.entries(PROTECTION_REQUEST_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Duração sugerida</span>
              <input
                type="text"
                value={requestedDuration}
                onChange={e => setRequestedDuration(e.target.value)}
                placeholder="Ex.: 7 dias, 1 mês"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium">Justificativa técnica / editorial (mínimo 15 caracteres) *</span>
            <textarea
              required
              minLength={15}
              rows={3}
              value={justification}
              onChange={e => setJustification(e.target.value)}
              placeholder="Descreva vandalismo persistente, guerra de edições ou motivo para liberar edição..."
              className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium">Links/revisões de evidência (opcional)</span>
            <input
              type="text"
              value={evidenceLinks}
              onChange={e => setEvidenceLinks(e.target.value)}
              placeholder="IDs de revisões ou páginas de discussão"
              className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-3.5 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
            >
              Enviar pedido
            </button>
          </div>
        </form>
      )}

      {requests.length === 0 ? (
        <div className="border border-dashed border-gray-300 dark:border-gray-700 rounded p-8 text-center text-gray-500 dark:text-gray-400">
          Nenhum pedido de proteção registrado até o momento.
        </div>
      ) : (
        <div className="space-y-2.5">
          {requests.map(req => (
            <article
              key={req.id}
              className="bg-white dark:bg-gray-900 border border-[#c8ccd1] dark:border-gray-700 rounded p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                      {PROTECTION_REQUEST_TYPE_LABELS[req.requestType]}
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${REQ_BADGE[req.status]}`}>
                      {PROTECTION_REQUEST_STATUS_LABELS[req.status]}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                      <Lock className="w-3 h-3" />
                      Auditável
                    </span>
                  </div>
                  <h3 className="text-sm font-serif font-bold">
                    <button
                      type="button"
                      onClick={() => onNavigateToPage(req.pageSlug)}
                      className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                    >
                      {req.pageTitle}
                    </button>
                  </h3>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    Solicitante: <strong>{req.requesterName}</strong>
                    {req.requestedDuration && <> · Duração sugerida: {req.requestedDuration}</>}
                  </div>
                </div>
                <span className="text-[10px] text-gray-500 dark:text-gray-400 tabular-nums">
                  {formatGovernanceDate(req.createdAt)}
                </span>
              </div>

              <p className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{req.justification}</p>

              {req.evidenceLinks && (
                <div className="text-[11px] text-gray-600 dark:text-gray-400">
                  <strong>Evidências:</strong> {req.evidenceLinks}
                </div>
              )}

              {req.decisionRationale && (
                <div className="p-2.5 rounded bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 text-xs space-y-0.5">
                  <div className="font-bold text-gray-800 dark:text-gray-200">
                    Parecer ({req.decidedBy || 'Administração'}):
                  </div>
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{req.decisionRationale}</p>
                </div>
              )}

              {isStaff && (
                <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDecidingId(prev => (prev === req.id ? null : req.id));
                      setDecisionStatus(req.status === 'pendente' ? 'aprovado' : req.status);
                    }}
                    className="px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] font-medium cursor-pointer"
                  >
                    {decidingId === req.id ? 'Fechar análise' : 'Emitir parecer'}
                  </button>
                </div>
              )}

              {decidingId === req.id && isStaff && (
                <form
                  onSubmit={e => handleDecide(e, req.id)}
                  className="bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 rounded p-3 space-y-2"
                >
                  <select
                    value={decisionStatus}
                    onChange={e => setDecisionStatus(e.target.value as PageProtectionRequestStatus)}
                    className="px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                  >
                    {Object.entries(PROTECTION_REQUEST_STATUS_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <textarea
                    required={decisionStatus === 'aprovado' || decisionStatus === 'indeferido'}
                    minLength={decisionStatus === 'aprovado' || decisionStatus === 'indeferido' ? 15 : 0}
                    rows={2}
                    value={decisionRationale}
                    onChange={e => setDecisionRationale(e.target.value)}
                    placeholder="Justificativa pública da decisão (mínimo 15 caracteres para aprovar/indeferir)..."
                    className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                  />
                  <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                    <input type="checkbox" checked={humanConfirmed} onChange={e => setHumanConfirmed(e.target.checked)} />
                    <span>Confirmo revisão humana do histórico da página antes desta decisão.</span>
                  </label>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setDecidingId(null)}
                      className="px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 text-[11px] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3 py-1 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-[11px] font-medium cursor-pointer"
                    >
                      Salvar parecer
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
