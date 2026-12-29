/**
 * Lightweight in-memory TTL + LRU cache for PUBLIC wiki read-only data.
 *
 * Security rule: NEVER cache private, admin, CheckUser, LGPD, UCoC, or
 * user-specific collections in this module. Only public encyclopedia reads
 * (wiki_pages, recent_changes, wiki_settings, public revisions, talks, search)
 * should use this cache.
 */

export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  createdAt: number;
}

export interface CacheStats {
  size: number;
  maxEntries: number;
  hits: number;
  misses: number;
  evictions: number;
  hitRate: number; // 0..100
}

export class TTLLRUCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private readonly maxEntries: number;
  private hits = 0;
  private misses = 0;
  private evictions = 0;

  constructor(maxEntries = 120) {
    this.maxEntries = Math.max(10, maxEntries);
  }

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses += 1;
      return undefined;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses += 1;
      return undefined;
    }

    // Refresh LRU order by re-inserting at the end
    this.store.delete(key);
    this.store.set(key, entry);
    this.hits += 1;
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    const now = Date.now();
    const safeTtl = Math.max(1000, ttlMs);

    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      // Evict oldest (first key in Map iteration order)
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
        this.evictions += 1;
      }
    }

    this.store.set(key, {
      value,
      createdAt: now,
      expiresAt: now + safeTtl,
    });
  }

  has(key: string): boolean {
    const entry = this.store.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  invalidate(key: string): boolean {
    return this.store.delete(key);
  }

  invalidatePrefix(prefix: string): number {
    let removed = 0;
    for (const key of Array.from(this.store.keys())) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  clear(): void {
    this.store.clear();
  }

  getStats(): CacheStats {
    // Prune expired entries before reporting size
    const now = Date.now();
    for (const [k, v] of this.store.entries()) {
      if (now > v.expiresAt) {
        this.store.delete(k);
      }
    }
    const total = this.hits + this.misses;
    return {
      size: this.store.size,
      maxEntries: this.maxEntries,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      hitRate: total > 0 ? Math.round((this.hits / total) * 100) : 0,
    };
  }
}

export const PUBLIC_CACHE_TTL = {
  PAGE_MS: 2 * 60 * 1000, // 2 min
  RECENT_PAGES_MS: 60 * 1000, // 1 min
  RECENT_CHANGES_MS: 30 * 1000, // 30 sec
  SEARCH_MS: 45 * 1000, // 45 sec
  LIST_MS: 90 * 1000, // 90 sec
  REVISIONS_MS: 60 * 1000, // 1 min
  TALKS_MS: 45 * 1000, // 45 sec
} as const;

export const publicWikiCache = new TTLLRUCache(140);

export function invalidatePublicPageCaches(slug: string): void {
  publicWikiCache.invalidate(`page:${slug}`);
  publicWikiCache.invalidatePrefix(`revs:${slug}:`);
  publicWikiCache.invalidatePrefix(`talks:${slug}:`);
  publicWikiCache.invalidatePrefix('recent_pages:');
  publicWikiCache.invalidatePrefix('recent_changes:');
  publicWikiCache.invalidatePrefix('pages_page:');
  publicWikiCache.invalidatePrefix('search:');
}
