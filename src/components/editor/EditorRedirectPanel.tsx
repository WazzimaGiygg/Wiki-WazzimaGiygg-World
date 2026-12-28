import React, { useMemo, useState } from 'react';
import { CornerDownRight, Trash2, X, Check } from 'lucide-react';
import {
  buildRedirectWikitext,
  extractRedirectTarget,
  stripRedirectDirective,
} from '../../utils/wikitextHelpers';

interface EditorRedirectPanelProps {
  currentSlug: string;
  wikitext: string;
  existingPageSlugs: Set<string>;
  onApply: (nextWikitext: string, suggestedSummary: string) => void;
  onClose: () => void;
}

export const EditorRedirectPanel: React.FC<EditorRedirectPanelProps> = ({
  currentSlug,
  wikitext,
  existingPageSlugs,
  onApply,
  onClose,
}) => {
  const existingRedirect = useMemo(() => extractRedirectTarget(wikitext), [wikitext]);
  const [target, setTarget] = useState(
    existingRedirect ? existingRedirect.slug.replace(/_/g, ' ') : ''
  );
  const [section, setSection] = useState(existingRedirect?.section || '');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const suggestions = useMemo(() => {
    const q = target.trim().toLowerCase();
    const list = Array.from(existingPageSlugs).filter(
      s => s.toLowerCase() !== currentSlug.toLowerCase()
    );
    if (!q) return list.slice(0, 8);
    return list
      .filter(s => s.toLowerCase().includes(q) || s.replace(/_/g, ' ').toLowerCase().includes(q))
      .slice(0, 8);
  }, [target, existingPageSlugs, currentSlug]);

  const handleApplyRedirect = () => {
    const cleanTarget = target.trim();
    if (!cleanTarget) {
      setError('Informe a página de destino do redirecionamento.');
      return;
    }
    const candidateSlug = cleanTarget.replace(/\s+/g, '_');
    if (candidateSlug.toLowerCase() === currentSlug.toLowerCase()) {
      setError('Uma página não pode redirecionar para si mesma.');
      return;
    }
    setError(null);
    const next = buildRedirectWikitext(cleanTarget, section, note);
    onApply(next, `Redirecionamento para [[${cleanTarget}${section.trim() ? `#${section.trim()}` : ''}]]`);
    onClose();
  };

  const handleRemoveRedirect = () => {
    const cleaned = stripRedirectDirective(wikitext).trimStart();
    onApply(
      cleaned || `== Introdução ==\nEscreva o conteúdo do artigo aqui.\n\n[[Categoria:Geral]]`,
      'Remoção de redirecionamento'
    );
    onClose();
  };

  return (
    <div className="p-3 bg-sky-50/70 dark:bg-sky-950/25 border-b border-sky-200 dark:border-sky-800 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-sky-950 dark:text-sky-200">
          <CornerDownRight className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff] shrink-0" />
          <span>Redirecionamento de Página</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 cursor-pointer"
          aria-label="Fechar painel de redirecionamento"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-[11px] text-gray-600 dark:text-gray-400">
        Transforme esta página em um atalho para outro artigo existente usando <code>#REDIRECIONAMENTO [[Destino]]</code>.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] font-medium text-gray-700 dark:text-gray-300 mb-0.5">
            Página de destino
          </label>
          <input
            type="text"
            value={target}
            onChange={e => {
              setTarget(e.target.value);
              setError(null);
            }}
            placeholder="Ex: Página principal"
            className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-gray-700 dark:text-gray-300 mb-0.5">
            Seção (opcional)
          </label>
          <input
            type="text"
            value={section}
            onChange={e => setSection(e.target.value)}
            placeholder="Ex: História"
            className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
          />
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-gray-500">Sugestões:</span>
          {suggestions.map(s => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setTarget(s.replace(/_/g, ' '));
                setError(null);
              }}
              className="px-2 py-0.5 rounded bg-white dark:bg-gray-900 border border-sky-200 dark:border-sky-800 text-[#0645ad] dark:text-[#6ba4ff] hover:bg-sky-100 dark:hover:bg-sky-900/40 cursor-pointer"
            >
              {s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      )}

      <div>
        <input
          type="text"
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="Nota opcional (ex: nome alternativo ou sigla)"
          className="w-full px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
        />
      </div>

      {error && (
        <div className="text-[11px] text-red-700 dark:text-red-300 font-medium">{error}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <code className="text-[11px] font-mono text-gray-700 dark:text-gray-300 truncate">
          {target.trim()
            ? `#REDIRECIONAMENTO [[${target.trim()}${section.trim() ? `#${section.trim()}` : ''}]]`
            : '#REDIRECIONAMENTO [[Destino]]'}
        </code>

        <div className="flex items-center gap-2">
          {existingRedirect && (
            <button
              type="button"
              onClick={handleRemoveRedirect}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-red-300 dark:border-red-800 bg-white dark:bg-gray-900 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 text-[11px] font-medium cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remover redirecionamento</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleApplyRedirect}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-[11px] font-semibold cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Aplicar redirecionamento</span>
          </button>
        </div>
      </div>
    </div>
  );
};
