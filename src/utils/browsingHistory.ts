/**
 * Local browsing history stored strictly in browser localStorage.
 * Zero Firestore reads/writes (Firebase Spark friendly).
 */

export interface BrowsingHistoryItem {
  slug: string;
  title: string;
  namespace?: string;
  visitedAt: string;
  visitCount: number;
}

const STORAGE_KEY = 'wiki_browsing_history_v1';
const MAX_HISTORY_ITEMS = 25;

type HistoryListener = (items: BrowsingHistoryItem[]) => void;
const listeners = new Set<HistoryListener>();

function safeRead(): BrowsingHistoryItem[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is BrowsingHistoryItem =>
          Boolean(item) && typeof item.slug === 'string' && typeof item.title === 'string'
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function safeWrite(items: BrowsingHistoryItem[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
    }
  } catch {
    // Ignore storage quota errors
  }
  const snapshot = items.slice(0, MAX_HISTORY_ITEMS);
  listeners.forEach(fn => {
    try {
      fn(snapshot);
    } catch {
      // Ignore listener error
    }
  });
}

export function getBrowsingHistory(): BrowsingHistoryItem[] {
  return safeRead();
}

export function recordVisitedPage(params: {
  slug: string;
  title?: string;
  namespace?: string;
}): BrowsingHistoryItem[] {
  const slug = params.slug.trim();
  if (!slug) return safeRead();

  const existing = safeRead();
  const prev = existing.find(item => item.slug === slug);
  const title = (params.title || prev?.title || slug.replace(/_/g, ' ')).trim();
  const nextItem: BrowsingHistoryItem = {
    slug,
    title,
    namespace: params.namespace || prev?.namespace,
    visitedAt: new Date().toISOString(),
    visitCount: (prev?.visitCount || 0) + 1,
  };

  const next = [nextItem, ...existing.filter(item => item.slug !== slug)].slice(
    0,
    MAX_HISTORY_ITEMS
  );
  safeWrite(next);
  return next;
}

export function removeHistoryEntry(slug: string): BrowsingHistoryItem[] {
  const next = safeRead().filter(item => item.slug !== slug);
  safeWrite(next);
  return next;
}

export function clearBrowsingHistory(): void {
  safeWrite([]);
}

export function subscribeToBrowsingHistory(listener: HistoryListener): () => void {
  listeners.add(listener);
  listener(safeRead());
  return () => {
    listeners.delete(listener);
  };
}
