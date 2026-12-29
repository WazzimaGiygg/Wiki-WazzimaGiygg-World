import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Filter, RefreshCw, Link2, Check, AlertTriangle } from 'lucide-react';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { useWiki } from '../context/WikiContext';
import { RecentChange } from '../types/wiki';
import { fetchRecentChangesPage } from '../services/wikiService';
import { classifyFirestoreError } from '../utils/firestoreQuotaMonitor';

const CHANGES_PAGE_SIZE = 30;

export const SpecialRecentChanges: React.FC = () => {
  const { navigateToPage, navigateToDiff } = useWiki();
  const [changes, setChanges] = useState<RecentChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [hideMinor, setHideMinor] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadFirstPage = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchRecentChangesPage({ limitCount: CHANGES_PAGE_SIZE });
      setChanges(res.items);
      setLastDoc(res.lastDoc);
      setHasMore(res.hasMore);
    } catch (err) {
      setLoadError(classifyFirestoreError(err).userMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore || !lastDoc) return;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const res = await fetchRecentChangesPage({
        limitCount: CHANGES_PAGE_SIZE,
        cursor: lastDoc,
      });
      setChanges(prev => {
        const seen = new Set(prev.map(c => c.id || `${c.pageId}:${c.revId}:${c.timestamp}`));
        return [
          ...prev,
          ...res.items.filter(c => !seen.has(c.id || `${c.pageId}:${c.revId}:${c.timestamp}`)),
        ];
      });
      setLastDoc(res.lastDoc);
      setHasMore(res.hasMore);
    } catch (err) {
      setLoadError(classifyFirestoreError(err).userMessage);
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredChanges = changes.filter(c => {
    if (hideMinor && c.minorEdit) return false;
    return true;
  });

  const formatTime = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoStr;
    }
  };

  const formatDateGroup = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch {
      return isoStr;
    }
  };

  // Group by date
  const grouped = filteredChanges.reduce((acc, change) => {
    const groupKey = formatDateGroup(change.timestamp);
    if (!acc[groupKey]) acc[groupKey] = [];
    acc[groupKey].push(change);
    return acc;
  }, {} as Record<string, RecentChange[]>);

  const handleCopyDiffLink = async (item: RecentChange, key: string) => {
    if (!item.revId) return;
    const url = `${window.location.origin}${window.location.pathname}#/wiki/${encodeURIComponent(item.pageId)}?action=history&diff=${encodeURIComponent(item.revId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="py-2">
      {/* Title */}
      <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-2 mb-3">
        <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Clock className="w-6 h-6 text-blue-600" />
            <span>Mudanças recentes</span>
          </span>
          <button
            type="button"
            onClick={loadFirstPage}
            disabled={loading}
            className="text-xs font-sans font-normal text-[#0645ad] dark:text-[#6ba4ff] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
        </h1>
        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
          Acompanhe as modificações mais recentes feitas neste wiki.
        </div>
      </div>

      {/* Filter box */}
      <div className="p-3 bg-[#f8f9fa] dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <span className="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Filtros:</span>
          </span>
          <label className="flex items-center gap-1.5 cursor-pointer text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              checked={hideMinor}
              onChange={e => setHideMinor(e.target.checked)}
              className="rounded text-blue-600"
            />
            <span>Ocultar edições menores (m)</span>
          </label>
        </div>

        <div className="text-[11px] text-gray-500">
          Mostrando {filteredChanges.length} alterações
        </div>
      </div>

      {loadError && (
        <div className="mb-4 p-3 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-900 dark:text-red-200 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{loadError}</span>
          </span>
          <button type="button" onClick={loadFirstPage} className="underline cursor-pointer shrink-0">
            Tentar novamente
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
          <span>Carregando alterações recentes...</span>
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="p-8 text-center text-xs text-gray-500">
          Nenhuma alteração recente registrada no momento.
        </div>
      ) : (
        <div className="space-y-5 text-xs">
          {Object.entries(grouped).map(([dateLabel, items]) => (
            <div key={dateLabel}>
              <h2 className="font-serif font-bold text-sm text-gray-800 dark:text-gray-200 pb-1 mb-2 border-b border-gray-200 dark:border-gray-800">
                {dateLabel}
              </h2>
              <ul className="space-y-1.5 font-sans">
                {items.map((item, idx) => {
                  const delta = item.newLen - item.oldLen;
                  const isPositive = delta > 0;
                  const isZero = delta === 0;
                  const rowKey = item.id || `${item.pageId}_${idx}`;

                  return (
                    <li
                      key={rowKey}
                      className="p-1.5 hover:bg-white dark:hover:bg-gray-800/60 rounded flex flex-wrap items-baseline gap-1.5 leading-normal"
                    >
                      {/* Diff and Hist links */}
                      <span className="text-gray-500 inline-flex items-center gap-1">
                        (
                        <button
                          type="button"
                          onClick={() =>
                            item.revId
                              ? navigateToDiff(item.pageId, item.revId)
                              : navigateToPage(item.pageId, 'history')
                          }
                          className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                          title="Visualizar comparação (diff) desta edição"
                        >
                          dif
                        </button>
                        {' | '}
                        <button
                          type="button"
                          onClick={() => navigateToPage(item.pageId, 'history')}
                          className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                          title="Abrir histórico completo da página"
                        >
                          hist
                        </button>
                        )
                        {item.revId && (
                          <button
                            type="button"
                            onClick={() => handleCopyDiffLink(item, rowKey)}
                            className="text-gray-400 hover:text-[#0645ad] dark:hover:text-[#6ba4ff] cursor-pointer ml-0.5"
                            title="Copiar link direto deste diff"
                          >
                            {copiedId === rowKey ? (
                              <Check className="w-3 h-3 text-emerald-600 inline" />
                            ) : (
                              <Link2 className="w-3 h-3 inline" />
                            )}
                          </button>
                        )}
                      </span>

                      {/* Flags */}
                      <span className="w-4 text-center font-bold text-gray-500">
                        {item.minorEdit ? 'm' : ''}
                      </span>

                      {/* Page Link */}
                      <button
                        type="button"
                        onClick={() => navigateToPage(item.pageId, 'view')}
                        className="font-semibold text-[#0645ad] dark:text-[#6ba4ff] hover:underline"
                      >
                        {item.pageTitle}
                      </button>

                      {/* Time */}
                      <span className="text-gray-500 font-mono text-[11px]">
                        {formatTime(item.timestamp)}
                      </span>

                      {/* Byte Delta */}
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          isPositive
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : isZero
                            ? 'text-gray-500'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        ({isPositive ? `+${delta}` : delta})
                      </span>

                      <span className="text-gray-400">. .</span>

                      {/* Author */}
                      <button
                        type="button"
                        onClick={() => navigateToPage(`Usuário:${item.author}`)}
                        className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-medium cursor-pointer"
                      >
                        {item.author}
                      </button>

                      {/* Summary */}
                      {item.summary && (
                        <span className="text-gray-500 dark:text-gray-400 italic">
                          ({item.summary})
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {hasMore && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="px-4 py-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-medium text-[#0645ad] dark:text-[#6ba4ff] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loadingMore && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{loadingMore ? 'Carregando...' : 'Carregar mais alterações'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
