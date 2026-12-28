import React, { useMemo } from 'react';
import { Search, Replace, ChevronUp, ChevronDown, X } from 'lucide-react';

interface EditorFindReplaceBarProps {
  content: string;
  findQuery: string;
  replaceQuery: string;
  caseSensitive: boolean;
  onChangeFind: (q: string) => void;
  onChangeReplace: (q: string) => void;
  onToggleCase: () => void;
  onFindNext: (direction: 'next' | 'prev') => void;
  onReplaceOne: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
  canEdit: boolean;
}

export const EditorFindReplaceBar: React.FC<EditorFindReplaceBarProps> = ({
  content,
  findQuery,
  replaceQuery,
  caseSensitive,
  onChangeFind,
  onChangeReplace,
  onToggleCase,
  onFindNext,
  onReplaceOne,
  onReplaceAll,
  onClose,
  canEdit,
}) => {
  const matchCount = useMemo(() => {
    if (!findQuery) return 0;
    const haystack = caseSensitive ? content : content.toLowerCase();
    const needle = caseSensitive ? findQuery : findQuery.toLowerCase();
    if (!needle) return 0;
    let count = 0;
    let pos = 0;
    while ((pos = haystack.indexOf(needle, pos)) !== -1) {
      count++;
      pos += needle.length;
      if (count >= 5000) break;
    }
    return count;
  }, [content, findQuery, caseSensitive]);

  return (
    <div className="px-2.5 py-2 bg-[#f1f3f5] dark:bg-gray-900 border-b border-[#a2a9b1] dark:border-gray-700 flex flex-wrap items-center gap-2 text-xs">
      <div className="flex items-center gap-1 flex-1 min-w-[160px]">
        <Search className="w-3.5 h-3.5 text-gray-500 shrink-0" />
        <input
          type="text"
          value={findQuery}
          onChange={e => onChangeFind(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onFindNext(e.shiftKey ? 'prev' : 'next');
            } else if (e.key === 'Escape') {
              onClose();
            }
          }}
          placeholder="Localizar..."
          autoFocus
          className="flex-1 min-w-[100px] px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
        />
        <span className="text-[10px] font-mono text-gray-500 tabular-nums whitespace-nowrap px-1">
          {findQuery ? `${matchCount}` : ''}
        </span>
      </div>

      {canEdit && (
        <div className="flex items-center gap-1 flex-1 min-w-[150px]">
          <Replace className="w-3.5 h-3.5 text-gray-500 shrink-0" />
          <input
            type="text"
            value={replaceQuery}
            onChange={e => onChangeReplace(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') onClose();
            }}
            placeholder="Substituir por..."
            className="flex-1 min-w-[100px] px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
          />
        </div>
      )}

      <div className="flex items-center gap-1 flex-wrap">
        <button
          type="button"
          onClick={onToggleCase}
          className={`px-2 py-1 rounded border font-mono text-[10px] cursor-pointer ${
            caseSensitive
              ? 'bg-[#3366cc] text-white border-[#254b99]'
              : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
          }`}
          title="Diferenciar maiúsculas e minúsculas"
        >
          Aa
        </button>
        <button
          type="button"
          disabled={!findQuery || matchCount === 0}
          onClick={() => onFindNext('prev')}
          className="p-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 cursor-pointer"
          title="Ocorrência anterior"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={!findQuery || matchCount === 0}
          onClick={() => onFindNext('next')}
          className="p-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 cursor-pointer"
          title="Próxima ocorrência"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
        {canEdit && (
          <>
            <button
              type="button"
              disabled={!findQuery || matchCount === 0}
              onClick={onReplaceOne}
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 text-[11px] cursor-pointer"
            >
              Trocar
            </button>
            <button
              type="button"
              disabled={!findQuery || matchCount === 0}
              onClick={onReplaceAll}
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 text-[11px] cursor-pointer"
            >
              Tudo
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 cursor-pointer"
          aria-label="Fechar localizar e substituir"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
