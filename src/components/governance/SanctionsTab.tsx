import React, { useMemo, useState } from 'react';
import { AlertTriangle, Gavel, Lock, Plus, Search, UserCheck } from 'lucide-react';
import type { SanctionRecord, SanctionStatus, SanctionType } from '../../types/wiki';
import {
  formatGovernanceDate,
  GOVERNANCE_POLICY_OPTIONS,
  resolvePrimaryGovernanceRoleLabel,
  SANCTION_STATUS_LABELS,
  SANCTION_TYPE_LABELS,
} from '../../utils/governance';
import { createSanctionRecord, updateSanctionStatus } from '../../services/governanceService';

interface SanctionsTabProps {
  sanctions: SanctionRecord[];
  isStaff: boolean;
  isBureaucrat: boolean;
  isFounder: boolean;
  currentUserName: string;
  currentUid?: string;
  onAppealSanction: (sanction: SanctionRecord) => void;
  onNavigateToPage: (slug: string) => void;
}

const SANCTION_BADGE: Record<SanctionStatus, string> = {
  ativa: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  suspensa_recurso: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  encerrada: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
  revogada: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
};

export const SanctionsTab: React.FC<SanctionsTabProps> = ({
  sanctions,
  isStaff,
  isBureaucrat,
  isFounder,
  currentUserName,
  currentUid,
  onAppealSanction,
  onNavigateToPage,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);

  // Create form
  const [type, setType] = useState<SanctionType>('advertencia');
  const [targetUsername, setTargetUsername] = useState('');
  const [targetUid, setTargetUid] = useState('');
  const [durationLabel, setDurationLabel] = useState('7 dias');
  const [expiresAt, setExpiresAt] = useState('');
  const [policyCited, setPolicyCited] = useState('Wiki:Política_de_Bloqueio');
  const [publicRationale, setPublicRationale] = useState('');
  const [relatedCaseId, setRelatedCaseId] = useState('');
  const [coiChecked, setCoiChecked] = useState(false);
  const [humanConfirmed, setHumanConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Status update modal inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<SanctionStatus>('revogada');
  const [statusRationale, setStatusRationale] = useState('');
  const [statusPolicy, setStatusPolicy] = useState('Wiki:Conselho_de_Arbitragem');
  const [statusConfirmed, setStatusConfirmed] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sanctions.filter(s => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.code.toLowerCase().includes(q) ||
        s.targetUsername.toLowerCase().includes(q) ||
        s.publicRationale.toLowerCase().includes(q) ||
        s.policyCited.toLowerCase().includes(q)
      );
    });
  }, [sanctions, search, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!coiChecked) {
      setFeedback({ type: 'err', msg: 'Confirme a verificação de conflito de interesse (COI).' });
      return;
    }
    setSubmitting(true);
    try {
      await createSanctionRecord({
        type,
        targetUsername,
        targetUid: targetUid.trim() || undefined,
        publicRationale,
        policyCited,
        durationLabel,
        expiresAt: expiresAt.trim() || undefined,
        relatedCaseId: relatedCaseId.trim() || undefined,
        humanReviewedBy: currentUserName,
        humanReviewedByRole: resolvePrimaryGovernanceRoleLabel({ isFounder, isBureaucrat, isAdmin: isStaff }),
        humanConfirmed,
        coiChecked,
      });
      setTargetUsername('');
      setTargetUid('');
      setPublicRationale('');
      setExpiresAt('');
      setRelatedCaseId('');
      setCoiChecked(false);
      setHumanConfirmed(false);
      setShowForm(false);
      setFeedback({ type: 'ok', msg: 'Sanção registrada com justificativa pública e notificação à página de discussão do usuário.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Erro ao registrar sanção.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent, sanctionId: string) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await updateSanctionStatus({
        sanctionId,
        newStatus,
        rationale: statusRationale,
        policyCited: statusPolicy,
        actorName: currentUserName,
        actorRole: resolvePrimaryGovernanceRoleLabel({ isFounder, isBureaucrat, isAdmin: isStaff }),
        humanConfirmed: statusConfirmed,
      });
      setEditingId(null);
      setStatusRationale('');
      setStatusConfirmed(false);
      setFeedback({ type: 'ok', msg: 'Status da sanção atualizado e registrado no histórico público.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Erro ao atualizar status da sanção.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#f8f9fa] dark:bg-gray-900/70 border border-[#a2a9b1] dark:border-gray-700 rounded p-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <Gavel className="w-4 h-4 text-rose-700 dark:text-rose-400" />
            <span>Registro Formal de Sanções (Revisão Humana Obrigatória)</span>
          </h2>
          <p className="text-[11px] text-gray-600 dark:text-gray-300">
            Não existem punições automáticas nesta wiki. Toda sanção exige revisor humano identificado, justificativa
            objetiva, base normativa e direito formal de recurso.
          </p>
        </div>

        {isStaff && (
          <button
            type="button"
            onClick={() => setShowForm(prev => !prev)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-rose-700 hover:bg-rose-800 text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showForm ? 'Fechar formulário' : 'Registrar sanção'}</span>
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

      {showForm && isStaff && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-gray-800 pb-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Registrar Nova Sanção Revisada por Humano</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Tipo de sanção</span>
              <select
                value={type}
                onChange={e => setType(e.target.value as SanctionType)}
                className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              >
                {Object.entries(SANCTION_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Usuário afetado *</span>
              <input
                type="text"
                required
                value={targetUsername}
                onChange={e => setTargetUsername(e.target.value)}
                placeholder="Nome de usuário"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">UID do usuário (opcional)</span>
              <input
                type="text"
                value={targetUid}
                onChange={e => setTargetUid(e.target.value)}
                placeholder="Para vínculo direto"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Duração *</span>
              <input
                type="text"
                required
                value={durationLabel}
                onChange={e => setDurationLabel(e.target.value)}
                placeholder="Ex.: 7 dias, 30 dias, Indefinido"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Expiração (opcional)</span>
              <input
                type="date"
                value={expiresAt}
                onChange={e => setExpiresAt(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Caso relacionado (opcional)</span>
              <input
                type="text"
                value={relatedCaseId}
                onChange={e => setRelatedCaseId(e.target.value)}
                placeholder="ID ArbCom / referência"
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium">Política violada / base normativa *</span>
            <input
              list="sanction-policy-options"
              required
              value={policyCited}
              onChange={e => setPolicyCited(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
            <datalist id="sanction-policy-options">
              {GOVERNANCE_POLICY_OPTIONS.map(opt => (
                <option key={opt} value={opt} />
              ))}
            </datalist>
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium">
              Justificativa pública (sanitizada — NÃO inclua identidade de denunciantes ou dados pessoais) *
            </span>
            <textarea
              required
              minLength={15}
              rows={3}
              value={publicRationale}
              onChange={e => setPublicRationale(e.target.value)}
              placeholder="Descreva os fundamentos objetivos da medida para que o usuário afetado e a comunidade compreendam a decisão..."
              className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
          </label>

          <div className="space-y-2 text-[11px] bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded p-2.5 text-gray-800 dark:text-gray-200">
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={coiChecked} onChange={e => setCoiChecked(e.target.checked)} className="mt-0.5" />
              <span>Confirmo que não possuo conflito de interesse direto com o usuário afetado.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={humanConfirmed} onChange={e => setHumanConfirmed(e.target.checked)} className="mt-0.5" />
              <span>Confirmo revisão humana integral das evidências e ciência de que este registro não pode ser apagado.</span>
            </label>
          </div>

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
              className="px-3.5 py-1.5 rounded bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
            >
              {submitting ? 'Registrando...' : 'Confirmar e registrar sanção'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filtrar por código, usuário, motivo ou política..."
            className="w-full pl-8 pr-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
        >
          <option value="all">Todos os status</option>
          {Object.entries(SANCTION_STATUS_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-gray-300 dark:border-gray-700 rounded p-8 text-center text-gray-500 dark:text-gray-400">
          Nenhuma sanção registrada até o momento.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(s => {
            const isAffected = Boolean(currentUid && s.targetUid && s.targetUid === currentUid);
            return (
              <article
                key={s.id}
                className={`bg-white dark:bg-gray-900 border rounded p-3.5 space-y-2 ${
                  isAffected ? 'border-[#3366cc] ring-1 ring-[#3366cc]/20' : 'border-[#c8ccd1] dark:border-gray-700'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                        {s.code}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                        {SANCTION_TYPE_LABELS[s.type] || s.type}
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${SANCTION_BADGE[s.status]}`}>
                        {SANCTION_STATUS_LABELS[s.status]}
                      </span>
                      {isAffected && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#3366cc]/10 text-[#0645ad] dark:text-[#6ba4ff] border border-[#3366cc]/30 font-semibold">
                          Afeta sua conta
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                        <Lock className="w-3 h-3" />
                        Sem exclusão
                      </span>
                    </div>
                    <h3 className="text-xs font-bold text-gray-900 dark:text-gray-100">
                      Usuário afetado: <span className="font-serif text-sm">{s.targetUsername}</span> · Duração: {s.durationLabel}
                    </h3>
                  </div>

                  <span className="text-[10px] text-gray-500 dark:text-gray-400 tabular-nums">
                    {formatGovernanceDate(s.createdAt)}
                  </span>
                </div>

                <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {s.publicRationale}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-400">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      <strong className="text-gray-700 dark:text-gray-200">Base:</strong>{' '}
                      <button
                        type="button"
                        onClick={() => onNavigateToPage(s.policyCited)}
                        className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                      >
                        {s.policyCited}
                      </button>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-emerald-600" />
                      Revisado por {s.humanReviewedBy} ({s.humanReviewedByRole})
                    </span>
                    {s.expiresAt && <span>Expira em: {s.expiresAt}</span>}
                  </div>

                  <div className="flex items-center gap-2">
                    {isBureaucrat && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(prev => (prev === s.id ? null : s.id));
                          setNewStatus(s.status === 'ativa' ? 'revogada' : 'encerrada');
                        }}
                        className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-[11px] font-medium cursor-pointer"
                      >
                        Atualizar status (Burocrata)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onAppealSanction(s)}
                      className="px-2.5 py-1 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-[11px] font-medium cursor-pointer"
                    >
                      Contestar / Recorrer
                    </button>
                  </div>
                </div>

                {editingId === s.id && isBureaucrat && (
                  <form
                    onSubmit={e => handleStatusUpdate(e, s.id)}
                    className="mt-2 pt-3 border-t border-gray-200 dark:border-gray-800 space-y-2 bg-gray-50 dark:bg-gray-950/60 p-3 rounded"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={newStatus}
                        onChange={e => setNewStatus(e.target.value as SanctionStatus)}
                        className="px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                      >
                        {Object.entries(SANCTION_STATUS_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={statusPolicy}
                        onChange={e => setStatusPolicy(e.target.value)}
                        placeholder="Política citada"
                        className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                      />
                    </div>
                    <textarea
                      required
                      minLength={15}
                      rows={2}
                      value={statusRationale}
                      onChange={e => setStatusRationale(e.target.value)}
                      placeholder="Justificativa para alteração de status (será publicada no livro de decisões)..."
                      className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs"
                    />
                    <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={statusConfirmed}
                        onChange={e => setStatusConfirmed(e.target.checked)}
                      />
                      <span>Confirmo revisão humana da alteração de status.</span>
                    </label>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 text-[11px] cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-medium cursor-pointer"
                      >
                        Salvar e registrar decisão
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
