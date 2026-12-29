import React, { useEffect, useMemo, useState } from 'react';
import { History, X, Trash2, Pin, PinOff, Search, BookOpen } from 'lucide-react';
import {
  BrowsingHistoryItem,
  subscribeToBrowsingHistory,
  removeHistoryEntry,
  clearBrowsingHistory,
} from '../utils/browsingHistory';
import {
  WikiUiPreferences,
  subscribeToUiPreferences,
  togglePinnedPage,
} from '../utils/uiPreferences';

interface BrowsingHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (slug: string) => void;
  onAnnounce?: (message: string) => void;
}

function formatRelativeTime(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const min = Math.floor(diffMs / 60_000);
    if (min < 1) return 'agora';
    if (min < 60) return `há ${min} min`;
    const hours = Math.floor(min / 60);
    if (hours < 24) return `há ${hours} h`;
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  } catch {
    return '';
  }
}

export const BrowsingHistoryModal: React.FC<BrowsingHistoryModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onAnnounce,
}) => {
  const [items, setItems] = useState<BrowsingHistoryItem[]>([]);
  const [prefs, setPrefs] = useState<WikiUiPreferences | null>(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const unsubHist = subscribeToBrowsingHistory(setItems);
    const unsubPrefs = subscribeToUiPreferences(setPrefs);
    return () => {
      unsubHist();
      unsubPrefs();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      item => item.title.toLowerCase().includes(q) || item.slug.toLowerCase().includes(q)
    );
  }, [items, filter]);

  if (!isOpen) return null;

  const pinnedSet = new Set((prefs?.pinnedPages || []).map(p => p.slug));

  return (
    <div
      className="print:hidden fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded-md shadow-xl overflow-hidden text-xs"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#f8f9fa] dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
          <h2
            id="history-modal-title"
            className="font-serif font-bold text-base text-gray-900 dark:text-gray-100 flex items-center gap-2"
          >
            <History className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff]" />
            <span>Histórico de navegação</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar histórico de navegação"
            className="p-1.5 rounded text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={filter}
                onChange={e => setFilter(e.target.value)}
                placeholder="Filtrar páginas visitadas..."
                aria-label="Filtrar páginas visitadas"
                className="w-full pl-8 pr-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400"
              />
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearBrowsingHistory();
                  onAnnounce?.('Histórico de navegação limpo.');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar tudo</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto border border-gray-200 dark:border-gray-800 rounded divide-y divide-gray-200 dark:divide-gray-800">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-gray-600 dark:text-gray-400">
                {items.length === 0
                  ? 'Nenhuma página registrada ainda nesta sessão.'
                  : 'Nenhum item do histórico corresponde ao filtro.'}
              </div>
            ) : (
              filtered.map(item => {
                const isPinned = pinnedSet.has(item.slug);
                return (
                  <div
                    key={item.slug}
                    className="px-3 py-2 flex items-center justify-between gap-2 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate(item.slug);
                        onClose();
                      }}
                      className="flex items-start gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-gray-500 mt-0.5 shrink-0" />
                      <span className="min-w-0">
                        <span className="block font-medium text-[#0645ad] dark:text-[#6ba4ff] truncate">
                          {item.title}
                        </span>
                        <span className="block text-[11px] text-gray-600 dark:text-gray-400 tabular-nums">
                          {formatRelativeTime(item.visitedAt)} · {item.visitCount}{' '}
                          {item.visitCount === 1 ? 'visita' : 'visitas'}
                        </span>
                      </span>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          togglePinnedPage(item.slug, item.title);
                          onAnnounce?.(
                            isPinned
                              ? `${item.title} removido da página inicial.`
                              : `${item.title} fixado na página inicial.`
                          );
                        }}
                        title={isPinned ? 'Desafixar da página inicial' : 'Fixar na página inicial'}
                        aria-label={isPinned ? `Desafixar ${item.title}` : `Fixar ${item.title}`}
                        className="p-1.5 rounded text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
                      >
                        {isPinned ? (
                          <PinOff className="w-3.5 h-3.5 text-[#0645ad] dark:text-[#6ba4ff]" />
                        ) : (
                          <Pin className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeHistoryEntry(item.slug)}
                        title="Remover do histórico"
                        aria-label={`Remover ${item.title} do histórico`}
                        className="p-1.5 rounded text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <p className="text-[11px] text-gray-600 dark:text-gray-400">
            Salvo apenas neste navegador para privacidade e economia de leituras.
          </p>
        </div>
      </div>
    </div>
  );
};
