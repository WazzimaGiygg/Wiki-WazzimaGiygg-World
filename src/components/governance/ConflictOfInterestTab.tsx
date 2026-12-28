import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Plus, ShieldAlert } from 'lucide-react';
import type {
  ConflictOfInterestAction,
  ConflictOfInterestCaseKind,
  ConflictOfInterestDeclaration,
  ConflictOfInterestRelationship,
} from '../../types/wiki';
import {
  COI_ACTION_LABELS,
  COI_CASE_KIND_LABELS,
  COI_RELATIONSHIP_LABELS,
  formatGovernanceDate,
  resolvePrimaryGovernanceRoleLabel,
} from '../../utils/governance';
import { submitCoiDeclaration } from '../../services/governanceService';

interface ConflictOfInterestTabProps {
  declarations: ConflictOfInterestDeclaration[];
  isStaff: boolean;
  isBureaucrat: boolean;
  isFounder: boolean;
  isSignedIn: boolean;
  currentUserName: string;
  onLogin: () => void;
}

export const ConflictOfInterestTab: React.FC<ConflictOfInterestTabProps> = ({
  declarations,
  isStaff,
  isBureaucrat,
  isFounder,
  isSignedIn,
  currentUserName,
  onLogin,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [caseKind, setCaseKind] = useState<ConflictOfInterestCaseKind>('arbcom');
  const [caseId, setCaseId] = useState('');
  const [relationshipType, setRelationshipType] = useState<ConflictOfInterestRelationship>('envolvido_direto');
  const [actionTaken, setActionTaken] = useState<ConflictOfInterestAction>('impedido_recusa');
  const [declarationText, setDeclarationText] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await submitCoiDeclaration({
        declarantName: currentUserName,
        declarantRole: resolvePrimaryGovernanceRoleLabel({ isFounder, isBureaucrat, isAdmin: isStaff }),
        caseKind,
        caseId: caseId.trim() || undefined,
        relationshipType,
        declarationText,
        actionTaken,
        isPublic,
        isStaff,
      });
      setCaseId('');
      setDeclarationText('');
      setShowForm(false);
      setFeedback({ type: 'ok', msg: 'Declaração de conflito de interesse registrada permanentemente.' });
    } catch (err) {
      setFeedback({ type: 'err', msg: err instanceof Error ? err.message : 'Erro ao registrar declaração.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#f8f9fa] dark:bg-gray-900/70 border border-[#a2a9b1] dark:border-gray-700 rounded p-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>Declarações de Conflito de Interesse (COI) e Impedimentos</span>
          </h2>
          <p className="text-[11px] text-gray-600 dark:text-gray-300">
            Registro imutável para que administradores, árbitros e colaboradores declarem vínculos, conflitos prévios ou
            autoria de ação original, garantindo imparcialidade nas decisões.
          </p>
        </div>

        {isSignedIn ? (
          <button
            type="button"
            onClick={() => setShowForm(prev => !prev)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showForm ? 'Fechar' : 'Declarar conflito / impedimento'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onLogin}
            className="shrink-0 px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium cursor-pointer"
          >
            Entrar para declarar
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Tipo de procedimento</span>
              <select
                value={caseKind}
                onChange={e => setCaseKind(e.target.value as ConflictOfInterestCaseKind)}
                className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              >
                {Object.entries(COI_CASE_KIND_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Código / ID do caso (opcional)</span>
              <input
                type="text"
                value={caseId}
                onChange={e => setCaseId(e.target.value)}
                placeholder="Ex.: ARB-01 ou REC-2026-..."
                className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-medium">Providência adotada</span>
              <select
                value={actionTaken}
                onChange={e => setActionTaken(e.target.value as ConflictOfInterestAction)}
                className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              >
                {Object.entries(COI_ACTION_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium">Natureza do vínculo / conflito</span>
            <select
              value={relationshipType}
              onChange={e => setRelationshipType(e.target.value as ConflictOfInterestRelationship)}
              className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            >
              {Object.entries(COI_RELATIONSHIP_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 block">
            <span className="text-[11px] font-medium">Descrição da declaração (mínimo 10 caracteres) *</span>
            <textarea
              required
              minLength={10}
              rows={3}
              value={declarationText}
              onChange={e => setDeclarationText(e.target.value)}
              placeholder="Descreva de forma objetiva o motivo do impedimento ou vínculo a ser registrado..."
              className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
          </label>

          <label className="flex items-start gap-2 text-[11px] cursor-pointer">
            <input type="checkbox" checked={isPublic} onChange={e => setIsPublic(e.target.checked)} className="mt-0.5" />
            <span>
              Tornar esta declaração visível publicamente (recomendado para transparência; dados pessoais serão omitidos).
              Se desmarcada, apenas a administração/burocracia poderá lê-la.
            </span>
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
              className="px-3.5 py-1.5 rounded bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-medium cursor-pointer"
            >
              Registrar declaração imutável
            </button>
          </div>
        </form>
      )}

      {declarations.length === 0 ? (
        <div className="border border-dashed border-gray-300 dark:border-gray-700 rounded p-8 text-center text-gray-500 dark:text-gray-400">
          Nenhuma declaração de conflito de interesse registrada.
        </div>
      ) : (
        <div className="space-y-2.5">
          {declarations.map(d => (
            <article
              key={d.id}
              className="bg-white dark:bg-gray-900 border border-[#c8ccd1] dark:border-gray-700 rounded p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-gray-900 dark:text-gray-100">{d.declarantName}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                    {d.declarantRole}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 font-medium">
                    {COI_ACTION_LABELS[d.actionTaken]}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                    {d.isPublic ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    {d.isPublic ? 'Pública' : 'Restrita'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                    <Lock className="w-3 h-3" />
                    Imutável
                  </span>
                </div>
                <span className="text-[10px] text-gray-500 dark:text-gray-400 tabular-nums">
                  {formatGovernanceDate(d.createdAt)}
                </span>
              </div>

              <div className="text-[11px] text-gray-600 dark:text-gray-400">
                <strong>Contexto:</strong> {COI_CASE_KIND_LABELS[d.caseKind]}
                {d.caseId && <> · Ref: <span className="font-mono">{d.caseId}</span></>}
                {' · '}
                <strong>Natureza:</strong> {COI_RELATIONSHIP_LABELS[d.relationshipType]}
              </div>

              <p className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{d.declarationText}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
