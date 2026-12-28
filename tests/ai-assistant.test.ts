import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  appendAiAssistedTag,
  applyInternalLinkSuggestion,
  buildReferenceWikitextFromSource,
  detectLocalUnsourcedHints,
  findLocalDuplicateCandidates,
  isSafeReferenceUrl,
  mergeSuggestedCategories,
} from '../src/utils/aiAssistantUtils';
import { validateAiAssistantRequest } from '../server/wikiAiAssistant';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('isSafeReferenceUrl allows only http/https', () => {
  assert.equal(isSafeReferenceUrl('https://www.scielo.br/j/exemplo'), true);
  assert.equal(isSafeReferenceUrl('http://example.org/doc'), true);
  assert.equal(isSafeReferenceUrl('javascript:alert(1)'), false);
  assert.equal(isSafeReferenceUrl('data:text/html,<h1>x</h1>'), false);
  assert.equal(isSafeReferenceUrl('ftp://files.example.com/a'), false);
  assert.equal(isSafeReferenceUrl('not a url'), false);
});

test('buildReferenceWikitextFromSource sanitizes titles and marks human verification', () => {
  assert.equal(buildReferenceWikitextFromSource('javascript:alert(1)', 'Mal'), '');
  const ref = buildReferenceWikitextFromSource(
    'https://example.org/artigo',
    'Fonte [Teste] | <script>'
  );
  assert.match(ref, /^<ref>\[https:\/\/example\.org\/artigo /);
  assert.match(ref, /assistida por IA/i);
  assert.doesNotMatch(ref, /<script>/i);
  assert.match(ref, /<\/ref>$/);
});

test('appendAiAssistedTag deduplicates, replaces prior tag, and caps length at 250', () => {
  const first = appendAiAssistedTag('Revisão geral', ['grammar', 'grammar']);
  assert.equal(first, 'Revisão geral [Assistido por IA: Correção gramatical]');

  const updated = appendAiAssistedTag(first, ['grammar', 'categories']);
  assert.equal(
    updated,
    'Revisão geral [Assistido por IA: Correção gramatical, Sugestões de categorias]'
  );

  const longBase = 'A'.repeat(280);
  const capped = appendAiAssistedTag(longBase, ['draft_article', 'translate', 'neutrality']);
  assert.ok(capped.length <= 250, `Expected <= 250 chars, got ${capped.length}`);
  assert.match(capped, /\[Assistido por IA:/);
});

test('detectLocalUnsourcedHints flags unsourced dates/stats and skips cited or template lines', () => {
  const sample = [
    '== História ==',
    '{{Infobox software}}',
    '[[Categoria:Ciência e Tecnologia]]',
    'O projeto foi criado em 2019 e alcançou cerca de 45% de adoção entre os usuários ativos.',
    'O sistema recebeu nova versão em 2024 segundo o relatório oficial.<ref>[https://example.org Relatório]</ref>',
  ].join('\n');

  const hints = detectLocalUnsourcedHints(sample);
  assert.equal(hints.length, 1);
  assert.match(hints[0].excerpt, /2019/);
  assert.equal(hints[0].verificationStatus, 'nao_verificado_ia');
});

test('findLocalDuplicateCandidates ranks similar article titles and ignores special namespaces', () => {
  const matches = findLocalDuplicateCandidates({
    currentSlug: 'Historia_da_Computacao',
    currentTitle: 'História da Computação',
    existingSlugs: [
      'Historia_da_Computacao',
      'Historia_da_Computacao_Moderna',
      'Especial:Estatísticas',
      'Usuário:História_da_Computação',
      'Receita_de_Bolo',
    ],
  });

  assert.equal(matches.length, 1);
  assert.equal(matches[0].slug, 'Historia_da_Computacao_Moderna');
  assert.ok(matches[0].overlapPercent >= 35);
});

test('mergeSuggestedCategories adds missing categories without duplicating existing ones', () => {
  const input = 'Texto do artigo.\n[[Categoria:Ciência e Tecnologia]]';
  const next = mergeSuggestedCategories(input, [
    'Categoria:Ciência e Tecnologia',
    'Inteligência Artificial',
    'Inteligência Artificial',
  ]);
  const techMatches = next.match(/\[\[Categoria:Ciência e Tecnologia\]\]/g) || [];
  const aiMatches = next.match(/\[\[Categoria:Inteligência Artificial\]\]/g) || [];
  assert.equal(techMatches.length, 1);
  assert.equal(aiMatches.length, 1);
});

test('applyInternalLinkSuggestion avoids corrupting existing links, refs, and headings', () => {
  const input = [
    '== TypeScript ==',
    'Artigo sobre [[TypeScript]] com nota.<ref>Texto sobre TypeScript na fonte</ref>',
    'No parágrafo final, TypeScript melhora a segurança de tipos.',
  ].join('\n');

  const out = applyInternalLinkSuggestion(input, 'TypeScript', 'TypeScript');
  assert.match(out, /^== TypeScript ==/m);
  assert.match(out, /<ref>Texto sobre TypeScript na fonte<\/ref>/);
  assert.match(out, /No parágrafo final, \[\[TypeScript\]\] melhora/);
});

test('validateAiAssistantRequest enforces task whitelist and input constraints', () => {
  assert.equal(validateAiAssistantRequest({ task: 'auto_publish', content: 'abc' }).ok, false);
  assert.equal(validateAiAssistantRequest({ task: 'grammar', content: 'curto' }).ok, false);
  assert.equal(validateAiAssistantRequest({ task: 'draft_article', content: '' }).ok, false);
  assert.equal(
    validateAiAssistantRequest({ task: 'compare_sources', sourceA: 'Só fonte A', sourceB: '' }).ok,
    false
  );

  const okDraft = validateAiAssistantRequest({
    task: 'draft_article',
    articleTitle: 'Computação Quântica',
    topicPrompt: 'Introdução e conceitos básicos',
    content: '',
  });
  assert.equal(okDraft.ok, true);

  const okCompare = validateAiAssistantRequest({
    task: 'compare_sources',
    articleTitle: 'Energia Solar',
    sourceA: 'Fonte A afirma crescimento de 20%.',
    sourceB: 'Fonte B afirma crescimento de 18%.',
    content: '',
  });
  assert.equal(okCompare.ok, true);

  const okRefs = validateAiAssistantRequest({
    task: 'references',
    articleTitle: 'Wiki WazzimaGiygg',
    content: '',
  });
  assert.equal(okRefs.ok, true);
});

test('Static safety: no auto-publishing, no client Gemini SDK, server 2FA & rate limiting enforced', () => {
  const root = process.cwd();
  const panelSrc = fs.readFileSync(
    path.join(root, 'src/components/editor/EditorAiAssistantPanel.tsx'),
    'utf8'
  );
  const clientServiceSrc = fs.readFileSync(path.join(root, 'src/services/wikiAiService.ts'), 'utf8');
  const serverSrc = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
  const aiModuleSrc = fs.readFileSync(path.join(root, 'server/wikiAiAssistant.ts'), 'utf8');

  assert.doesNotMatch(panelSrc, /\bsavePage\b/);
  assert.doesNotMatch(panelSrc, /@google\/genai/);
  assert.doesNotMatch(clientServiceSrc, /@google\/genai/);
  assert.match(clientServiceSrc, /credentials:\s*'include'/);

  const assistantRouteIdx = serverSrc.indexOf("app.post('/api/ai/assistant'");
  assert.ok(assistantRouteIdx > -1, 'Missing POST /api/ai/assistant route');
  const assistantSlice = serverSrc.slice(assistantRouteIdx, assistantRouteIdx + 900);
  assert.match(assistantSlice, /checkApiRateLimit/);
  assert.match(assistantSlice, /requireVerifiedTwoFactorUser/);
  assert.match(assistantSlice, /validateAiAssistantRequest/);

  const quotaRouteIdx = serverSrc.indexOf("app.get('/api/ai/quota'");
  assert.ok(quotaRouteIdx > -1, 'Missing GET /api/ai/quota route');
  const quotaSlice = serverSrc.slice(quotaRouteIdx, quotaRouteIdx + 400);
  assert.match(quotaSlice, /checkApiRateLimit/);
  assert.match(quotaSlice, /requireVerifiedTwoFactorUser/);

  assert.match(aiModuleSrc, /model\s*=\s*'gemini-helium'|AI_MODEL\s*=\s*'gemini-helium'/);
  assert.match(aiModuleSrc, /store:\s*false/);
  assert.match(aiModuleSrc, /google_search/);
  assert.match(aiModuleSrc, /nao_verificado_ia/);
});

console.log(`\nALL ${passed} AI ASSISTANT TESTS PASSED.`);
