import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Install minimal in-memory localStorage mock before importing browser modules
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  get length() {
    return store.size;
  },
  clear() {
    store.clear();
  },
  getItem(key: string) {
    return store.get(key) ?? null;
  },
  key(index: number) {
    return Array.from(store.keys())[index] ?? null;
  },
  removeItem(key: string) {
    store.delete(key);
  },
  setItem(key: string, value: string) {
    store.set(key, String(value));
  },
};

import {
  normalizeSearchText,
  scoreWikiSearchMatch,
  describeSearchMatch,
} from '../src/utils/searchRelevance';
import {
  getBrowsingHistory,
  recordVisitedPage,
  removeHistoryEntry,
  clearBrowsingHistory,
} from '../src/utils/browsingHistory';
import {
  DEFAULT_HOME_SECTIONS,
  getUiPreferences,
  toggleHomeSection,
  moveHomeSection,
  togglePinnedPage,
  resetUiPreferences,
} from '../src/utils/uiPreferences';

const rootDir = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(rootDir, rel), 'utf8');

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${name}`);
}

console.log('Running UX & Accessibility Test Suite...');

test('1. searchRelevance ranks exact > local namespace > prefix > tokens > summary > content', () => {
  assert.equal(normalizeSearchText('História do Código'), 'historia do codigo');

  const exact = scoreWikiSearchMatch(
    { slug: 'Historia', title: 'História', summary: '', content: '', namespace: 'Main' },
    'historia'
  );
  const localNs = scoreWikiSearchMatch(
    { slug: 'Ajuda:Historia', title: 'Ajuda:História', summary: '', content: '', namespace: 'Help' },
    'historia'
  );
  const prefix = scoreWikiSearchMatch(
    { slug: 'Historia_da_Wiki', title: 'História da Wiki', summary: '', content: '', namespace: 'Main' },
    'historia'
  );
  const tokens = scoreWikiSearchMatch(
    { slug: 'Wiki_Historia_Livre', title: 'Wiki e História Livre', summary: '', content: '', namespace: 'Main' },
    'historia livre'
  );
  const summary = scoreWikiSearchMatch(
    { slug: 'Sobre', title: 'Sobre', summary: 'Trata da história da plataforma', content: '', namespace: 'Main' },
    'historia'
  );
  const content = scoreWikiSearchMatch(
    { slug: 'Outro', title: 'Outro', summary: 'Nada aqui', content: 'Um parágrafo sobre história antiga.', namespace: 'Main' },
    'historia'
  );

  assert.ok(exact.score > localNs.score, 'exact > local namespace exact');
  assert.ok(localNs.score > prefix.score, 'local namespace exact > prefix');
  assert.ok(prefix.score > tokens.score, 'prefix > multi-token title');
  assert.ok(tokens.score > summary.score, 'multi-token title > summary');
  assert.ok(summary.score > content.score, 'summary > content');

  assert.equal(describeSearchMatch({ slug: 'Historia', title: 'História', summary: '', content: '', namespace: 'Main' }, 'historia'), 'Exato');
  assert.equal(describeSearchMatch({ slug: 'Historia_da_Wiki', title: 'História da Wiki', summary: '', content: '', namespace: 'Main' }, 'historia'), 'Título');
  assert.equal(describeSearchMatch({ slug: 'Sobre', title: 'Sobre', summary: 'Trata da história', content: '', namespace: 'Main' }, 'historia'), 'Resumo');
  assert.equal(describeSearchMatch({ slug: 'Outro', title: 'Outro', summary: '', content: 'Texto com história', namespace: 'Main' }, 'historia'), 'Conteúdo');
});

test('2. browsingHistory deduplicates, increments visitCount, caps at 25, removes, and clears', () => {
  clearBrowsingHistory();
  assert.equal(getBrowsingHistory().length, 0);

  recordVisitedPage({ slug: 'Artigo_A', title: 'Artigo A', namespace: 'Main' });
  recordVisitedPage({ slug: 'Artigo_B', title: 'Artigo B', namespace: 'Main' });
  recordVisitedPage({ slug: 'Artigo_A', title: 'Artigo A', namespace: 'Main' });

  const items = getBrowsingHistory();
  assert.equal(items.length, 2);
  assert.equal(items[0].slug, 'Artigo_A');
  assert.equal(items[0].visitCount, 2);
  assert.equal(items[1].slug, 'Artigo_B');

  for (let i = 0; i < 30; i++) {
    recordVisitedPage({ slug: `Pagina_${i}`, title: `Página ${i}` });
  }
  const capped = getBrowsingHistory();
  assert.equal(capped.length, 25, 'history must be capped at 25 entries');
  assert.equal(capped[0].slug, 'Pagina_29');

  removeHistoryEntry('Pagina_29');
  assert.equal(getBrowsingHistory().length, 24);
  assert.equal(getBrowsingHistory()[0].slug, 'Pagina_28');

  clearBrowsingHistory();
  assert.equal(getBrowsingHistory().length, 0);
});

test('3. uiPreferences supports section toggle, reorder, pinned pages, and reset', () => {
  resetUiPreferences();
  const initial = getUiPreferences();
  assert.deepEqual(initial.homeSections, DEFAULT_HOME_SECTIONS);
  assert.equal(initial.fontSize, 'normal');

  toggleHomeSection('shortcuts');
  assert.equal(getUiPreferences().homeSections.includes('shortcuts'), false);

  toggleHomeSection('shortcuts');
  assert.equal(getUiPreferences().homeSections.includes('shortcuts'), true);

  moveHomeSection('pinned_pages', 'up');
  assert.equal(getUiPreferences().homeSections[0], 'pinned_pages');

  togglePinnedPage('Teste_Pin', 'Teste Pin');
  assert.ok(getUiPreferences().pinnedPages.some(p => p.slug === 'Teste_Pin'));

  togglePinnedPage('Teste_Pin', 'Teste Pin');
  assert.ok(!getUiPreferences().pinnedPages.some(p => p.slug === 'Teste_Pin'));

  for (let i = 0; i < 16; i++) {
    togglePinnedPage(`Pin_${i}`, `Pin ${i}`);
  }
  assert.equal(getUiPreferences().pinnedPages.length, 12, 'pinnedPages capped at 12');

  resetUiPreferences();
  assert.deepEqual(getUiPreferences().homeSections, DEFAULT_HOME_SECTIONS);
});

test('4. index.css defines dark variant, focus-visible rings, reading prefs, and reduced motion', () => {
  const css = read('src/index.css');
  assert.ok(css.includes('@custom-variant dark'), 'dark variant configured');
  assert.ok(css.includes(':focus-visible'), 'high-contrast focus-visible ring present');
  assert.ok(css.includes('prefers-reduced-motion'), 'reduced-motion media query present');
  assert.ok(css.includes('data-wiki-fontsize'), 'reading font-size rules present');
  assert.ok(css.includes('data-wiki-align'), 'reading text-align rules present');
});

test('5. App.tsx includes skip link, live region, main landmark, shortcuts, history, and HomePortalPanel', () => {
  const app = read('src/App.tsx');
  assert.ok(app.includes('href="#main-content"'), 'skip-to-content link present');
  assert.ok(app.includes('id="main-content"'), 'main landmark id present');
  assert.ok(app.includes('aria-live="polite"'), 'screen-reader live region present');
  assert.ok(app.includes('HomePortalPanel'), 'customizable home portal integrated');
  assert.ok(app.includes('BrowsingHistoryModal'), 'browsing history modal integrated');
  assert.ok(app.includes('KeyboardShortcutsModal'), 'keyboard shortcuts modal integrated');
  assert.ok(app.includes('LoadingSkeleton'), 'accessible loading skeleton integrated');
  assert.ok(app.includes('e.altKey') && app.includes("k === 'h'") && app.includes("k === 'd'"), 'Alt+H / Alt+D shortcuts present');
  assert.ok(app.includes("e.key === '?'"), '? shortcut for shortcuts modal present');
  assert.ok(!app.includes('Loader2,'), 'no unused Loader2 import');
});

test('6. Header.tsx supports Ctrl+K, mobile dark toggle, ARIA search/menu, and no decorative pulse dot', () => {
  const header = read('src/components/Header.tsx');
  assert.ok(header.includes('(e.ctrlKey || e.metaKey)') && header.includes("'k'"), 'Ctrl/Cmd+K search shortcut present');
  assert.ok(header.includes('md:hidden') && header.includes('Ativar modo escuro'), 'mobile dark mode toggle present');
  assert.ok(header.includes('aria-expanded={sidebarOpen}'), 'sidebar aria-expanded present');
  assert.ok(header.includes('aria-controls="wiki-sidebar"'), 'sidebar aria-controls present');
  assert.ok(header.includes('aria-haspopup="menu"'), 'user menu aria-haspopup present');
  assert.ok(header.includes('describeSearchMatch'), 'search relevance explanation present');
  assert.ok(header.includes('aria-live="polite"'), 'search live region present');
  assert.ok(header.includes('min-w-0 max-w-lg'), 'mobile search bar shrinks cleanly without overflow');
  assert.ok(!header.includes('animate-pulse'), 'no decorative pulsing dot in Header');
});

test('7. Sidebar.tsx, WikiContext.tsx, Footer.tsx, and OfflineIndicator.tsx meet a11y & responsive invariants', () => {
  const sidebar = read('src/components/Sidebar.tsx');
  const ctx = read('src/context/WikiContext.tsx');
  const footer = read('src/components/Footer.tsx');
  const offline = read('src/components/OfflineIndicator.tsx');

  assert.ok(sidebar.includes('id="wiki-sidebar"'), 'sidebar id matches aria-controls');
  assert.ok(sidebar.includes('aria-current'), 'active navigation uses aria-current');
  assert.ok(sidebar.includes("e.key === 'Escape'"), 'sidebar closes on Escape');
  assert.ok(!sidebar.includes('animate-pulse'), 'no decorative pulsing dot in Sidebar');

  assert.ok(ctx.includes('window.innerWidth >= 768'), 'sidebar defaults closed on mobile viewports');
  assert.ok(footer.includes('aria-pressed={skin ==='), 'footer skin selector exposes aria-pressed');
  assert.ok(offline.includes('role="alert"'), 'connection/quota error banner uses role=alert');
  assert.ok(!offline.includes('animate-pulse'), 'no decorative pulse animation in OfflineIndicator');
});

console.log(`\nAll ${passed}/7 UX & Accessibility tests passed!`);
