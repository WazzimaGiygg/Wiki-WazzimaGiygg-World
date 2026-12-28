import React, { useMemo, useState } from 'react';
import { LayoutTemplate, X, Check, AlertTriangle } from 'lucide-react';
import { ARTICLE_STARTER_TEMPLATES, ArticleStarterTemplate } from '../../utils/articleTemplates';

interface EditorStarterTemplatesModalProps {
  isOpen: boolean;
  pageTitle: string;
  hasExistingContent: boolean;
  onApply: (wikitext: string, suggestedSummary: string) => void;
  onClose: () => void;
}

export const EditorStarterTemplatesModal: React.FC<EditorStarterTemplatesModalProps> = ({
  isOpen,
  pageTitle,
  hasExistingContent,
  onApply,
  onClose,
}) => {
  const [selected, setSelected] = useState<ArticleStarterTemplate>(ARTICLE_STARTER_TEMPLATES[0]);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const previewText = useMemo(
    () => selected.buildWikitext(pageTitle || 'Título do Artigo'),
    [selected, pageTitle]
  );

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (hasExistingContent && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    onApply(previewText, selected.defaultSummary);
    setConfirmReplace(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Modelos de artigos"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded-lg shadow-2xl overflow-hidden text-xs"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#f8f9fa] dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <LayoutTemplate className="w-4 h-4 text-[#3366cc] dark:text-[#6ba4ff] shrink-0" />
            <h2 className="font-serif font-bold text-base text-gray-900 dark:text-gray-100 truncate">
              Modelos de Artigos
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer"
            aria-label="Fechar modelos de artigos"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-gray-200 dark:border-gray-800 p-3 space-y-1.5">
            {ARTICLE_STARTER_TEMPLATES.map(tpl => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSelected(tpl);
                  setConfirmReplace(false);
                }}
                className={`w-full text-left p-2.5 rounded border cursor-pointer transition-colors ${
                  selected.id === tpl.id
                    ? 'bg-blue-50 dark:bg-blue-950/50 border-[#3366cc] dark:border-blue-600'
                    : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <div className="font-semibold text-gray-900 dark:text-gray-100">{tpl.label}</div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                  {tpl.description}
                </div>
              </button>
            ))}
          </div>

          <div className="md:col-span-7 p-4 flex flex-col gap-2 min-h-[260px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                Prévia do esqueleto: {selected.label}
              </span>
              <span className="text-[10px] font-mono text-gray-500 tabular-nums">
                {previewText.split('\n').length} linhas
              </span>
            </div>
            <pre className="flex-1 p-3 rounded border border-gray-200 dark:border-gray-800 bg-[#f8f9fa] dark:bg-gray-950 font-mono text-[11px] text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words overflow-y-auto leading-relaxed">
              {previewText}
            </pre>

            {confirmReplace && (
              <div className="p-2.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span className="text-[11px]">
                  O editor já contém texto. Clique em &ldquo;Substituir conteúdo&rdquo; para aplicar o modelo (você pode desfazer depois com Ctrl+Z).
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-3 bg-[#f8f9fa] dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 font-medium cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded font-semibold text-white cursor-pointer ${
              confirmReplace
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-[#3366cc] hover:bg-[#254b99]'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{confirmReplace ? 'Substituir conteúdo' : 'Aplicar modelo'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
