import React, { useMemo, useState } from 'react';
import { X, Copy, Check, Download, Quote } from 'lucide-react';
import { WikiPage } from '../types/wiki';
import {
  buildAllReferenceTypes,
  downloadCitationFile,
  extractCitationMetadataFromWikiPage,
  REFERENCE_FORMAT_LABELS,
  ReferenceFormatId,
} from '../utils/wikiCitations';

interface WikiCitationModalProps {
  page: WikiPage;
  isOpen: boolean;
  onClose: () => void;
}

export const WikiCitationModal: React.FC<WikiCitationModalProps> = ({ page, isOpen, onClose }) => {
  const [activeFilter, setActiveFilter] = useState<'all' | ReferenceFormatId>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const meta = useMemo(() => extractCitationMetadataFromWikiPage(page), [page]);
  const citations = useMemo(() => buildAllReferenceTypes(meta), [meta]);

  if (!isOpen) return null;

  const visibleFormats =
    activeFilter === 'all'
      ? REFERENCE_FORMAT_LABELS
      : REFERENCE_FORMAT_LABELS.filter(f => f.id === activeFilter);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-2xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Citar artigo em todos os formatos de referência"
    >
      <div className="bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded-lg shadow-xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="px-4 py-3 bg-[#f8f9fa] dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-serif font-bold text-base text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Quote className="w-4 h-4 text-[#3366cc] shrink-0" />
              <span className="truncate">Citar &ldquo;{page.title}&rdquo; (Todos os Tipos de Referência)</span>
            </h2>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
              Fonte: <strong>{meta.sourceName}</strong> • Ano: {meta.year}
              {meta.doi ? ` • DOI: ${meta.doi}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 cursor-pointer"
            aria-label="Fechar modal de citações"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Chips */}
        <div className="px-4 py-2.5 bg-white dark:bg-[#1a1f2c] border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer transition-colors ${
              activeFilter === 'all'
                ? 'bg-[#3366cc] text-white border-[#254b99]'
                : 'bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            Todos ({REFERENCE_FORMAT_LABELS.length})
          </button>
          {REFERENCE_FORMAT_LABELS.map(fmt => (
            <button
              key={fmt.id}
              type="button"
              onClick={() => setActiveFilter(fmt.id)}
              className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer transition-colors ${
                activeFilter === fmt.id
                  ? 'bg-[#3366cc] text-white border-[#254b99]'
                  : 'bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {fmt.id.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Citations List */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {visibleFormats.map(fmt => {
            const value = citations[fmt.id];
            const isCode = fmt.id === 'bibtex' || fmt.id === 'ris' || fmt.id === 'wiki';
            return (
              <div
                key={fmt.id}
                className="p-3 rounded border border-gray-200 dark:border-gray-800 bg-[#f8f9fa] dark:bg-gray-900 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-gray-900 dark:text-gray-100">{fmt.name}</span>
                    <span className="ml-2 text-[10px] text-gray-500 dark:text-gray-400">
                      {fmt.subtitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(fmt.id === 'bibtex' || fmt.id === 'ris') && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadCitationFile(
                            value,
                            `${page.slug}.${fmt.id === 'bibtex' ? 'bib' : 'ris'}`,
                            fmt.id === 'bibtex' ? 'application/x-bibtex' : 'application/x-research-info-systems'
                          )
                        }
                        className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>.{fmt.id === 'bibtex' ? 'bib' : 'ris'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy(fmt.id, value)}
                      className="px-2.5 py-1 rounded bg-[#3366cc] hover:bg-[#254b99] text-white inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                    >
                      {copiedId === fmt.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === fmt.id ? 'Copiado!' : 'Copiar'}</span>
                    </button>
                  </div>
                </div>
                <pre
                  className={`p-2.5 rounded bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words leading-relaxed ${
                    isCode ? 'font-mono text-[11px]' : 'font-sans text-xs'
                  }`}
                >
                  {value}
                </pre>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#f8f9fa] dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
          <span className="text-[11px] text-gray-500 dark:text-gray-400">
            Referências geradas no padrão WC5.07.MH.00 (WikiWorldWeb)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadCitationFile(citations.bibtex, `${page.slug}.bib`, 'application/x-bibtex')
              }
              className="px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 inline-flex items-center gap-1 font-medium cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>Baixar BibTeX</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCitationFile(citations.ris, `${page.slug}.ris`, 'application/x-research-info-systems')
              }
              className="px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 inline-flex items-center gap-1 font-medium cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>Baixar RIS</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
