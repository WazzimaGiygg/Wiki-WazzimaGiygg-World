import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  TTLLRUCache,
  publicWikiCache,
  invalidatePublicPageCaches,
} from '../src/utils/wikiCache';
import {
  SPARK_DAILY_LIMITS,
  classifyFirestoreError,
  getFirestoreUsageSnapshot,
  registerFirestoreListener,
  resetDailyUsageCounters,
  trackCacheHit,
  trackCacheMiss,
  trackFirestoreRead,
  trackFirestoreWrite,
  recordFirestoreError,
  clearLastFirestoreError,
} from '../src/utils/firestoreQuotaMonitor';

const root = process.cwd();
const readFile = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

async function runTests() {
  let passed = 0;
  const test = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  };

  // 1. TTLLRUCache hit/miss/eviction
  await test('TTLLRUCache enforces maxEntries LRU eviction and tracks stats', () => {
    const cache = new TTLLRUCache(10);
    for (let i = 0; i < 12; i += 1) {
      cache.set(`k:${i}`, i, 60_000);
    }
    const statsAfterInsert = cache.getStats();
    assert.equal(statsAfterInsert.size, 10);
    assert.equal(statsAfterInsert.evictions, 2);
    assert.equal(cache.get('k:0'), undefined);
    assert.equal(cache.get('k:11'), 11);
    const statsFinal = cache.getStats();
    assert.equal(statsFinal.hits, 1);
    assert.equal(statsFinal.misses, 1);
    assert.equal(statsFinal.hitRate, 50);
  });

  // 2. Public cache prefix invalidation
  await test('invalidatePublicPageCaches removes related page/search/list keys', () => {
    publicWikiCache.clear();
    publicWikiCache.set('page:Teste', { slug: 'Teste' }, 60_000);
    publicWikiCache.set('revs:Teste:25', [], 60_000);
    publicWikiCache.set('talks:Teste:25', [], 60_000);
    publicWikiCache.set('search:teste:8', [], 60_000);
    publicWikiCache.set('recent_pages:6', [], 60_000);
    publicWikiCache.set('page:Outro', { slug: 'Outro' }, 60_000);

    invalidatePublicPageCaches('Teste');

    assert.equal(publicWikiCache.has('page:Teste'), false);
    assert.equal(publicWikiCache.has('revs:Teste:25'), false);
    assert.equal(publicWikiCache.has('talks:Teste:25'), false);
    assert.equal(publicWikiCache.has('search:teste:8'), false);
    assert.equal(publicWikiCache.has('recent_pages:6'), false);
    assert.equal(publicWikiCache.has('page:Outro'), true);
  });

  // 3. Firestore quota monitor tracking & thresholds
  await test('firestoreQuotaMonitor tracks reads, writes, cache hits, listeners, and Spark levels', () => {
    resetDailyUsageCounters();
    trackFirestoreRead(30_000);
    trackFirestoreWrite(500);
    trackCacheHit();
    trackCacheHit();
    trackCacheMiss();

    const release = registerFirestoreListener();
    let snap = getFirestoreUsageSnapshot();
    assert.equal(snap.reads, 30_000);
    assert.equal(snap.writes, 500);
    assert.equal(snap.activeListeners, 1);
    assert.equal(snap.cacheHitRate, 67);
    assert.equal(snap.warningLevel, 'elevated');

    trackFirestoreRead(15_000); // 45k / 50k = 90%
    snap = getFirestoreUsageSnapshot();
    assert.equal(snap.warningLevel, 'critical');
    assert.equal(SPARK_DAILY_LIMITS.reads, 50_000);
    assert.equal(SPARK_DAILY_LIMITS.writes, 20_000);

    release();
    release(); // idempotent
    assert.equal(getFirestoreUsageSnapshot().activeListeners, 0);
  });

  // 4. Error classifier
  await test('classifyFirestoreError identifies quota, offline, unavailable, permission, and index errors', () => {
    assert.equal(
      classifyFirestoreError({ code: 'resource-exhausted', message: 'Quota exceeded.' }).category,
      'quota_exceeded'
    );
    assert.equal(
      classifyFirestoreError(new Error('Failed to get document because the client is offline.')).category,
      'offline'
    );
    assert.equal(
      classifyFirestoreError({ code: 'unavailable', message: 'Network unavailable' }).category,
      'unavailable'
    );
    assert.equal(
      classifyFirestoreError({ code: 'permission-denied', message: 'Missing or insufficient permissions' }).category,
      'permission_denied'
    );
    assert.equal(
      classifyFirestoreError({ code: 'failed-precondition', message: 'The query requires an index.' }).category,
      'index_required'
    );

    resetDailyUsageCounters();
    recordFirestoreError({ code: 'resource-exhausted', message: 'Quota exceeded' });
    assert.equal(getFirestoreUsageSnapshot().lastError?.category, 'quota_exceeded');
    assert.equal(getFirestoreUsageSnapshot().warningLevel, 'critical');
    clearLastFirestoreError();
    assert.equal(getFirestoreUsageSnapshot().lastError, null);
  });

  // 5. Static check: App.tsx uses React.lazy + Suspense + ErrorBoundary
  await test('App.tsx lazy-loads heavy views with Suspense and ChunkErrorBoundary', () => {
    const appSrc = readFile('src/App.tsx');
    assert.match(appSrc, /\blazy\(\s*\(\)\s*=>\s*import\('\.\/components\/EditView'\)/);
    assert.match(appSrc, /\blazy\(\s*\(\)\s*=>\s*import\('\.\/components\/SpecialBureaucratAdmin'\)/);
    assert.match(appSrc, /\blazy\(\s*\(\)\s*=>\s*import\('\.\/components\/SpecialImportArticles'\)/);
    assert.match(appSrc, /<Suspense\b/);
    assert.match(appSrc, /<ChunkErrorBoundary\b/);
  });

  // 6. Static check: Header.tsx debounce >= 250ms and no 4-listener search snapshot
  await test('Header.tsx uses cached search with >= 250ms debounce instead of 4 live listeners', () => {
    const headerSrc = readFile('src/components/Header.tsx');
    assert.equal(headerSrc.includes('subscribeToSearchPageTitles'), false);
    assert.equal(headerSrc.includes('subscribeToRecentPages'), false);
    assert.match(headerSrc, /getCachedRecentPages/);
    assert.match(headerSrc, /searchWikiPages/);
    assert.match(headerSrc, /},\s*(250|300|350|400)\)/);
  });

  // 7. Static check: wikiService.ts bounds listeners & exposes cursor pagination
  await test('wikiService.ts bounds subscriptions and exports cursor-based paginated helpers', () => {
    const svc = readFile('src/services/wikiService.ts');
    assert.match(svc, /export async function fetchPagesPage/);
    assert.match(svc, /export async function fetchRecentChangesPage/);
    assert.match(svc, /export async function fetchPageRevisionsPage/);
    assert.match(svc, /export async function fetchPageTalksPage/);
    assert.match(svc, /export async function getCachedRecentPages/);
    assert.match(svc, /startAfter\(/);
    assert.match(svc, /subscribeToPageTalks[\s\S]{0,400}limit\(/);
    assert.match(svc, /subscribeToAllPages[\s\S]{0,400}limit\(/);
  });

  // 8. Static check: Images use lazy loading & async decoding + progressive article containment
  await test('parser.ts and ArticleView.tsx optimize images and long articles', () => {
    const parserSrc = readFile('src/core/parser.ts');
    const matches = parserSrc.match(/<img [^>]*loading="lazy" decoding="async"/g) || [];
    assert.ok(matches.length >= 2, `Expected >=2 lazy img tags in parser.ts, found ${matches.length}`);

    const articleSrc = readFile('src/components/ArticleView.tsx');
    assert.match(articleSrc, /loading="lazy"/);
    assert.match(articleSrc, /decoding="async"/);
    assert.match(articleSrc, /\[content-visibility:auto\]/);
  });

  console.log(`\nALL ${passed}/${passed} PERFORMANCE TESTS PASSED`);
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
