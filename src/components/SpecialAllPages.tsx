import React, { useState, useEffect, useCallback } from 'react';
import { List, Search, Plus, BookOpen, RefreshCw, HardDrive, AlertTriangle } from 'lucide-react';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { useWiki } from '../context/WikiContext';
import { PageNamespace, WikiPage } from '../types/wiki';
import { fetchPagesPage } from '../services/wikiService';
import { useDebounce } from '../utils/useDebounce';
import { classifyFirestoreError } from '../utils/firestoreQuotaMonitor';
import { WikiFileBrowser } from './WikiFileBrowser';

const PAGE_SIZE = 24;

export const SpecialAllPages: React.FC = () => {
  const { navigateToPage, navigateToDiff } = useWiki();
  const [pages, setPages] = useState<WikiPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [selectedNamespace, setSelectedNamespace] = useState<string>('all');
  const [filterText, setFilterText] = useState('');
  const debouncedFilter = useDebounce(filterText, 250);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [displayMode, setDisplayMode] = useState<'grid' | 'explorer'>('grid');

  const loadFirstPage = useCallback(async (ns: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchPagesPage({
        namespaceFilter: ns === 'all' ? undefined : (ns as PageNamespace),
        limitCount: PAGE_SIZE,
      });
      setPages(res.items);
      setLastDoc(res.lastDoc);
      setHasMore(res.hasMore);
    } catch (err) {
      setLoadError(classifyFirestoreError(err).userMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFirstPage(selectedNamespace);
  }, [selectedNamespace, loadFirstPage]);

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore || !lastDoc) return;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const res = await fetchPagesPage({
        namespaceFilter: selectedNamespace === 'all' ? undefined : (selectedNamespace as PageNamespace),
        limitCount: PAGE_SIZE,
        cursor: lastDoc,
      });
      setPages(prev => {
        const seen = new Set(prev.map(p => p.slug));
        return [...prev, ...res.items.filter(p => !seen.has(p.slug))];
      });
      setLastDoc(res.lastDoc);
      setHasMore(res.hasMore);
    } catch (err) {
      setLoadError(classifyFirestoreError(err).userMessage);
    } finally {
      setLoadingMore(false);
    }
  };

  const namespaces = [
    { id: 'all', label: '(Todos os espaços nominais)' },
    { id: 'Main', label: 'Principal' },
    { id: 'Template', label: 'Predefinição' },
    { id: 'Help', label: 'Ajuda' },
    { id: 'Manual', label: 'Manual' },
    { id: 'Wiki', label: 'Wiki' },
    { id: 'User', label: 'Usuário' },
    { id: 'Category', label: 'Categoria' },
    { id: 'File', label: 'Ficheiro' },
    { id: 'Special', label: 'Especial' },
  ];

  const filtered = pages.filter(p => {
    if (selectedNamespace !== 'all' && p.namespace !== selectedNamespace) return false;
    if (debouncedFilter.trim()) {
      const q = debouncedFilter.toLowerCase();
      return p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
    }
    return true;
  });

  const handleCreateNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim()) return;
    navigateToPage(newPageTitle.trim(), 'edit');
  };

  return (
    <div className="py-2">
      {/* Title */}
      <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-2 mb-3">
        <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <List className="w-6 h-6 text-blue-600" />
            <span>Todas as páginas</span>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => loadFirstPage(selectedNamespace)}
              disabled={loading}
              className="text-xs font-sans font-normal text-[#0645ad] dark:text-[#6ba4ff] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
            <span className="text-xs font-mono text-gray-500 font-normal">
              {pages.length} carregada(s){hasMore ? '+' : ''}
            </span>
          </div>
        </h1>
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
          <div className="text-[11px] text-gray-500 dark:text-gray-400">
            Índice alfabético paginado sob demanda para otimizar leituras no Firebase Spark.
          </div>
          <div className="inline-flex rounded border border-gray-300 dark:border-gray-700 overflow-hidden text-xs">
            <button
              type="button"
              onClick={() => setDisplayMode('grid')}
              className={`px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer ${
                displayMode === 'grid'
                  ? 'bg-[#0645ad] text-white font-medium'
                  : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Grade
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('explorer')}
              className={`px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer ${
                displayMode === 'explorer'
                  ? 'bg-[#0645ad] text-white font-medium'
                  : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              Navegador de arquivos
            </button>
          </div>
        </div>
      </div>

      {displayMode === 'explorer' ? (
        <WikiFileBrowser
          embedded
          onNavigate={(slug, opts) =>
            navigateToPage(slug, opts?.view === 'read' ? 'view' : opts?.view)
          }
          onCreateNewPage={title => {
            if (title) navigateToPage(title, 'edit');
          }}
        />
      ) : (
        <>

      {/* Filter and Create form */}
      <div className="p-3 bg-[#f8f9fa] dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <label className="font-semibold text-gray-700 dark:text-gray-300">Espaço nominal:</label>
            <select
              value={selectedNamespace}
              onChange={e => setSelectedNamespace(e.target.value)}
              className="p-1.5 bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100"
            >
              {namespaces.map(ns => (
                <option key={ns.id} value={ns.id}>
                  {ns.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              value={filterText}
              onChange={e => setFilterText(e.target.value)}
              placeholder="Filtrar páginas por título..."
              className="w-full p-1.5 bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100"
            />
          </div>
        </div>

        {/* Quick create page */}
        <form
          onSubmit={handleCreateNew}
          className="pt-2 border-t border-gray-200 dark:border-gray-800 flex items-center gap-2"
        >
          <span className="text-gray-600 dark:text-gray-400 font-semibold shrink-0">Criar nova página:</span>
          <input
            type="text"
            value={newPageTitle}
            onChange={e => setNewPageTitle(e.target.value)}
            placeholder="Nome do novo artigo (ex: Algoritmo_de_Myers)"
            className="flex-1 p-1.5 bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-[#3366cc] hover:bg-[#254b99] text-white rounded font-medium text-xs flex items-center gap-1 shadow-2xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Criar</span>
          </button>
        </form>
      </div>

      {loadError && (
        <div className="mb-4 p-3 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-900 dark:text-red-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{loadError}</span>
          </span>
          <button
            type="button"
            onClick={() => loadFirstPage(selectedNamespace)}
            className="underline cursor-pointer shrink-0"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
          <span>Carregando página do índice...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-8 text-center text-xs text-gray-500">
          Nenhuma página encontrada com os filtros selecionados.
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(page => (
            <div
              key={page.slug}
              className="p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 hover:border-blue-400 rounded transition-all shadow-2xs group flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => navigateToPage(page.slug, 'view')}
                  className="font-semibold text-sm text-[#0645ad] dark:text-[#6ba4ff] hover:underline text-left group-hover:text-blue-700 flex items-start gap-1.5 mb-1 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                  <span>{page.title}</span>
                </button>
                <p className="text-[11px] text-gray-500 line-clamp-2 leading-relaxed mb-2">
                  {page.summary || 'Página do wiki'}
                </p>
              </div>

              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 text-[10px] text-gray-400 flex items-center justify-between gap-2">
                <span>{page.revisionCount || 1} revisão(ões)</span>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">
                    (
                    <button
                      type="button"
                      onClick={() => navigateToDiff(page.slug, page.latestRevisionId)}
                      className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                      title="Ver diff da última revisão"
                    >
                      dif
                    </button>
                    {' | '}
                    <button
                      type="button"
                      onClick={() => navigateToPage(page.slug, 'history')}
                      className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                      title="Ver histórico de revisões"
                    >
                      hist
                    </button>
                    )
                  </span>
                  <span className="font-mono">{page.namespace}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {hasMore && (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="px-4 py-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-medium text-[#0645ad] dark:text-[#6ba4ff] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loadingMore && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>{loadingMore ? 'Carregando...' : 'Carregar mais páginas'}</span>
            </button>
          </div>
        )}
        </>
      )}
        </>
      )}
    </div>
  );
};
