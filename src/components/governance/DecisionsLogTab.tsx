import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileText, Lock, Plus, Search, ShieldCheck } from 'lucide-react';
import type {
  GovernanceDecision,
  GovernanceDecisionKind,
  GovernanceDecisionStatus,
} from '../../types/wiki';
import {
  DECISION_KIND_LABELS,
  formatGovernanceDate,
  GOVERNANCE_POLICY_OPTIONS,
  resolvePrimaryGovernanceRoleLabel,
} from '../../utils/governance';
import { publishGovernanceDecision } from '../../services/governanceService';

interface DecisionsLogTabProps {
  decisions: GovernanceDecision[];
  isStaff: boolean;
  isBureaucrat: boolean;
  isFounder: boolean;
  currentUserName: string;
  onNavigateToPage: (slug: string) => void;
  onContestDecision: (decision: GovernanceDecision) => void;
}

const STATUS_BADGE: Record<GovernanceDecisionStatus, string> = {
  vigente: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  em_recurso: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  revogada: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  cumprida: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
  arquivada: 'bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
};

const STATUS_LABEL: Record<GovernanceDecisionStatus, string> = {
  vigente: 'Vigente',
  em_recurso: 'Em recurso',
  revogada: 'Revogada',
  cumprida: 'Cumprida',
  arquivada: 'Arquivada',
};

export const DecisionsLogTab: React.FC<DecisionsLogTabProps> = ({
  decisions,
  isStaff,
  isBureaucrat,
  isFounder,
  currentUserName,
  onNavigateToPage,
  onContestDecision,
}) => {
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showPublishForm, setShowPublishForm] = useState(false);

  const [kind, setKind] = useState<GovernanceDecisionKind>('policy');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [basisPolicy, setBasisPolicy] = useState(GOVERNANCE_POLICY_OPTIONS[0]);
  const [targetUsername, setTargetUsername] = useState('');
  const [relatedId, setRelatedId] = useState('registro-direto');
  const [coiChecked, setCoiChecked] = useState(false);
  const [humanConfirmed, setHumanConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return decisions.filter(d => {
      if (kindFilter !== 'all' && d.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        d.basisPolicy.toLowerCase().includes(q) ||
        (d.targetUsername || '').toLowerCase().includes(q) ||
        d.decidedBy.toLowerCase().includes(q)
      );
    });
  }, [decisions, search, kindFilter, statusFilter]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!coiChecked) {
      setFeedback({ type: 'err', msg: 'Confirme a verificação de conflito de interesse (COI) antes de publicar.' });
      return;
    }
    setSubmitting(true);
    try {
      await publishGovernanceDecision({
        kind,
        title,
        summary,
        basisPolicy,
        relatedCollection: 'manual_governance',
        relatedId: relatedId.trim() || 'registro-direto',
        targetUsername: targetUsername.trim() || undefined,
        status: 'vigente',
        decidedBy: currentUserName,
        decidedByRole: resolvePrimaryGovernanceRoleLabel({ isFounder, isBureaucrat, isAdmin: isStaff }),
        coiChecked,
        humanConfirmed,
      });
      setTitle('');
      setSummary('');
      setTargetUsername('');
      setRelatedId('registro-direto');
      setCoiChecked(false);
      setHumanConfirmed(false);
      setShowPublishForm(false);
      setFeedback({ type: 'ok', msg: 'Decisão pública registrada de forma imutável no livro de transparência.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Erro ao publicar decisão.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#f8f9fa] dark:bg-gray-900/70 border border-[#a2a9b1] dark:border-gray-700 rounded p-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff]" />
            <span>Livro Público de Decisões Administrativas</span>
          </h2>
          <p className="text-[11px] text-gray-600 dark:text-gray-300">
            Registro cronológico, imutável e sanitizado (e-mails, IPs e dados privados são automaticamente omitidos).
            Nenhum administrador pode apagar decisões já publicadas.
          </p>
        </div>

        {isStaff && (
          <button
            type="button"
            onClick={() => setShowPublishForm(prev => !prev)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showPublishForm ? 'Fechar formulário' : 'Registrar decisão'}</span>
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

      {showPublishForm && isStaff && (
        <form
          onSubmit={handlePublish}
          className="bg-white dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded p-4 space-y-3"
        >
          <div className="text-xs font-bold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-gray-800 pb-2">
            Publicar Decisão Administrativa (Imutável — sem exclusão)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">Tipo de decisão</span>
              <select
                value={kind}
                onChange={e => setKind(e.target.value as GovernanceDecisionKind)}
                className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              >
                {Object.entries(DECISION_KIND_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block md:col-span-2">
              <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">Título público</span>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Ex.: Deliberação sobre guerra de edições em artigo principal"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block md:col-span-1">
              <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">Política / Regimento citado</span>
              <input
                list="gov-policy-options"
                required
                value={basisPolicy}
                onChange={e => setBasisPolicy(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
              <datalist id="gov-policy-options">
                {GOVERNANCE_POLICY_OPTIONS.map(opt => (
                  <option key={opt} value={opt} />
                ))}
              </datalist>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">Usuário afetado (opcional, sem e-mail)</span>
              <input
                type="text"
                value={targetUsername}
                onChange={e => setTargetUsername(e.target.value)}
                placeholder="Nome de usuário"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">Referência de caso/página</span>
              <input
                type="text"
                value={relatedId}
                onChange={e => setRelatedId(e.target.value)}
                placeholder="ID do caso ou slug"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
              Resumo público fundamentado (mínimo 15 caracteres; não inclua dados pessoais ou provas sigilosas)
            </span>
            <textarea
              required
              minLength={15}
              rows={3}
              value={summary}
              onChange={e => setSummary(e.target.value)}
              placeholder="Descreva os fatos objetivos, a política aplicada e o resultado da decisão..."
              className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
          </label>

          <div className="flex flex-col gap-2 text-[11px] text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-950/60 p-2.5 rounded border border-gray-200 dark:border-gray-800">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={coiChecked}
                onChange={e => setCoiChecked(e.target.checked)}
                className="mt-0.5"
              />
              <span>Declaro que verifiquei a ausência de conflito de interesse (COI) pessoal para esta decisão.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={humanConfirmed}
                onChange={e => setHumanConfirmed(e.target.checked)}
                className="mt-0.5"
              />
              <span>Confirmo revisão humana integral desta decisão e ciência de que este registro é permanente.</span>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowPublishForm(false)}
              className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-3.5 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
            >
              {submitting ? 'Publicando...' : 'Publicar decisão imutável'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por código, título, política, usuário ou responsável..."
            className="w-full pl-8 pr-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
          />
        </div>
        <select
          value={kindFilter}
          onChange={e => setKindFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
        >
          <option value="all">Todos os tipos</option>
          {Object.entries(DECISION_KIND_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
        >
          <option value="all">Todos os status</option>
          {Object.entries(STATUS_LABEL).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Decisions list */}
      {filtered.length === 0 ? (
        <div className="border border-dashed border-gray-300 dark:border-gray-700 rounded p-8 text-center text-gray-500 dark:text-gray-400">
          <FileText className="w-7 h-7 mx-auto mb-2 opacity-60" />
          <p className="text-xs">Nenhuma decisão registrada com os filtros atuais.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(dec => (
            <article
              key={dec.id}
              className="bg-white dark:bg-gray-900 border border-[#c8ccd1] dark:border-gray-700 rounded p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#0645ad] dark:text-[#6ba4ff] tabular-nums">
                      {dec.code}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                      {DECISION_KIND_LABELS[dec.kind] || dec.kind}
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${STATUS_BADGE[dec.status] || STATUS_BADGE.vigente}`}>
                      {STATUS_LABEL[dec.status] || dec.status}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400" title="Registro permanente (não pode ser excluído)">
                      <Lock className="w-3 h-3" />
                      Imutável
                    </span>
                  </div>
                  <h3 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 break-words">
                    {dec.title}
                  </h3>
                </div>

                <span className="text-[10px] text-gray-500 dark:text-gray-400 tabular-nums shrink-0">
                  {formatGovernanceDate(dec.createdAt)}
                </span>
              </div>

              <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                {dec.summary}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-400">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    <strong className="font-semibold text-gray-700 dark:text-gray-200">Base:</strong>{' '}
                    <button
                      type="button"
                      onClick={() => onNavigateToPage(dec.basisPolicy)}
                      className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                    >
                      {dec.basisPolicy}
                    </button>
                  </span>
                  <span>
                    <strong className="font-semibold text-gray-700 dark:text-gray-200">Responsável:</strong>{' '}
                    {dec.decidedBy} ({dec.decidedByRole})
                  </span>
                  {dec.targetUsername && (
                    <span>
                      <strong className="font-semibold text-gray-700 dark:text-gray-200">Alvo:</strong>{' '}
                      {dec.targetUsername}
                    </span>
                  )}
                  {dec.coiChecked && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" />
                      COI verificado
                    </span>
                  )}
                  {dec.recusedStaff?.length > 0 && (
                    <span className="text-amber-700 dark:text-amber-400">
                      Impedidos: {dec.recusedStaff.join(', ')}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onContestDecision(dec)}
                  className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] font-medium text-[#0645ad] dark:text-[#6ba4ff] cursor-pointer"
                >
                  Contestar / Recorrer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
