import React, { useMemo, useState } from 'react';
import { AlertTriangle, X, Plus } from 'lucide-react';
import { EDITORIAL_NOTICES, EditorialNoticeDefinition } from '../../utils/articleTemplates';

interface EditorNoticesDrawerProps {
  existingPageSlugs: Set<string>;
  onInsert: (snippet: string) => void;
  onClose: () => void;
}

const GROUPS = [
  { id: 'all', label: 'Todos' },
  { id: 'fontes', label: 'Fontes' },
  { id: 'qualidade', label: 'Qualidade' },
  { id: 'edicao', label: 'Edição' },
  { id: 'navegacao', label: 'Navegação' },
] as const;

export const EditorNoticesDrawer: React.FC<EditorNoticesDrawerProps> = ({
  existingPageSlugs,
  onInsert,
  onClose,
}) => {
  const [group, setGroup] = useState<'all' | 'qualidade' | 'fontes' | 'edicao' | 'navegacao'>('all');
  const [selected, setSelected] = useState<EditorialNoticeDefinition>(EDITORIAL_NOTICES[0]);
  const [reason, setReason] = useState('');
  const [section, setSection] = useState('');
  const [targetPage, setTargetPage] = useState('');

  const filtered = useMemo(() => {
    if (group === 'all') return EDITORIAL_NOTICES;
    return EDITORIAL_NOTICES.filter(n => n.group === group);
  }, [group]);

  const previewCode = useMemo(
    () => selected.buildWikitext({ reason, section, targetPage }),
    [selected, reason, section, targetPage]
  );

  const suggestions = useMemo(() => {
    if (!selected.supportsTargetPage) return [];
    const q = targetPage.trim().toLowerCase();
    const list = Array.from(existingPageSlugs);
    if (!q) return list.slice(0, 5);
    return list
      .filter(s => s.toLowerCase().includes(q) || s.replace(/_/g, ' ').toLowerCase().includes(q))
      .slice(0, 5);
  }, [selected, targetPage, existingPageSlugs]);

  const toneDot = (tone: EditorialNoticeDefinition['tone']) => {
    if (tone === 'red') return 'bg-red-500';
    if (tone === 'amber') return 'bg-amber-500';
    if (tone === 'blue') return 'bg-blue-500';
    return 'bg-gray-500';
  };

  return (
    <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 border-b border-amber-200 dark:border-amber-800/70 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-amber-950 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Avisos Editoriais</span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {GROUPS.map(g => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroup(g.id)}
              className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer ${
                group === g.id
                  ? 'bg-amber-700 text-white border-amber-700'
                  : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-amber-200 dark:border-amber-800'
              }`}
            >
              {g.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            className="ml-1 p-1 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 cursor-pointer"
            aria-label="Fechar avisos editoriais"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-1">
          {filtered.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className={`text-left p-2 rounded border cursor-pointer transition-colors ${
                selected.id === item.id
                  ? 'bg-white dark:bg-gray-900 border-amber-500 dark:border-amber-600 ring-1 ring-amber-400/40'
                  : 'bg-white/70 dark:bg-gray-900/60 border-gray-200 dark:border-gray-800 hover:border-amber-300 dark:hover:border-amber-700'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold text-gray-900 dark:text-gray-100 text-[11px]">
                <span className={`w-2 h-2 rounded-full shrink-0 ${toneDot(item.tone)}`} />
                <span className="truncate">{item.label}</span>
              </div>
              <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2 leading-tight">
                {item.summary}
              </div>
            </button>
          ))}
        </div>

        <div className="md:col-span-5 p-2.5 rounded bg-white dark:bg-gray-900 border border-amber-200 dark:border-amber-800/70 space-y-2">
          <div className="font-semibold text-gray-900 dark:text-gray-100">{selected.label}</div>
          <p className="text-[11px] text-gray-600 dark:text-gray-400">{selected.summary}</p>

          {selected.supportsReason && (
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder={selected.id === 'esboco' ? 'Tema (ex: biologia, tecnologia)' : 'Motivo ou observação (opcional)'}
              className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 text-[11px]"
            />
          )}
          {selected.supportsSection && (
            <input
              type="text"
              value={section}
              onChange={e => setSection(e.target.value)}
              placeholder="Nome da seção (opcional)"
              className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 text-[11px]"
            />
          )}
          {selected.supportsTargetPage && (
            <div className="space-y-1">
              <input
                type="text"
                value={targetPage}
                onChange={e => setTargetPage(e.target.value)}
                placeholder="Página relacionada..."
                className="w-full px-2 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 text-[11px]"
              />
              {suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {suggestions.map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTargetPage(s.replace(/_/g, ' '))}
                      className="text-[10px] text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                    >
                      {s.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <code className="block px-2 py-1 rounded bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 font-mono text-[10px] text-gray-700 dark:text-gray-300 break-all">
            {previewCode.trim()}
          </code>

          <button
            type="button"
            onClick={() => {
              onInsert(previewCode);
              setReason('');
              setSection('');
              setTargetPage('');
            }}
            className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Inserir aviso editorial</span>
          </button>
        </div>
      </div>
    </div>
  );
};
