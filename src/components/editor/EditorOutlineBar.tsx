import React, { useMemo, useState } from 'react';
import { ListTree, ChevronDown, ChevronRight, AlertCircle } from 'lucide-react';
import { extractOutlineFromWikitext, OutlineHeadingItem } from '../../utils/wikitextHelpers';

interface EditorOutlineBarProps {
  wikitext: string;
  onJumpToLine: (item: OutlineHeadingItem) => void;
}

export const EditorOutlineBar: React.FC<EditorOutlineBarProps> = ({ wikitext, onJumpToLine }) => {
  const [open, setOpen] = useState(false);
  const outline = useMemo(() => extractOutlineFromWikitext(wikitext), [wikitext]);
  const warningCount = useMemo(
    () => outline.filter(item => Boolean(item.hasWarning)).length,
    [outline]
  );

  if (outline.length === 0) return null;

  return (
    <div className="mb-2 border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900/90 text-xs overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-gray-100 dark:hover:bg-gray-800/80 cursor-pointer"
      >
        <span className="flex items-center gap-1.5 font-semibold text-gray-800 dark:text-gray-200 tabular-nums">
          <ListTree className="w-3.5 h-3.5 text-[#0645ad] dark:text-[#6ba4ff]" />
          <span>Índice automático ({outline.length} {outline.length === 1 ? 'seção' : 'seções'})</span>
          {warningCount > 0 && (
            <span className="ml-1 inline-flex items-center gap-1 text-[10px] font-normal text-amber-700 dark:text-amber-300">
              <AlertCircle className="w-3 h-3" />
              {warningCount} alerta{warningCount === 1 ? '' : 's'}
            </span>
          )}
        </span>
        {open ? (
          <ChevronDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-gray-500 shrink-0" />
        )}
      </button>

      {open && (
        <nav
          aria-label="Índice automático do artigo"
          className="px-3 py-2 border-t border-gray-200 dark:border-gray-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 max-h-40 overflow-y-auto bg-white dark:bg-[#141824]"
        >
          {outline.map((item, idx) => (
            <button
              key={`${item.id}-${idx}`}
              type="button"
              onClick={() => onJumpToLine(item)}
              className={`text-left py-0.5 flex items-baseline gap-1.5 hover:underline cursor-pointer truncate ${
                item.level === 2
                  ? 'text-[#0645ad] dark:text-[#6ba4ff] font-medium'
                  : item.level === 3
                  ? 'text-gray-700 dark:text-gray-300 pl-3'
                  : 'text-gray-500 dark:text-gray-400 pl-6'
              }`}
              title={item.hasWarning ? `${item.text} — ${item.hasWarning}` : `Ir para a linha ${item.lineNumber}`}
            >
              <span className="font-mono text-[10px] text-gray-400 shrink-0 tabular-nums">
                {item.number}
              </span>
              <span className="truncate">{item.text}</span>
              {item.hasWarning && (
                <AlertCircle className="w-3 h-3 text-amber-500 shrink-0 self-center" />
              )}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
};
