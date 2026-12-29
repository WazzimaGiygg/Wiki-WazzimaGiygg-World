import React, { useEffect, useState } from 'react';
import {
  SlidersHorizontal,
  History,
  Pin,
  PinOff,
  Compass,
  Keyboard,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import {
  WikiUiPreferences,
  HomeSectionId,
  ReadingFontSize,
  ReadingTextAlign,
  subscribeToUiPreferences,
  saveUiPreferences,
  toggleHomeSection,
  moveHomeSection,
  togglePinnedPage,
  resetUiPreferences,
} from '../utils/uiPreferences';
import { BrowsingHistoryItem, subscribeToBrowsingHistory } from '../utils/browsingHistory';

interface HomePortalPanelProps {
  onNavigate: (slug: string) => void;
  onOpenHistory: () => void;
  onOpenShortcuts: () => void;
  onRandomPage?: () => void;
  onAnnounce?: (message: string) => void;
}

const SECTION_LABELS: Record<HomeSectionId, string> = {
  recent_history: 'Continuar lendo (histórico recente)',
  pinned_pages: 'Atalhos fixados',
  quick_links: 'Acesso rápido da enciclopédia',
  shortcuts: 'Atalhos de teclado',
};

const QUICK_LINKS: Array<{ label: string; slug: string }> = [
  { label: 'Mudanças recentes', slug: 'Especial:Mudanças_recentes' },
  { label: 'Todas as páginas', slug: 'Especial:Todas_as_páginas' },
  { label: 'Categorias', slug: 'Especial:Categorias' },
  { label: 'Governança e transparência', slug: 'Especial:Governança' },
  { label: 'Ajuda de wikitexto', slug: 'Ajuda:Wikitexto' },
  { label: 'Privacidade e LGPD', slug: 'Especial:Privacidade' },
];

export const HomePortalPanel: React.FC<HomePortalPanelProps> = ({
  onNavigate,
  onOpenHistory,
  onOpenShortcuts,
  onRandomPage,
  onAnnounce,
}) => {
  const [prefs, setPrefs] = useState<WikiUiPreferences | null>(null);
  const [history, setHistory] = useState<BrowsingHistoryItem[]>([]);
  const [customizing, setCustomizing] = useState(false);

  useEffect(() => {
    const unsubPrefs = subscribeToUiPreferences(setPrefs);
    const unsubHist = subscribeToBrowsingHistory(setHistory);
    return () => {
      unsubPrefs();
      unsubHist();
    };
  }, []);

  if (!prefs) return null;

  const recentItems = history.filter(h => h.slug !== 'Página_principal').slice(0, 5);

  const handleFontSize = (fontSize: ReadingFontSize) => {
    saveUiPreferences({ fontSize });
    onAnnounce?.(
      `Tamanho do texto alterado para ${
        fontSize === 'xlarge' ? 'extra grande' : fontSize === 'large' ? 'grande' : 'normal'
      }.`
    );
  };

  const handleTextAlign = (textAlign: ReadingTextAlign) => {
    saveUiPreferences({ textAlign });
    onAnnounce?.(
      `Alinhamento alterado para ${textAlign === 'left' ? 'esquerda' : 'justificado'}.`
    );
  };

  const renderSection = (sectionId: HomeSectionId) => {
    if (sectionId === 'recent_history') {
      return (
        <section
          key={sectionId}
          aria-label="Continuar lendo"
          className="p-3.5 bg-[#f8f9fa] dark:bg-[#131722] border border-[#a2a9b1]/70 dark:border-gray-700 rounded"
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-gray-200 dark:border-gray-800">
            <h3 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-[#0645ad] dark:text-[#6ba4ff]" />
              <span>Continuar lendo</span>
            </h3>
            <button
              type="button"
              onClick={onOpenHistory}
              className="text-[11px] text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer whitespace-nowrap"
            >
              Ver histórico
            </button>
          </div>
          {recentItems.length === 0 ? (
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Os últimos artigos visitados aparecerão aqui para retomada rápida.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {recentItems.map(item => (
                <li key={item.slug} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.slug)}
                    className="flex items-center gap-1.5 text-[#0645ad] dark:text-[#6ba4ff] hover:underline text-left truncate cursor-pointer"
                  >
                    <BookOpen className="w-3 h-3 text-gray-500 shrink-0" />
                    <span className="truncate">{item.title}</span>
                  </button>
                  <span className="text-[11px] text-gray-600 dark:text-gray-400 tabular-nums shrink-0">
                    {item.visitCount}×
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      );
    }

    if (sectionId === 'pinned_pages') {
      return (
        <section
          key={sectionId}
          aria-label="Atalhos fixados"
          className="p-3.5 bg-[#f8f9fa] dark:bg-[#131722] border border-[#a2a9b1]/70 dark:border-gray-700 rounded"
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-gray-200 dark:border-gray-800">
            <h3 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
              <Pin className="w-3.5 h-3.5 text-[#0645ad] dark:text-[#6ba4ff]" />
              <span>Atalhos fixados</span>
            </h3>
            <span className="text-[11px] text-gray-600 dark:text-gray-400 tabular-nums">
              {prefs.pinnedPages.length}
            </span>
          </div>
          {prefs.pinnedPages.length === 0 ? (
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Fixe seus artigos favoritos pelo histórico de navegação.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {prefs.pinnedPages.map(page => (
                <li key={page.slug} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(page.slug)}
                    className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline text-left truncate cursor-pointer"
                  >
                    {page.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePinnedPage(page.slug, page.title)}
                    aria-label={`Desafixar ${page.title}`}
                    className="p-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 rounded cursor-pointer shrink-0"
                  >
                    <PinOff className="w-3 h-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      );
    }

    if (sectionId === 'quick_links') {
      return (
        <section
          key={sectionId}
          aria-label="Acesso rápido"
          className="p-3.5 bg-[#f8f9fa] dark:bg-[#131722] border border-[#a2a9b1]/70 dark:border-gray-700 rounded"
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-gray-200 dark:border-gray-800">
            <h3 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#0645ad] dark:text-[#6ba4ff]" />
              <span>Acesso rápido</span>
            </h3>
            {onRandomPage && (
              <button
                type="button"
                onClick={onRandomPage}
                className="text-[11px] text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer whitespace-nowrap"
              >
                Página aleatória
              </button>
            )}
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            {QUICK_LINKS.map(link => (
              <li key={link.slug}>
                <button
                  type="button"
                  onClick={() => onNavigate(link.slug)}
                  className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline text-left cursor-pointer"
                >
                  {link.label}
                </button>
              </li>
            ))}
          </ul>
        </section>
      );
    }

    return (
      <section
        key={sectionId}
        aria-label="Atalhos de teclado"
        className="p-3.5 bg-[#f8f9fa] dark:bg-[#131722] border border-[#a2a9b1]/70 dark:border-gray-700 rounded"
      >
        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-gray-200 dark:border-gray-800">
          <h3 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <Keyboard className="w-3.5 h-3.5 text-[#0645ad] dark:text-[#6ba4ff]" />
            <span>Atalhos de teclado</span>
          </h3>
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="text-[11px] text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer whitespace-nowrap"
          >
            Ver todos
          </button>
        </div>
        <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
          Pressione <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded">/</kbd> para buscar,{' '}
          <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded">Alt+H</kbd> para histórico,{' '}
          <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded">Alt+D</kbd> para alternar tema e{' '}
          <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded">?</kbd> para ajuda.
        </p>
      </section>
    );
  };

  return (
    <div className="print:hidden my-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-gray-200 dark:border-gray-800">
        <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
          Painel pessoal da página inicial
        </span>
        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => saveUiPreferences({ showHomePortal: !prefs.showHomePortal })}
            className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
          >
            {prefs.showHomePortal ? 'Ocultar painel' : 'Mostrar painel'}
          </button>
          <button
            type="button"
            onClick={() => setCustomizing(prev => !prev)}
            aria-expanded={customizing}
            className="inline-flex items-center gap-1 text-gray-700 dark:text-gray-200 hover:text-[#0645ad] dark:hover:text-[#6ba4ff] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Personalizar</span>
          </button>
        </div>
      </div>

      {customizing && (
        <div className="p-3.5 bg-[#f8f9fa] dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block font-semibold text-gray-800 dark:text-gray-200">
                Tamanho de leitura
              </span>
              <div className="inline-flex rounded border border-gray-300 dark:border-gray-700 overflow-hidden">
                {(
                  [
                    { id: 'normal', label: 'Normal' },
                    { id: 'large', label: 'Grande' },
                    { id: 'xlarge', label: 'Extra' },
                  ] as const
                ).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleFontSize(opt.id)}
                    aria-pressed={prefs.fontSize === opt.id}
                    className={`px-3 py-1.5 cursor-pointer ${
                      prefs.fontSize === opt.id
                        ? 'bg-[#0645ad] text-white font-medium'
                        : 'bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block font-semibold text-gray-800 dark:text-gray-200">
                Alinhamento do texto
              </span>
              <div className="inline-flex rounded border border-gray-300 dark:border-gray-700 overflow-hidden">
                {(
                  [
                    { id: 'justify', label: 'Justificado' },
                    { id: 'left', label: 'Esquerda' },
                  ] as const
                ).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleTextAlign(opt.id)}
                    aria-pressed={prefs.textAlign === opt.id}
                    className={`px-3 py-1.5 cursor-pointer ${
                      prefs.textAlign === opt.id
                        ? 'bg-[#0645ad] text-white font-medium'
                        : 'bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-gray-200 dark:border-gray-800">
            <span className="block font-semibold text-gray-800 dark:text-gray-200">
              Seções visíveis e ordem
            </span>
            <ul className="space-y-1">
              {(Object.keys(SECTION_LABELS) as HomeSectionId[]).map(sectionId => {
                const active = prefs.homeSections.includes(sectionId);
                const idx = prefs.homeSections.indexOf(sectionId);
                return (
                  <li
                    key={sectionId}
                    className="flex items-center justify-between gap-2 py-1"
                  >
                    <label className="flex items-center gap-2 cursor-pointer text-gray-800 dark:text-gray-200">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleHomeSection(sectionId)}
                      />
                      <span>{SECTION_LABELS[sectionId]}</span>
                    </label>
                    {active && (
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveHomeSection(sectionId, 'up')}
                          disabled={idx === 0}
                          aria-label={`Mover ${SECTION_LABELS[sectionId]} para cima`}
                          className="p-1 rounded border border-gray-300 dark:border-gray-700 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveHomeSection(sectionId, 'down')}
                          disabled={idx === prefs.homeSections.length - 1}
                          aria-label={`Mover ${SECTION_LABELS[sectionId]} para baixo`}
                          className="p-1 rounded border border-gray-300 dark:border-gray-700 disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-800">
            <span className="text-[11px] text-gray-600 dark:text-gray-400">
              Preferências salvas localmente neste navegador.
            </span>
            <button
              type="button"
              onClick={() => {
                resetUiPreferences();
                onAnnounce?.('Preferências da página inicial restauradas.');
              }}
              className="inline-flex items-center gap-1 text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restaurar padrão</span>
            </button>
          </div>
        </div>
      )}

      {prefs.showHomePortal && prefs.homeSections.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {prefs.homeSections.map(sectionId => renderSection(sectionId))}
        </div>
      )}
    </div>
  );
};
