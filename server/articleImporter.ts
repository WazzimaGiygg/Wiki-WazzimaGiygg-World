import net from 'net';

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
  'WikiWazzimaGiygg-Importer/1.0 (+https://wikiwazzimagiygg.wazzimagiygg.com)';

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
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::' || normalized.startsWith('fe80:') || normalized.startsWith('fc') || normalized.startsWith('fd')) {
    return true;
  }
  const ipv4Mapped = normalized.startsWith('::ffff:') ? normalized.slice(7) : normalized;
  const parts = ipv4Mapped.split('.').map(Number);
  if (parts.length !== 4 || parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224) return true;
  return false;
}

export function validateExternalArticleUrl(rawUrl: string): { valid: true; url: URL } | { valid: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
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

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return { valid: false, error: 'Endereços locais ou internos não são permitidos.' };
  }

  if (net.isIP(host) && isPrivateOrLocalIp(host)) {
    return { valid: false, error: 'Endereços IP privados ou reservados não são permitidos.' };
  }

  if (isWikipediaOrSisterDomain(host)) {
    return {
      valid: false,
      error: 'Artigos da Wikipédia e projetos Wikimedia estão bloqueados neste importador conforme a política do WikiWazzimaGiygg.',
    };
  }

  return { valid: true, url: parsed };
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
  if (lower.startsWith('pt')) return 'pt';
  if (lower.startsWith('en')) return 'en';
  return 'other';
}

function cleanDomain(urlStr: string): string {
  try {
    return new URL(urlStr).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

async function fetchWithTimeout(url: string, timeoutMs = 8000, headers: Record<string, string> = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': DEFAULT_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8',
        ...headers,
      },
      redirect: 'follow',
    });
  } finally {
    clearTimeout(timer);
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
    const publishedAt = publishedRaw && !Number.isNaN(Date.parse(publishedRaw))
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

  return results
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, limitCount);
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
      tags: Array.isArray(article.tag_list) && article.tag_list.length > 0 ? article.tag_list.slice(0, 4) : ['Programação'],
      imageUrl: article.cover_image || undefined,
    }));
}

async function fetchOpenAlexMostCited(searchQuery?: string, limitCount = 10): Promise<PopularArticleCandidate[]> {
  const base = 'https://api.openalex.org/works';
  const params = new URLSearchParams({
    sort: 'cited_by_count:desc',
    'per-page': String(limitCount + 4),
    filter: 'has_abstract:true,is_oa:true,publication_year:2022-2026',
  });
  if (searchQuery) {
    params.set('search', searchQuery);
  }
  const res = await fetchWithTimeout(`${base}?${params.toString()}`, 8000, {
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
      .slice(0, 3)
      .join(', ');
    const venue = w.primary_location?.source?.display_name || 'Periódico Científico Aberto';
    const cited = w.cited_by_count || 0;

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
      popularityLabel: `${cited.toLocaleString('pt-BR')} citações científicas`,
      tags: (w.concepts || [])
        .map(c => c.display_name)
        .filter((n): n is string => Boolean(n))
        .slice(0, 4),
      doi: w.doi ? w.doi.replace(/^https?:\/\/doi\.org\//i, '') : undefined,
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
      fetchOpenAlexMostCited(undefined, category === 'science' ? 12 : 6).then(items => ({
        source: 'OpenAlex (Mais Citados)',
        items,
      })),
      fetchSpaceflightNews(category === 'science' ? 10 : 5).then(items => ({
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
    articles: deduped.slice(0, 36),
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
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&hitsPerPage=14`,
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

  const crossrefTask = async (): Promise<{ source: string; items: PopularArticleCandidate[] }> => {
    const res = await fetchWithTimeout(
      `https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=8&sort=is-referenced-by-count&order=desc`,
      7500,
      { Accept: 'application/json' }
    );
    if (!res.ok) return { source: 'Crossref', items: [] };
    const json = (await res.json()) as {
      message?: {
        items?: Array<{
          DOI?: string;
          URL?: string;
          title?: string[];
          abstract?: string;
          'container-title'?: string[];
          'is-referenced-by-count'?: number;
          author?: Array<{ given?: string; family?: string }>;
          published?: { 'date-parts'?: number[][] };
        }>;
      };
    };
    const items: PopularArticleCandidate[] = [];
    for (const w of json.message?.items || []) {
      const title = w.title?.[0];
      const url = w.URL || (w.DOI ? `https://doi.org/${w.DOI}` : '');
      if (!title || !url || isWikipediaOrSisterDomain(url)) continue;
      const cited = w['is-referenced-by-count'] || 0;
      const dateParts = w.published?.['date-parts']?.[0];
      const publishedAt =
        dateParts && dateParts.length >= 1
          ? new Date(Date.UTC(dateParts[0], (dateParts[1] || 1) - 1, dateParts[2] || 1)).toISOString()
          : new Date().toISOString();
      const authors = (w.author || [])
        .map(a => [a.given, a.family].filter(Boolean).join(' '))
        .filter(Boolean)
        .slice(0, 3)
        .join(', ');
      items.push({
        id: `cr_${w.DOI || items.length}`,
        title: stripTagsAndClean(title),
        url,
        domain: cleanDomain(url),
        sourceName: w['container-title']?.[0] || 'Publicação Científica',
        sourceKind: 'academic',
        author: authors || 'Pesquisadores',
        publishedAt,
        language: 'en',
        excerpt: w.abstract ? stripTagsAndClean(w.abstract).slice(0, 480) : `Estudo indexado via Crossref com ${cited} citações.`,
        popularityScore: cited,
        popularityLabel: `${cited.toLocaleString('pt-BR')} citações (Crossref)`,
        tags: ['Ciência e Tecnologia', q],
        doi: w.DOI,
      });
    }
    return { source: 'Crossref Científico', items };
  };

  const settled = await Promise.allSettled([
    fetchOpenAlexMostCited(q, 10).then(items => ({ source: 'OpenAlex', items })),
    hnSearchTask(),
    devToSearchTask(),
    crossrefTask(),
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
    articles: deduplicateArticles(collected).sort((a, b) => b.popularityScore - a.popularityScore).slice(0, 30),
    activeSources,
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
      if (!out.description && typeof rec.description === 'string') out.description = decodeHtmlEntities(rec.description);
      if (!out.datePublished && typeof rec.datePublished === 'string') out.datePublished = rec.datePublished;
      if (!out.articleBody && typeof rec.articleBody === 'string') out.articleBody = decodeHtmlEntities(rec.articleBody);

      if (!out.author && rec.author) {
        if (typeof rec.author === 'string') out.author = decodeHtmlEntities(rec.author);
        else if (Array.isArray(rec.author)) {
          const names = rec.author
            .map(a => (typeof a === 'object' && a ? String((a as Record<string, unknown>).name || '') : String(a)))
            .filter(Boolean);
          if (names.length) out.author = decodeHtmlEntities(names.slice(0, 3).join(', '));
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

function extractMainContentAndLinks(html: string, baseUrl: string): {
  sections: Array<{ heading: string; paragraphs: string[] }>;
  externalSources: Array<{ title: string; url: string; domain: string }>;
} {
  // Isolate <article> or <main> if present to avoid nav/footer noise
  const articleMatch = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const scopeHtml = (articleMatch?.[1] && articleMatch[1].length > 500)
    ? articleMatch[1]
    : (mainMatch?.[1] && mainMatch[1].length > 500)
    ? mainMatch[1]
    : html;

  const cleanedScope = scopeHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '')
    .replace(/<(?:nav|header|footer|aside|form|iframe|svg)\b[\s\S]*?<\/(?:nav|header|footer|aside|form|iframe|svg)>/gi, '');

  // Extract external outbound references from article body (excluding Wikipedia & self social share)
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
    if (/twitter\.com\/intent|facebook\.com\/sharer|linkedin\.com\/share|whatsapp\.com|t\.me\/share|mailto:|javascript:/i.test(href)) {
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

  // Extract headings and paragraphs in document order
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
    if (/^(cookie|accept all|subscribe|sign in|read more|compartilhar|leia também|assine|publicidade)/i.test(innerText)) {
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
  fallbackSourceKind?: 'news' | 'tech' | 'academic' | 'science' | 'web';
  fallbackExcerpt?: string;
  fallbackPublishedAt?: string;
  fallbackLanguage?: 'pt' | 'en' | 'other';
  fallbackTags?: string[];
  fallbackDoi?: string;
  fallbackImageUrl?: string;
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
    const response = await fetchWithTimeout(parsedUrl.toString(), 10000);
    if (response.url) {
      const redirectCheck = validateExternalArticleUrl(response.url);
      if (!redirectCheck.valid) {
        throw new Error(redirectCheck.error);
      }
      finalUrl = response.url;
    }

    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (/html|xml|text/i.test(contentType)) {
        html = await response.text();
      } else {
        fetchErrorNote = `Tipo de conteúdo (${contentType}) processado via metadados.`;
      }
    } else {
      fetchErrorNote = `O site de origem retornou HTTP ${response.status}; importando com resumo e metadados da fonte.`;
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
      ? input.fallbackExcerpt.split(/\n+/).map(p => p.trim()).filter(Boolean)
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
      popularityLabel: input.popularityLabel,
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
    jsonLd.title ||
    meta.get('og:title') ||
    meta.get('twitter:title') ||
    h1Title ||
    htmlTagTitle ||
    `Artigo de ${finalDomain}`
  )
    .replace(/\s*\|\s*[^|]{2,40}$/, '')
    .trim();

  const resolvedSourceName =
    input.fallbackSource?.trim() ||
    jsonLd.publisher ||
    meta.get('og:site_name') ||
    meta.get('application-name') ||
    finalDomain;

  const resolvedAuthor =
    input.fallbackAuthor?.trim() ||
    jsonLd.author ||
    meta.get('author') ||
    meta.get('article:author') ||
    meta.get('dc.creator') ||
    resolvedSourceName;

  const resolvedPublished =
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

  return {
    url: parsedUrl.toString(),
    finalUrl,
    domain: finalDomain,
    title: resolvedTitle.slice(0, 240),
    sourceName: resolvedSourceName,
    sourceKind: input.fallbackSourceKind || 'web',
    author: resolvedAuthor.slice(0, 95),
    publishedAt: resolvedPublished,
    language: normalizeLanguage(htmlLang),
    excerpt: (resolvedExcerpt || sections[0]?.paragraphs[0] || '').slice(0, 700),
    sections,
    externalSources,
    tags: input.fallbackTags?.length ? input.fallbackTags : metaKeywords.length ? metaKeywords : ['Artigos Importados'],
    imageUrl: input.fallbackImageUrl || jsonLd.image || meta.get('og:image'),
    doi: input.fallbackDoi || meta.get('citation_doi'),
    popularityLabel: input.popularityLabel,
    extractionMode: parsedSections.length > 0 ? 'full-html' : 'feed-metadata',
    extractionNote:
      parsedSections.length === 0
        ? fetchErrorNote || 'O texto completo não pôde ser isolado automaticamente; extraído via metadados OpenGraph/JSON-LD.'
        : undefined,
  };
}
