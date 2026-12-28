import React, { useMemo, useState } from 'react';
import { Columns2, AlignJustify, Eye, Filter } from 'lucide-react';
import {
  collapseUnchangedRows,
  computeDiffStats,
  DiffRow,
} from '../../core/diff';
import { expandWikitextTemplates } from '../../services/templateService';
import { formatBytesCompact, getUtf8ByteSize } from '../../utils/editorDrafts';

export type DiffViewMode = 'split' | 'unified' | 'visual';

interface DiffViewerProps {
  oldText: string;
  newText: string;
  oldLabel: string;
  newLabel: string;
  rows: DiffRow[];
  existingPageSlugs: Set<string>;
  pageTitle?: string;
  pageSlug?: string;
  disabledExtensionIds?: string[];
  defaultMode?: DiffViewMode;
  compact?: boolean;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({
  oldText,
  newText,
  oldLabel,
  newLabel,
  rows,
  existingPageSlugs,
  pageTitle,
  pageSlug,
  disabledExtensionIds,
  defaultMode = 'split',
  compact = false,
}) => {
  const [mode, setMode] = useState<DiffViewMode>(defaultMode);
  const [onlyChanges, setOnlyChanges] = useState<boolean>(rows.length > 24);
  const [visualLayout, setVisualLayout] = useState<'side' | 'after'>('side');

  const stats = useMemo(() => computeDiffStats(rows), [rows]);
  const oldBytes = useMemo(() => getUtf8ByteSize(oldText), [oldText]);
  const newBytes = useMemo(() => getUtf8ByteSize(newText), [newText]);
  const byteDelta = newBytes - oldBytes;

  const displayItems = useMemo(() => {
    if (!onlyChanges) {
      return rows.map((row, index) => ({ kind: 'row' as const, row, index }));
    }
    return collapseUnchangedRows(rows, 2);
  }, [rows, onlyChanges]);

  const visualRendered = useMemo(() => {
    if (mode !== 'visual') return null;
    const opts = {
      pageTitle,
      pageSlug,
      totalPages: existingPageSlugs.size,
      disabledExtensions: disabledExtensionIds,
    };
    return {
      beforeHtml: oldText
        ? expandWikitextTemplates(oldText, existingPageSlugs, opts).html
        : '<p class="text-xs italic text-gray-500">Página inexistente nesta revisão.</p>',
      afterHtml: newText
        ? expandWikitextTemplates(newText, existingPageSlugs, opts).html
        : '<p class="text-xs italic text-gray-500">Conteúdo vazio.</p>',
    };
  }, [mode, oldText, newText, existingPageSlugs, pageTitle, pageSlug, disabledExtensionIds]);

  const hasAnyDiff = stats.added > 0 || stats.deleted > 0 || stats.modified > 0;

  return (
    <div className="space-y-2.5 text-xs">
      {/* Controls & Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-200 dark:border-gray-800">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Modo de comparação">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'split'}
            onClick={() => setMode('split')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              mode === 'split'
                ? 'bg-[#3366cc] text-white border-[#254b99]'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>Lado a lado</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'unified'}
            onClick={() => setMode('unified')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              mode === 'unified'
                ? 'bg-[#3366cc] text-white border-[#254b99]'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <AlignJustify className="w-3.5 h-3.5" />
            <span>Unificado</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'visual'}
            onClick={() => setMode('visual')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              mode === 'visual'
                ? 'bg-[#3366cc] text-white border-[#254b99]'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Visual</span>
          </button>

          {mode !== 'visual' && hasAnyDiff && (
            <button
              type="button"
              onClick={() => setOnlyChanges(prev => !prev)}
              className={`ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                onlyChanges
                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                  : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
              title="Recolher trechos longos sem alterações"
            >
              <Filter className="w-3 h-3" />
              <span>{onlyChanges ? 'Apenas alterações' : 'Todas as linhas'}</span>
            </button>
          )}
        </div>

        {/* Clean plain metadata stats with tabular-nums */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-gray-600 dark:text-gray-400">
          <span className="text-emerald-700 dark:text-emerald-400">+{stats.added}</span>
          <span aria-hidden="true">·</span>
          <span className="text-red-700 dark:text-red-400">-{stats.deleted}</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-700 dark:text-amber-400">~{stats.modified}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              byteDelta > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : byteDelta < 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-gray-500'
            }
          >
            {byteDelta > 0 ? `+${formatBytesCompact(byteDelta)}` : byteDelta < 0 ? `-${formatBytesCompact(Math.abs(byteDelta))}` : '0 B'}
          </span>
        </div>
      </div>

      {!hasAnyDiff ? (
        <div className="p-5 text-center text-xs text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-800 rounded bg-[#f8f9fa] dark:bg-gray-950/50">
          Nenhuma alteração de texto detectada entre as duas versões selecionadas.
        </div>
      ) : mode === 'split' ? (
        <div className={`overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded font-mono text-xs ${compact ? 'max-h-[420px] overflow-y-auto' : ''}`}>
          <table className="w-full min-w-[600px] border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700 font-sans">
                <th className="p-2 w-1/2 text-left text-red-800 dark:text-red-300 font-semibold border-r border-[#a2a9b1] dark:border-gray-700">
                  {oldLabel}
                </th>
                <th className="p-2 w-1/2 text-left text-emerald-800 dark:text-emerald-300 font-semibold">
                  {newLabel}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {displayItems.map(item => {
                if (item.kind === 'collapsed') {
                  return (
                    <tr key={item.key} className="bg-[#f8f9fa] dark:bg-gray-900">
                      <td colSpan={2} className="px-3 py-1 text-center font-sans text-[11px] text-gray-500 dark:text-gray-400">
                        <button
                          type="button"
                          onClick={() => setOnlyChanges(false)}
                          className="hover:underline text-[#0645ad] dark:text-[#6ba4ff] cursor-pointer"
                        >
                          ⋯ {item.count} linha{item.count === 1 ? '' : 's'} sem alterações (mostrar tudo)
                        </button>
                      </td>
                    </tr>
                  );
                }
                const { row, index } = item;
                return (
                  <tr key={index} className="hover:bg-gray-50/70 dark:hover:bg-gray-900/60">
                    <td
                      className={`p-1.5 align-top border-r border-gray-200 dark:border-gray-800 ${
                        row.type === 'deleted' || row.type === 'modified'
                          ? 'bg-[#ffeef0] dark:bg-red-950/40'
                          : 'bg-white dark:bg-[#141824]'
                      }`}
                    >
                      {row.leftContent !== undefined && (
                        <div className="flex items-start gap-2">
                          <span className="text-[10px] text-gray-400 select-none w-7 text-right shrink-0 tabular-nums">
                            {row.leftLineNumber}
                          </span>
                          <span
                            className={`break-words whitespace-pre-wrap min-w-0 ${
                              row.type === 'deleted' || row.type === 'modified'
                                ? 'text-red-900 dark:text-red-200'
                                : 'text-gray-700 dark:text-gray-300'
                            }`}
                            dangerouslySetInnerHTML={{ __html: row.leftDiffHtml || '' }}
                          />
                        </div>
                      )}
                    </td>
                    <td
                      className={`p-1.5 align-top ${
                        row.type === 'added' || row.type === 'modified'
                          ? 'bg-[#e6ffed] dark:bg-emerald-950/40'
                          : 'bg-white dark:bg-[#141824]'
                      }`}
                    >
                      {row.rightContent !== undefined && (
                        <div className="flex items-start gap-2">
                          <span className="text-[10px] text-gray-400 select-none w-7 text-right shrink-0 tabular-nums">
                            {row.rightLineNumber}
                          </span>
                          <span
                            className={`break-words whitespace-pre-wrap min-w-0 ${
                              row.type === 'added' || row.type === 'modified'
                                ? 'text-emerald-900 dark:text-emerald-200'
                                : 'text-gray-700 dark:text-gray-300'
                            }`}
                            dangerouslySetInnerHTML={{ __html: row.rightDiffHtml || '' }}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : mode === 'unified' ? (
        <div className={`overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded font-mono text-xs divide-y divide-gray-100 dark:divide-gray-800 ${compact ? 'max-h-[420px] overflow-y-auto' : ''}`}>
          <div className="px-3 py-1.5 bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700 font-sans text-[11px] flex flex-wrap items-center justify-between gap-2 sticky top-0 z-10">
            <span className="text-red-800 dark:text-red-300 font-medium">− {oldLabel}</span>
            <span className="text-emerald-800 dark:text-emerald-300 font-medium">+ {newLabel}</span>
          </div>
          {displayItems.map(item => {
            if (item.kind === 'collapsed') {
              return (
                <div key={item.key} className="px-3 py-1 text-center font-sans text-[11px] bg-[#f8f9fa] dark:bg-gray-900 text-gray-500">
                  <button
                    type="button"
                    onClick={() => setOnlyChanges(false)}
                    className="hover:underline text-[#0645ad] dark:text-[#6ba4ff] cursor-pointer"
                  >
                    ⋯ {item.count} linha{item.count === 1 ? '' : 's'} sem alterações (mostrar tudo)
                  </button>
                </div>
              );
            }
            const { row, index } = item;
            if (row.type === 'modified') {
              return (
                <React.Fragment key={index}>
                  <div className="flex items-start gap-2 px-2 py-1 bg-[#ffeef0] dark:bg-red-950/40 text-red-900 dark:text-red-200">
                    <span className="w-7 text-right text-[10px] text-gray-400 shrink-0 tabular-nums select-none">
                      {row.leftLineNumber}
                    </span>
                    <span className="w-3 text-center font-bold shrink-0 select-none">−</span>
                    <span className="break-words whitespace-pre-wrap min-w-0" dangerouslySetInnerHTML={{ __html: row.leftDiffHtml || '' }} />
                  </div>
                  <div className="flex items-start gap-2 px-2 py-1 bg-[#e6ffed] dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200">
                    <span className="w-7 text-right text-[10px] text-gray-400 shrink-0 tabular-nums select-none">
                      {row.rightLineNumber}
                    </span>
                    <span className="w-3 text-center font-bold shrink-0 select-none">+</span>
                    <span className="break-words whitespace-pre-wrap min-w-0" dangerouslySetInnerHTML={{ __html: row.rightDiffHtml || '' }} />
                  </div>
                </React.Fragment>
              );
            }
            if (row.type === 'deleted') {
              return (
                <div key={index} className="flex items-start gap-2 px-2 py-1 bg-[#ffeef0] dark:bg-red-950/40 text-red-900 dark:text-red-200">
                  <span className="w-7 text-right text-[10px] text-gray-400 shrink-0 tabular-nums select-none">
                    {row.leftLineNumber}
                  </span>
                  <span className="w-3 text-center font-bold shrink-0 select-none">−</span>
                  <span className="break-words whitespace-pre-wrap min-w-0" dangerouslySetInnerHTML={{ __html: row.leftDiffHtml || '' }} />
                </div>
              );
            }
            if (row.type === 'added') {
              return (
                <div key={index} className="flex items-start gap-2 px-2 py-1 bg-[#e6ffed] dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200">
                  <span className="w-7 text-right text-[10px] text-gray-400 shrink-0 tabular-nums select-none">
                    {row.rightLineNumber}
                  </span>
                  <span className="w-3 text-center font-bold shrink-0 select-none">+</span>
                  <span className="break-words whitespace-pre-wrap min-w-0" dangerouslySetInnerHTML={{ __html: row.rightDiffHtml || '' }} />
                </div>
              );
            }
            return (
              <div key={index} className="flex items-start gap-2 px-2 py-1 bg-white dark:bg-[#141824] text-gray-700 dark:text-gray-300">
                <span className="w-7 text-right text-[10px] text-gray-400 shrink-0 tabular-nums select-none">
                  {row.rightLineNumber ?? row.leftLineNumber}
                </span>
                <span className="w-3 text-center shrink-0 select-none text-gray-300"> </span>
                <span className="break-words whitespace-pre-wrap min-w-0" dangerouslySetInnerHTML={{ __html: row.rightDiffHtml || row.leftDiffHtml || '' }} />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-gray-500 dark:text-gray-400">Exibir:</span>
            <button
              type="button"
              onClick={() => setVisualLayout('side')}
              className={`px-2 py-0.5 rounded border cursor-pointer ${
                visualLayout === 'side'
                  ? 'bg-gray-200 dark:bg-gray-800 border-gray-400 dark:border-gray-600 text-gray-900 dark:text-gray-100 font-medium'
                  : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400'
              }`}
            >
              Antes e depois
            </button>
            <button
              type="button"
              onClick={() => setVisualLayout('after')}
              className={`px-2 py-0.5 rounded border cursor-pointer ${
                visualLayout === 'after'
                  ? 'bg-gray-200 dark:bg-gray-800 border-gray-400 dark:border-gray-600 text-gray-900 dark:text-gray-100 font-medium'
                  : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400'
              }`}
            >
              Somente versão nova
            </button>
          </div>
          <div className={`grid gap-3 ${visualLayout === 'side' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
            {visualLayout === 'side' && (
              <div className="border border-red-200 dark:border-red-900/70 rounded overflow-hidden bg-white dark:bg-[#1a1f2c]">
                <div className="px-3 py-1.5 bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-900/70 text-[11px] font-semibold text-red-800 dark:text-red-300">
                  {oldLabel}
                </div>
                <div
                  className="mw-body-content p-3 max-h-[420px] overflow-y-auto text-sm text-gray-800 dark:text-gray-200"
                  dangerouslySetInnerHTML={{ __html: visualRendered?.beforeHtml || '' }}
                />
              </div>
            )}
            <div className="border border-emerald-200 dark:border-emerald-900/70 rounded overflow-hidden bg-white dark:bg-[#1a1f2c]">
              <div className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-900/70 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                {newLabel}
              </div>
              <div
                className="mw-body-content p-3 max-h-[420px] overflow-y-auto text-sm text-gray-800 dark:text-gray-200"
                dangerouslySetInnerHTML={{ __html: visualRendered?.afterHtml || '' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
