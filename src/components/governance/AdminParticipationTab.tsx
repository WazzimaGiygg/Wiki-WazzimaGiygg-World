import React, { useMemo } from 'react';
import { Activity, Lock, ShieldCheck, Users } from 'lucide-react';
import type { AdminParticipationLog } from '../../types/wiki';
import {
  aggregateAdminParticipation,
  formatGovernanceDate,
  PARTICIPATION_ACTION_LABELS,
} from '../../utils/governance';

interface AdminParticipationTabProps {
  logs: AdminParticipationLog[];
}

export const AdminParticipationTab: React.FC<AdminParticipationTabProps> = ({ logs }) => {
  const summaries = useMemo(() => aggregateAdminParticipation(logs), [logs]);

  return (
    <div className="space-y-4">
      <div className="bg-[#f8f9fa] dark:bg-gray-900/70 border border-[#a2a9b1] dark:border-gray-700 rounded p-3 space-y-0.5">
        <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
          <Activity className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff]" />
          <span>Registro Transparente de Participação da Administração</span>
        </h2>
        <p className="text-[11px] text-gray-600 dark:text-gray-300">
          Resumo público das revisões, decisões, pareceres e declarações de impedimento (COI) registrados pela equipe
          administrativa e burocrática. Nenhuma entrada contém dados pessoais privados ou pode ser removida.
        </p>
      </div>

      {/* Summary table by staff member */}
      <div className="bg-white dark:bg-gray-900 border border-[#c8ccd1] dark:border-gray-700 rounded overflow-hidden">
        <div className="px-3.5 py-2 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 flex items-center gap-1.5 text-xs font-bold">
          <Users className="w-3.5 h-3.5 text-[#0645ad] dark:text-[#6ba4ff]" />
          <span>Participação consolidada (últimos {logs.length} atos registrados)</span>
        </div>

        {summaries.length === 0 ? (
          <div className="p-6 text-center text-xs text-gray-500 dark:text-gray-400">
            Ainda não há registros de participação administrativa.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-[11px] text-gray-500 dark:text-gray-400">
                  <th className="py-2 px-3 font-semibold">Responsável</th>
                  <th className="py-2 px-3 font-semibold">Cargo</th>
                  <th className="py-2 px-3 font-semibold text-right">Atos</th>
                  <th className="py-2 px-3 font-semibold text-right">Recusas COI</th>
                  <th className="py-2 px-3 font-semibold">Última atuação</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map(row => (
                  <tr key={row.actorUid || row.actorName} className="border-b last:border-b-0 border-gray-100 dark:border-gray-800">
                    <td className="py-2 px-3 font-medium text-gray-900 dark:text-gray-100">{row.actorName}</td>
                    <td className="py-2 px-3 text-gray-600 dark:text-gray-400">{row.actorRole}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-[#0645ad] dark:text-[#6ba4ff]">
                      {row.totalActions}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {row.coiRecusalCount}
                    </td>
                    <td className="py-2 px-3 text-[11px] text-gray-500 dark:text-gray-400 tabular-nums">
                      {formatGovernanceDate(row.lastActionAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Chronological immutable ledger */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Linha do Tempo Auditável (Append-Only)</span>
        </div>

        {logs.length === 0 ? (
          <div className="border border-dashed border-gray-300 dark:border-gray-700 rounded p-6 text-center text-xs text-gray-500 dark:text-gray-400">
            Nenhum evento registrado na linha do tempo.
          </div>
        ) : (
          <div className="space-y-1.5">
            {logs.map(entry => (
              <div
                key={entry.id}
                className="bg-white dark:bg-gray-900 border border-[#d8dce2] dark:border-gray-800 rounded px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-gray-900 dark:text-gray-100">{entry.actorName}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                      {PARTICIPATION_ACTION_LABELS[entry.actionType] || entry.actionType}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-gray-400">
                      <Lock className="w-2.5 h-2.5" />
                      Imutável
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600 dark:text-gray-300 break-words">{entry.summary}</p>
                </div>
                <span className="text-[10px] text-gray-500 dark:text-gray-400 tabular-nums shrink-0">
                  {formatGovernanceDate(entry.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
