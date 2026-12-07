import { WikiPage, WikiUser } from '../types/wiki';
import { slugify } from '../core/parser';
import { getPage, savePage } from './wikiService';
import { recordAdminAuditLog } from './firebaseAdminService';

export type PopularFeedCategory = 'all' | 'news_br' | 'tech' | 'science' | 'world';

export interface PopularArticleCandidate {
  id: string;
  title: string;
  url: string;
  domain: string;
  sourceName: string;
  sourceKind: 'news' | 'tech' | 'academic' | 'science' | 'web';
  author: string;
  publishedAt: string;
  language: 'pt' | 'en' | 'other';
  excerpt: string;
  popularityScore: number;
  popularityLabel: string;
  tags: string[];
  imageUrl?: string;
  doi?: string;
}

export interface ExtractedArticlePayload {
  url: string;
  finalUrl: string;
  domain: string;
  title: string;
  sourceName: string;
  sourceKind: 'news' | 'tech' | 'academic' | 'science' | 'web';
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
  popularityLabel?: string;
  extractionMode: 'full-html' | 'feed-metadata';
  extractionNote?: string;
}

export interface WikiImportDraft {
  title: string;
  slug: string;
  wikitext: string;
  summary: string;
  categories: string[];
  sourceUrl: string;
  sourceName: string;
  extractionMode: 'full-html' | 'feed-metadata';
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

export async function fetchPopularInternetArticles(
  category: PopularFeedCategory = 'all'
): Promise<{ articles: PopularArticleCandidate[]; activeSources: string[] }> {
  const res = await fetch(`/api/import/popular?category=${encodeURIComponent(category)}`);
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
  const res = await fetch('/api/import/search-popular', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
          popularityLabel: candidateOrUrl.popularityLabel,
        };

  if (isWikipediaOrSisterUrl(payload.url)) {
    throw new Error(
      'Artigos da Wikipédia e projetos Wikimedia estão excluídos deste importador.'
    );
  }

  const res = await fetch('/api/import/extract-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Erro ao extrair dados da página externa.');
  }
  return data as ExtractedArticlePayload;
}

function sanitizeTemplateValue(raw: string): string {
  return raw
    .replace(/\|/g, '—')
    .replace(/\{\{/g, '(')
    .replace(/\}\}/g, ')')
    .replace(/\r?\n/g, ' ')
    .trim();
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

function mapTagsToWikiCategories(extracted: ExtractedArticlePayload): string[] {
  const cats = new Set<string>(['Artigos Importados']);

  if (extracted.sourceKind === 'tech') {
    cats.add('Ciência e Tecnologia');
    cats.add('Computação e Programação');
  } else if (extracted.sourceKind === 'academic' || extracted.sourceKind === 'science') {
    cats.add('Ciência e Tecnologia');
  } else if (extracted.sourceKind === 'news') {
    cats.add('Sociedade e Política');
  }

  for (const tag of extracted.tags || []) {
    const clean = tag
      .replace(/[#<>[\]|{}]/g, '')
      .replace(/_/g, ' ')
      .trim();
    if (!clean || clean.length < 3 || clean.length > 45) continue;
    const normalized = clean.charAt(0).toUpperCase() + clean.slice(1);
    cats.add(normalized);
    if (cats.size >= 5) break;
  }

  return Array.from(cats);
}

function buildPrimaryCitationTag(extracted: ExtractedArticlePayload, accessDate: string): string {
  const safeUrl = extracted.finalUrl || extracted.url;
  const safeTitle = sanitizeTemplateValue(extracted.title);
  const safeAuthor = sanitizeTemplateValue(extracted.author || extracted.sourceName);
  const safeSite = sanitizeTemplateValue(extracted.sourceName || extracted.domain);
  const pubDate = formatPtDate(extracted.publishedAt);
  const langLabel =
    extracted.language === 'pt' ? 'pt' : extracted.language === 'en' ? 'en' : 'outro';

  if (extracted.sourceKind === 'academic') {
    return `<ref>{{Citar periódico|autor=${safeAuthor}|título=${safeTitle}|periódico=${safeSite}|data=${pubDate}|url=${safeUrl}${extracted.doi ? `|doi=${sanitizeTemplateValue(extracted.doi)}` : ''}}}</ref>`;
  }

  if (extracted.sourceKind === 'news') {
    return `<ref>{{Citar jornal|autor=${safeAuthor}|título=${safeTitle}|jornal=${safeSite}|data=${pubDate}|url=${safeUrl}|acessodata=${accessDate}}}</ref>`;
  }

  return `<ref>{{Citar web|url=${safeUrl}|título=${safeTitle}|autor=${safeAuthor}|obra=${safeSite}|data=${pubDate}|acessodata=${accessDate}|língua=${langLabel}}}</ref>`;
}

export function convertExtractedArticleToWikitext(
  extracted: ExtractedArticlePayload,
  overrideTitle?: string
): WikiImportDraft {
  const title = sanitizeWikiTitle(overrideTitle || extracted.title || `Artigo de ${extracted.domain}`);
  const slug = slugify(title).slice(0, 195);
  const accessDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const publishedDate = formatPtDate(extracted.publishedAt);
  const categories = mapTagsToWikiCategories(extracted);
  const primaryRef = buildPrimaryCitationTag(extracted, accessDate);

  const langDisplay =
    extracted.language === 'pt'
      ? 'Português'
      : extracted.language === 'en'
      ? 'Inglês'
      : 'Internacional';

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
    `| fonte_original = ${sanitizeTemplateValue(extracted.sourceName || extracted.domain)}`,
    `| domínio = ${extracted.domain}`,
    `| autor = ${sanitizeTemplateValue(extracted.author || extracted.sourceName)}`,
    `| data_publicação = ${publishedDate}`,
    `| idioma = ${langDisplay}`,
    ...(extracted.popularityLabel
      ? [`| popularidade = ${sanitizeTemplateValue(extracted.popularityLabel)}`]
      : []),
    ...(extracted.doi ? [`| doi = ${sanitizeTemplateValue(extracted.doi)}`] : []),
    `| verificado_em = ${accessDate}`,
    `| link_externo = [${extracted.finalUrl || extracted.url} Acessar publicação original]`,
    '}}',
  ].join('\n');

  const leadBody = extracted.excerpt?.trim()
    ? `'''${title}''' refere-se ao artigo e publicação de destaque veiculado por '''${extracted.sourceName || extracted.domain}'''${
        extracted.author && extracted.author !== extracted.sourceName
          ? `, de autoria de ${extracted.author}`
          : ''
      }, em ${publishedDate}.${primaryRef}\n\n${extracted.excerpt.trim()}`
    : `'''${title}''' é uma publicação de destaque originada de '''${extracted.sourceName || extracted.domain}''' em ${publishedDate}.${primaryRef}`;

  // Build structured wiki sections from extracted paragraphs + secondary citations
  const sectionBlocks: string[] = [];
  const secondaryRefs = (extracted.externalSources || []).slice(0, 5);

  extracted.sections.forEach((section, secIdx) => {
    const cleanHeading = section.heading.replace(/=/g, '').trim() || 'Desenvolvimento';
    const headingLine = `== ${cleanHeading} ==`;
    const bodyLines = section.paragraphs.map((p, pIdx) => {
      let cleanP = p.trim();
      if (cleanP.startsWith('> ')) {
        cleanP = `{{Citação|${sanitizeTemplateValue(cleanP.slice(2))}|${sanitizeTemplateValue(extracted.sourceName)}}}`;
      }
      // Attach primary or secondary citation smoothly on key paragraphs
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

  // Add remaining discovered external sources as additional <ref> citations in Ficha Técnica / Fontes
  const metadataTable = `== Ficha Técnica e Origem ==
Esta página foi convertida para formato enciclopédico do '''WikiWazzimaGiygg''' a partir de fonte externa verificada (excluindo Wikipédia e projetos Wikimedia).

{| class="wikitable" style="width:100%;"
! Atributo !! Detalhe
|-
| '''Título Original''' || ${sanitizeTemplateValue(extracted.title)}
|-
| '''Portal / Publicação''' || ${sanitizeTemplateValue(extracted.sourceName || extracted.domain)} (\`${extracted.domain}\`)
|-
| '''Autor(es)''' || ${sanitizeTemplateValue(extracted.author || extracted.sourceName)}
|-
| '''Data da Publicação''' || ${publishedDate}
|-
| '''Data da Importação''' || ${accessDate}
|-
| '''Métrica / Destaque''' || ${sanitizeTemplateValue(extracted.popularityLabel || 'Artigo selecionado via importação direta')}
|}`;

  const externalLinksLines = [
    `* [${extracted.finalUrl || extracted.url} ${sanitizeTemplateValue(extracted.title)} — ${sanitizeTemplateValue(extracted.sourceName || extracted.domain)}]`,
    ...secondaryRefs.map(
      src => `* [${src.url} ${sanitizeTemplateValue(src.title)} (${src.domain})]`
    ),
  ].join('\n');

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
    summary: `Importação Wiki de "${title}" a partir de ${extracted.sourceName || extracted.domain} (sem Wikipédia)`.slice(
      0,
      480
    ),
    categories,
    sourceUrl: extracted.finalUrl || extracted.url,
    sourceName: extracted.sourceName || extracted.domain,
    extractionMode: extracted.extractionMode,
    extractionNote: extracted.extractionNote,
  };
}

export function canUserRunWikiImport(user?: WikiUser | null): boolean {
  if (!user || user.isAnonymous || user.isBlocked) return false;
  return Boolean(user.isAdmin || user.isBureaucrat);
}

export async function importWikiArticleToDatabase(params: {
  title: string;
  wikitext: string;
  summary: string;
  user: WikiUser;
  overwriteIfExists: boolean;
  sourceUrl?: string;
}): Promise<{ status: 'imported' | 'updated' | 'skipped'; page?: WikiPage; slug: string }> {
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

  const existing = await getPage(slug);
  if (existing && !params.overwriteIfExists) {
    return { status: 'skipped', slug };
  }

  const saved = await savePage({
    slug,
    title: cleanTitle,
    content: params.wikitext.slice(0, 495000),
    summary: (params.summary || `Artigo importado da web em formato Wiki`).slice(0, 480),
    author: params.user.username.slice(0, 95),
    authorId: params.user.uid,
    namespace: 'Main',
    user: params.user,
  });

  await recordAdminAuditLog({
    action: 'article_import',
    target: `wiki_pages/${saved.slug}`,
    details: `${existing ? 'Atualizou revisão' : 'Importou artigo'} "${cleanTitle}" em versão Wiki${
      params.sourceUrl ? ` (fonte: ${params.sourceUrl})` : ''
    }.`,
    performedBy: params.user.username,
    performedByUid: params.user.uid,
  }).catch(() => {});

  return {
    status: existing ? 'updated' : 'imported',
    page: saved,
    slug: saved.slug,
  };
}
