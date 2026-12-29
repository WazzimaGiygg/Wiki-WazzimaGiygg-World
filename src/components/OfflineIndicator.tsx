import React, { useEffect, useState } from 'react';
import { WifiOff, AlertTriangle, RefreshCw, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  FirestoreUsageSnapshot,
  subscribeToFirestoreUsage,
  clearLastFirestoreError,
} from '../utils/firestoreQuotaMonitor';
import { testConnection } from '../services/firebase';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [usage, setUsage] = useState<FirestoreUsageSnapshot | null>(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    return subscribeToFirestoreUsage(snap => {
      setUsage(snap);
    });
  }, []);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const ok = await testConnection();
      if (ok) {
        clearLastFirestoreError();
      }
    } finally {
      setRetrying(false);
    }
  };

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="print:hidden fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg border border-amber-400/50 max-w-[calc(100vw-2rem)]"
      >
        <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Modo Offline — Aplicativo operando com cache local.</span>
      </div>
    );
  }

  const lastError = usage?.lastError;
  if (!lastError) return null;

  const isQuota = lastError.category === 'quota_exceeded';

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`print:hidden fixed bottom-4 left-4 z-50 flex items-start gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-medium text-white shadow-lg border max-w-md ${
        isQuota
          ? 'bg-red-700 border-red-400/50'
          : 'bg-amber-700 border-amber-400/50'
      }`}
    >
      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="space-y-1.5 flex-1 min-w-0">
        <p className="leading-snug">{lastError.userMessage}</p>
        <div className="flex items-center gap-2">
          {lastError.retryable && (
            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 text-[11px] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${retrying ? 'animate-spin' : ''}`} />
              <span>Reconectar</span>
            </button>
          )}
          <button
            type="button"
            onClick={clearLastFirestoreError}
            className="text-[11px] underline opacity-90 hover:opacity-100 cursor-pointer"
          >
            Ocultar
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={clearLastFirestoreError}
        aria-label="Fechar aviso de conexão"
        className="opacity-80 hover:opacity-100 cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
