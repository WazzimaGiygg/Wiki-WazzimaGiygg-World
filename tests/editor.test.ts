import assert from 'node:assert/strict';
import { parseWikitext } from '../src/core/parser';
import {
  collapseUnchangedRows,
  computeDiffStats,
  computeRevisionDiff,
} from '../src/core/diff';
import {
  computeEditorStats,
  FIRESTORE_MAX_PAGE_BYTES,
  formatBytesCompact,
  getUtf8ByteSize,
  isDraftMeaningfullyDifferent,
} from '../src/utils/editorDrafts';
import {
  addCategoryToWikitext,
  buildEnhancedImageSyntax,
  buildRedirectWikitext,
  extractCategoriesFromWikitext,
  extractCitationsAndNotes,
  extractOutlineFromWikitext,
  extractRedirectTarget,
  removeCategoryFromWikitext,
  stripRedirectDirective,
} from '../src/utils/wikitextHelpers';
import {
  ARTICLE_STARTER_TEMPLATES,
  EDITORIAL_NOTICES,
} from '../src/utils/articleTemplates';

let passed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

test('Redirect helpers extract, build, and strip #REDIRECIONAMENTO and #REDIRECT', () => {
  const built = buildRedirectWikitext('História do Wiki', 'Origem', 'Atalho antigo');
  assert.match(built, /^#REDIRECIONAMENTO \[\[História do Wiki#Origem\]\]/);
  const parsed = extractRedirectTarget(built);
  assert.ok(parsed);
  assert.equal(parsed.slug, 'História_do_Wiki');
  assert.equal(parsed.section, 'Origem');

  const en = extractRedirectTarget('#REDIRECT [[Main_Page]]');
  assert.ok(en);
  assert.equal(en.slug, 'Main_Page');

  const stripped = stripRedirectDirective(`${built}\n\nTexto preservado.`);
  assert.equal(stripped, 'Atalho antigo\n\nTexto preservado.');
  assert.equal(stripRedirectDirective('#REDIRECIONAMENTO [[Alvo]]\n\nTexto preservado.'), 'Texto preservado.');
});

test('Parser renders redirect page cleanly with .mw-redirect-box and parseResult.redirect', () => {
  const result = parseWikitext('#REDIRECIONAMENTO [[Página_principal#Bem-vindo]]', new Set(['Página_principal']));
  assert.ok(result.redirect);
  assert.equal(result.redirect.slug, 'Página_principal');
  assert.equal(result.redirect.section, 'Bem-vindo');
  assert.match(result.html, /mw-redirect-box/);
  assert.match(result.html, /Página_principal/);
});

test('Parser supports named references and reuse (<ref name="..."> and <ref name="..." />)', () => {
  const wikitext = [
    'Fato A.<ref name="fonte1">Autor X, Livro Y, 2025.</ref>',
    'Fato B.<ref name="fonte1" />',
    'Fato C.<ref>Fonte única, 2026.</ref>',
    '',
    '== Referências ==',
    '{{Referências}}',
  ].join('\n');

  const result = parseWikitext(wikitext);
  assert.equal(result.references.length, 2, 'Named ref reused should not duplicate entry');
  assert.match(result.html, /Autor X, Livro Y, 2025\./);
  assert.match(result.html, /Fonte única, 2026\./);
  assert.match(result.html, /cite_note-1/);
  assert.match(result.html, /cite_note-2/);
});

test('Parser separates explanatory footnotes ({{Efn}} and <ref group="nota">) from references', () => {
  const wikitext = [
    'Afirmação principal.<ref>Referência oficial.</ref>{{Efn|Nota explicativa A.}}',
    'Outro ponto.<ref group="nota">Nota explicativa B.</ref>',
    '',
    '== Notas ==',
    '{{Lista_de_notas}}',
    '',
    '== Referências ==',
    '<references />',
  ].join('\n');

  const result = parseWikitext(wikitext);
  assert.equal(result.references.length, 1);
  assert.equal(result.footnotes.length, 2);
  assert.match(result.html, /Nota explicativa A\./);
  assert.match(result.html, /Nota explicativa B\./);
  assert.match(result.html, /\[a\]/);
  assert.match(result.html, /\[b\]/);
  assert.match(result.html, /Referência oficial\./);
});

test('Enhanced image syntax builds alt, desc, border/frame, align, width, and parser renders them safely', () => {
  const syntax = buildEnhancedImageSyntax({
    fileName: 'Castelo.png',
    caption: 'Vista norte',
    alt: 'Fotografia do castelo',
    description: 'Acervo 2026',
    align: 'left',
    width: '320px',
    style: 'border',
  });
  assert.equal(
    syntax,
    '[[Ficheiro:Castelo.png|border|left|320px|alt=Fotografia do castelo|desc=Acervo 2026|Vista norte]]\n'
  );
  const parsed = parseWikitext(syntax);
  assert.match(parsed.html, /Vista norte/);
  assert.match(parsed.html, /Acervo 2026/);

  const parsedWithUrl = parseWikitext(
    '[[Ficheiro:https://example.com/castelo.png|border|left|320px|alt=Fotografia do castelo|desc=Acervo 2026|Vista norte]]'
  );
  assert.match(parsedWithUrl.html, /alt="Fotografia do castelo"/);
  assert.match(parsedWithUrl.html, /Vista norte/);
  assert.match(parsedWithUrl.html, /Acervo 2026/);
});

test('Category helpers extract, add without duplicates, and remove cleanly', () => {
  const base = 'Texto inicial.\n[[Categoria:Geral]]\n[[Category:História]]';
  assert.deepEqual(extractCategoriesFromWikitext(base), ['Geral', 'História']);

  const addedDup = addCategoryToWikitext(base, 'Geral');
  assert.equal(extractCategoriesFromWikitext(addedDup).length, 2, 'Should deduplicate case/space-insensitively');

  const addedNew = addCategoryToWikitext(base, 'Ciência');
  assert.deepEqual(extractCategoriesFromWikitext(addedNew), ['Geral', 'História', 'Ciência']);

  const removed = removeCategoryFromWikitext(addedNew, 'História');
  assert.deepEqual(extractCategoriesFromWikitext(removed), ['Geral', 'Ciência']);
});

test('Outline extractor detects skipped heading levels and duplicate headings', () => {
  const wikitext = [
    '== História ==',
    '==== Salto inválido ====',
    '== História ==',
    '=== Subseção ===',
  ].join('\n');
  const outline = extractOutlineFromWikitext(wikitext);
  assert.equal(outline.length, 4);
  assert.ok(outline[1].hasWarning, 'Should warn when jumping from H2 to H4');
  assert.ok(outline[2].hasWarning, 'Should warn on duplicate section heading');
});

test('extractCitationsAndNotes classifies named refs, reuses, and footnotes', () => {
  const wikitext = 'A<ref name="r1">Ref 1</ref> B<ref name="r1" /> C{{Efn|Nota 1}}';
  const items = extractCitationsAndNotes(wikitext);
  assert.equal(items.filter(i => i.kind === 'ref' && !i.isReuse).length, 1);
  assert.equal(items.filter(i => i.kind === 'ref' && i.isReuse).length, 1);
  assert.equal(items.filter(i => i.kind === 'note').length, 1);
});

test('Diff stats and context folding summarize and collapse long unchanged regions', () => {
  const oldLines = Array.from({ length: 30 }, (_, i) => `Linha ${i + 1}`);
  const newLines = [...oldLines];
  newLines[15] = 'Linha 16 alterada';
  newLines.splice(16, 0, 'Linha extra');

  const rows = computeRevisionDiff(oldLines.join('\n'), newLines.join('\n'));
  const stats = computeDiffStats(rows);
  assert.ok(stats.added >= 1);
  assert.ok(stats.modified >= 1);
  assert.equal(stats.unchanged, 29);

  const folded = collapseUnchangedRows(rows, 2);
  assert.ok(folded.some(item => item.kind === 'collapsed'), 'Should fold distant unchanged lines');
  assert.ok(folded.length < rows.length);
});

test('Editor draft helpers enforce Spark byte limits and detect meaningful changes', () => {
  assert.equal(FIRESTORE_MAX_PAGE_BYTES, 500_000);
  assert.equal(getUtf8ByteSize('ação'), 6);
  assert.match(formatBytesCompact(1536), /KB/);

  const stats = computeEditorStats('== Intro ==\nOlá mundo!<ref>Fonte</ref>{{Efn|Nota}}\n[[Categoria:Teste]]\n[[Ficheiro:Foto.png]]');
  assert.equal(stats.sections, 1);
  assert.equal(stats.referencesCount, 1);
  assert.equal(stats.footnotesCount, 1);
  assert.equal(stats.categoriesCount, 1);
  assert.equal(stats.imagesCount, 1);
  assert.equal(stats.isOverLimit, false);

  assert.equal(isDraftMeaningfullyDifferent('Mesmo texto', 'Mesmo texto'), false);
  assert.equal(isDraftMeaningfullyDifferent('Texto novo', 'Texto antigo'), true);
  assert.equal(isDraftMeaningfullyDifferent('   ', 'Texto antigo'), false);
});

test('Starter article templates and editorial notices catalog are populated and valid', () => {
  assert.ok(ARTICLE_STARTER_TEMPLATES.length >= 6);
  for (const tpl of ARTICLE_STARTER_TEMPLATES) {
    const out = tpl.buildWikitext('Exemplo');
    assert.ok(out.includes('=='), `Template ${tpl.id} should contain section headings`);
  }
  assert.ok(EDITORIAL_NOTICES.length >= 10);
  for (const notice of EDITORIAL_NOTICES) {
    const out = notice.buildWikitext({ reason: 'Motivo teste', section: 'Intro', targetPage: 'Outro' });
    assert.match(out, /^\{\{/, `Notice ${notice.id} should produce wikitext template syntax`);
  }
});

console.log(`\nEditor test suite completed: ${passed} passed.`);
process.exit(process.exitCode ?? 0);
