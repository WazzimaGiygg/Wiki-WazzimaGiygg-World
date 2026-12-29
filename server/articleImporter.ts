import net from 'net';
import dns from 'node:dns/promises';
import {
  classifyLicenseText,
  isSafeHttpImageUrl,
  type DetectedLicenseInfo,
  type ExtractedImageAsset,
} from '../src/utils/importCompliance';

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

const DEFAULT_USER_AGENT =
  'WikiWazzimaGiygg-Importer/WC5.07 (+https://wikiwazzimagiygg.wazzimagiygg.com; mailto:academico@wazzimagiygg.org)';

export function isWikipediaOrSisterDomain(hostnameOrUrl: string): boolean {
  let host = hostnameOrUrl.trim().toLowerCase();
  if (!host) return false;
  if (host.includes('://')) {
    try {
      host = new URL(host).hostname.toLowerCase();
    } catch {
      return false;
    }
  }
  host = host.replace(/^www\./, '');
  return WIKIPEDIA_BLOCKED_DOMAINS.some(
    blocked => host === blocked || host.endsWith(`.${blocked}`)
  );
}

function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip) return true;
  const cleanedIp = ip.split('%')[0].trim().toLowerCase();
  if (!cleanedIp) return true;

  if (
    cleanedIp === '::1' ||
    cleanedIp === '::' ||
    cleanedIp.startsWith('fe80:') ||
    cleanedIp.startsWith('fe9') ||
    cleanedIp.startsWith('fea') ||
    cleanedIp.startsWith('feb') ||
    cleanedIp.startsWith('fc') ||
    cleanedIp.startsWith('fd') ||
    cleanedIp.startsWith('ff')
  ) {
    return true;
  }

  const ipv4Mapped = cleanedIp.startsWith('::ffff:') ? cleanedIp.slice(7) : cleanedIp;
  if (net.isIPv4(ipv4Mapped)) {
    const parts = ipv4Mapped.split('.').map(Number);
    if (parts.length !== 4 || parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT RFC 6598
    if (a === 169 && b === 254) return true; // Link-local / Cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 198 && (b === 18 || b === 19)) return true; // Benchmark testing
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(cleanedIp)) {
    // Disallow 6to4 / Teredo / NAT64 embedding private ranges or documentation/discard prefixes
    if (
      cleanedIp.startsWith('2001:db8:') ||
      cleanedIp.startsWith('2001:0:') ||
      cleanedIp.startsWith('2002:') ||
      cleanedIp.startsWith('64:ff9b:') ||
      cleanedIp.startsWith('100::')
    ) {
      return true;
    }
    return false;
  }

  // Fail-closed for any malformed IP literal
  return true;
}

export function validateExternalArticleUrl(
  rawUrl: string
): { valid: true; url: URL } | { valid: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    return { valid: false, error: 'Informe uma URL válida.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'URL inválida. Use o formato completo com https://.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Apenas URLs HTTP e HTTPS públicas são permitidas.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'Credenciais embutidas na URL não são permitidas.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa') ||
    host === 'metadata.google.internal'
  ) {
    return { valid: false, error: 'Endereços locais ou internos não são permitidos.' };
  }

  if (net.isIP(host) && isPrivateOrLocalIp(host)) {
    return { valid: false, error: 'Endereços IP privados ou reservados não são permitidos.' };
  }

  if (isWikipediaOrSisterDomain(host)) {
    return {
      valid: false,
      error:
        'Artigos da Wikipédia e projetos Wikimedia estão bloqueados neste importador conforme a política do WikiWazzimaGiygg.',
    };
  }

  return { valid: true, url: parsed };
}

async function assertPublicDnsResolution(hostname: string): Promise<void> {
  const cleanHost = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (net.isIP(cleanHost)) {
    if (isPrivateOrLocalIp(cleanHost)) {
      throw new Error('Endereços IP privados ou reservados não são permitidos.');
    }
    return;
  }

  try {
    const resolved = await dns.lookup(cleanHost, { all: true, verbatim: true });
    if (!resolved || resolved.length === 0) {
      throw new Error('Não foi possível resolver o endereço externo informado.');
    }
    for (const record of resolved) {
      if (isPrivateOrLocalIp(record.address)) {
        throw new Error('O domínio informado aponta para endereço de rede privado ou reservado.');
      }
    }
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('privado') || err.message.includes('resolver'))
    ) {
      throw err;
    }
    // If DNS temporarily fails on valid hostnames, allow fetchWithTimeout's own network/abort guard to handle cleanly
  }
}

function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  const named: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&ndash;': '–',
    '&mdash;': '—',
    '&laquo;': '«',
    '&raquo;': '»',
    '&ldquo;': '“',
    '&rdquo;': '”',
    '&lsquo;': '‘',
    '&rsquo;': '’',
    '&hellip;': '...',
    '&copy;': '©',
    '&reg;': '®',
    '&deg;': '°',
  };

  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&[a-zA-Z0-9]+;/g, entity => named[entity] ?? entity);
}

function stripTagsAndClean(raw: string): string {
  return decodeHtmlEntities(
    raw
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeLanguage(raw?: string): 'pt' | 'en' | 'other' {
  const lower = (raw || '').toLowerCase();
  if (lower.startsWith('pt') || lower.startsWith('por')) return 'pt';
  if (lower.startsWith('en') || lower.startsWith('eng')) return 'en';
  return 'other';
}

function cleanDomain(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

async function fetchWithValidatedRedirects(
  url: string,
  timeoutMs = 8500,
  headers: Record<string, string> = {},
  maxRedirects = 4
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = url;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = validateExternalArticleUrl(currentUrl);
    if (!check.valid) {
      throw new Error(check.error);
    }
    await assertPublicDnsResolution(check.url.hostname);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    try {
      response = await fetch(currentUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': DEFAULT_USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8',
          ...headers,
        },
        redirect: 'manual',
      });
    } finally {
      clearTimeout(timer);
    }

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      if (!location) {
        return { response, finalUrl: currentUrl };
      }
      if (hop === maxRedirects) {
        throw new Error('Limite máximo de redirecionamentos externos excedido.');
      }
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    return { response, finalUrl: currentUrl };
  }

  throw new Error('Limite máximo de redirecionamentos externos excedido.');
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 8500,
  headers: Record<string, string> = {}
): Promise<Response> {
  const { response } = await fetchWithValidatedRedirects(url, timeoutMs, headers);
  return response;
}

async function readTextWithLimit(response: Response, maxBytes = 2_500_000): Promise<string> {
  if (!response.body) {
    return (await response.text()).slice(0, maxBytes);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let totalBytes = 0;
  let output = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          const allowed = value.subarray(0, Math.max(0, value.byteLength - (totalBytes - maxBytes)));
          output += decoder.decode(allowed, { stream: false });
          await reader.cancel().catch(() => {});
          break;
        }
        output += decoder.decode(value, { stream: true });
      }
    }
    output += decoder.decode();
    return output;
  } catch {
    return output;
  }
}

function reconstructOpenAlexAbstract(invertedIndex?: Record<string, number[]> | null): string {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const words: string[] = [];
  for (const [token, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (typeof pos === 'number' && pos >= 0 && pos < 1500) {
        words[pos] = token;
      }
    }
  }
  return words.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

interface ParsedRssItem {
  title: string;
  url: string;
  excerpt: string;
  publishedAt: string;
  author: string;
  categories: string[];
  imageUrl?: string;
}

function extractXmlTag(block: string, tagNames: string[]): string {
  for (const tag of tagNames) {
    const regex = new RegExp(`<${tag}(?:\\s+[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
    const match = block.match(regex);
    if (match?.[1]) {
      return stripTagsAndClean(match[1]);
    }
  }
  return '';
}

function parseRssOrAtomFeed(xml: string, maxItems = 10): ParsedRssItem[] {
  const items: ParsedRssItem[] = [];
  const itemMatches = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];

  for (const block of itemMatches.slice(0, maxItems * 2)) {
    const title = extractXmlTag(block, ['title']);
    let url = extractXmlTag(block, ['link', 'guid']);
    if (!url || !url.startsWith('http')) {
      const atomLink = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i);
      if (atomLink?.[1]) {
        url = decodeHtmlEntities(atomLink[1].trim());
      }
    }
    if (!title || !url || !url.startsWith('http')) continue;
    if (isWikipediaOrSisterDomain(url)) continue;

    const rawDesc = extractXmlTag(block, ['content:encoded', 'description', 'summary', 'content']);
    const excerpt = rawDesc.slice(0, 460);
    const publishedRaw = extractXmlTag(block, ['pubDate', 'published', 'updated', 'dc:date']);
    const publishedAt =
      publishedRaw && !Number.isNaN(Date.parse(publishedRaw))
        ? new Date(publishedRaw).toISOString()
        : new Date().toISOString();
    const author = extractXmlTag(block, ['dc:creator', 'author', 'name']);

    const catMatches = [...block.matchAll(/<category(?:\s+[^>]*)?>([\s\S]*?)<\/category>/gi)]
      .map(m => stripTagsAndClean(m[1]))
      .filter(Boolean)
      .slice(0, 4);

    const mediaMatch =
      block.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i) ||
      block.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image\//i);

    items.push({
      title,
      url,
      excerpt,
      publishedAt,
      author,
      categories: catMatches,
      imageUrl: mediaMatch?.[1] ? decodeHtmlEntities(mediaMatch[1]) : undefined,
    });

    if (items.length >= maxItems) break;
  }

  return items;
}

async function fetchRssSource(config: {
  feedUrl: string;
  sourceName: string;
  language: 'pt' | 'en';
  sourceKind: 'news' | 'tech' | 'science';
  baseScore: number;
  defaultTags: string[];
}): Promise<PopularArticleCandidate[]> {
  const res = await fetchWithTimeout(config.feedUrl, 7500);
  if (!res.ok) return [];
  const xml = await res.text();
  const parsed = parseRssOrAtomFeed(xml, 8);
  return parsed.map((item, idx) => ({
    id: `rss_${config.sourceName.toLowerCase().replace(/[^a-z0-9]/g, '')}_${idx}_${Buffer.from(item.url).toString('base64url').slice(0, 10)}`,
    title: item.title,
    url: item.url,
    domain: cleanDomain(item.url),
    sourceName: config.sourceName,
    sourceKind: config.sourceKind,
    author: item.author || config.sourceName,
    publishedAt: item.publishedAt,
    language: config.language,
    excerpt: item.excerpt || `Matéria em destaque publicada por ${config.sourceName}.`,
    popularityScore: Math.max(100, config.baseScore - idx * 35),
    popularityLabel: `Destaque Editorial • ${config.sourceName}`,
    tags: item.categories.length > 0 ? item.categories : config.defaultTags,
    imageUrl: item.imageUrl,
  }));
}

async function fetchHackerNewsTop(limitCount = 12): Promise<PopularArticleCandidate[]> {
  const idsRes = await fetchWithTimeout('https://hacker-news.firebaseio.com/v0/topstories.json', 7000);
  if (!idsRes.ok) return [];
  const ids = (await idsRes.json()) as number[];
  if (!Array.isArray(ids)) return [];

  const candidateIds = ids.slice(0, 28);
  const items = await Promise.allSettled(
    candidateIds.map(async id => {
      const r = await fetchWithTimeout(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, 5000);
      if (!r.ok) return null;
      return r.json() as Promise<{
        id: number;
        title?: string;
        url?: string;
        by?: string;
        score?: number;
        descendants?: number;
        time?: number;
        type?: string;
      }>;
    })
  );

  const results: PopularArticleCandidate[] = [];
  for (const settled of items) {
    if (settled.status !== 'fulfilled' || !settled.value) continue;
    const item = settled.value;
    if (!item.url || !item.title || item.type !== 'story') continue;
    if (isWikipediaOrSisterDomain(item.url)) continue;

    const domain = cleanDomain(item.url);
    const score = item.score || 0;
    const comments = item.descendants || 0;
    results.push({
      id: `hn_${item.id}`,
      title: item.title,
      url: item.url,
      domain,
      sourceName: `Hacker News (${domain})`,
      sourceKind: 'tech',
      author: item.by || domain,
      publishedAt: item.time ? new Date(item.time * 1000).toISOString() : new Date().toISOString(),
      language: 'en',
      excerpt: `Artigo altamente lido e debatido na comunidade técnica (${score} pontos, ${comments} comentários) publicado originalmente em ${domain}.`,
      popularityScore: score * 2 + comments,
      popularityLabel: `${score.toLocaleString('pt-BR')} pts • ${comments} comentários`,
      tags: ['Tecnologia', 'Engenharia de Software'],
    });
  }

  return results.sort((a, b) => b.popularityScore - a.popularityScore).slice(0, limitCount);
}

async function fetchDevToTop(limitCount = 10): Promise<PopularArticleCandidate[]> {
  const res = await fetchWithTimeout(`https://dev.to/api/articles?top=7&per_page=${limitCount + 4}`, 7000, {
    Accept: 'application/json',
  });
  if (!res.ok) return [];
  const data = (await res.json()) as Array<{
    id: number;
    title: string;
    description: string;
    url: string;
    published_at: string;
    public_reactions_count: number;
    comments_count: number;
    reading_time_minutes: number;
    tag_list?: string[];
    cover_image?: string | null;
    user?: { name?: string };
  }>;
  if (!Array.isArray(data)) return [];

  return data
    .filter(a => a.url && !isWikipediaOrSisterDomain(a.url))
    .slice(0, limitCount)
    .map(article => ({
      id: `devto_${article.id}`,
      title: article.title,
      url: article.url,
      domain: cleanDomain(article.url) || 'dev.to',
      sourceName: 'DEV Community',
      sourceKind: 'tech',
      author: article.user?.name || 'DEV Author',
      publishedAt: article.published_at || new Date().toISOString(),
      language: 'en',
      excerpt: article.description || '',
      popularityScore: (article.public_reactions_count || 0) * 3 + (article.comments_count || 0) * 5,
      popularityLabel: `${(article.public_reactions_count || 0).toLocaleString('pt-BR')} reações • ${article.reading_time_minutes || 4} min leitura`,
      tags:
        Array.isArray(article.tag_list) && article.tag_list.length > 0
          ? article.tag_list.slice(0, 4)
          : ['Programação'],
      imageUrl: article.cover_image || undefined,
    }));
}

interface CrossrefWorkItem {
  DOI?: string;
  URL?: string;
  title?: string[];
  abstract?: string;
  language?: string;
  volume?: string;
  issue?: string;
  page?: string;
  'container-title'?: string[];
  'is-referenced-by-count'?: number;
  author?: Array<{ given?: string; family?: string; name?: string }>;
  published?: { 'date-parts'?: number[][] };
  'published-print'?: { 'date-parts'?: number[][] };
  'published-online'?: { 'date-parts'?: number[][] };
  subject?: string[];
}

function mapCrossrefWorkToCandidate(
  w: CrossrefWorkItem,
  index: number,
  options: { prefix: string; sourceRepo: string; defaultTags: string[] }
): PopularArticleCandidate | null {
  const rawTitle = w.title?.[0];
  const doi = w.DOI;
  const url = doi ? `https://doi.org/${doi}` : w.URL || '';
  if (!rawTitle || !url || isWikipediaOrSisterDomain(url)) return null;

  const cited = w['is-referenced-by-count'] || 0;
  const dateParts =
    w.published?.['date-parts']?.[0] ||
    w['published-online']?.['date-parts']?.[0] ||
    w['published-print']?.['date-parts']?.[0];
  const publishedAt =
    dateParts && dateParts.length >= 1
      ? new Date(Date.UTC(dateParts[0], (dateParts[1] || 1) - 1, dateParts[2] || 1)).toISOString()
      : new Date().toISOString();

  const authors = (w.author || [])
    .map(a => a.name || [a.given, a.family].filter(Boolean).join(' '))
    .filter(Boolean)
    .slice(0, 5)
    .join('; ');

  const journal = w['container-title']?.[0] || options.sourceRepo;
  const cleanTitle = stripTagsAndClean(rawTitle);
  const abstractText = w.abstract ? stripTagsAndClean(w.abstract).slice(0, 560) : '';

  return {
    id: `${options.prefix}_${(doi || String(index)).replace(/[^a-zA-Z0-9_-]/g, '')}`,
    title: cleanTitle,
    url,
    domain: cleanDomain(url) || 'doi.org',
    sourceName: journal,
    sourceKind: 'academic',
    author: authors || 'Pesquisadores SciELO / Acadêmicos',
    publishedAt,
    language: normalizeLanguage(w.language || (journal.match(/[ãõçáéíóú]/i) ? 'pt' : 'en')),
    excerpt:
      abstractText ||
      `Artigo científico de alta relevância (${cited.toLocaleString('pt-BR')} citações) indexado em ${options.sourceRepo} no periódico ${journal}.`,
    popularityScore: Math.max(400, cited * 3 + 350 - index * 10),
    popularityLabel: `${cited.toLocaleString('pt-BR')} citações • ${options.sourceRepo}`,
    tags: Array.from(new Set([...(w.subject || []).slice(0, 3), ...options.defaultTags])).slice(0, 5),
    doi,
    journal,
    volume: w.volume,
    issue: w.issue,
    pages: w.page,
    sourceRepo: options.sourceRepo,
  };
}

/**
 * Busca artigos científicos mais citados e acessados do repositório SciELO (Brasil 530, Chile 2516, Espanha 2868)
 * seguindo o padrão da Biblioteca Científica WazzimaGiygg Acadêmico.
 */
async function fetchScieloMostCited(
  searchQuery?: string,
  limitCount = 12
): Promise<PopularArticleCandidate[]> {
  const params = new URLSearchParams({
    filter: 'member:530,member:2516,member:2868',
    rows: String(limitCount + 4),
    sort: 'is-referenced-by-count',
    order: 'desc',
    mailto: 'academico@wazzimagiygg.org',
  });
  if (searchQuery?.trim()) {
    params.set('query', searchQuery.trim());
  }

  const res = await fetchWithTimeout(`https://api.crossref.org/works?${params.toString()}`, 9500, {
    Accept: 'application/json',
  });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    message?: { items?: CrossrefWorkItem[] };
  };

  const out: PopularArticleCandidate[] = [];
  for (const [idx, item] of (json.message?.items || []).entries()) {
    const mapped = mapCrossrefWorkToCandidate(item, idx, {
      prefix: 'scielo',
      sourceRepo: 'SciELO (Brasil/Chile/Espanha)',
      defaultTags: ['SciELO', 'Ciência Aberta', ...(searchQuery ? [searchQuery] : [])],
    });
    if (mapped) {
      out.push(mapped);
    }
    if (out.length >= limitCount) break;
  }
  return out;
}

/**
 * Busca artigos de acesso aberto indexados no DOAJ (Directory of Open Access Journals — inclui periódicos SciELO/Redalyc).
 */
async function fetchDoajArticles(
  searchQuery?: string,
  limitCount = 10
): Promise<PopularArticleCandidate[]> {
  const queryText = searchQuery?.trim() || 'scielo OR ciencia OR innovation';
  const res = await fetchWithTimeout(
    `https://doaj.org/api/search/articles/${encodeURIComponent(queryText)}?page=1&pageSize=${limitCount}`,
    9000,
    { Accept: 'application/json' }
  );
  if (!res.ok) return [];
  const json = (await res.json()) as {
    results?: Array<{
      id: string;
      bibjson?: {
        title?: string;
        abstract?: string;
        year?: string;
        journal?: {
          title?: string;
          volume?: string;
          number?: string;
          language?: string[];
        };
        start_page?: string;
        end_page?: string;
        author?: Array<{ name?: string }>;
        identifier?: Array<{ type?: string; id?: string }>;
        link?: Array<{ url?: string; type?: string }>;
        subject?: Array<{ term?: string }>;
      };
    }>;
  };

  const out: PopularArticleCandidate[] = [];
  for (const [idx, rec] of (json.results || []).entries()) {
    const b = rec.bibjson;
    if (!b?.title) continue;
    const doi = b.identifier?.find(i => i.type?.toLowerCase() === 'doi')?.id;
    const fullUrl =
      b.link?.find(l => l.type === 'fulltext')?.url ||
      b.link?.[0]?.url ||
      (doi ? `https://doi.org/${doi}` : '');
    if (!fullUrl || isWikipediaOrSisterDomain(fullUrl)) continue;

    const authors = (b.author || [])
      .map(a => a.name)
      .filter((n): n is string => Boolean(n))
      .slice(0, 5)
      .join('; ');
    const pages =
      b.start_page && b.end_page
        ? `${b.start_page}-${b.end_page}`
        : b.start_page || undefined;
    const year = b.year && /^\d{4}$/.test(b.year) ? b.year : String(new Date().getFullYear());
    const journalTitle = b.journal?.title || 'DOAJ Open Access Journal';

    out.push({
      id: `doaj_${rec.id}`,
      title: stripTagsAndClean(b.title),
      url: fullUrl,
      domain: cleanDomain(fullUrl) || 'doaj.org',
      sourceName: journalTitle,
      sourceKind: 'academic',
      author: authors || 'Pesquisadores DOAJ',
      publishedAt: `${year}-06-01T12:00:00.000Z`,
      language: normalizeLanguage(b.journal?.language?.[0] || 'en'),
      excerpt: b.abstract
        ? stripTagsAndClean(b.abstract).slice(0, 560)
        : `Artigo científico em acesso aberto publicado no periódico ${journalTitle} (DOAJ).`,
      popularityScore: 680 - idx * 25,
      popularityLabel: `Acesso Aberto • DOAJ`,
      tags: (b.subject || [])
        .map(s => s.term)
        .filter((t): t is string => Boolean(t))
        .slice(0, 4),
      doi,
      journal: journalTitle,
      volume: b.journal?.volume,
      issue: b.journal?.number,
      pages,
      sourceRepo: 'DOAJ Open Access',
    });
  }
  return out;
}

/**
 * Busca artigos científicos mais citados via Europe PMC / PubMed Central.
 */
async function fetchEuropePmcMostCited(
  searchQuery?: string,
  limitCount = 10
): Promise<PopularArticleCandidate[]> {
  const q = searchQuery?.trim()
    ? `(${searchQuery.trim()}) AND OPEN_ACCESS:Y`
    : 'OPEN_ACCESS:Y AND FIRST_PDATE:[2020 TO 2026]';
  const params = new URLSearchParams({
    query: q,
    format: 'json',
    resultType: 'core',
    pageSize: String(limitCount),
    sort: 'CITED desc',
  });
  const res = await fetchWithTimeout(
    `https://www.ebi.ac.uk/europepmc/webservices/rest/search?${params.toString()}`,
    9000,
    { Accept: 'application/json' }
  );
  if (!res.ok) return [];
  const json = (await res.json()) as {
    resultList?: {
      result?: Array<{
        id?: string;
        pmid?: string;
        pmcid?: string;
        doi?: string;
        title?: string;
        authorString?: string;
        journalTitle?: string;
        pubYear?: string;
        journalVolume?: string;
        issue?: string;
        pageInfo?: string;
        abstractText?: string;
        citedByCount?: number;
        language?: string;
        fullTextUrlList?: {
          fullTextUrl?: Array<{ url?: string; documentStyle?: string }>;
        };
      }>;
    };
  };

  const out: PopularArticleCandidate[] = [];
  for (const [idx, item] of (json.resultList?.result || []).entries()) {
    if (!item.title) continue;
    const htmlLink = item.fullTextUrlList?.fullTextUrl?.find(
      u => u.documentStyle === 'html' && u.url
    )?.url;
    const url =
      htmlLink ||
      (item.doi ? `https://doi.org/${item.doi}` : '') ||
      (item.pmcid ? `https://europepmc.org/article/PMC/${item.pmcid.replace(/^PMC/i, '')}` : '');
    if (!url || isWikipediaOrSisterDomain(url)) continue;

    const cited = item.citedByCount || 0;
    const year = item.pubYear && /^\d{4}$/.test(item.pubYear) ? item.pubYear : String(new Date().getFullYear());
    const journalTitle = item.journalTitle || 'Europe PMC / PubMed Central';

    out.push({
      id: `epmc_${item.id || idx}`,
      title: stripTagsAndClean(item.title),
      url,
      domain: cleanDomain(url) || 'europepmc.org',
      sourceName: journalTitle,
      sourceKind: 'academic',
      author: item.authorString || 'Pesquisadores Europe PMC',
      publishedAt: `${year}-05-15T12:00:00.000Z`,
      language: normalizeLanguage(item.language || 'en'),
      excerpt: item.abstractText
        ? stripTagsAndClean(item.abstractText).slice(0, 560)
        : `Publicação científica indexada no Europe PMC com ${cited} citações.`,
      popularityScore: Math.max(420, cited * 2 + 300 - idx * 12),
      popularityLabel: `${cited.toLocaleString('pt-BR')} citações • Europe PMC`,
      tags: ['Europe PMC', 'Ciência e Saúde', ...(searchQuery ? [searchQuery] : [])].slice(0, 4),
      doi: item.doi,
      pmid: item.pmid,
      journal: journalTitle,
      volume: item.journalVolume,
      issue: item.issue,
      pages: item.pageInfo,
      sourceRepo: 'Europe PMC / PubMed',
    });
  }
  return out;
}

async function fetchCrossrefMostCited(
  searchQuery: string,
  limitCount = 10
): Promise<PopularArticleCandidate[]> {
  const params = new URLSearchParams({
    query: searchQuery,
    rows: String(limitCount),
    sort: 'is-referenced-by-count',
    order: 'desc',
    mailto: 'academico@wazzimagiygg.org',
  });
  const res = await fetchWithTimeout(`https://api.crossref.org/works?${params.toString()}`, 8500, {
    Accept: 'application/json',
  });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    message?: { items?: CrossrefWorkItem[] };
  };

  const out: PopularArticleCandidate[] = [];
  for (const [idx, item] of (json.message?.items || []).entries()) {
    const mapped = mapCrossrefWorkToCandidate(item, idx, {
      prefix: 'cr',
      sourceRepo: 'Crossref DOI Global',
      defaultTags: ['Ciência e Tecnologia', searchQuery],
    });
    if (mapped) out.push(mapped);
  }
  return out;
}

async function fetchOpenAlexMostCited(
  searchQuery?: string,
  limitCount = 10
): Promise<PopularArticleCandidate[]> {
  const base = 'https://api.openalex.org/works';
  const params = new URLSearchParams({
    sort: 'cited_by_count:desc',
    'per-page': String(limitCount + 4),
    filter: 'has_abstract:true,is_oa:true,publication_year:2022-2026',
  });
  if (searchQuery) {
    params.set('search', searchQuery);
  }
  const res = await fetchWithTimeout(`${base}?${params.toString()}`, 7500, {
    Accept: 'application/json',
  });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    results?: Array<{
      id: string;
      title?: string;
      doi?: string;
      publication_date?: string;
      cited_by_count?: number;
      language?: string;
      abstract_inverted_index?: Record<string, number[]>;
      primary_location?: {
        landing_page_url?: string;
        source?: { display_name?: string };
      };
      authorships?: Array<{ author?: { display_name?: string } }>;
      concepts?: Array<{ display_name?: string }>;
      biblio?: {
        volume?: string;
        issue?: string;
        first_page?: string;
        last_page?: string;
      };
    }>;
  };
  const works = json.results || [];
  const items: PopularArticleCandidate[] = [];

  for (const w of works) {
    const targetUrl = w.primary_location?.landing_page_url || (w.doi ? w.doi : '');
    if (!w.title || !targetUrl || isWikipediaOrSisterDomain(targetUrl)) continue;
    const abstract = reconstructOpenAlexAbstract(w.abstract_inverted_index);
    const authors = (w.authorships || [])
      .map(a => a.author?.display_name)
      .filter((n): n is string => Boolean(n))
      .slice(0, 4)
      .join('; ');
    const venue = w.primary_location?.source?.display_name || 'Periódico Científico Aberto';
    const cited = w.cited_by_count || 0;
    const pages =
      w.biblio?.first_page && w.biblio?.last_page
        ? `${w.biblio.first_page}-${w.biblio.last_page}`
        : w.biblio?.first_page;

    items.push({
      id: `oa_${w.id.split('/').pop() || items.length}`,
      title: w.title,
      url: targetUrl,
      domain: cleanDomain(targetUrl),
      sourceName: venue,
      sourceKind: 'academic',
      author: authors || 'Pesquisadores',
      publishedAt: w.publication_date ? new Date(w.publication_date).toISOString() : new Date().toISOString(),
      language: normalizeLanguage(w.language || 'en'),
      excerpt: abstract.slice(0, 520) || `Artigo científico amplamente citado publicado em ${venue}.`,
      popularityScore: cited,
      popularityLabel: `${cited.toLocaleString('pt-BR')} citações • OpenAlex`,
      tags: (w.concepts || [])
        .map(c => c.display_name)
        .filter((n): n is string => Boolean(n))
        .slice(0, 4),
      doi: w.doi ? w.doi.replace(/^https?:\/\/doi\.org\//i, '') : undefined,
      journal: venue,
      volume: w.biblio?.volume,
      issue: w.biblio?.issue,
      pages,
      sourceRepo: 'OpenAlex',
    });
    if (items.length >= limitCount) break;
  }

  return items;
}

async function fetchSpaceflightNews(limitCount = 8): Promise<PopularArticleCandidate[]> {
  const res = await fetchWithTimeout(
    `https://api.spaceflightnewsapi.net/v4/articles/?limit=${limitCount}`,
    7000,
    { Accept: 'application/json' }
  );
  if (!res.ok) return [];
  const json = (await res.json()) as {
    results?: Array<{
      id: number;
      title: string;
      url: string;
      image_url?: string;
      news_site?: string;
      summary?: string;
      published_at?: string;
      authors?: Array<{ name?: string }>;
    }>;
  };
  const list = json.results || [];
  return list
    .filter(item => item.url && !isWikipediaOrSisterDomain(item.url))
    .map((item, idx) => ({
      id: `snapi_${item.id}`,
      title: item.title,
      url: item.url,
      domain: cleanDomain(item.url),
      sourceName: item.news_site || 'Spaceflight News',
      sourceKind: 'science',
      author: item.authors?.[0]?.name || item.news_site || 'Redação Científica',
      publishedAt: item.published_at || new Date().toISOString(),
      language: 'en',
      excerpt: item.summary || '',
      popularityScore: Math.max(250, 700 - idx * 40),
      popularityLabel: `Ciência & Espaço • ${item.news_site || 'Portal'}`,
      tags: ['Astronomia e Espaço', 'Ciência e Tecnologia'],
      imageUrl: item.image_url,
    }));
}

function deduplicateArticles(list: PopularArticleCandidate[]): PopularArticleCandidate[] {
  const seen = new Set<string>();
  const out: PopularArticleCandidate[] = [];
  for (const item of list) {
    if (!item.url || isWikipediaOrSisterDomain(item.url)) continue;
    const normUrl = item.url.replace(/#.*$/, '').replace(/\/$/, '').toLowerCase();
    if (seen.has(normUrl)) continue;
    seen.add(normUrl);
    out.push(item);
  }
  return out;
}

export async function getPopularNonWikipediaArticles(
  category: PopularFeedCategory = 'all'
): Promise<{
  articles: PopularArticleCandidate[];
  activeSources: string[];
}> {
  const tasks: Array<Promise<{ source: string; items: PopularArticleCandidate[] }>> = [];

  if (category === 'scielo') {
    tasks.push(
      fetchScieloMostCited(undefined, 14).then(items => ({
        source: 'SciELO (Brasil/Chile/Espanha)',
        items,
      })),
      fetchDoajArticles('scielo OR brasil OR ciencia', 10).then(items => ({
        source: 'DOAJ Open Access',
        items,
      })),
      fetchEuropePmcMostCited(undefined, 10).then(items => ({
        source: 'Europe PMC (Mais Citados)',
        items,
      })),
      fetchOpenAlexMostCited(undefined, 8).then(items => ({
        source: 'OpenAlex',
        items,
      }))
    );
  }

  if (category === 'all' || category === 'news_br') {
    tasks.push(
      fetchRssSource({
        feedUrl: 'https://feeds.bbci.co.uk/portuguese/rss.xml',
        sourceName: 'BBC News Brasil',
        language: 'pt',
        sourceKind: 'news',
        baseScore: 950,
        defaultTags: ['Atualidades', 'Notícias'],
      }).then(items => ({ source: 'BBC News Brasil', items })),
      fetchRssSource({
        feedUrl: 'https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml',
        sourceName: 'Agência Brasil (EBC)',
        language: 'pt',
        sourceKind: 'news',
        baseScore: 900,
        defaultTags: ['Brasil', 'Sociedade e Política'],
      }).then(items => ({ source: 'Agência Brasil', items })),
      fetchRssSource({
        feedUrl: 'https://g1.globo.com/rss/g1/tecnologia/',
        sourceName: 'G1 Tecnologia',
        language: 'pt',
        sourceKind: 'tech',
        baseScore: 860,
        defaultTags: ['Ciência e Tecnologia', 'Brasil'],
      }).then(items => ({ source: 'G1 Tecnologia', items }))
    );
  }

  if (category === 'all' || category === 'tech') {
    tasks.push(
      fetchHackerNewsTop(category === 'tech' ? 14 : 8).then(items => ({
        source: 'Hacker News Top',
        items,
      })),
      fetchDevToTop(category === 'tech' ? 12 : 6).then(items => ({
        source: 'DEV.to Mais Lidos',
        items,
      }))
    );
  }

  if (category === 'all' || category === 'science') {
    tasks.push(
      fetchScieloMostCited(undefined, category === 'science' ? 8 : 5).then(items => ({
        source: 'SciELO (Mais Citados)',
        items,
      })),
      fetchDoajArticles(undefined, category === 'science' ? 8 : 4).then(items => ({
        source: 'DOAJ Open Access',
        items,
      })),
      fetchEuropePmcMostCited(undefined, category === 'science' ? 8 : 4).then(items => ({
        source: 'Europe PMC',
        items,
      })),
      fetchOpenAlexMostCited(undefined, category === 'science' ? 8 : 4).then(items => ({
        source: 'OpenAlex',
        items,
      })),
      fetchSpaceflightNews(category === 'science' ? 8 : 4).then(items => ({
        source: 'Spaceflight News / NASA',
        items,
      }))
    );
  }

  if (category === 'all' || category === 'world') {
    tasks.push(
      fetchRssSource({
        feedUrl: 'https://feeds.bbci.co.uk/news/world/rss.xml',
        sourceName: 'BBC World News',
        language: 'en',
        sourceKind: 'news',
        baseScore: 840,
        defaultTags: ['Mundo', 'Notícias Internacionais'],
      }).then(items => ({ source: 'BBC World News', items })),
      fetchRssSource({
        feedUrl: 'https://feeds.arstechnica.com/arstechnica/index',
        sourceName: 'Ars Technica',
        language: 'en',
        sourceKind: 'tech',
        baseScore: 820,
        defaultTags: ['Ciência e Tecnologia'],
      }).then(items => ({ source: 'Ars Technica', items }))
    );
  }

  const settled = await Promise.allSettled(tasks);
  const collected: PopularArticleCandidate[] = [];
  const activeSources: string[] = [];

  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value.items.length > 0) {
      activeSources.push(res.value.source);
      collected.push(...res.value.items);
    }
  }

  const deduped = deduplicateArticles(collected).sort((a, b) => b.popularityScore - a.popularityScore);
  return {
    articles: deduped.slice(0, 38),
    activeSources,
  };
}

export async function searchPopularNonWikipediaArticles(
  searchQuery: string
): Promise<{
  articles: PopularArticleCandidate[];
  activeSources: string[];
}> {
  const q = searchQuery.trim();
  if (!q) {
    return getPopularNonWikipediaArticles('all');
  }

  const hnSearchTask = async (): Promise<{ source: string; items: PopularArticleCandidate[] }> => {
    const res = await fetchWithTimeout(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&hitsPerPage=12`,
      7000,
      { Accept: 'application/json' }
    );
    if (!res.ok) return { source: 'HN Search', items: [] };
    const json = (await res.json()) as {
      hits?: Array<{
        objectID: string;
        title?: string;
        url?: string;
        author?: string;
        points?: number;
        num_comments?: number;
        created_at?: string;
      }>;
    };
    const items: PopularArticleCandidate[] = [];
    for (const hit of json.hits || []) {
      if (!hit.url || !hit.title || isWikipediaOrSisterDomain(hit.url)) continue;
      const domain = cleanDomain(hit.url);
      const pts = hit.points || 0;
      const com = hit.num_comments || 0;
      items.push({
        id: `hn_s_${hit.objectID}`,
        title: hit.title,
        url: hit.url,
        domain,
        sourceName: domain,
        sourceKind: 'tech',
        author: hit.author || domain,
        publishedAt: hit.created_at || new Date().toISOString(),
        language: 'en',
        excerpt: `Artigo popular encontrado sobre "${q}" com ${pts} pontos e ${com} comentários em ${domain}.`,
        popularityScore: pts * 2 + com,
        popularityLabel: `${pts.toLocaleString('pt-BR')} pts • ${com} comentários`,
        tags: ['Tecnologia', q],
      });
    }
    return { source: 'Hacker News Search', items };
  };

  const devToSearchTask = async (): Promise<{ source: string; items: PopularArticleCandidate[] }> => {
    const tagSlug = q.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!tagSlug) return { source: 'DEV.to', items: [] };
    const res = await fetchWithTimeout(
      `https://dev.to/api/articles?tag=${encodeURIComponent(tagSlug)}&top=30&per_page=8`,
      6000,
      { Accept: 'application/json' }
    );
    if (!res.ok) return { source: 'DEV.to', items: [] };
    const data = (await res.json()) as Array<{
      id: number;
      title: string;
      description: string;
      url: string;
      published_at: string;
      public_reactions_count: number;
      comments_count: number;
      tag_list?: string[];
      user?: { name?: string };
    }>;
    const items: PopularArticleCandidate[] = (Array.isArray(data) ? data : [])
      .filter(a => a.url && !isWikipediaOrSisterDomain(a.url))
      .map(a => ({
        id: `devto_s_${a.id}`,
        title: a.title,
        url: a.url,
        domain: 'dev.to',
        sourceName: 'DEV Community',
        sourceKind: 'tech',
        author: a.user?.name || 'DEV Author',
        publishedAt: a.published_at || new Date().toISOString(),
        language: 'en',
        excerpt: a.description || '',
        popularityScore: (a.public_reactions_count || 0) * 3 + (a.comments_count || 0) * 4,
        popularityLabel: `${(a.public_reactions_count || 0).toLocaleString('pt-BR')} reações`,
        tags: a.tag_list || [q],
      }));
    return { source: 'DEV.to', items };
  };

  const settled = await Promise.allSettled([
    fetchScieloMostCited(q, 10).then(items => ({ source: 'SciELO Científico', items })),
    fetchDoajArticles(q, 8).then(items => ({ source: 'DOAJ Open Access', items })),
    fetchEuropePmcMostCited(q, 8).then(items => ({ source: 'Europe PMC', items })),
    fetchCrossrefMostCited(q, 8).then(items => ({ source: 'Crossref Científico', items })),
    fetchOpenAlexMostCited(q, 8).then(items => ({ source: 'OpenAlex', items })),
    hnSearchTask(),
    devToSearchTask(),
  ]);

  const collected: PopularArticleCandidate[] = [];
  const activeSources: string[] = [];

  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value.items.length > 0) {
      activeSources.push(res.value.source);
      collected.push(...res.value.items);
    }
  }

  return {
    articles: deduplicateArticles(collected).sort((a, b) => b.popularityScore - a.popularityScore).slice(0, 34),
    activeSources,
  };
}

// =========================================================================
// EXTERNAL WIKIS DISCOVERY & EXTRACTION (WC5.07.PA.00 — EXCEPT WIKIPEDIA)
// =========================================================================

const PUBLIC_NON_WIKIPEDIA_WIKIS: Array<{
  siteName: string;
  apiUrl: string;
  language: 'pt' | 'en';
  topicTag: string;
}> = [
  {
    siteName: 'ArchWiki',
    apiUrl: 'https://wiki.archlinux.org/api.php',
    language: 'en',
    topicTag: 'Linux e Sistemas',
  },
  {
    siteName: 'wikiHow PT',
    apiUrl: 'https://pt.wikihow.com/api.php',
    language: 'pt',
    topicTag: 'Guias Práticos',
  },
  {
    siteName: 'Minecraft Wiki',
    apiUrl: 'https://minecraft.wiki/api.php',
    language: 'en',
    topicTag: 'Jogos Digitais',
  },
  {
    siteName: 'Stardew Valley Wiki',
    apiUrl: 'https://stardewvalleywiki.com/mediawiki/api.php',
    language: 'en',
    topicTag: 'Jogos Digitais',
  },
  {
    siteName: 'Terraria Wiki.gg',
    apiUrl: 'https://terraria.wiki.gg/api.php',
    language: 'en',
    topicTag: 'Jogos Digitais',
  },
  {
    siteName: 'RuneScape Wiki',
    apiUrl: 'https://runescape.wiki/api.php',
    language: 'en',
    topicTag: 'MMORPG',
  },
];

export async function searchExternalWikiArticles(searchQuery: string): Promise<{
  articles: PopularArticleCandidate[];
  activeSources: string[];
}> {
  const q = searchQuery.trim() || 'Linux';

  const tasks = PUBLIC_NON_WIKIPEDIA_WIKIS.map(async wiki => {
    if (isWikipediaOrSisterDomain(wiki.apiUrl)) {
      return { source: wiki.siteName, items: [] as PopularArticleCandidate[] };
    }
    const params = new URLSearchParams({
      action: 'query',
      generator: 'search',
      gsrsearch: q,
      gsrlimit: '5',
      prop: 'info|extracts',
      inprop: 'url',
      exintro: '1',
      explaintext: '1',
      exchars: '340',
      format: 'json',
    });

    const res = await fetchWithTimeout(`${wiki.apiUrl}?${params.toString()}`, 7500, {
      Accept: 'application/json',
    });
    if (!res.ok) return { source: wiki.siteName, items: [] as PopularArticleCandidate[] };
    const json = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            pageid: number;
            title?: string;
            fullurl?: string;
            extract?: string;
            touched?: string;
            index?: number;
          }
        >;
      };
    };

    const pagesObj = json.query?.pages || {};
    const items: PopularArticleCandidate[] = [];
    for (const p of Object.values(pagesObj)) {
      if (!p.title || !p.fullurl || isWikipediaOrSisterDomain(p.fullurl)) continue;
      items.push({
        id: `extwiki_${cleanDomain(wiki.apiUrl)}_${p.pageid}`,
        title: p.title,
        url: p.fullurl,
        domain: cleanDomain(p.fullurl),
        sourceName: wiki.siteName,
        sourceKind: 'external_wiki',
        author: `Comunidade ${wiki.siteName}`,
        publishedAt: p.touched || new Date().toISOString(),
        language: wiki.language,
        excerpt: p.extract?.trim() || `Verbete da wiki externa ${wiki.siteName} sobre "${p.title}".`,
        popularityScore: 800 - (p.index || 1) * 40,
        popularityLabel: `Wiki Externa • ${wiki.siteName}`,
        tags: ['Wikis Externos', wiki.topicTag, wiki.siteName],
        wikiSiteName: wiki.siteName,
      });
    }
    return { source: wiki.siteName, items };
  });

  const settled = await Promise.allSettled(tasks);
  const collected: PopularArticleCandidate[] = [];
  const activeSources: string[] = [];

  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value.items.length > 0) {
      activeSources.push(res.value.source);
      collected.push(...res.value.items);
    }
  }

  return {
    articles: deduplicateArticles(collected).sort((a, b) => b.popularityScore - a.popularityScore),
    activeSources,
  };
}

function deriveWikiTitleFromUrl(urlObj: URL, html?: string): string {
  const qpTitle = urlObj.searchParams.get('title');
  if (qpTitle) return decodeURIComponent(qpTitle).replace(/_/g, ' ').trim();

  if (html) {
    const wgPage = html.match(/"wgPageName"\s*:\s*"([^"]+)"/);
    if (wgPage?.[1]) {
      return decodeHtmlEntities(wgPage[1].replace(/_/g, ' '));
    }
    const wgTitle = html.match(/"wgTitle"\s*:\s*"([^"]+)"/);
    if (wgTitle?.[1]) {
      return decodeHtmlEntities(wgTitle[1]);
    }
  }

  const pathname = urlObj.pathname.replace(/\/+$/, '');
  const m = pathname.match(/\/(?:wiki|title|w|index\.php)\/(.+)$/i);
  if (m?.[1]) {
    return decodeURIComponent(m[1]).replace(/_/g, ' ').trim();
  }
  const lastSeg = pathname.split('/').filter(Boolean).pop();
  return lastSeg ? decodeURIComponent(lastSeg).replace(/_/g, ' ').trim() : '';
}

function discoverMediaWikiApiUrls(urlObj: URL, html?: string): string[] {
  const candidates = new Set<string>();
  if (html) {
    const rsd = html.match(/<link[^>]+rel=["']EditURI["'][^>]+href=["']([^"']+)["']/i);
    if (rsd?.[1]) {
      const cleaned = rsd[1].replace(/\?action=rsd.*$/i, '').replace(/^\/\//, `${urlObj.protocol}//`);
      try {
        const resolved = new URL(cleaned, urlObj.origin).toString();
        if (!isWikipediaOrSisterDomain(resolved)) candidates.add(resolved);
      } catch {
        // ignore
      }
    }
  }
  candidates.add(`${urlObj.origin}/api.php`);
  candidates.add(`${urlObj.origin}/w/api.php`);
  candidates.add(`${urlObj.origin}/mediawiki/api.php`);
  return Array.from(candidates);
}

export async function extractExternalWikiFromUrl(input: {
  url: string;
  fallbackTitle?: string;
  fallbackSiteName?: string;
}): Promise<ExtractedArticlePayload> {
  const validation = validateExternalArticleUrl(input.url);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const parsedUrl = validation.url;
  let finalUrl = parsedUrl.toString();
  let html = '';

  try {
    const fetched = await fetchWithValidatedRedirects(finalUrl, 10000);
    const htmlRes = fetched.response;
    if (fetched.finalUrl) {
      const redirectCheck = validateExternalArticleUrl(fetched.finalUrl);
      if (!redirectCheck.valid) {
        throw new Error(redirectCheck.error);
      }
      finalUrl = fetched.finalUrl;
    }
    if (htmlRes.ok) {
      const ct = htmlRes.headers.get('content-type') || '';
      if (/html|xml|text/i.test(ct)) {
        html = await readTextWithLimit(htmlRes, 2_500_000);
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('Wikipédia')) throw err;
  }

  const finalUrlObj = new URL(finalUrl);
  const finalDomain = cleanDomain(finalUrl);
  const candidateTitle = input.fallbackTitle?.trim() || deriveWikiTitleFromUrl(finalUrlObj, html);
  const apiCandidates = discoverMediaWikiApiUrls(finalUrlObj, html);

  // Try MediaWiki API extraction first (preserves real wikitext, categories, revision author & sitename)
  if (candidateTitle) {
    for (const apiUrl of apiCandidates) {
      try {
        const params = new URLSearchParams({
          action: 'query',
          titles: candidateTitle,
          prop: 'revisions|categories|info|extlinks',
          rvprop: 'content|timestamp|user',
          rvslots: 'main',
          inprop: 'url',
          cllimit: '25',
          ellimit: '12',
          meta: 'siteinfo',
          siprop: 'general|rightsinfo',
          format: 'json',
        });

        const apiRes = await fetchWithTimeout(`${apiUrl}?${params.toString()}`, 7000, {
          Accept: 'application/json',
        });
        if (!apiRes.ok) continue;
        const ct = apiRes.headers.get('content-type') || '';
        if (!ct.includes('json')) continue;

        const data = (await apiRes.json()) as {
          query?: {
            general?: { sitename?: string; lang?: string };
            rightsinfo?: { url?: string; text?: string };
            pages?: Record<
              string,
              {
                missing?: string;
                title?: string;
                fullurl?: string;
                revisions?: Array<{
                  user?: string;
                  timestamp?: string;
                  slots?: { main?: { '*'?: string } };
                  '*'?: string;
                }>;
                categories?: Array<{ title?: string }>;
                extlinks?: Array<{ '*'?: string }>;
              }
            >;
          };
        };

        const pages = Object.values(data.query?.pages || {});
        const page = pages[0];
        if (!page || page.missing !== undefined) continue;

        const rawWikitext =
          page.revisions?.[0]?.slots?.main?.['*'] || page.revisions?.[0]?.['*'] || '';
        if (!rawWikitext.trim()) continue;

        const siteName =
          input.fallbackSiteName || data.query?.general?.sitename || finalDomain;
        const wikiCats = (page.categories || [])
          .map(c => (c.title || '').replace(/^(?:Category|Categoria):/i, '').trim())
          .filter(Boolean);
        const extLinks = (page.extlinks || [])
          .map(l => l['*'] || '')
          .filter(u => /^https?:\/\//i.test(u) && !isWikipediaOrSisterDomain(u))
          .slice(0, 8)
          .map(u => ({
            title: cleanDomain(u) || 'Referência externa',
            url: u,
            domain: cleanDomain(u),
          }));

        const { sections } = html
          ? extractMainContentAndLinks(html, finalUrl)
          : { sections: [] };
        const rightsText = data.query?.rightsinfo?.text || '';
        const rightsUrl = data.query?.rightsinfo?.url || '';
        const detectedLicense =
          rightsText || rightsUrl
            ? classifyLicenseText({
                text: rightsText,
                url: rightsUrl,
                detectedFrom: 'mediawiki-rightsinfo',
                domain: finalDomain,
              })
            : html
            ? detectLicenseFromHtml(html, new Map(), {}, finalDomain)
            : classifyLicenseText({ detectedFrom: 'none', domain: finalDomain });
        const extractedImages = html
          ? extractImagesFromHtml(html, finalUrl, new Map(), undefined)
          : [];

        return {
          url: parsedUrl.toString(),
          finalUrl: page.fullurl || finalUrl,
          domain: finalDomain,
          title: page.title || candidateTitle,
          sourceName: siteName,
          wikiSiteName: siteName,
          sourceKind: 'external_wiki',
          author: page.revisions?.[0]?.user || `Colaboradores de ${siteName}`,
          publishedAt: page.revisions?.[0]?.timestamp || new Date().toISOString(),
          language: normalizeLanguage(data.query?.general?.lang || 'en'),
          excerpt: `Artigo importado e adaptado de ${siteName} (${finalDomain}) sem Wikipédia.`,
          sections:
            sections.length > 0
              ? sections
              : [
                  {
                    heading: 'Conteúdo Adaptado da Wiki Externa',
                    paragraphs: [rawWikitext.slice(0, 700)],
                  },
                ],
          externalSources: extLinks,
          tags: ['Wikis Externos', siteName, ...wikiCats.slice(0, 3)],
          imageUrl: extractedImages[0]?.url,
          images: extractedImages,
          license: detectedLicense,
          importedAt: new Date().toISOString(),
          originLabel: `Wiki Externa • ${siteName} (${finalDomain})`,
          wikiCategories: wikiCats,
          rawWikitext: rawWikitext.slice(0, 260000),
          popularityLabel: `Wiki Externa • ${siteName}`,
          extractionMode: 'mediawiki-api',
          extractionNote: `Extraído via MediaWiki API (${apiUrl}) de ${siteName} e adaptado ao padrão do Wiki.`,
        };
      } catch {
        // Try next candidate MediaWiki endpoint or fall back to HTML wiki parser
      }
    }
  }

  // Fallback to semantic HTML extraction for non-MediaWiki wikis (DokuWiki, Wikidot, BookStack, GitHub Wiki)
  const extractedHtml = await extractArticleFromUrl({
    url: finalUrl,
    fallbackTitle: input.fallbackTitle || candidateTitle,
    fallbackSource: input.fallbackSiteName || finalDomain,
    fallbackSourceKind: 'external_wiki',
    fallbackTags: ['Wikis Externos', input.fallbackSiteName || finalDomain],
    fallbackWikiSiteName: input.fallbackSiteName || finalDomain,
    popularityLabel: `Wiki Externa • ${input.fallbackSiteName || finalDomain}`,
  });

  return {
    ...extractedHtml,
    sourceKind: 'external_wiki',
    wikiSiteName: extractedHtml.sourceName,
  };
}

function extractMetaMap(html: string): Map<string, string> {
  const map = new Map<string, string>();
  const metaRegex = /<meta\b([^>]+)>/gi;
  let match: RegExpExecArray | null;
  while ((match = metaRegex.exec(html)) !== null) {
    const attrs = match[1];
    const nameMatch = attrs.match(/(?:name|property|itemprop)\s*=\s*["']([^"']+)["']/i);
    const contentMatch = attrs.match(/content\s*=\s*["']([^"']*)["']/i);
    if (nameMatch?.[1] && contentMatch?.[1]) {
      const key = nameMatch[1].toLowerCase().trim();
      const val = decodeHtmlEntities(contentMatch[1]).trim();
      if (val && !map.has(key)) {
        map.set(key, val);
      }
    }
  }
  return map;
}

interface JsonLdExtracted {
  title?: string;
  author?: string;
  publisher?: string;
  datePublished?: string;
  description?: string;
  articleBody?: string;
  image?: string;
  license?: string;
  copyrightNotice?: string;
}

function extractJsonLdData(html: string): JsonLdExtracted {
  const out: JsonLdExtracted = {};
  const scriptRegex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  const inspectObject = (obj: unknown) => {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj)) {
      obj.forEach(inspectObject);
      return;
    }
    const rec = obj as Record<string, unknown>;
    if (Array.isArray(rec['@graph'])) {
      inspectObject(rec['@graph']);
    }
    const rawType = String(rec['@type'] || '');
    if (/Article|NewsArticle|BlogPosting|ScholarlyArticle|WebPage|Report/i.test(rawType)) {
      if (!out.title && typeof rec.headline === 'string') out.title = decodeHtmlEntities(rec.headline);
      if (!out.title && typeof rec.name === 'string') out.title = decodeHtmlEntities(rec.name);
      if (!out.description && typeof rec.description === 'string')
        out.description = decodeHtmlEntities(rec.description);
      if (!out.datePublished && typeof rec.datePublished === 'string') out.datePublished = rec.datePublished;
      if (!out.articleBody && typeof rec.articleBody === 'string')
        out.articleBody = decodeHtmlEntities(rec.articleBody);

      if (!out.author && rec.author) {
        if (typeof rec.author === 'string') out.author = decodeHtmlEntities(rec.author);
        else if (Array.isArray(rec.author)) {
          const names = rec.author
            .map(a =>
              typeof a === 'object' && a ? String((a as Record<string, unknown>).name || '') : String(a)
            )
            .filter(Boolean);
          if (names.length) out.author = decodeHtmlEntities(names.slice(0, 4).join('; '));
        } else if (typeof rec.author === 'object' && rec.author) {
          const name = (rec.author as Record<string, unknown>).name;
          if (typeof name === 'string') out.author = decodeHtmlEntities(name);
        }
      }

      if (!out.publisher && rec.publisher && typeof rec.publisher === 'object') {
        const pubName = (rec.publisher as Record<string, unknown>).name;
        if (typeof pubName === 'string') out.publisher = decodeHtmlEntities(pubName);
      }

      if (!out.image && rec.image) {
        if (typeof rec.image === 'string') out.image = rec.image;
        else if (typeof rec.image === 'object' && !Array.isArray(rec.image)) {
          const imgUrl = (rec.image as Record<string, unknown>).url;
          if (typeof imgUrl === 'string') out.image = imgUrl;
        }
      }

      if (!out.license && rec.license) {
        if (typeof rec.license === 'string') out.license = decodeHtmlEntities(rec.license);
        else if (typeof rec.license === 'object' && !Array.isArray(rec.license)) {
          const lic = rec.license as Record<string, unknown>;
          if (typeof lic.url === 'string') out.license = lic.url;
          else if (typeof lic.name === 'string') out.license = decodeHtmlEntities(lic.name);
        }
      }
      if (!out.copyrightNotice && typeof rec.copyrightNotice === 'string') {
        out.copyrightNotice = decodeHtmlEntities(rec.copyrightNotice);
      }
    }
  };

  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      inspectObject(parsed);
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  return out;
}

function detectLicenseFromHtml(
  html: string,
  meta: Map<string, string>,
  jsonLd: JsonLdExtracted,
  domain: string
): DetectedLicenseInfo {
  // 1. <link rel="license" href="...">
  const relLicenseMatch = html.match(
    /<link[^>]+rel=["'][^"']*\blicense\b[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>/i
  ) || html.match(
    /<link[^>]+href=["']([^"']+)["'][^>]*rel=["'][^"']*\blicense\b[^"']*["'][^>]*>/i
  );
  if (relLicenseMatch?.[1]) {
    const licUrl = decodeHtmlEntities(relLicenseMatch[1]).trim();
    return classifyLicenseText({
      url: licUrl,
      text: licUrl,
      detectedFrom: 'link-rel-license',
      domain,
    });
  }

  // 2. JSON-LD license / copyrightNotice
  if (jsonLd.license || jsonLd.copyrightNotice) {
    return classifyLicenseText({
      text: [jsonLd.license, jsonLd.copyrightNotice].filter(Boolean).join(' — '),
      url: jsonLd.license && /^https?:\/\//i.test(jsonLd.license) ? jsonLd.license : undefined,
      detectedFrom: 'json-ld',
      domain,
    });
  }

  // 3. Meta tags (dc.rights, dcterms.rights, license, copyright, og:license)
  const metaKeys = ['license', 'og:license', 'dc.rights', 'dcterms.rights', 'rights', 'copyright'];
  for (const key of metaKeys) {
    const val = meta.get(key);
    if (val) {
      return classifyLicenseText({
        text: val,
        url: /^https?:\/\//i.test(val) ? val : undefined,
        detectedFrom: 'meta-tag',
        domain,
      });
    }
  }

  // 4. Footer / trailing license notice or Creative Commons anchor
  const footerMatch = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i);
  const scanArea = footerMatch?.[1] || html.slice(Math.max(0, html.length - 12000));
  const ccLinkMatch = scanArea.match(/href=["'](https?:\/\/creativecommons\.org\/(?:licenses|publicdomain)\/[^"']+)["']/i);
  if (ccLinkMatch?.[1]) {
    return classifyLicenseText({
      url: decodeHtmlEntities(ccLinkMatch[1]),
      text: decodeHtmlEntities(ccLinkMatch[1]),
      detectedFrom: 'footer-text',
      domain,
    });
  }
  const cleanFooter = stripTagsAndClean(scanArea);
  const copyrightSnippet = cleanFooter.match(
    /(?:creative commons[^\n.]{0,90}|cc[- ]by[^\n.]{0,50}|all rights reserved|todos os direitos reservados|dom[ií]nio p[úu]blico|public domain|proibida a reprodu[çc][ãa]o|copyright\s*(?:©|\(c\))?\s*(?:19|20)\d{2}[^\n.]{0,60})/i
  );
  if (copyrightSnippet?.[0]) {
    return classifyLicenseText({
      text: copyrightSnippet[0],
      detectedFrom: 'footer-text',
      domain,
    });
  }

  return classifyLicenseText({ detectedFrom: 'none', domain });
}

function resolveSafeAssetUrl(raw: string, baseUrl: string): string | null {
  const clean = decodeHtmlEntities(raw || '').trim();
  if (!clean || /^data:|^javascript:|^vbscript:/i.test(clean)) return null;
  try {
    const resolved = new URL(clean, baseUrl).toString();
    if (!isSafeHttpImageUrl(resolved)) return null;
    if (isWikipediaOrSisterDomain(resolved)) return null;
    return resolved;
  } catch {
    return null;
  }
}

function extractImagesFromHtml(
  html: string,
  baseUrl: string,
  meta: Map<string, string>,
  jsonLdImage?: string,
  fallbackImageUrl?: string
): ExtractedImageAsset[] {
  const out: ExtractedImageAsset[] = [];
  const seen = new Set<string>();

  const pushImage = (
    rawUrl: string | undefined,
    alt: string,
    sourceHint: ExtractedImageAsset['sourceHint'],
    caption?: string
  ) => {
    if (!rawUrl || out.length >= 12) return;
    const resolved = resolveSafeAssetUrl(rawUrl, baseUrl);
    if (!resolved) return;
    const key = resolved.split('#')[0].toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      url: resolved,
      alt: stripTagsAndClean(alt || '').slice(0, 180) || 'Imagem extraída da fonte original',
      caption: caption ? stripTagsAndClean(caption).slice(0, 240) : undefined,
      sourceHint,
    });
  };

  pushImage(fallbackImageUrl, 'Imagem de destaque da fonte', 'fallback');
  pushImage(jsonLdImage, meta.get('og:image:alt') || 'Imagem principal do artigo', 'json-ld');
  pushImage(meta.get('og:image'), meta.get('og:image:alt') || 'Imagem de destaque OpenGraph', 'og:image');

  // Figures with captions
  const figureRegex = /<figure\b[^>]*>([\s\S]*?)<\/figure>/gi;
  let figMatch: RegExpExecArray | null;
  while ((figMatch = figureRegex.exec(html)) !== null && out.length < 12) {
    const block = figMatch[1];
    const imgTag = block.match(/<img\b([^>]+)>/i)?.[1] || '';
    const srcMatch = imgTag.match(/(?:data-src|src)\s*=\s*["']([^"']+)["']/i);
    if (!srcMatch?.[1]) continue;
    const altMatch = imgTag.match(/alt\s*=\s*["']([^"']*)["']/i);
    const captionMatch = block.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i);
    pushImage(srcMatch[1], altMatch?.[1] || '', 'figure', captionMatch?.[1]);
  }

  // Body images inside <article>/<main>
  const scopeMatch =
    html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) ||
    html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const scope = scopeMatch?.[1] || '';
  if (scope) {
    const imgRegex = /<img\b([^>]+)>/gi;
    let imgMatch: RegExpExecArray | null;
    while ((imgMatch = imgRegex.exec(scope)) !== null && out.length < 12) {
      const attrs = imgMatch[1];
      const srcMatch = attrs.match(/(?:data-src|src)\s*=\s*["']([^"']+)["']/i);
      if (!srcMatch?.[1]) continue;
      const altMatch = attrs.match(/alt\s*=\s*["']([^"']*)["']/i);
      pushImage(srcMatch[1], altMatch?.[1] || '', 'article-img');
    }
  }

  return out;
}

function extractMainContentAndLinks(
  html: string,
  baseUrl: string
): {
  sections: Array<{ heading: string; paragraphs: string[] }>;
  externalSources: Array<{ title: string; url: string; domain: string }>;
} {
  const mwMatch = html.match(/<div[^>]+id=["']mw-content-text["'][^>]*>([\s\S]*?)<\/div>\s*(?:<!--|<footer>|<div[^>]+id=["']catlinks)/i);
  const articleMatch = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const scopeHtml =
    mwMatch?.[1] && mwMatch[1].length > 400
      ? mwMatch[1]
      : articleMatch?.[1] && articleMatch[1].length > 500
      ? articleMatch[1]
      : mainMatch?.[1] && mainMatch[1].length > 500
      ? mainMatch[1]
      : html;

  const cleanedScope = scopeHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '')
    .replace(
      /<(?:nav|header|footer|aside|form|iframe|svg)\b[\s\S]*?<\/(?:nav|header|footer|aside|form|iframe|svg)>/gi,
      ''
    );

  const baseDomain = cleanDomain(baseUrl);
  const seenExternalUrls = new Set<string>();
  const externalSources: Array<{ title: string; url: string; domain: string }> = [];
  const linkRegex = /<a\b[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let linkMatch: RegExpExecArray | null;

  while ((linkMatch = linkRegex.exec(cleanedScope)) !== null) {
    const href = decodeHtmlEntities(linkMatch[1].trim());
    const anchorText = stripTagsAndClean(linkMatch[2]);
    if (!href || anchorText.length < 4 || anchorText.length > 140) continue;
    if (isWikipediaOrSisterDomain(href)) continue;

    const domain = cleanDomain(href);
    if (!domain || domain === baseDomain) continue;
    if (
      /twitter\.com\/intent|facebook\.com\/sharer|linkedin\.com\/share|whatsapp\.com|t\.me\/share|mailto:|javascript:/i.test(
        href
      )
    ) {
      continue;
    }

    const norm = href.replace(/#.*$/, '');
    if (seenExternalUrls.has(norm)) continue;
    seenExternalUrls.add(norm);
    externalSources.push({
      title: anchorText,
      url: href,
      domain,
    });
    if (externalSources.length >= 6) break;
  }

  const sections: Array<{ heading: string; paragraphs: string[] }> = [];
  let currentHeading = 'Conteúdo Principal';
  let currentParagraphs: string[] = [];

  const blockRegex = /<(h2|h3|p|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let blockMatch: RegExpExecArray | null;
  const seenParagraphs = new Set<string>();

  while ((blockMatch = blockRegex.exec(cleanedScope)) !== null) {
    const tag = blockMatch[1].toLowerCase();
    const innerText = stripTagsAndClean(blockMatch[2]);
    if (!innerText) continue;

    if (tag === 'h2' || tag === 'h3') {
      if (innerText.length >= 3 && innerText.length <= 120) {
        if (currentParagraphs.length > 0) {
          sections.push({ heading: currentHeading, paragraphs: currentParagraphs });
          currentParagraphs = [];
        }
        currentHeading = innerText;
      }
      continue;
    }

    if (innerText.length < 45) continue;
    if (
      /^(cookie|accept all|subscribe|sign in|read more|compartilhar|leia também|assine|publicidade)/i.test(
        innerText
      )
    ) {
      continue;
    }
    const fingerprint = innerText.slice(0, 80).toLowerCase();
    if (seenParagraphs.has(fingerprint)) continue;
    seenParagraphs.add(fingerprint);

    currentParagraphs.push(tag === 'blockquote' ? `> ${innerText}` : innerText);
    if (sections.reduce((acc, s) => acc + s.paragraphs.length, 0) + currentParagraphs.length >= 16) {
      break;
    }
  }

  if (currentParagraphs.length > 0) {
    sections.push({ heading: currentHeading, paragraphs: currentParagraphs });
  }

  return { sections, externalSources };
}

export async function extractArticleFromUrl(input: {
  url: string;
  fallbackTitle?: string;
  fallbackAuthor?: string;
  fallbackSource?: string;
  fallbackSourceKind?: ArticleSourceKind;
  fallbackExcerpt?: string;
  fallbackPublishedAt?: string;
  fallbackLanguage?: 'pt' | 'en' | 'other';
  fallbackTags?: string[];
  fallbackDoi?: string;
  fallbackImageUrl?: string;
  fallbackJournal?: string;
  fallbackVolume?: string;
  fallbackIssue?: string;
  fallbackPages?: string;
  fallbackPmid?: string;
  fallbackSourceRepo?: string;
  fallbackWikiSiteName?: string;
  popularityLabel?: string;
}): Promise<ExtractedArticlePayload> {
  const validation = validateExternalArticleUrl(input.url);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const parsedUrl = validation.url;
  const initialDomain = parsedUrl.hostname.replace(/^www\./, '').toLowerCase();

  let html = '';
  let finalUrl = parsedUrl.toString();
  let fetchErrorNote = '';

  try {
    const fetched = await fetchWithValidatedRedirects(parsedUrl.toString(), 9500);
    const response = fetched.response;
    if (fetched.finalUrl) {
      const redirectCheck = validateExternalArticleUrl(fetched.finalUrl);
      if (!redirectCheck.valid) {
        throw new Error(redirectCheck.error);
      }
      finalUrl = fetched.finalUrl;
    }

    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (/html|xml|text/i.test(contentType)) {
        html = await readTextWithLimit(response, 2_500_000);
      } else {
        fetchErrorNote = `Tipo de conteúdo (${contentType}) processado via metadados.`;
      }
    } else {
      fetchErrorNote = `O site de origem retornou HTTP ${response.status}; importando com resumo e metadados científicos/editoriais da fonte.`;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'erro de conexão';
    if (msg.includes('Wikipédia')) {
      throw err;
    }
    fetchErrorNote = `Não foi possível ler o HTML completo (${msg}); usando metadados e resumo da fonte.`;
  }

  const finalDomain = cleanDomain(finalUrl) || initialDomain;

  if (!html || html.length < 200) {
    const fallbackParagraphs = input.fallbackExcerpt
      ? input.fallbackExcerpt
          .split(/\n+/)
          .map(p => p.trim())
          .filter(Boolean)
      : [`Artigo publicado originalmente em ${input.fallbackSource || finalDomain}.`];

    return {
      url: parsedUrl.toString(),
      finalUrl,
      domain: finalDomain,
      title: input.fallbackTitle?.trim() || `Artigo de ${finalDomain}`,
      sourceName: input.fallbackSource?.trim() || finalDomain,
      sourceKind: input.fallbackSourceKind || 'web',
      author: input.fallbackAuthor?.trim() || input.fallbackSource?.trim() || finalDomain,
      publishedAt: input.fallbackPublishedAt || new Date().toISOString(),
      language: input.fallbackLanguage || 'pt',
      excerpt: input.fallbackExcerpt?.trim() || fallbackParagraphs[0],
      sections: [
        {
          heading: 'Resumo e Contextualização',
          paragraphs: fallbackParagraphs,
        },
      ],
      externalSources: [],
      tags: input.fallbackTags?.length ? input.fallbackTags : ['Artigos Importados'],
      imageUrl: input.fallbackImageUrl,
      doi: input.fallbackDoi,
      journal: input.fallbackJournal,
      volume: input.fallbackVolume,
      issue: input.fallbackIssue,
      pages: input.fallbackPages,
      pmid: input.fallbackPmid,
      sourceRepo: input.fallbackSourceRepo,
      wikiSiteName: input.fallbackWikiSiteName,
      popularityLabel: input.popularityLabel,
      license: classifyLicenseText({ detectedFrom: 'none', domain: finalDomain }),
      images:
        input.fallbackImageUrl && isSafeHttpImageUrl(input.fallbackImageUrl)
          ? [{ url: input.fallbackImageUrl, alt: input.fallbackTitle || 'Imagem da fonte', sourceHint: 'fallback' }]
          : [],
      importedAt: new Date().toISOString(),
      originLabel: `${input.fallbackSource?.trim() || finalDomain} (${finalDomain})`,
      extractionMode: 'feed-metadata',
      extractionNote: fetchErrorNote || undefined,
    };
  }

  const meta = extractMetaMap(html);
  const jsonLd = extractJsonLdData(html);

  const htmlTagTitle = (() => {
    const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    return m?.[1] ? stripTagsAndClean(m[1]) : '';
  })();
  const h1Title = (() => {
    const m = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    return m?.[1] ? stripTagsAndClean(m[1]) : '';
  })();
  const htmlLang = (() => {
    const m = html.match(/<html[^>]+lang=["']([^"']+)["']/i);
    return m?.[1] || meta.get('og:locale') || input.fallbackLanguage || 'pt';
  })();

  const resolvedTitle = (
    input.fallbackTitle?.trim() ||
    meta.get('citation_title') ||
    jsonLd.title ||
    meta.get('og:title') ||
    meta.get('twitter:title') ||
    h1Title ||
    htmlTagTitle ||
    `Artigo de ${finalDomain}`
  )
    .replace(/\s*\|\s*[^|]{2,40}$/, '')
    .trim();

  const resolvedJournal =
    input.fallbackJournal || meta.get('citation_journal_title') || undefined;

  const resolvedSourceName =
    input.fallbackSource?.trim() ||
    resolvedJournal ||
    jsonLd.publisher ||
    meta.get('og:site_name') ||
    meta.get('application-name') ||
    finalDomain;

  const resolvedAuthor =
    input.fallbackAuthor?.trim() ||
    meta.get('citation_author') ||
    jsonLd.author ||
    meta.get('author') ||
    meta.get('article:author') ||
    meta.get('dc.creator') ||
    resolvedSourceName;

  const resolvedPublished =
    meta.get('citation_publication_date') ||
    meta.get('citation_date') ||
    jsonLd.datePublished ||
    meta.get('article:published_time') ||
    meta.get('dc.date') ||
    meta.get('pubdate') ||
    input.fallbackPublishedAt ||
    new Date().toISOString();

  const resolvedExcerpt =
    jsonLd.description ||
    meta.get('og:description') ||
    meta.get('description') ||
    meta.get('twitter:description') ||
    input.fallbackExcerpt ||
    '';

  const { sections: parsedSections, externalSources } = extractMainContentAndLinks(html, finalUrl);

  let sections = parsedSections;
  if (sections.length === 0 && jsonLd.articleBody) {
    const bodyParagraphs = jsonLd.articleBody
      .split(/\n+/)
      .map(s => s.trim())
      .filter(s => s.length >= 40)
      .slice(0, 10);
    if (bodyParagraphs.length > 0) {
      sections = [{ heading: 'Conteúdo Principal', paragraphs: bodyParagraphs }];
    }
  }
  if (sections.length === 0 && (resolvedExcerpt || input.fallbackExcerpt)) {
    sections = [
      {
        heading: 'Resumo e Contextualização',
        paragraphs: [resolvedExcerpt || input.fallbackExcerpt || ''],
      },
    ];
  }

  const keywordsRaw = meta.get('keywords') || meta.get('news_keywords') || '';
  const metaKeywords = keywordsRaw
    .split(',')
    .map(k => k.trim())
    .filter(k => k.length > 2 && k.length < 40)
    .slice(0, 4);

  const metaFirstPage = meta.get('citation_firstpage');
  const metaLastPage = meta.get('citation_lastpage');
  const resolvedPages =
    input.fallbackPages ||
    (metaFirstPage && metaLastPage ? `${metaFirstPage}-${metaLastPage}` : metaFirstPage);

  const resolvedLicense = detectLicenseFromHtml(html, meta, jsonLd, finalDomain);
  const resolvedImages = extractImagesFromHtml(
    html,
    finalUrl,
    meta,
    jsonLd.image,
    input.fallbackImageUrl
  );

  return {
    url: parsedUrl.toString(),
    finalUrl,
    domain: finalDomain,
    title: resolvedTitle.slice(0, 240),
    sourceName: resolvedSourceName,
    sourceKind:
      input.fallbackSourceKind || (resolvedJournal || meta.get('citation_doi') ? 'academic' : 'web'),
    author: resolvedAuthor.slice(0, 160),
    publishedAt: resolvedPublished,
    language: normalizeLanguage(htmlLang),
    excerpt: (resolvedExcerpt || sections[0]?.paragraphs[0] || '').slice(0, 700),
    sections,
    externalSources,
    tags: input.fallbackTags?.length
      ? input.fallbackTags
      : metaKeywords.length
      ? metaKeywords
      : ['Artigos Importados'],
    imageUrl: resolvedImages[0]?.url || input.fallbackImageUrl || jsonLd.image || meta.get('og:image'),
    images: resolvedImages,
    license: resolvedLicense,
    importedAt: new Date().toISOString(),
    originLabel: `${resolvedSourceName} (${finalDomain})`,
    doi: input.fallbackDoi || meta.get('citation_doi'),
    journal: resolvedJournal,
    volume: input.fallbackVolume || meta.get('citation_volume'),
    issue: input.fallbackIssue || meta.get('citation_issue'),
    pages: resolvedPages,
    pmid: input.fallbackPmid || meta.get('citation_pmid'),
    sourceRepo:
      input.fallbackSourceRepo ||
      (finalDomain.includes('scielo') ? 'SciELO' : undefined),
    wikiSiteName: input.fallbackWikiSiteName,
    popularityLabel: input.popularityLabel,
    extractionMode: parsedSections.length > 0 ? 'full-html' : 'feed-metadata',
    extractionNote:
      parsedSections.length === 0
        ? fetchErrorNote ||
          'O texto completo não pôde ser isolado automaticamente; extraído via metadados OpenGraph/JSON-LD.'
        : undefined,
  };
}
