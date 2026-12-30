/**
 * Client-side Firestore usage monitor & connection error classifier
 * calibrated for the Firebase Spark free tier (no paid telemetry services).
 *
 * Official Firebase Spark daily limits:
 * - 50,000 document reads / day
 * - 20,000 document writes / day
 * - 20,000 document deletes / day
 */

import { logBackgroundEvent } from './backgroundLogger';

export const SPARK_DAILY_LIMITS = {
  reads: 50_000,
  writes: 20_000,
  deletes: 20_000,
} as const;

export type QuotaWarningLevel = 'normal' | 'elevated' | 'critical';

export type FirestoreErrorCategory =
  | 'offline'
  | 'unavailable'
  | 'quota_exceeded'
  | 'permission_denied'
  | 'timeout'
  | 'index_required'
  | 'unknown';

export interface ClassifiedFirestoreError {
  category: FirestoreErrorCategory;
  code: string;
  userMessage: string;
  retryable: boolean;
}

export interface FirestoreUsageSnapshot {
  dayKey: string;
  reads: number;
  writes: number;
  deletes: number;
  cacheHits: number;
  cacheMisses: number;
  activeListeners: number;
  connectionErrors: number;
  lastError: ClassifiedFirestoreError | null;
  lastErrorAt: string | null;
  readsPercent: number;
  writesPercent: number;
  cacheHitRate: number;
  warningLevel: QuotaWarningLevel;
}

const STORAGE_KEY = 'wiki_firestore_usage_v1';

interface PersistedCounters {
  dayKey: string;
  reads: number;
  writes: number;
  deletes: number;
  cacheHits: number;
  cacheMisses: number;
  connectionErrors: number;
}

function getCurrentUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readPersistedCounters(): PersistedCounters {
  const today = getCurrentUtcDayKey();
  const empty: PersistedCounters = {
    dayKey: today,
    reads: 0,
    writes: 0,
    deletes: 0,
    cacheHits: 0,
    cacheMisses: 0,
    connectionErrors: 0,
  };

  try {
    if (typeof localStorage === 'undefined') return empty;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<PersistedCounters>;
    if (parsed.dayKey !== today) return empty;
    return {
      dayKey: today,
      reads: Math.max(0, Number(parsed.reads) || 0),
      writes: Math.max(0, Number(parsed.writes) || 0),
      deletes: Math.max(0, Number(parsed.deletes) || 0),
      cacheHits: Math.max(0, Number(parsed.cacheHits) || 0),
      cacheMisses: Math.max(0, Number(parsed.cacheMisses) || 0),
      connectionErrors: Math.max(0, Number(parsed.connectionErrors) || 0),
    };
  } catch {
    return empty;
  }
}

let counters: PersistedCounters = readPersistedCounters();
let activeListeners = 0;
let lastError: ClassifiedFirestoreError | null = null;
let lastErrorAt: string | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;

type UsageListener = (snapshot: FirestoreUsageSnapshot) => void;
const listeners = new Set<UsageListener>();

function ensureSameDay(): void {
  const today = getCurrentUtcDayKey();
  if (counters.dayKey !== today) {
    counters = {
      dayKey: today,
      reads: 0,
      writes: 0,
      deletes: 0,
      cacheHits: 0,
      cacheMisses: 0,
      connectionErrors: 0,
    };
    schedulePersist();
  }
}

function schedulePersist(): void {
  if (typeof localStorage === 'undefined') return;
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(counters));
    } catch {
      // Ignore storage quota errors
    }
  }, 500);
}

function notifySubscribers(): void {
  if (listeners.size === 0) return;
  const snap = getFirestoreUsageSnapshot();
  listeners.forEach(fn => {
    try {
      fn(snap);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function classifyFirestoreError(err: unknown): ClassifiedFirestoreError {
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const lower = rawMessage.toLowerCase();
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const codeLower = code.toLowerCase();

  if (
    codeLower.includes('resource-exhausted') ||
    lower.includes('resource-exhausted') ||
    lower.includes('quota exceeded')
  ) {
    return {
      category: 'quota_exceeded',
      code: code || 'resource-exhausted',
      userMessage:
        'Limite diário gratuito do Firebase Spark atingido temporariamente. Os dados em cache continuam disponíveis e a cota é reiniciada à meia-noite (horário do Pacífico).',
      retryable: false,
    };
  }

  if (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    lower.includes('client is offline') ||
    lower.includes('failed to get document because the client is offline')
  ) {
    return {
      category: 'offline',
      code: code || 'offline',
      userMessage:
        'Sem conexão com a internet. Exibindo dados em cache local até a conexão ser restabelecida.',
      retryable: true,
    };
  }

  if (
    codeLower.includes('unavailable') ||
    lower.includes('unavailable') ||
    lower.includes('network') ||
    lower.includes('fetch failed')
  ) {
    return {
      category: 'unavailable',
      code: code || 'unavailable',
      userMessage:
        'Instabilidade temporária ao conectar com o Firestore. Tente novamente em instantes.',
      retryable: true,
    };
  }

  if (
    codeLower.includes('deadline-exceeded') ||
    lower.includes('deadline-exceeded') ||
    lower.includes('timed out')
  ) {
    return {
      category: 'timeout',
      code: code || 'deadline-exceeded',
      userMessage:
        'A consulta demorou mais que o esperado. Tente novamente ou reduza o filtro de busca.',
      retryable: true,
    };
  }

  if (
    codeLower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return {
      category: 'permission_denied',
      code: code || 'permission-denied',
      userMessage:
        'Você não possui permissão para acessar ou modificar este registro.',
      retryable: false,
    };
  }

  if (
    codeLower.includes('failed-precondition') ||
    lower.includes('requires an index')
  ) {
    return {
      category: 'index_required',
      code: code || 'failed-precondition',
      userMessage:
        'Esta consulta requer um índice do Firestore ainda não configurado.',
      retryable: false,
    };
  }

  return {
    category: 'unknown',
    code: code || 'unknown',
    userMessage: 'Não foi possível concluir a operação com o banco de dados.',
    retryable: true,
  };
}

export function trackFirestoreRead(count = 1): void {
  ensureSameDay();
  const safeCount = Math.max(0, Math.round(count));
  if (safeCount === 0) return;
  counters.reads += safeCount;
  schedulePersist();
  notifySubscribers();
}

export function trackFirestoreWrite(count = 1): void {
  ensureSameDay();
  const safeCount = Math.max(0, Math.round(count));
  if (safeCount === 0) return;
  counters.writes += safeCount;
  schedulePersist();
  notifySubscribers();
}

export function trackFirestoreDelete(count = 1): void {
  ensureSameDay();
  const safeCount = Math.max(0, Math.round(count));
  if (safeCount === 0) return;
  counters.deletes += safeCount;
  schedulePersist();
  notifySubscribers();
}

export function trackCacheHit(): void {
  ensureSameDay();
  counters.cacheHits += 1;
  schedulePersist();
  notifySubscribers();
}

export function trackCacheMiss(): void {
  ensureSameDay();
  counters.cacheMisses += 1;
  schedulePersist();
  notifySubscribers();
}

export function registerFirestoreListener(): () => void {
  activeListeners += 1;
  notifySubscribers();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeListeners = Math.max(0, activeListeners - 1);
    notifySubscribers();
  };
}

export function recordFirestoreError(err: unknown): ClassifiedFirestoreError {
  ensureSameDay();
  const classified = classifyFirestoreError(err);
  if (
    classified.category === 'offline' ||
    classified.category === 'unavailable' ||
    classified.category === 'quota_exceeded' ||
    classified.category === 'timeout'
  ) {
    counters.connectionErrors += 1;
    lastError = classified;
    lastErrorAt = new Date().toISOString();
    schedulePersist();
    notifySubscribers();
  }
  logBackgroundEvent(
    'firestore',
    `Erro Firestore (${classified.category}): ${classified.code}`,
    {
      category: classified.category,
      code: classified.code,
      retryable: classified.retryable,
      userMessage: classified.userMessage,
    },
    classified.category === 'permission_denied' || classified.category === 'quota_exceeded'
      ? 'error'
      : 'warn'
  );
  return classified;
}

export function clearLastFirestoreError(): void {
  lastError = null;
  lastErrorAt = null;
  notifySubscribers();
}

export function resetDailyUsageCounters(): void {
  counters = {
    dayKey: getCurrentUtcDayKey(),
    reads: 0,
    writes: 0,
    deletes: 0,
    cacheHits: 0,
    cacheMisses: 0,
    connectionErrors: 0,
  };
  lastError = null;
  lastErrorAt = null;
  schedulePersist();
  notifySubscribers();
}

export function getFirestoreUsageSnapshot(): FirestoreUsageSnapshot {
  ensureSameDay();
  const readsPercent = Math.min(
    100,
    Math.round((counters.reads / SPARK_DAILY_LIMITS.reads) * 1000) / 10
  );
  const writesPercent = Math.min(
    100,
    Math.round((counters.writes / SPARK_DAILY_LIMITS.writes) * 1000) / 10
  );
  const totalLookups = counters.cacheHits + counters.cacheMisses;
  const cacheHitRate =
    totalLookups > 0 ? Math.round((counters.cacheHits / totalLookups) * 100) : 0;

  let warningLevel: QuotaWarningLevel = 'normal';
  if (readsPercent >= 85 || writesPercent >= 85 || lastError?.category === 'quota_exceeded') {
    warningLevel = 'critical';
  } else if (readsPercent >= 60 || writesPercent >= 60) {
    warningLevel = 'elevated';
  }

  return {
    ...counters,
    activeListeners,
    lastError,
    lastErrorAt,
    readsPercent,
    writesPercent,
    cacheHitRate,
    warningLevel,
  };
}

export function subscribeToFirestoreUsage(listener: UsageListener): () => void {
  listeners.add(listener);
  listener(getFirestoreUsageSnapshot());
  return () => {
    listeners.delete(listener);
  };
}
