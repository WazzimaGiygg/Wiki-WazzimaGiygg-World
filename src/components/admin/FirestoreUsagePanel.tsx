import React, { useEffect, useState } from 'react';
import { Database, RefreshCw, Trash2, Activity, HardDrive } from 'lucide-react';
import {
  FirestoreUsageSnapshot,
  SPARK_DAILY_LIMITS,
  subscribeToFirestoreUsage,
  resetDailyUsageCounters,
} from '../../utils/firestoreQuotaMonitor';
import { publicWikiCache, CacheStats } from '../../utils/wikiCache';

export const FirestoreUsagePanel: React.FC = () => {
  const [usage, setUsage] = useState<FirestoreUsageSnapshot | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats>(() => publicWikiCache.getStats());
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToFirestoreUsage(snap => {
      setUsage(snap);
      setCacheStats(publicWikiCache.getStats());
    });
  }, []);

  if (!usage) return null;

  const handleClearCache = () => {
    publicWikiCache.clear();
    setCacheStats(publicWikiCache.getStats());
    setFeedback('Cache público em memória limpo.');
    setTimeout(() => setFeedback(null), 2500);
  };

  const handleResetCounters = () => {
    resetDailyUsageCounters();
    setFeedback('Contadores locais do dia reiniciados.');
    setTimeout(() => setFeedback(null), 2500);
  };

  const barColor = (pct: number) =>
    pct >= 85 ? 'bg-red-600' : pct >= 60 ? 'bg-amber-500' : 'bg-emerald-600';

  return (
    <div className="p-4 bg-[#f8f9fa] dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 dark:border-gray-800 pb-2">
        <div className="flex items-center gap-2 font-serif font-bold text-sm text-gray-900 dark:text-gray-100">
          <Database className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff]" />
          <span>Consumo local do Firestore (Plano Spark)</span>
        </div>
        <span className="font-mono text-[11px] text-gray-500">
          Dia UTC: {usage.dayKey}
        </span>
      </div>

      <p className="text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed">
        Estimativa local desta sessão/dispositivo comparada aos limites diários gratuitos do Firebase Spark (sem serviços pagos ou chamadas extras ao banco).
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded space-y-1.5">
          <div className="flex justify-between font-medium text-gray-800 dark:text-gray-200">
            <span>Leituras estimadas</span>
            <span className="font-mono tabular-nums">
              {usage.reads.toLocaleString('pt-BR')} / {SPARK_DAILY_LIMITS.reads.toLocaleString('pt-BR')}
            </span>
          </div>
          <div className="w-full h-2 bg-gray-200 dark:bg-gray-800 rounded overflow-hidden">
            <div
              className={`h-full transition-all ${barColor(usage.readsPercent)}`}
              style={{ width: `${Math.max(usage.reads > 0 ? 1 : 0, usage.readsPercent)}%` }}
            />
          </div>
          <div className="text-[10px] text-gray-500">{usage.readsPercent}% da cota gratuita diária</div>
        </div>

        <div className="p-3 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded space-y-1.5">
          <div className="flex justify-between font-medium text-gray-800 dark:text-gray-200">
            <span>Gravações estimadas</span>
            <span className="font-mono tabular-nums">
              {usage.writes.toLocaleString('pt-BR')} / {SPARK_DAILY_LIMITS.writes.toLocaleString('pt-BR')}
            </span>
          </div>
          <div className="w-full h-2 bg-gray-200 dark:bg-gray-800 rounded overflow-hidden">
            <div
              className={`h-full transition-all ${barColor(usage.writesPercent)}`}
              style={{ width: `${Math.max(usage.writes > 0 ? 1 : 0, usage.writesPercent)}%` }}
            />
          </div>
          <div className="text-[10px] text-gray-500">{usage.writesPercent}% da cota gratuita diária</div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <div className="p-2 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded">
          <div className="text-gray-500 flex items-center gap-1">
            <HardDrive className="w-3 h-3" />
            <span>Cache público</span>
          </div>
          <div className="font-mono font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
            {cacheStats.size}/{cacheStats.maxEntries} itens
          </div>
        </div>

        <div className="p-2 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded">
          <div className="text-gray-500">Taxa de acerto</div>
          <div className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
            {usage.cacheHitRate}% ({usage.cacheHits} hits)
          </div>
        </div>

        <div className="p-2 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded">
          <div className="text-gray-500 flex items-center gap-1">
            <Activity className="w-3 h-3" />
            <span>Listeners ativos</span>
          </div>
          <div className="font-mono font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
            {usage.activeListeners}
          </div>
        </div>

        <div className="p-2 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded">
          <div className="text-gray-500">Erros de rede</div>
          <div className="font-mono font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
            {usage.connectionErrors}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-[11px] text-emerald-700 dark:text-emerald-400 min-h-[16px]">
          {feedback || ''}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClearCache}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Limpar cache</span>
          </button>
          <button
            type="button"
            onClick={handleResetCounters}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Zerar contador</span>
          </button>
        </div>
      </div>
    </div>
  );
};
