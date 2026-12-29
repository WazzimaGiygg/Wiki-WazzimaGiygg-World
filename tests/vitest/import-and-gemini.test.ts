import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/services/firebase', () => ({
  db: {},
  auth: { currentUser: null },
  OperationType: { CREATE: 'create', UPDATE: 'update', DELETE: 'delete', LIST: 'list', GET: 'get', WRITE: 'write' },
  handleFirestoreError: vi.fn((err: unknown) => {
    throw err;
  }),
}));

import {
  classifyLicenseText,
  evaluateImportCompliance,
  isSafeHttpImageUrl,
} from '../../src/utils/importCompliance';
import { isWikipediaOrSisterUrl } from '../../src/services/articleImportService';
import {
  appendAiAssistedTag,
  applyInternalLinkSuggestion,
  buildReferenceWikitextFromSource,
  detectLocalUnsourcedHints,
  findLocalDuplicateCandidates,
  isSafeReferenceUrl,
  mergeSuggestedCategories,
} from '../../src/utils/aiAssistantUtils';
import { validateAiAssistantRequest } from '../../server/wikiAiAssistant';

describe('12. Importação de Artigos (Conformidade, Licenças e Proteção)', () => {
  it('bloqueia domínios da Wikipédia e projetos irmãos', () => {
    expect(isWikipediaOrSisterUrl('https://pt.wikipedia.org/wiki/Teste')).toBe(true);
    expect(isWikipediaOrSisterUrl('https://commons.wikimedia.org/wiki/Main_Page')).toBe(true);
    expect(isWikipediaOrSisterUrl('https://www.scielo.br/j/exemplo')).toBe(false);
    expect(isWikipediaOrSisterUrl('https://example.org/artigo')).toBe(false);
  });

  it('classifica licenças abertas, bloqueia NC/ND/All Rights Reserved e exige revisão para desconhecidas', () => {
    const cc = classifyLicenseText({ url: 'https://creativecommons.org/licenses/by-sa/4.0/', detectedFrom: 'meta-tag' });
    expect(cc.compatibility).toBe('compatible');

    const nc = classifyLicenseText({ text: 'CC BY-NC-ND 4.0', detectedFrom: 'footer-text' });
    expect(nc.compatibility).toBe('incompatible');

    const unk = classifyLicenseText({ detectedFrom: 'none', domain: 'example.com' });
    expect(unk.compatibility).toBe('review_required');

    expect(
      evaluateImportCompliance({
        license: cc,
        humanReviewed: true,
        attributionConfirmed: true,
        existingExactPage: true,
      }).allowed
    ).toBe(false);

    expect(
      evaluateImportCompliance({
        license: cc,
        humanReviewed: false,
        attributionConfirmed: true,
        existingExactPage: false,
      }).allowed
    ).toBe(false);

    expect(
      evaluateImportCompliance({
        license: cc,
        humanReviewed: true,
        attributionConfirmed: true,
        existingExactPage: false,
      })
    ).toEqual({ allowed: true, licenseStatus: 'compatible' });
  });

  it('aceita apenas imagens HTTP(S) públicas e rejeita SSRF/localhost/SVG data URL', () => {
    expect(isSafeHttpImageUrl('https://cdn.example.org/foto.jpg')).toBe(true);
    expect(isSafeHttpImageUrl('http://localhost:3000/img.png')).toBe(false);
    expect(isSafeHttpImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
  });

  it('garante proteção SSRF e ausência de sobrescrita automática no importador', () => {
    const root = process.cwd();
    const serverImporter = fs.readFileSync(path.join(root, 'server/articleImporter.ts'), 'utf8');
    const importUi = fs.readFileSync(path.join(root, 'src/components/SpecialImportArticles.tsx'), 'utf8');
    expect(serverImporter).toContain('isPrivateOrLocalIp');
    expect(importUi).not.toContain('overwriteDuplicates');
    expect(importUi).not.toContain('handleQuickDirectImport');
  });
});

describe('13. Integração com Gemini (Assistente Editorial Seguro)', () => {
  it('valida tarefas permitidas e impede publicação automática ou payloads inválidos', () => {
    expect(validateAiAssistantRequest({ task: 'auto_publish', content: 'abc' }).ok).toBe(false);
    expect(validateAiAssistantRequest({ task: 'grammar', content: 'curto' }).ok).toBe(false);
    expect(
      validateAiAssistantRequest({ task: 'compare_sources', sourceA: 'Fonte A', sourceB: '' }).ok
    ).toBe(false);
    expect(
      validateAiAssistantRequest({
        task: 'draft_article',
        articleTitle: 'Computação Livre',
        topicPrompt: 'Resumo introdutório',
        content: '',
      }).ok
    ).toBe(true);
  });

  it('sanitiza referências, sinaliza trechos sem fonte e evita corrupção de links/categorias', () => {
    expect(isSafeReferenceUrl('javascript:alert(1)')).toBe(false);
    expect(buildReferenceWikitextFromSource('javascript:alert(1)', 'X')).toBe('');
    const ref = buildReferenceWikitextFromSource('https://example.org/doc', 'Título <script>');
    expect(ref).toMatch(/^<ref>\[https:\/\/example\.org\/doc /);
    expect(ref).not.toContain('<script>');

    const tag = appendAiAssistedTag('A'.repeat(280), ['grammar', 'categories']);
    expect(tag.length).toBeLessThanOrEqual(250);
    expect(tag).toContain('[Assistido por IA:');

    const hints = detectLocalUnsourcedHints('O evento ocorreu em 2020 com 60% de adesão.');
    expect(hints.length).toBe(1);
    expect(hints[0].verificationStatus).toBe('nao_verificado_ia');

    const dups = findLocalDuplicateCandidates({
      currentSlug: 'Historia_da_Web',
      currentTitle: 'História da Web',
      existingSlugs: ['Historia_da_Web', 'Historia_da_Web_Moderna', 'Especial:Logs'],
    });
    expect(dups.map(d => d.slug)).toEqual(['Historia_da_Web_Moderna']);

    expect(mergeSuggestedCategories('Texto\n[[Categoria:Geral]]', ['Geral', 'Ciência'])).toContain(
      '[[Categoria:Ciência]]'
    );
    expect(applyInternalLinkSuggestion('== Wiki ==\nA Wiki ajuda.', 'Wiki', 'Wiki')).toMatch(
      /^== Wiki ==\nA \[\[Wiki\]\] ajuda\./
    );
  });

  it('mantém SDK Gemini exclusivamente no servidor com 2FA, rate limit e store:false', () => {
    const root = process.cwd();
    const clientSvc = fs.readFileSync(path.join(root, 'src/services/wikiAiService.ts'), 'utf8');
    const serverSrc = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
    const aiSrc = fs.readFileSync(path.join(root, 'server/wikiAiAssistant.ts'), 'utf8');

    expect(clientSvc).not.toContain('@google/genai');
    expect(aiSrc).toMatch(/store:\s*false/);
    const idx = serverSrc.indexOf("app.post('/api/ai/assistant'");
    expect(idx).toBeGreaterThan(-1);
    const routeSlice = serverSrc.slice(idx, idx + 900);
    expect(routeSlice).toContain('checkApiRateLimit');
    expect(routeSlice).toContain('requireVerifiedTwoFactorUser');
  });
});
