import { WikiPage } from '../types/wiki';
import { sanitizeTemplateValue } from './wikiMarkdownStandardizer';

export type ReferenceFormatId =
  | 'wiki'
  | 'abnt'
  | 'apa'
  | 'vancouver'
  | 'mla'
  | 'chicago'
  | 'ieee'
  | 'harvard'
  | 'bibtex'
  | 'ris';

export interface WikiCitationMetadata {
  id?: string;
  title: string;
  authors: string[];
  sourceName: string;
  sourceKind: 'academic' | 'science' | 'news' | 'tech' | 'external_wiki' | 'web' | 'wiki_article';
  journal?: string;
  publisher?: string;
  year: string;
  publishedIso?: string;
  accessDatePt: string;
  accessDateIso: string;
  url: string;
  doi?: string;
  pmid?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  language?: 'pt' | 'en' | 'other';
  sourceRepo?: string;
}

export type AllReferenceFormats = Record<ReferenceFormatId, string>;

export const REFERENCE_FORMAT_LABELS: Array<{
  id: ReferenceFormatId;
  name: string;
  subtitle: string;
}> = [
  { id: 'wiki', name: 'Wiki (<ref>{{Citar}})</ref>', subtitle: 'Padrão enciclopédico MediaWiki / WikiWazzimaGiygg' },
  { id: 'abnt', name: 'ABNT (NBR 6023)', subtitle: 'Norma brasileira oficial de referências bibliográficas' },
  { id: 'apa', name: 'APA (7ª edição)', subtitle: 'American Psychological Association' },
  { id: 'vancouver', name: 'Vancouver', subtitle: 'Ciências da saúde e biomédicas (ICMJE)' },
  { id: 'mla', name: 'MLA (9ª edição)', subtitle: 'Modern Language Association (Humanidades)' },
  { id: 'chicago', name: 'Chicago (17ª edição)', subtitle: 'Notas e bibliografia acadêmica' },
  { id: 'ieee', name: 'IEEE', subtitle: 'Engenharia, computação e telecomunicações' },
  { id: 'harvard', name: 'Harvard', subtitle: 'Sistema autor-data internacional' },
  { id: 'bibtex', name: 'BibTeX (.bib)', subtitle: 'LaTeX, Overleaf e gerenciadores de bibliografia' },
  { id: 'ris', name: 'RIS (.ris)', subtitle: 'Zotero, Mendeley, EndNote e SciELO Export' },
];

const ABNT_MONTHS = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];

function splitAuthorsList(raw: string | string[]): string[] {
  if (Array.isArray(raw)) {
    return raw.map(s => s.trim()).filter(Boolean);
  }
  const str = String(raw || '').trim();
  if (!str) return [];
  if (str.includes(';')) {
    return str.split(';').map(s => s.trim()).filter(Boolean);
  }
  // Distinguish "Sobrenome, Nome" from multiple comma-separated full names
  const parts = str.split(',').map(p => p.trim()).filter(Boolean);
  if (parts.length === 2 && !parts[0].includes(' ') && parts[1].includes(' ')) {
    return [`${parts[1]} ${parts[0]}`];
  }
  return parts;
}

function splitAuthor(name: string): { first: string; last: string } {
  const clean = name.trim();
  if (clean.includes(',')) {
    const [last, first] = clean.split(',').map(s => s.trim());
    return { last: last || clean, first: first || '' };
  }
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return { last: parts[0], first: '' };
  return {
    last: parts[parts.length - 1],
    first: parts.slice(0, -1).join(' '),
  };
}

function formatAuthorsAbnt(authors: string[]): string {
  if (!authors.length) return '';
  if (authors.length > 3) {
    const { last, first } = splitAuthor(authors[0]);
    return `${last.toUpperCase()}, ${first} et al.`;
  }
  return authors
    .map(a => {
      const { last, first } = splitAuthor(a);
      return first ? `${last.toUpperCase()}, ${first}` : last.toUpperCase();
    })
    .join('; ');
}

function formatAuthorsApa(authors: string[]): string {
  if (!authors.length) return '';
  const fmt = (a: string) => {
    const { last, first } = splitAuthor(a);
    const initials = first
      ? first
          .split(/\s+/)
          .filter(Boolean)
          .map(p => `${p[0].toUpperCase()}.`)
          .join(' ')
      : '';
    return initials ? `${last}, ${initials}` : last;
  };
  if (authors.length === 1) return fmt(authors[0]);
  if (authors.length <= 20) {
    return `${authors.slice(0, -1).map(fmt).join(', ')}, & ${fmt(authors[authors.length - 1])}`;
  }
  return `${authors.slice(0, 19).map(fmt).join(', ')}, ... ${fmt(authors[authors.length - 1])}`;
}

function formatAuthorsVancouver(authors: string[]): string {
  if (!authors.length) return '';
  const fmt = (a: string) => {
    const { last, first } = splitAuthor(a);
    const initials = first
      ? first
          .split(/\s+/)
          .filter(Boolean)
          .map(p => p[0].toUpperCase())
          .join('')
      : '';
    return initials ? `${last} ${initials}` : last;
  };
  if (authors.length > 6) {
    return `${authors.slice(0, 6).map(fmt).join(', ')}, et al.`;
  }
  return authors.map(fmt).join(', ');
}

function formatAuthorsMla(authors: string[]): string {
  if (!authors.length) return '';
  const { last, first } = splitAuthor(authors[0]);
  const primary = first ? `${last}, ${first}` : last;
  if (authors.length === 1) return primary;
  if (authors.length === 2) return `${primary}, and ${authors[1]}`;
  return `${primary}, et al.`;
}

function formatAuthorsIeee(authors: string[]): string {
  if (!authors.length) return '';
  const fmt = (a: string) => {
    const { last, first } = splitAuthor(a);
    const initials = first
      ? first
          .split(/\s+/)
          .filter(Boolean)
          .map(p => `${p[0].toUpperCase()}.`)
          .join(' ')
      : '';
    return initials ? `${initials} ${last}` : last;
  };
  if (authors.length === 1) return fmt(authors[0]);
  if (authors.length === 2) return `${fmt(authors[0])} and ${fmt(authors[1])}`;
  if (authors.length <= 6) return `${authors.slice(0, -1).map(fmt).join(', ')}, and ${fmt(authors[authors.length - 1])}`;
  return `${fmt(authors[0])} et al.`;
}

function formatAuthorsHarvard(authors: string[]): string {
  if (!authors.length) return '';
  const fmt = (a: string) => {
    const { last, first } = splitAuthor(a);
    const initials = first
      ? first
          .split(/\s+/)
          .filter(Boolean)
          .map(p => `${p[0].toUpperCase()}.`)
          .join('')
      : '';
    return initials ? `${last}, ${initials}` : last;
  };
  if (authors.length === 1) return fmt(authors[0]);
  if (authors.length === 2) return `${fmt(authors[0])} and ${fmt(authors[1])}`;
  return `${fmt(authors[0])} et al.`;
}

function buildAbntAccessSuffix(url: string, date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = ABNT_MONTHS[date.getMonth()] || 'dez.';
  const year = date.getFullYear();
  return `Disponível em: ${url}. Acesso em: ${day} ${month} ${year}.`;
}

function buildWikiTag(meta: WikiCitationMetadata): string {
  const safeUrl = meta.url;
  const safeTitle = sanitizeTemplateValue(meta.title);
  const safeAuthors = sanitizeTemplateValue(meta.authors.join('; ') || meta.sourceName);
  const safeVenue = sanitizeTemplateValue(meta.journal || meta.sourceName || 'WikiWazzimaGiygg');
  const safeDate = sanitizeTemplateValue(meta.year);
  const safeAccess = sanitizeTemplateValue(meta.accessDatePt);
  const langLabel = meta.language === 'pt' ? 'pt' : meta.language === 'en' ? 'en' : 'outro';

  if (meta.sourceKind === 'academic' || meta.sourceKind === 'science' || meta.doi) {
    const parts = [
      `autor=${safeAuthors}`,
      `título=${safeTitle}`,
      `periódico=${safeVenue}`,
      meta.volume ? `volume=${sanitizeTemplateValue(meta.volume)}` : '',
      meta.issue ? `número=${sanitizeTemplateValue(meta.issue)}` : '',
      meta.pages ? `páginas=${sanitizeTemplateValue(meta.pages)}` : '',
      `ano=${safeDate}`,
      `url=${safeUrl}`,
      meta.doi ? `doi=${sanitizeTemplateValue(meta.doi)}` : '',
    ].filter(Boolean);
    return `<ref>{{Citar periódico|${parts.join('|')}}}</ref>`;
  }

  if (meta.sourceKind === 'news') {
    return `<ref>{{Citar jornal|autor=${safeAuthors}|título=${safeTitle}|jornal=${safeVenue}|data=${safeDate}|url=${safeUrl}|acessodata=${safeAccess}}}</ref>`;
  }

  if (meta.sourceKind === 'external_wiki' || meta.sourceKind === 'wiki_article') {
    return `<ref>{{Citar enciclopédia|autor=${safeAuthors}|título=${safeTitle}|enciclopédia=${safeVenue}|ano=${safeDate}|url=${safeUrl}}}</ref>`;
  }

  return `<ref>{{Citar web|url=${safeUrl}|título=${safeTitle}|autor=${safeAuthors}|obra=${safeVenue}|data=${safeDate}|acessodata=${safeAccess}|língua=${langLabel}}}</ref>`;
}

export function buildAllReferenceTypes(
  meta: WikiCitationMetadata,
  wikiOrigin = 'https://wikiwazzimagiygg.wazzimagiygg.com'
): AllReferenceFormats {
  const cleanTitle = meta.title.trim() || 'Documento sem título';
  const venue = (meta.journal || meta.sourceName || meta.publisher || 'WikiWazzimaGiygg').trim();
  const authors = meta.authors.length ? meta.authors : [venue];
  const year = meta.year || String(new Date().getFullYear());
  const doiUrl = meta.doi ? `https://doi.org/${meta.doi.replace(/^https?:\/\/doi\.org\//i, '')}` : '';
  const canonicalUrl = doiUrl || meta.url || wikiOrigin;
  const volIssue = meta.volume ? (meta.issue ? `${meta.volume}(${meta.issue})` : meta.volume) : '';
  const pagesPart = meta.pages ? `p. ${meta.pages}` : '';
  const now = new Date();

  // 1. Wiki
  const wiki = buildWikiTag(meta);

  // 2. ABNT NBR 6023
  const abntAuthor = formatAuthorsAbnt(authors);
  const abntDetails = [
    meta.volume ? `v. ${meta.volume}` : '',
    meta.issue ? `n. ${meta.issue}` : '',
    meta.pages ? `p. ${meta.pages}` : '',
    year,
  ]
    .filter(Boolean)
    .join(', ');
  const abntDoi = meta.doi ? `DOI: https://doi.org/${meta.doi.replace(/^https?:\/\/doi\.org\//i, '')}. ` : '';
  const abnt = `${abntAuthor ? `${abntAuthor}. ` : ''}${cleanTitle}. ${venue}, ${abntDetails}. ${abntDoi}${buildAbntAccessSuffix(canonicalUrl, now)}`;

  // 3. APA 7th
  const apaAuthor = formatAuthorsApa(authors);
  const apaContainer = [
    venue,
    volIssue,
    meta.pages || '',
  ]
    .filter(Boolean)
    .join(', ');
  const apa = `${apaAuthor ? `${apaAuthor} ` : ''}(${year}). ${cleanTitle}. ${apaContainer ? `${apaContainer}. ` : ''}${canonicalUrl}`;

  // 4. Vancouver
  const vanAuthor = formatAuthorsVancouver(authors);
  const vanTail = `${year}${meta.volume ? `;${meta.volume}` : ''}${meta.issue ? `(${meta.issue})` : ''}${meta.pages ? `:${meta.pages}` : ''}.`;
  const vancouver = `${vanAuthor ? `${vanAuthor}. ` : ''}${cleanTitle}. ${venue}. ${vanTail}${meta.doi ? ` doi:${meta.doi.replace(/^https?:\/\/doi\.org\//i, '')}` : ` Disponível em: ${canonicalUrl}`}`;

  // 5. MLA 9th
  const mlaAuthor = formatAuthorsMla(authors);
  const mlaParts = [
    venue,
    meta.volume ? `vol. ${meta.volume}` : '',
    meta.issue ? `no. ${meta.issue}` : '',
    year,
    meta.pages ? `pp. ${meta.pages}` : '',
    canonicalUrl,
  ].filter(Boolean);
  const mla = `${mlaAuthor ? `${mlaAuthor}. ` : ''}"${cleanTitle}." ${mlaParts.join(', ')}.`;

  // 6. Chicago 17th
  const chiAuthor = formatAuthorsMla(authors);
  const chiVol = meta.volume ? ` ${meta.volume}${meta.issue ? `, no. ${meta.issue}` : ''}` : '';
  const chicago = `${chiAuthor ? `${chiAuthor}. ` : ''}"${cleanTitle}." ${venue}${chiVol} (${year})${meta.pages ? `: ${meta.pages}` : ''}. ${canonicalUrl}.`;

  // 7. IEEE
  const ieeeAuthor = formatAuthorsIeee(authors);
  const ieeeParts = [
    venue,
    meta.volume ? `vol. ${meta.volume}` : '',
    meta.issue ? `no. ${meta.issue}` : '',
    meta.pages ? `pp. ${meta.pages}` : '',
    year,
    meta.doi ? `doi: ${meta.doi.replace(/^https?:\/\/doi\.org\//i, '')}` : `[Online]. Available: ${canonicalUrl}`,
  ].filter(Boolean);
  const ieee = `${ieeeAuthor ? `${ieeeAuthor}, ` : ''}"${cleanTitle}," ${ieeeParts.join(', ')}.`;

  // 8. Harvard
  const harvardAuthor = formatAuthorsHarvard(authors);
  const harvard = `${harvardAuthor ? `${harvardAuthor} ` : ''}(${year}) '${cleanTitle}', ${venue}${volIssue ? `, ${volIssue}` : ''}${meta.pages ? `, pp. ${meta.pages}` : ''}. Available at: ${canonicalUrl} (Accessed: ${meta.accessDatePt}).`;

  // 9. BibTeX
  const firstLast = splitAuthor(authors[0]).last.toLowerCase().replace(/[^a-z0-9]/g, '') || 'wazzimagiygg';
  const citeKey = `${firstLast}${year}`;
  const isJournalLike = meta.sourceKind === 'academic' || meta.sourceKind === 'science' || Boolean(meta.journal);
  const entryType = isJournalLike ? 'article' : 'misc';
  const bibLines = [
    `@${entryType}{${citeKey},`,
    `  title = {${cleanTitle}},`,
    `  author = {${authors.join(' and ')}},`,
    isJournalLike ? `  journal = {${venue}},` : `  howpublished = {\\url{${canonicalUrl}}},`,
    `  year = {${year}},`,
    meta.volume ? `  volume = {${meta.volume}},` : '',
    meta.issue ? `  number = {${meta.issue}},` : '',
    meta.pages ? `  pages = {${meta.pages}},` : '',
    meta.doi ? `  doi = {${meta.doi.replace(/^https?:\/\/doi\.org\//i, '')}},` : '',
    `  url = {${canonicalUrl}},`,
    `  note = {Acesso em: ${meta.accessDatePt}}`,
    '}',
  ].filter(Boolean);
  const bibtex = bibLines.join('\n');

  // 10. RIS
  const risType = isJournalLike ? 'JOUR' : 'ELEC';
  const risLines = [
    `TY  - ${risType}`,
    `TI  - ${cleanTitle}`,
    ...authors.map(a => `AU  - ${a}`),
    isJournalLike ? `JO  - ${venue}` : `PB  - ${venue}`,
    `PY  - ${year}`,
    meta.volume ? `VL  - ${meta.volume}` : '',
    meta.issue ? `IS  - ${meta.issue}` : '',
    meta.pages ? `SP  - ${meta.pages.split(/[-–]/)[0]?.trim()}` : '',
    meta.doi ? `DO  - ${meta.doi.replace(/^https?:\/\/doi\.org\//i, '')}` : '',
    `UR  - ${canonicalUrl}`,
    `DA  - ${meta.accessDateIso}`,
    'ER  - ',
  ].filter(Boolean);
  const ris = risLines.join('\n');

  // Avoid unused warning for pagesPart
  void pagesPart;

  return {
    wiki,
    abnt,
    apa,
    vancouver,
    mla,
    chicago,
    ieee,
    harvard,
    bibtex,
    ris,
  };
}

/**
 * Gera bloco padronizado em Wikitexto contendo todos os 10 formatos de referência (WC5.07.MH.00)
 * para inclusão em qualquer artigo gerado ou importado no Wiki.
 */
export function buildMultiFormatReferencesWikitextSection(
  meta: WikiCitationMetadata,
  wikiOrigin = 'https://wikiwazzimagiygg.wazzimagiygg.com'
): string {
  const refs = buildAllReferenceTypes(meta, wikiOrigin);
  return `== Referências Bibliográficas (Todos os Formatos) ==
Esta entrada oferece padronização bibliográfica completa ('''WC5.07.MH.00''') gerada automaticamente para citação acadêmica e enciclopédica:

* '''ABNT (NBR 6023):''' ${refs.abnt}
* '''APA (7ª ed.):''' ${refs.apa}
* '''Vancouver:''' ${refs.vancouver}
* '''MLA (9ª ed.):''' ${refs.mla}
* '''Chicago (17ª ed.):''' ${refs.chicago}
* '''IEEE:''' ${refs.ieee}
* '''Harvard:''' ${refs.harvard}
* '''Wiki (Wikitexto):''' <code>${refs.wiki}</code>

=== BibTeX (.bib) ===
<syntaxhighlight lang="bibtex">
${refs.bibtex}
</syntaxhighlight>

=== RIS (.ris) ===
<syntaxhighlight lang="text">
${refs.ris}
</syntaxhighlight>`;
}

/**
 * Extrai metadados bibliográficos de qualquer WikiPage (artigo importado, científico, wiki externo ou página nativa).
 */
export function extractCitationMetadataFromWikiPage(
  page: WikiPage,
  wikiOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://wikiwazzimagiygg.wazzimagiygg.com'
): WikiCitationMetadata {
  const content = page.content || '';
  const infoboxFields = new Map<string, string>();

  const infoboxMatch = content.match(/\{\{(?:Infobox|Info\/)[^}\n]*\n([\s\S]*?)\n\}\}/i);
  if (infoboxMatch?.[1]) {
    for (const line of infoboxMatch[1].split('\n')) {
      const m = line.match(/^\|\s*([^=]+?)\s*=\s*(.+)$/);
      if (m) {
        infoboxFields.set(m[1].trim().toLowerCase(), m[2].trim());
      }
    }
  }

  const refCitarMatch = content.match(/<ref>\s*\{\{(Citar[^}|]+)\|([\s\S]*?)\}\}\s*<\/ref>/i);
  const refFields = new Map<string, string>();
  let refTemplateName = '';
  if (refCitarMatch) {
    refTemplateName = refCitarMatch[1].trim().toLowerCase();
    for (const part of refCitarMatch[2].split('|')) {
      const eqIdx = part.indexOf('=');
      if (eqIdx > 0) {
        refFields.set(part.slice(0, eqIdx).trim().toLowerCase(), part.slice(eqIdx + 1).trim());
      }
    }
  }

  const extractLinkUrl = (raw?: string): string => {
    if (!raw) return '';
    const m = raw.match(/https?:\/\/[^\s\]|<>]+/i);
    return m ? m[0] : '';
  };

  const pageUrl = `${wikiOrigin}/#/wiki/${encodeURIComponent(page.slug)}`;
  const externalUrl =
    refFields.get('url') ||
    extractLinkUrl(infoboxFields.get('link_externo')) ||
    extractLinkUrl(infoboxFields.get('url')) ||
    pageUrl;

  const rawAuthor =
    infoboxFields.get('autor') ||
    refFields.get('autor') ||
    page.author ||
    'Colaboradores do WikiWazzimaGiygg';

  const sourceName =
    infoboxFields.get('periódico') ||
    infoboxFields.get('fonte_original') ||
    infoboxFields.get('wiki_origem') ||
    refFields.get('periódico') ||
    refFields.get('jornal') ||
    refFields.get('enciclopédia') ||
    refFields.get('obra') ||
    'WikiWazzimaGiygg';

  const doi = (infoboxFields.get('doi') || refFields.get('doi') || '').trim() || undefined;
  const pmid = (infoboxFields.get('pmid') || '').trim() || undefined;
  const volume = (infoboxFields.get('volume') || refFields.get('volume') || '').trim() || undefined;
  const issue = (infoboxFields.get('número') || refFields.get('número') || '').trim() || undefined;
  const pages = (infoboxFields.get('páginas') || refFields.get('páginas') || '').trim() || undefined;
  const sourceRepo = (infoboxFields.get('repositório') || '').trim() || undefined;

  const rawDate =
    infoboxFields.get('data_publicação') ||
    refFields.get('ano') ||
    refFields.get('data') ||
    page.updatedAt ||
    new Date().toISOString();

  const yearMatch = rawDate.match(/\b(19\d{2}|20\d{2})\b/);
  const year = yearMatch ? yearMatch[1] : String(new Date().getFullYear());

  let sourceKind: WikiCitationMetadata['sourceKind'] = 'wiki_article';
  if (refTemplateName.includes('periódico') || doi || sourceRepo?.toLowerCase().includes('scielo')) {
    sourceKind = 'academic';
  } else if (refTemplateName.includes('jornal')) {
    sourceKind = 'news';
  } else if (infoboxFields.has('wiki_origem') || refTemplateName.includes('enciclopédia')) {
    sourceKind = 'external_wiki';
  } else if (externalUrl !== pageUrl) {
    sourceKind = 'web';
  }

  const now = new Date();
  return {
    title: page.title,
    authors: splitAuthorsList(rawAuthor),
    sourceName,
    sourceKind,
    journal: infoboxFields.get('periódico') || refFields.get('periódico') || undefined,
    publisher: sourceName,
    year,
    publishedIso: page.updatedAt,
    accessDatePt: now.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }),
    accessDateIso: now.toISOString().slice(0, 10),
    url: externalUrl,
    doi,
    pmid,
    volume,
    issue,
    pages,
    sourceRepo,
    language: /inglês|english|\ben\b/i.test(infoboxFields.get('idioma') || '') ? 'en' : 'pt',
  };
}

export function downloadCitationFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
