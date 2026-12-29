import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { WikiPage, WikiUser } from '../types/wiki';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { slugify } from '../core/parser';
import { getPage, savePage } from './wikiService';
import { recordAdminAuditLog } from './firebaseAdminService';
import { verifyAndFlagArticleAfterSave } from './botVerificationService';
import {
  classifyLicenseText,
  evaluateImportCompliance,
  isSafeHttpImageUrl,
  type DetectedLicenseInfo,
  type ExtractedImageAsset,
  type ImportHistoryRecord,
} from '../utils/importCompliance';
import {
  adaptExternalWikiWikitextToLocalWiki,
  normalizeTextToWikiMarkdown,
  sanitizeTemplateValue,
} from '../utils/wikiMarkdownStandardizer';
import {
  buildAllReferenceTypes,
  buildMultiFormatReferencesWikitextSection,
  WikiCitationMetadata,
} from '../utils/wikiCitations';

export type { DetectedLicenseInfo, ExtractedImageAsset, ImportHistoryRecord };

export type PopularFeedCategory = 'all' | 'scielo' | 'news_br' | 'tech' | 'science' | 'world';

export type ArticleSourceKind =
  | 'news'
  | 'tech'
  | 'academic'
  | 'science'
  | 'external_wiki'
  | 'web';

export interface PopularArticleCandidate {
  id: string;
  title: string;
  url: string;
  domain: string;
  sourceName: string;
  sourceKind: ArticleSourceKind;
  author: string;
  publishedAt: string;
  language: 'pt' | 'en' | 'other';
  excerpt: string;
  popularityScore: number;
  popularityLabel: string;
  tags: string[];
  imageUrl?: string;
  doi?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  pmid?: string;
  sourceRepo?: string;
  wikiSiteName?: string;
}

export interface ExtractedArticlePayload {
  url: string;
  finalUrl: string;
  domain: string;
  title: string;
  sourceName: string;
  sourceKind: ArticleSourceKind;
  author: string;
  publishedAt: string;
  language: 'pt' | 'en' | 'other';
  excerpt: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
  }>;
  externalSources: Array<{
    title: string;
    url: string;
    domain: string;
  }>;
  tags: string[];
  imageUrl?: string;
  doi?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  pmid?: string;
  sourceRepo?: string;
  wikiSiteName?: string;
  wikiCategories?: string[];
  rawWikitext?: string;
  popularityLabel?: string;
  extractionMode: 'full-html' | 'mediawiki-api' | 'feed-metadata';
  extractionNote?: string;
  license?: DetectedLicenseInfo;
  images?: ExtractedImageAsset[];
  importedAt?: string;
  originLabel?: string;
}

export interface WikiImportDraft {
  title: string;
  slug: string;
  wikitext: string;
  summary: string;
  categories: string[];
  sourceUrl: string;
  sourceDomain: string;
  sourceName: string;
  sourceKind: ArticleSourceKind;
  originLabel: string;
  originalAuthor: string;
  originalPublishedAt: string;
  importedAt: string;
  license: DetectedLicenseInfo;
  images: ExtractedImageAsset[];
  extractionMode: 'full-html' | 'mediawiki-api' | 'feed-metadata';
  extractionNote?: string;
}

const WIKIPEDIA_BLOCKED_DOMAINS = [
  'wikipedia.org',
  'wikimedia.org',
  'wikidata.org',
  'wikinews.org',
  'wikibooks.org',
  'wikiquote.org',
  'wikisource.org',
  'wikiversity.org',
  'wikivoyage.org',
  'wiktionary.org',
  'mediawiki.org',
  'wmflabs.org',
  'toolforge.org',
];

export function isWikipediaOrSisterUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim().toLowerCase();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    return WIKIPEDIA_BLOCKED_DOMAINS.some(
      blocked => host === blocked || host.endsWith(`.${blocked}`)
    );
  } catch {
    return false;
  }
}

async function buildImportAuthHeaders(hasJsonBody = false): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) {
    throw new Error(
      'Sessão Google autenticada obrigatória para acessar o importador administrativo.'
    );
  }
  const idToken = await user.getIdToken();
  return {
    Authorization: `Bearer ${idToken}`,
    ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
  };
}

export async function fetchPopularInternetArticles(
  category: PopularFeedCategory = 'all'
): Promise<{ articles: PopularArticleCandidate[]; activeSources: string[] }> {
  const headers = await buildImportAuthHeaders(false);
  const res = await fetch(`/api/import/popular?category=${encodeURIComponent(category)}`, {
    headers,
    credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Falha ao carregar artigos populares da internet.');
  }
  return {
    articles: Array.isArray(data.articles) ? data.articles : [],
    activeSources: Array.isArray(data.activeSources) ? data.activeSources : [],
  };
}

export async function searchPopularInternetArticles(params: {
  query: string;
  includeWebGrounding?: boolean;
}): Promise<{ articles: PopularArticleCandidate[]; activeSources: string[] }> {
  const headers = await buildImportAuthHeaders(true);
  const res = await fetch('/api/import/search-popular', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Falha ao pesquisar artigos populares da internet.');
  }
  return {
    articles: Array.isArray(data.articles) ? data.articles : [],
    activeSources: Array.isArray(data.activeSources) ? data.activeSources : [],
  };
}

export async function searchExternalWikiArticles(params: {
  query: string;
  includeWebGrounding?: boolean;
}): Promise<{ articles: PopularArticleCandidate[]; activeSources: string[] }> {
  const headers = await buildImportAuthHeaders(true);
  const res = await fetch('/api/import/search-external-wikis', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Falha ao pesquisar wikis externos.');
  }
  return {
    articles: Array.isArray(data.articles) ? data.articles : [],
    activeSources: Array.isArray(data.activeSources) ? data.activeSources : [],
  };
}

export async function extractExternalArticle(
  candidateOrUrl: string | PopularArticleCandidate
): Promise<ExtractedArticlePayload> {
  const payload =
    typeof candidateOrUrl === 'string'
      ? { url: candidateOrUrl.trim() }
      : {
          url: candidateOrUrl.url,
          fallbackTitle: candidateOrUrl.title,
          fallbackAuthor: candidateOrUrl.author,
          fallbackSource: candidateOrUrl.sourceName,
          fallbackSourceKind: candidateOrUrl.sourceKind,
          fallbackExcerpt: candidateOrUrl.excerpt,
          fallbackPublishedAt: candidateOrUrl.publishedAt,
          fallbackLanguage: candidateOrUrl.language,
          fallbackTags: candidateOrUrl.tags,
          fallbackDoi: candidateOrUrl.doi,
          fallbackImageUrl: candidateOrUrl.imageUrl,
          fallbackJournal: candidateOrUrl.journal,
          fallbackVolume: candidateOrUrl.volume,
          fallbackIssue: candidateOrUrl.issue,
          fallbackPages: candidateOrUrl.pages,
          fallbackPmid: candidateOrUrl.pmid,
          fallbackSourceRepo: candidateOrUrl.sourceRepo,
          fallbackWikiSiteName: candidateOrUrl.wikiSiteName,
          popularityLabel: candidateOrUrl.popularityLabel,
        };

  if (isWikipediaOrSisterUrl(payload.url)) {
    throw new Error(
      'Artigos da Wikipédia e projetos Wikimedia estão excluídos deste importador.'
    );
  }

  const endpoint =
    typeof candidateOrUrl !== 'string' && candidateOrUrl.sourceKind === 'external_wiki'
      ? '/api/import/extract-wiki'
      : '/api/import/extract-url';

  const headers = await buildImportAuthHeaders(true);
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Erro ao extrair dados da página externa.');
  }
  return data as ExtractedArticlePayload;
}

export async function extractExternalWikiFromUrl(
  candidateOrUrl: string | PopularArticleCandidate
): Promise<ExtractedArticlePayload> {
  const url = typeof candidateOrUrl === 'string' ? candidateOrUrl.trim() : candidateOrUrl.url;
  if (isWikipediaOrSisterUrl(url)) {
    throw new Error(
      'Páginas da Wikipédia e projetos Wikimedia estão bloqueadas neste importador de wikis externos.'
    );
  }

  const body =
    typeof candidateOrUrl === 'string'
      ? { url }
      : {
          url: candidateOrUrl.url,
          fallbackTitle: candidateOrUrl.title,
          fallbackSiteName: candidateOrUrl.wikiSiteName || candidateOrUrl.sourceName,
        };

  const headers = await buildImportAuthHeaders(true);
  const res = await fetch('/api/import/extract-wiki', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Erro ao extrair conteúdo do wiki externo.');
  }
  return data as ExtractedArticlePayload;
}

function sanitizeWikiTitle(rawTitle: string): string {
  return rawTitle
    .replace(/[#<>[\]|{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
}

function formatPtDate(isoOrRaw: string): string {
  if (!isoOrRaw) return new Date().toLocaleDateString('pt-BR');
  const parsed = Date.parse(isoOrRaw);
  if (Number.isNaN(parsed)) return isoOrRaw.slice(0, 40);
  return new Date(parsed).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function extractYearString(isoOrRaw: string): string {
  const match = String(isoOrRaw || '').match(/\b(19\d{2}|20\d{2})\b/);
  if (match) return match[1];
  const parsed = Date.parse(isoOrRaw);
  if (!Number.isNaN(parsed)) return String(new Date(parsed).getUTCFullYear());
  return String(new Date().getFullYear());
}

function mapTagsToWikiCategories(
  extracted: ExtractedArticlePayload,
  extraWikiCats: string[] = []
): string[] {
  const cats = new Set<string>(['Artigos Importados']);

  if (extracted.sourceKind === 'tech') {
    cats.add('Ciência e Tecnologia');
    cats.add('Computação e Programação');
  } else if (extracted.sourceKind === 'academic' || extracted.sourceKind === 'science') {
    cats.add('Ciência e Tecnologia');
    cats.add('Artigos Científicos');
    if (extracted.sourceRepo?.toLowerCase().includes('scielo')) {
      cats.add('SciELO');
    }
  } else if (extracted.sourceKind === 'news') {
    cats.add('Sociedade e Política');
  } else if (extracted.sourceKind === 'external_wiki') {
    cats.add('Wikis Externos Adaptados');
  }

  for (const tag of [...extraWikiCats, ...(extracted.tags || [])]) {
    const clean = tag
      .replace(/[#<>[\]|{}]/g, '')
      .replace(/_/g, ' ')
      .trim();
    if (!clean || clean.length < 3 || clean.length > 48) continue;
    const normalized = clean.charAt(0).toUpperCase() + clean.slice(1);
    cats.add(normalized);
    if (cats.size >= 7) break;
  }

  return Array.from(cats);
}

function buildCitationMetadataFromExtracted(
  extracted: ExtractedArticlePayload,
  title: string,
  accessDatePt: string
): WikiCitationMetadata {
  const authorList = (extracted.author || extracted.sourceName || extracted.domain)
    .split(/;|,\s*(?=[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ])/)
    .map(a => a.trim())
    .filter(Boolean);

  return {
    title,
    authors: authorList.length ? authorList : [extracted.sourceName || extracted.domain],
    sourceName: extracted.sourceName || extracted.domain,
    sourceKind: extracted.sourceKind,
    journal: extracted.journal,
    publisher: extracted.wikiSiteName || extracted.sourceName || extracted.domain,
    year: extractYearString(extracted.publishedAt),
    publishedIso: extracted.publishedAt,
    accessDatePt,
    accessDateIso: new Date().toISOString().slice(0, 10),
    url: extracted.finalUrl || extracted.url,
    doi: extracted.doi,
    pmid: extracted.pmid,
    volume: extracted.volume,
    issue: extracted.issue,
    pages: extracted.pages,
    sourceRepo: extracted.sourceRepo,
    language: extracted.language,
  };
}

export function convertExtractedArticleToWikitext(
  extracted: ExtractedArticlePayload,
  overrideTitle?: string
): WikiImportDraft {
  const title = sanitizeWikiTitle(
    overrideTitle || extracted.title || `Artigo de ${extracted.domain}`
  );
  const slug = slugify(title).slice(0, 195);
  const accessDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const publishedDate = formatPtDate(extracted.publishedAt);
  const citationMeta = buildCitationMetadataFromExtracted(extracted, title, accessDate);
  const allRefs = buildAllReferenceTypes(citationMeta);
  const primaryRef = allRefs.wiki;
  const multiFormatRefsSection = buildMultiFormatReferencesWikitextSection(citationMeta);

  const langDisplay =
    extracted.language === 'pt'
      ? 'Português'
      : extracted.language === 'en'
      ? 'Inglês'
      : 'Internacional';

  const secondaryRefs = (extracted.externalSources || []).slice(0, 5);
  const externalLinksLines = [
    `* [${extracted.finalUrl || extracted.url} ${sanitizeTemplateValue(extracted.title)} — ${sanitizeTemplateValue(extracted.sourceName || extracted.domain)}]`,
    ...secondaryRefs.map(
      src => `* [${src.url} ${sanitizeTemplateValue(src.title)} (${src.domain})]`
    ),
  ].join('\n');

  const resolvedLicense: DetectedLicenseInfo =
    extracted.license ||
    classifyLicenseText({
      detectedFrom: 'none',
      domain: extracted.domain,
    });
  const resolvedImages: ExtractedImageAsset[] = (extracted.images || []).filter(img =>
    isSafeHttpImageUrl(img.url)
  );
  if (
    resolvedImages.length === 0 &&
    extracted.imageUrl &&
    isSafeHttpImageUrl(extracted.imageUrl)
  ) {
    resolvedImages.push({
      url: extracted.imageUrl,
      alt: `Ilustração de ${title}`,
      sourceHint: 'fallback',
    });
  }
  const importedAtIso = extracted.importedAt || new Date().toISOString();
  const originLabel =
    extracted.originLabel ||
    `${extracted.sourceRepo || extracted.wikiSiteName || extracted.sourceName || extracted.domain} (${extracted.domain})`;

  const licenseNoticeLine = resolvedLicense.url
    ? `[${resolvedLicense.url} ${sanitizeTemplateValue(resolvedLicense.label)}]`
    : sanitizeTemplateValue(resolvedLicense.label);

  // Special adaptation flow for External Wikis with native MediaWiki Wikitext (WC5.07.PA.00 + WC5.07.LY.00)
  if (extracted.sourceKind === 'external_wiki' && extracted.rawWikitext?.trim()) {
    const adapted = adaptExternalWikiWikitextToLocalWiki(extracted.rawWikitext, {
      title,
      wikiSiteName: extracted.wikiSiteName || extracted.sourceName,
      sourceUrl: extracted.finalUrl || extracted.url,
      domain: extracted.domain,
      author: extracted.author,
      publishedAt: extracted.publishedAt,
      extraCategories: extracted.wikiCategories || [],
    });

    const categories = mapTagsToWikiCategories(extracted, adapted.extractedCategories);
    const categoryLines = categories.map(cat => `[[Categoria:${cat}]]`).join('\n');

    const infoboxAttribution = [
      '{{Infobox Wiki Externo Importado',
      `| título = ${sanitizeTemplateValue(title)}`,
      `| wiki_origem = ${sanitizeTemplateValue(extracted.wikiSiteName || extracted.sourceName)}`,
      `| domínio = ${extracted.domain}`,
      `| autor = ${sanitizeTemplateValue(extracted.author || extracted.sourceName)}`,
      `| licença = ${sanitizeTemplateValue(resolvedLicense.code)}`,
      `| data_revisão = ${publishedDate}`,
      `| idioma = ${langDisplay}`,
      `| adaptado_em = ${accessDate}`,
      `| link_externo = [${extracted.finalUrl || extracted.url} Ver página na wiki de origem]`,
      '}}',
    ].join('\n');

    const attributionFooter = [
      '== Origem, Autoria e Licença ==',
      `* '''Origem:''' ${sanitizeTemplateValue(originLabel)}`,
      `* '''Autoria original:''' ${sanitizeTemplateValue(extracted.author || extracted.sourceName)}`,
      `* '''Publicação/revisão original:''' ${publishedDate}`,
      `* '''Data da importação:''' ${accessDate}`,
      `* '''Licença identificada:''' ${licenseNoticeLine}`,
    ].join('\n');

    const hasInlineRefsSection = /<references\s*\/>/i.test(adapted.adaptedBody);
    const refsFooter = hasInlineRefsSection
      ? `== Referência da Wiki Externa ==\n* Adaptação enciclopédica de '''${sanitizeTemplateValue(extracted.wikiSiteName || extracted.sourceName)}''' (excluindo Wikipédia e Wikimedia).${primaryRef}\n<references />`
      : `== Referências ==\n* Fonte enciclopédica adaptada de '''${sanitizeTemplateValue(extracted.wikiSiteName || extracted.sourceName)}'''.${primaryRef}\n<references />`;

    const wikitext = [
      infoboxAttribution,
      '',
      `''Este artigo foi importado e adaptado em tempo real a partir da wiki externa '''${sanitizeTemplateValue(extracted.wikiSiteName || extracted.sourceName)}''' (excluindo Wikipédia) para o padrão do WikiWazzimaGiygg.''${primaryRef}`,
      '',
      adapted.adaptedBody,
      '',
      attributionFooter,
      '',
      refsFooter,
      '',
      multiFormatRefsSection,
      '',
      '== Ligações externas ==',
      externalLinksLines,
      '',
      categoryLines,
    ]
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .slice(0, 490000);

    return {
      title,
      slug,
      wikitext,
      summary: `Adaptação Wiki de "${title}" (${resolvedLicense.code}) — origem: ${extracted.wikiSiteName || extracted.domain} — revisado manualmente`.slice(
        0,
        480
      ),
      categories,
      sourceUrl: extracted.finalUrl || extracted.url,
      sourceDomain: extracted.domain,
      sourceName: extracted.wikiSiteName || extracted.sourceName || extracted.domain,
      sourceKind: extracted.sourceKind,
      originLabel,
      originalAuthor: extracted.author || extracted.sourceName || extracted.domain,
      originalPublishedAt: extracted.publishedAt || importedAtIso,
      importedAt: importedAtIso,
      license: resolvedLicense,
      images: resolvedImages,
      extractionMode: extracted.extractionMode,
      extractionNote: extracted.extractionNote,
    };
  }

  // Standard Web / Scientific / SciELO / News / HTML Wiki import -> standardized Wiki Markdown + All Reference Types
  const categories = mapTagsToWikiCategories(extracted);

  // Infobox block (keep free of nested {{...}} so parser Infobox regex matches cleanly)
  const infoboxLines = [
    '{{Infobox Artigo Importado',
    `| título = ${sanitizeTemplateValue(title)}`,
    `| subtítulo = Fonte: ${sanitizeTemplateValue(extracted.sourceName || extracted.domain)}`,
    ...(extracted.imageUrl && /^https?:\/\//i.test(extracted.imageUrl)
      ? [
          `| imagem = ${extracted.imageUrl}`,
          `| legenda = Ilustração vinculada à publicação original (${sanitizeTemplateValue(extracted.domain)})`,
        ]
      : []),
    ...(extracted.sourceRepo
      ? [`| repositório = ${sanitizeTemplateValue(extracted.sourceRepo)}`]
      : []),
    `| fonte_original = ${sanitizeTemplateValue(extracted.sourceName || extracted.domain)}`,
    ...(extracted.journal ? [`| periódico = ${sanitizeTemplateValue(extracted.journal)}`] : []),
    ...(extracted.volume ? [`| volume = ${sanitizeTemplateValue(extracted.volume)}`] : []),
    ...(extracted.issue ? [`| número = ${sanitizeTemplateValue(extracted.issue)}`] : []),
    ...(extracted.pages ? [`| páginas = ${sanitizeTemplateValue(extracted.pages)}`] : []),
    `| domínio = ${extracted.domain}`,
    `| autor = ${sanitizeTemplateValue(extracted.author || extracted.sourceName)}`,
    `| data_publicação = ${publishedDate}`,
    `| idioma = ${langDisplay}`,
    ...(extracted.popularityLabel
      ? [`| popularidade = ${sanitizeTemplateValue(extracted.popularityLabel)}`]
      : []),
    ...(extracted.doi ? [`| doi = ${sanitizeTemplateValue(extracted.doi)}`] : []),
    ...(extracted.pmid ? [`| pmid = ${sanitizeTemplateValue(extracted.pmid)}`] : []),
    `| verificado_em = ${accessDate}`,
    `| link_externo = [${extracted.finalUrl || extracted.url} Acessar publicação original]`,
    '}}',
  ].join('\n');

  const normalizedExcerpt = extracted.excerpt?.trim()
    ? normalizeTextToWikiMarkdown(extracted.excerpt.trim())
    : '';

  const leadBody = normalizedExcerpt
    ? `'''${title}''' refere-se à publicação veiculada por '''${extracted.sourceName || extracted.domain}'''${
        extracted.sourceRepo ? ` (repositório: '''${extracted.sourceRepo}''')` : ''
      }${
        extracted.author && extracted.author !== extracted.sourceName
          ? `, de autoria de ${extracted.author}`
          : ''
      }, em ${publishedDate}.${primaryRef}\n\n${normalizedExcerpt}`
    : `'''${title}''' é uma publicação originada de '''${extracted.sourceName || extracted.domain}''' em ${publishedDate}.${primaryRef}`;

  const sectionBlocks: string[] = [];
  extracted.sections.forEach((section, secIdx) => {
    const cleanHeading = section.heading.replace(/=/g, '').trim() || 'Desenvolvimento';
    const headingLine = `== ${cleanHeading} ==`;
    const bodyLines = section.paragraphs.map((p, pIdx) => {
      let cleanP = normalizeTextToWikiMarkdown(p.trim());
      if (cleanP.startsWith('> ')) {
        cleanP = `{{Citação|${sanitizeTemplateValue(cleanP.slice(2))}|${sanitizeTemplateValue(extracted.sourceName)}}}`;
      }
      if (secIdx === 0 && pIdx === 0) {
        return `${cleanP}${primaryRef}`;
      }
      const secSrc = secondaryRefs[secIdx + pIdx];
      if (secSrc && pIdx === section.paragraphs.length - 1) {
        return `${cleanP}<ref>{{Citar web|url=${secSrc.url}|título=${sanitizeTemplateValue(secSrc.title)}|obra=${sanitizeTemplateValue(secSrc.domain)}|acessodata=${accessDate}}}</ref>`;
      }
      return cleanP;
    });
    sectionBlocks.push(`${headingLine}\n${bodyLines.join('\n\n')}`);
  });

  const metadataTable = `== Ficha Técnica e Origem ==
Esta página foi convertida e padronizada para Wikitexto do '''WikiWazzimaGiygg''' (ciclo WC5.07) a partir de fonte externa verificada (excluindo Wikipédia e projetos Wikimedia).

{| class="wikitable" style="width:100%;"
! Atributo !! Detalhe
|-
| '''Título Original''' || ${sanitizeTemplateValue(extracted.title)}
|-
| '''Portal / Periódico''' || ${sanitizeTemplateValue(extracted.journal || extracted.sourceName || extracted.domain)} (\`${extracted.domain}\`)
${
  extracted.sourceRepo
    ? `|-\n| '''Repositório Científico''' || ${sanitizeTemplateValue(extracted.sourceRepo)}\n`
    : ''
}|-
| '''Autor(es)''' || ${sanitizeTemplateValue(extracted.author || extracted.sourceName)}
|-
| '''Data da Publicação''' || ${publishedDate}
${
  extracted.doi
    ? `|-\n| '''DOI''' || [https://doi.org/${extracted.doi} ${sanitizeTemplateValue(extracted.doi)}]\n`
    : ''
}|-
| '''Data da Importação''' || ${accessDate}
|-
| '''Licença Identificada''' || ${licenseNoticeLine}
|-
| '''Métrica / Destaque''' || ${sanitizeTemplateValue(extracted.popularityLabel || 'Artigo selecionado via importação verificável')}
|}`;

  const categoryLines = categories.map(cat => `[[Categoria:${cat}]]`).join('\n');

  const wikitext = [
    infoboxLines,
    '',
    leadBody,
    '',
    ...sectionBlocks,
    '',
    metadataTable,
    '',
    '== Referências ==',
    '<references />',
    '',
    multiFormatRefsSection,
    '',
    '== Ligações externas ==',
    externalLinksLines,
    '',
    categoryLines,
  ]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .slice(0, 490000);

  return {
    title,
    slug,
    wikitext,
    summary: `Importação verificada de "${title}" (${resolvedLicense.code}) — fonte: ${extracted.sourceRepo || extracted.sourceName || extracted.domain}`.slice(
      0,
      480
    ),
    categories,
    sourceUrl: extracted.finalUrl || extracted.url,
    sourceDomain: extracted.domain,
    sourceName: extracted.sourceRepo || extracted.sourceName || extracted.domain,
    sourceKind: extracted.sourceKind,
    originLabel,
    originalAuthor: extracted.author || extracted.sourceName || extracted.domain,
    originalPublishedAt: extracted.publishedAt || importedAtIso,
    importedAt: importedAtIso,
    license: resolvedLicense,
    images: resolvedImages,
    extractionMode: extracted.extractionMode,
    extractionNote: extracted.extractionNote,
  };
}

export function canUserRunWikiImport(user?: WikiUser | null): boolean {
  if (!user || user.isAnonymous || user.isBlocked) return false;
  return Boolean(user.isAdmin || user.isBureaucrat);
}

function makeSafeImportLogId(slug: string): string {
  const cleanSlug = slug.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60) || 'import';
  const rand = Math.random().toString(36).slice(2, 8);
  return `imp_${Date.now()}_${rand}_${cleanSlug}`.slice(0, 120);
}

export async function recordImportHistory(entry: Omit<ImportHistoryRecord, 'id'>): Promise<string | null> {
  const logId = makeSafeImportLogId(entry.slug);
  const safeSourceUrl = /^https?:\/\//i.test(entry.sourceUrl) ? entry.sourceUrl : 'https://invalid.local';
  const payload: Record<string, unknown> = {
    title: entry.title.trim().slice(0, 250) || 'Sem título',
    slug: entry.slug.trim().slice(0, 200) || 'sem_titulo',
    sourceUrl: safeSourceUrl.slice(0, 2000),
    sourceDomain: (entry.sourceDomain || 'web').trim().slice(0, 200),
    sourceName: (entry.sourceName || entry.sourceDomain || 'Fonte externa').trim().slice(0, 200),
    sourceKind: (entry.sourceKind || 'web').trim().slice(0, 50),
    originalAuthor: (entry.originalAuthor || entry.sourceName || 'Desconhecido').trim().slice(0, 200),
    originalPublishedAt: (entry.originalPublishedAt || entry.importedAt).slice(0, 64),
    importedAt: (entry.importedAt || new Date().toISOString()).slice(0, 64),
    licenseCode: (entry.licenseCode || 'DESCONHECIDA').trim().slice(0, 80),
    licenseLabel: (entry.licenseLabel || 'Não identificada').trim().slice(0, 250),
    licenseStatus: entry.licenseStatus,
    humanReviewed: Boolean(entry.humanReviewed),
    duplicateDetected: Boolean(entry.duplicateDetected),
    extractedImagesCount: Math.max(0, Math.min(50, Math.floor(entry.extractedImagesCount || 0))),
    importedBy: entry.importedBy.trim().slice(0, 100),
    importedByUid: entry.importedByUid.trim().slice(0, 128),
    status: entry.status,
  };
  if (entry.licenseUrl && /^https?:\/\//i.test(entry.licenseUrl)) {
    payload.licenseUrl = entry.licenseUrl.slice(0, 500);
  }
  if (entry.authorizationNote?.trim()) {
    payload.authorizationNote = entry.authorizationNote.trim().slice(0, 1000);
  }
  if (entry.duplicateTargetSlug?.trim()) {
    payload.duplicateTargetSlug = entry.duplicateTargetSlug.trim().slice(0, 200);
  }
  if (entry.notes?.trim()) {
    payload.notes = entry.notes.trim().slice(0, 1000);
  }

  try {
    await setDoc(doc(db, 'import_logs', logId), payload);
    return logId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `import_logs/${logId}`);
    return null;
  }
}

export async function fetchImportHistory(maxItems = 50): Promise<ImportHistoryRecord[]> {
  try {
    const q = query(
      collection(db, 'import_logs'),
      orderBy('importedAt', 'desc'),
      limit(Math.max(1, Math.min(100, maxItems)))
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({
      id: d.id,
      ...(d.data() as Omit<ImportHistoryRecord, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'import_logs');
    return [];
  }
}

export async function importWikiArticleToDatabase(params: {
  title: string;
  wikitext: string;
  summary: string;
  user: WikiUser;
  sourceUrl: string;
  sourceDomain?: string;
  sourceName?: string;
  sourceKind?: ArticleSourceKind;
  originalAuthor?: string;
  originalPublishedAt?: string;
  importedAt?: string;
  license?: DetectedLicenseInfo;
  manualLicenseDeclaration?: string;
  authorizationNote?: string;
  humanReviewed: boolean;
  attributionConfirmed: boolean;
  extractedImagesCount?: number;
}): Promise<{
  status: 'imported' | 'duplicate_blocked' | 'license_blocked';
  page?: WikiPage;
  existingPage?: WikiPage;
  slug: string;
  reason?: string;
}> {
  if (!canUserRunWikiImport(params.user)) {
    throw new Error(
      'Acesso negado: somente Administradores (Sysops) e Burocratas autenticados podem realizar importações para o banco de dados.'
    );
  }

  const cleanTitle = sanitizeWikiTitle(params.title);
  if (!cleanTitle) {
    throw new Error('O título do artigo não pode ficar vazio.');
  }
  const slug = slugify(cleanTitle).slice(0, 195);
  const nowIso = params.importedAt || new Date().toISOString();
  const domain =
    params.sourceDomain ||
    (() => {
      try {
        return new URL(params.sourceUrl).hostname.replace(/^www\./, '');
      } catch {
        return 'web';
      }
    })();
  const resolvedLicense =
    params.license || classifyLicenseText({ detectedFrom: 'none', domain });

  // 1. NEVER automatically overwrite an existing article
  const existing = await getPage(slug);
  if (existing) {
    await recordImportHistory({
      title: cleanTitle,
      slug,
      sourceUrl: params.sourceUrl,
      sourceDomain: domain,
      sourceName: params.sourceName || domain,
      sourceKind: params.sourceKind || 'web',
      originalAuthor: params.originalAuthor || params.sourceName || domain,
      originalPublishedAt: params.originalPublishedAt || nowIso,
      importedAt: nowIso,
      licenseCode: params.manualLicenseDeclaration?.trim() || resolvedLicense.code,
      licenseLabel: resolvedLicense.label,
      licenseUrl: resolvedLicense.url,
      licenseStatus:
        resolvedLicense.compatibility === 'incompatible'
          ? 'incompatible_blocked'
          : 'review_confirmed',
      authorizationNote: params.authorizationNote,
      humanReviewed: params.humanReviewed,
      duplicateDetected: true,
      duplicateTargetSlug: existing.slug,
      extractedImagesCount: params.extractedImagesCount || 0,
      importedBy: params.user.username,
      importedByUid: params.user.uid,
      status: 'duplicate_blocked',
      notes: 'Importação bloqueada automaticamente para impedir sobrescrita de artigo existente.',
    }).catch(() => null);

    return {
      status: 'duplicate_blocked',
      slug,
      existingPage: existing,
      reason:
        'Já existe um artigo com este título/identificador. Renomeie o título para criar uma nova página ou abra o editor da página existente para mesclar manualmente.',
    };
  }

  // 2. Enforce license compatibility, attribution confirmation, and human review
  const compliance = evaluateImportCompliance({
    license: resolvedLicense,
    humanReviewed: params.humanReviewed,
    attributionConfirmed: params.attributionConfirmed,
    existingExactPage: false,
    manualLicenseDeclaration: params.manualLicenseDeclaration,
    authorizationNote: params.authorizationNote,
  });

  if (!compliance.allowed) {
    await recordImportHistory({
      title: cleanTitle,
      slug,
      sourceUrl: params.sourceUrl,
      sourceDomain: domain,
      sourceName: params.sourceName || domain,
      sourceKind: params.sourceKind || 'web',
      originalAuthor: params.originalAuthor || params.sourceName || domain,
      originalPublishedAt: params.originalPublishedAt || nowIso,
      importedAt: nowIso,
      licenseCode: params.manualLicenseDeclaration?.trim() || resolvedLicense.code,
      licenseLabel: resolvedLicense.label,
      licenseUrl: resolvedLicense.url,
      licenseStatus: compliance.licenseStatus,
      authorizationNote: params.authorizationNote,
      humanReviewed: params.humanReviewed,
      duplicateDetected: false,
      extractedImagesCount: params.extractedImagesCount || 0,
      importedBy: params.user.username,
      importedByUid: params.user.uid,
      status: 'license_blocked',
      notes: compliance.blockReason,
    }).catch(() => null);

    return {
      status: 'license_blocked',
      slug,
      reason: compliance.blockReason,
    };
  }

  const finalLicenseCode = params.manualLicenseDeclaration?.trim() || resolvedLicense.code;
  const saved = await savePage({
    slug,
    title: cleanTitle,
    content: params.wikitext.slice(0, 495000),
    summary: (
      params.summary ||
      `Importação revisada (${finalLicenseCode}) de ${params.sourceName || domain}`
    ).slice(0, 480),
    author: params.user.username.slice(0, 95),
    authorId: params.user.uid,
    namespace: 'Main',
    user: params.user,
  });

  const verification = await verifyAndFlagArticleAfterSave({
    page: saved,
    actingUser: params.user,
    previousContent: undefined,
  }).catch(() => null);

  const finalPage = verification?.updatedPage || saved;

  await Promise.allSettled([
    recordImportHistory({
      title: cleanTitle,
      slug: finalPage.slug,
      sourceUrl: params.sourceUrl,
      sourceDomain: domain,
      sourceName: params.sourceName || domain,
      sourceKind: params.sourceKind || 'web',
      originalAuthor: params.originalAuthor || params.sourceName || domain,
      originalPublishedAt: params.originalPublishedAt || nowIso,
      importedAt: nowIso,
      licenseCode: finalLicenseCode,
      licenseLabel: resolvedLicense.label,
      licenseUrl: resolvedLicense.url,
      licenseStatus: compliance.licenseStatus,
      authorizationNote: params.authorizationNote,
      humanReviewed: true,
      duplicateDetected: false,
      extractedImagesCount: params.extractedImagesCount || 0,
      importedBy: params.user.username,
      importedByUid: params.user.uid,
      status: 'imported',
      notes: verification?.flagged
        ? 'Salvo após revisão humana; bot marcou para reavaliação editorial.'
        : 'Importado após revisão humana, verificação de licença e atribuição de autoria.',
    }),
    recordAdminAuditLog({
      action: 'article_import',
      target: `wiki_pages/${finalPage.slug}`,
      details: `Importou artigo "${cleanTitle}" (${finalLicenseCode}) com revisão humana (fonte: ${params.sourceUrl}, autor original: ${params.originalAuthor || params.sourceName || domain})${
        verification?.flagged ? ' [Bot WZM1.9: marcado para reavaliação]' : ''
      }.`,
      performedBy: params.user.username,
      performedByUid: params.user.uid,
    }),
  ]);

  return {
    status: 'imported',
    page: finalPage,
    slug: finalPage.slug,
  };
}
