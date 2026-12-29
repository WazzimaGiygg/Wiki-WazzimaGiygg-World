import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  History,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldBan,
  AlertTriangle,
} from 'lucide-react';
import type { ImportHistoryRecord } from '../../utils/importCompliance';

interface ImportHistoryPanelProps {
  records: ImportHistoryRecord[];
  loading: boolean;
  onRefresh: () => void;
  onNavigateToPage: (slug: string) => void;
}

function statusMeta(status: ImportHistoryRecord['status']): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'imported':
      return {
        label: 'Importado',
        className:
          'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800',
      };
    case 'duplicate_blocked':
      return {
        label: 'Duplicado bloqueado',
        className:
          'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border-amber-300 dark:border-amber-800',
      };
    case 'license_blocked':
      return {
        label: 'Licença bloqueada',
        className:
          'bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-200 border-red-300 dark:border-red-800',
      };
    default:
      return {
        label: 'Erro',
        className:
          'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200 border-gray-300 dark:border-gray-700',
      };
  }
}

export const ImportHistoryPanel: React.FC<ImportHistoryPanelProps> = ({
  records,
  loading,
  onRefresh,
  onNavigateToPage,
}) => {
  const [filter, setFilter] = useState<'all' | ImportHistoryRecord['status']>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return records;
    return records.filter(r => r.status === filter);
  }, [records, filter]);

  return (
    <section className="p-4 bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h2 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <History className="w-4 h-4 text-[#3366cc]" />
            <span>Histórico Verificável de Importações (Firestore)</span>
          </h2>
          <p className="text-[11px] text-gray-600 dark:text-gray-400">
            Registro imutável (somente inclusão) com origem, autoria original, licença, data e
            responsável pela revisão humana.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>Atualizar histórico</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: `Todos (${records.length})` },
            {
              id: 'imported',
              label: `Importados (${records.filter(r => r.status === 'imported').length})`,
            },
            {
              id: 'duplicate_blocked',
              label: `Duplicados bloqueados (${records.filter(r => r.status === 'duplicate_blocked').length})`,
            },
            {
              id: 'license_blocked',
              label: `Licença bloqueada (${records.filter(r => r.status === 'license_blocked').length})`,
            },
          ] as const
        ).map(opt => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setFilter(opt.id)}
            className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
              filter === opt.id
                ? 'bg-[#3366cc] text-white border-[#254b99]'
                : 'bg-[#f8f9fa] dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading && records.length === 0 ? (
        <div className="py-8 text-center text-gray-500 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Carregando histórico persistente de importações...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-8 text-center text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded">
          Nenhum registro encontrado para este filtro.
        </div>
      ) : (
        <div className="divide-y divide-gray-200 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded">
          {filtered.map((rec, idx) => {
            const st = statusMeta(rec.status);
            return (
              <article
                key={rec.id || `${rec.slug}-${idx}`}
                className="p-3 space-y-1.5 bg-[#f8f9fa]/60 dark:bg-gray-950/60"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase ${st.className}`}
                      >
                        {st.label}
                      </span>
                      <span className="font-bold text-gray-900 dark:text-gray-100">
                        {rec.title}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-[10px] font-semibold text-indigo-800 dark:text-indigo-200">
                        {rec.licenseCode}
                      </span>
                      {rec.humanReviewed && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          Revisado por humano
                        </span>
                      )}
                      {rec.licenseStatus === 'authorized_exception' && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-700 dark:text-amber-300 font-medium">
                          <AlertTriangle className="w-3 h-3" />
                          Autorização formal
                        </span>
                      )}
                      {rec.status === 'license_blocked' && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-red-700 dark:text-red-300 font-medium">
                          <ShieldBan className="w-3 h-3" />
                          Direitos autorais protegidos
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-gray-600 dark:text-gray-400">
                      <span>
                        <strong>Origem:</strong> {rec.sourceName} ({rec.sourceDomain})
                      </span>
                      <span>
                        <strong>Autor original:</strong> {rec.originalAuthor}
                      </span>
                      <span>
                        <strong>Importado por:</strong> {rec.importedBy}
                      </span>
                      <span>
                        <strong>Data:</strong>{' '}
                        {new Date(rec.importedAt).toLocaleString('pt-BR')}
                      </span>
                      {rec.extractedImagesCount > 0 && (
                        <span>
                          <strong>Imagens:</strong> {rec.extractedImagesCount}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {/^https?:\/\//i.test(rec.sourceUrl) && (
                      <a
                        href={rec.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-[#0645ad] dark:text-[#6ba4ff] hover:underline inline-flex items-center gap-1 text-[11px]"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Fonte
                      </a>
                    )}
                    {rec.status === 'imported' && (
                      <button
                        type="button"
                        onClick={() => onNavigateToPage(rec.slug)}
                        className="px-2.5 py-1 rounded bg-[#3366cc] hover:bg-[#254b99] text-white inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                      >
                        Abrir
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    {rec.status === 'duplicate_blocked' && rec.duplicateTargetSlug && (
                      <button
                        type="button"
                        onClick={() => onNavigateToPage(rec.duplicateTargetSlug!)}
                        className="px-2.5 py-1 rounded border border-amber-400 text-amber-900 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/40 inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                      >
                        Ver existente
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {rec.authorizationNote && (
                  <p className="text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded px-2 py-1">
                    <strong>Autorização registrada:</strong> {rec.authorizationNote}
                  </p>
                )}
                {rec.notes && (
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">{rec.notes}</p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="p-2 rounded bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-900/60 text-[11px] text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
        <span>
          Os registros de <code>import_logs</code> são imutáveis no Firestore para garantir
          rastreabilidade completa de fontes, licenças e autores.
        </span>
      </div>
    </section>
  );
};
