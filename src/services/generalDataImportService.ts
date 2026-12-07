import { PageNamespace, WikiPage, WikiUser } from '../types/wiki';
import { slugify } from '../core/parser';
import { getPage, savePage } from './wikiService';
import { recordAdminAuditLog } from './firebaseAdminService';
import { canUserRunWikiImport } from './articleImportService';

export type GeneralDataFormat = 'auto' | 'csv' | 'json' | 'mediawiki_xml' | 'markdown' | 'text';
export type GeneralImportMode = 'single_article' | 'batch_pages';

export interface ParsedTabularDataset {
  headers: string[];
  rows: Array<Record<string, string>>;
  delimiter?: string;
}

export interface GeneralDataDraftPage {
  title: string;
  slug: string;
  namespace: PageNamespace;
  wikitext: string;
  summary: string;
  categories: string[];
}

export interface GeneralDataInspection {
  detectedFormat: Exclude<GeneralDataFormat, 'auto'>;
  supportsBatch: boolean;
  isFirestoreBackupArchive?: boolean;
  backupCollectionCount?: number;
  tabular?: ParsedTabularDataset;
  suggestedTitleColumn?: string;
  suggestedContentColumn?: string;
  suggestedCategoryColumn?: string;
  suggestedSummaryColumn?: string;
  totalItems: number;
  previewNote: string;
}

export interface GeneralDataConversionOptions {
  format: GeneralDataFormat;
  mode: GeneralImportMode;
  baseTitle: string;
  namespace: PageNamespace;
  categories: string[];
  summary: string;
  sourceLabel?: string;
  titleColumn?: string;
  contentColumn?: string;
  categoryColumn?: string;
  summaryColumn?: string;
  includeJsonAppendix?: boolean;
}

export interface BatchImportResultItem {
  title: string;
  slug: string;
  status: 'imported' | 'updated' | 'skipped' | 'error';
  message?: string;
}

function sanitizeTemplateValue(raw: string): string {
  return String(raw ?? '')
    .replace(/\|/g, '—')
    .replace(/\{\{/g, '(')
    .replace(/\}\}/g, ')')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function sanitizeWikiCell(raw: unknown): string {
  if (raw === null || raw === undefined) return '—';
  const str = typeof raw === 'object' ? JSON.stringify(raw) : String(raw);
  return str
    .replace(/\|/g, '&#124;')
    .replace(/\r?\n/g, ' ')
    .trim()
    .slice(0, 800);
}

function sanitizeWikiTitle(rawTitle: string): string {
  return String(rawTitle || '')
    .replace(/[#<>[\]|{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
}

function sanitizeCategoryName(rawCat: string): string {
  return String(rawCat || '')
    .replace(/[#<>[\]|{}]/g, '')
    .replace(/^Categoria:/i, '')
    .replace(/^Category:/i, '')
    .trim()
    .slice(0, 60);
}

function getTodayPtBr(): string {
  return new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function detectDelimiter(sampleText: string): string {
  const firstLines = sampleText.split(/\r?\n/).filter(l => l.trim().length > 0).slice(0, 5);
  const candidates = [',', ';', '\t'];
  let bestDelim = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = firstLines.map(line => {
      let inQuotes = false;
      let count = 0;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') inQuotes = !inQuotes;
        else if (ch === delim && !inQuotes) count++;
      }
      return count;
    });
    const minCount = Math.min(...counts);
    const totalCount = counts.reduce((a, b) => a + b, 0);
    const score = minCount > 0 ? totalCount * 10 + minCount : totalCount;
    if (score > bestScore && totalCount > 0) {
      bestScore = score;
      bestDelim = delim;
    }
  }
  return bestDelim;
}

export function parseCsvOrTsv(rawText: string, explicitDelimiter?: string): ParsedTabularDataset {
  const text = rawText.replace(/^\uFEFF/, '').trim();
  if (!text) {
    return { headers: [], rows: [], delimiter: ',' };
  }

  const delimiter = explicitDelimiter || detectDelimiter(text);
  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        if (row.some(c => c !== '')) matrix.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        if (row.some(c => c !== '')) matrix.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  row.push(cell.trim());
  if (row.some(c => c !== '')) {
    matrix.push(row);
  }

  if (matrix.length === 0) {
    return { headers: [], rows: [], delimiter };
  }

  const rawHeaders = matrix[0].map((h, idx) => h.trim() || `Coluna_${idx + 1}`);
  // Ensure unique header names
  const seenHeaders = new Map<string, number>();
  const headers = rawHeaders.map(h => {
    const count = seenHeaders.get(h) || 0;
    seenHeaders.set(h, count + 1);
    return count === 0 ? h : `${h}_${count + 1}`;
  });

  const rows: Array<Record<string, string>> = [];
  for (let r = 1; r < matrix.length; r++) {
    const line = matrix[r];
    if (!line.some(v => v !== '')) continue;
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = line[idx] ?? '';
    });
    rows.push(obj);
  }

  return { headers, rows, delimiter };
}

function guessColumn(headers: string[], candidates: string[]): string | undefined {
  const lowerMap = headers.map(h => ({ raw: h, lower: h.toLowerCase() }));
  for (const candidate of candidates) {
    const exact = lowerMap.find(h => h.lower === candidate);
    if (exact) return exact.raw;
  }
  for (const candidate of candidates) {
    const partial = lowerMap.find(h => h.lower.includes(candidate));
    if (partial) return partial.raw;
  }
  return undefined;
}

function jsonRecordsToTabular(records: Array<Record<string, unknown>>): ParsedTabularDataset {
  const headerSet = new Set<string>();
  records.slice(0, 500).forEach(rec => {
    Object.keys(rec).forEach(k => headerSet.add(k));
  });
  const headers = Array.from(headerSet);
  const rows = records.map(rec => {
    const row: Record<string, string> = {};
    headers.forEach(h => {
      const val = rec[h];
      if (val === null || val === undefined) {
        row[h] = '';
      } else if (typeof val === 'object') {
        row[h] = JSON.stringify(val);
      } else {
        row[h] = String(val);
      }
    });
    return row;
  });
  return { headers, rows };
}

function isWikiPageBatchArray(items: unknown[]): boolean {
  if (items.length === 0) return false;
  const sample = items[0];
  if (!sample || typeof sample !== 'object' || Array.isArray(sample)) return false;
  const obj = sample as Record<string, unknown>;
  const hasTitle = typeof obj.title === 'string' || typeof obj.titulo === 'string' || typeof obj.name === 'string';
  const hasBody =
    typeof obj.content === 'string' ||
    typeof obj.wikitext === 'string' ||
    typeof obj.conteudo === 'string' ||
    typeof obj.text === 'string' ||
    typeof obj.body === 'string';
  return hasTitle && hasBody;
}

export function detectGeneralDataFormat(
  rawText: string,
  fileName?: string
): Exclude<GeneralDataFormat, 'auto'> {
  const ext = (fileName || '').split('.').pop()?.toLowerCase();
  if (ext === 'json') return 'json';
  if (ext === 'csv' || ext === 'tsv') return 'csv';
  if (ext === 'xml') return 'mediawiki_xml';
  if (ext === 'md' || ext === 'markdown') return 'markdown';
  if (ext === 'txt') return 'text';

  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) return 'text';

  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // Fall through
    }
  }

  if (trimmed.startsWith('<') && (trimmed.includes('<mediawiki') || trimmed.includes('<page>'))) {
    return 'mediawiki_xml';
  }

  const lines = trimmed.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length >= 2) {
    const delim = detectDelimiter(trimmed);
    const firstCols = lines[0].split(delim).length;
    const secondCols = lines[1].split(delim).length;
    if (firstCols >= 2 && secondCols >= 2 && Math.abs(firstCols - secondCols) <= 1) {
      return 'csv';
    }
  }

  if (/^#{1,4}\s+.+/m.test(trimmed) || /```[\s\S]*?```/.test(trimmed) || /\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(trimmed)) {
    return 'markdown';
  }

  return 'text';
}

function mapMediaWikiNsNumber(nsRaw: string | null | undefined): PageNamespace {
  switch ((nsRaw || '').trim()) {
    case '1':
      return 'Talk';
    case '2':
      return 'User';
    case '4':
      return 'Wiki';
    case '10':
      return 'Template';
    case '12':
      return 'Help';
    case '14':
      return 'Category';
    case '-1':
      return 'Special';
    default:
      return 'Main';
  }
}

export function parseMediaWikiXml(xmlText: string): Array<{
  title: string;
  namespace: PageNamespace;
  wikitext: string;
  summary: string;
}> {
  if (typeof DOMParser === 'undefined') {
    throw new Error('O leitor XML do navegador não está disponível neste ambiente.');
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('XML inválido ou malformado. Verifique a estrutura do arquivo MediaWiki XML.');
  }

  const pageNodes = Array.from(doc.getElementsByTagName('page'));
  if (pageNodes.length === 0) {
    throw new Error('Nenhuma tag <page> encontrada no XML fornecido.');
  }

  const pages: Array<{
    title: string;
    namespace: PageNamespace;
    wikitext: string;
    summary: string;
  }> = [];

  for (const node of pageNodes) {
    const titleEl = node.getElementsByTagName('title')[0];
    const nsEl = node.getElementsByTagName('ns')[0];
    const textEl = node.getElementsByTagName('text')[0];
    const commentEl = node.getElementsByTagName('comment')[0];

    const title = sanitizeWikiTitle(titleEl?.textContent || '');
    const wikitext = (textEl?.textContent || '').trim();
    if (!title || !wikitext) continue;

    pages.push({
      title,
      namespace: mapMediaWikiNsNumber(nsEl?.textContent),
      wikitext: wikitext.slice(0, 490000),
      summary: (commentEl?.textContent || `Importação MediaWiki XML de "${title}"`).trim().slice(0, 480),
    });
  }

  if (pages.length === 0) {
    throw new Error('As páginas encontradas no XML não possuem título ou conteúdo de revisão válido.');
  }

  return pages;
}

export function inspectGeneralData(
  rawText: string,
  requestedFormat: GeneralDataFormat = 'auto',
  fileName?: string
): GeneralDataInspection {
  const detectedFormat =
    requestedFormat === 'auto' ? detectGeneralDataFormat(rawText, fileName) : requestedFormat;

  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return {
      detectedFormat,
      supportsBatch: false,
      totalItems: 0,
      previewNote: 'Cole dados ou envie um arquivo para analisar a estrutura.',
    };
  }

  if (detectedFormat === 'csv') {
    const tabular = parseCsvOrTsv(trimmed);
    const suggestedTitleColumn =
      guessColumn(tabular.headers, ['title', 'título', 'titulo', 'nome', 'name', 'artigo', 'id']) ||
      tabular.headers[0];
    const suggestedContentColumn = guessColumn(tabular.headers, [
      'content',
      'conteúdo',
      'conteudo',
      'texto',
      'text',
      'descrição',
      'descricao',
      'description',
      'resumo',
      'body',
    ]);
    const suggestedCategoryColumn = guessColumn(tabular.headers, ['category', 'categoria', 'categorias', 'tipo', 'grupo']);
    const suggestedSummaryColumn = guessColumn(tabular.headers, ['summary', 'sumário', 'sumario', 'observação', 'nota']);

    return {
      detectedFormat: 'csv',
      supportsBatch: tabular.rows.length > 0,
      tabular,
      suggestedTitleColumn,
      suggestedContentColumn,
      suggestedCategoryColumn,
      suggestedSummaryColumn,
      totalItems: tabular.rows.length,
      previewNote: `Tabela detectada com ${tabular.headers.length} coluna(s) e ${tabular.rows.length} registro(s) (separador "${
        tabular.delimiter === '\t' ? 'TAB' : tabular.delimiter
      }").`,
    };
  }

  if (detectedFormat === 'json') {
    const parsed = JSON.parse(trimmed);

    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      typeof parsed.format === 'string' &&
      parsed.format.startsWith('WikiWazzimaGiygg-Firestore-Backup')
    ) {
      const colCount = parsed.collections ? Object.keys(parsed.collections).length : 0;
      const wikiPagesRaw = parsed.collections?.wiki_pages;
      const wikiPageCount = Array.isArray(wikiPagesRaw) ? wikiPagesRaw.length : 0;
      return {
        detectedFormat: 'json',
        supportsBatch: wikiPageCount > 0,
        isFirestoreBackupArchive: true,
        backupCollectionCount: colCount,
        tabular: wikiPageCount > 0 ? jsonRecordsToTabular(wikiPagesRaw) : undefined,
        suggestedTitleColumn: 'title',
        suggestedContentColumn: 'content',
        suggestedSummaryColumn: 'summary',
        totalItems: wikiPageCount || colCount,
        previewNote: `Arquivo de backup completo do Firestore detectado (${colCount} coleções, ${wikiPageCount} páginas Wiki). Para restauração completa de coleções administrativas, use Especial:Banco_de_Dados; ou importe apenas os artigos em lote abaixo.`,
      };
    }

    if (Array.isArray(parsed)) {
      const objItems = parsed.filter(item => item && typeof item === 'object' && !Array.isArray(item)) as Array<
        Record<string, unknown>
      >;
      if (objItems.length > 0) {
        const tabular = jsonRecordsToTabular(objItems);
        const isPageBatch = isWikiPageBatchArray(objItems);
        return {
          detectedFormat: 'json',
          supportsBatch: true,
          tabular,
          suggestedTitleColumn:
            guessColumn(tabular.headers, ['title', 'título', 'titulo', 'nome', 'name', 'id']) ||
            tabular.headers[0],
          suggestedContentColumn: guessColumn(tabular.headers, [
            'content',
            'wikitext',
            'conteudo',
            'conteúdo',
            'text',
            'texto',
            'description',
            'descrição',
            'descricao',
            'body',
          ]),
          suggestedCategoryColumn: guessColumn(tabular.headers, ['categories', 'category', 'categoria', 'grupo', 'tag']),
          suggestedSummaryColumn: guessColumn(tabular.headers, ['summary', 'sumário', 'sumario']),
          totalItems: objItems.length,
          previewNote: isPageBatch
            ? `Lote JSON de ${objItems.length} páginas Wiki estruturadas detectado (pronto para importação única ou em lote).`
            : `Array JSON com ${objItems.length} objeto(s) e ${tabular.headers.length} campo(s) detectado.`,
        };
      }
      return {
        detectedFormat: 'json',
        supportsBatch: false,
        totalItems: parsed.length,
        previewNote: `Lista JSON simples com ${parsed.length} item(ns). Será convertida em artigo estruturado.`,
      };
    }

    if (parsed && typeof parsed === 'object') {
      const keys = Object.keys(parsed as Record<string, unknown>);
      return {
        detectedFormat: 'json',
        supportsBatch: false,
        totalItems: keys.length,
        previewNote: `Objeto JSON estruturado com ${keys.length} propriedade(s) de nível superior.`,
      };
    }

    return {
      detectedFormat: 'json',
      supportsBatch: false,
      totalItems: 1,
      previewNote: 'Valor JSON válido detectado.',
    };
  }

  if (detectedFormat === 'mediawiki_xml') {
    const xmlPages = parseMediaWikiXml(trimmed);
    return {
      detectedFormat: 'mediawiki_xml',
      supportsBatch: xmlPages.length > 1,
      totalItems: xmlPages.length,
      previewNote: `Exportação MediaWiki XML detectada com ${xmlPages.length} página(s) prontas para importação.`,
    };
  }

  if (detectedFormat === 'markdown') {
    const lines = trimmed.split(/\r?\n/).length;
    return {
      detectedFormat: 'markdown',
      supportsBatch: false,
      totalItems: lines,
      previewNote: `Documento Markdown com ${lines} linha(s). Títulos, links, tabelas e blocos de código serão convertidos em Wikitexto.`,
    };
  }

  const paragraphs = trimmed.split(/\r?\n\s*\r?\n/).filter(p => p.trim()).length;
  return {
    detectedFormat: 'text',
    supportsBatch: false,
    totalItems: paragraphs,
    previewNote: `Texto estruturado com ${paragraphs} parágrafo(s)/bloco(s) para conversão em artigo Wiki.`,
  };
}

function buildCategoriesBlock(categories: string[]): string {
  const unique = Array.from(
    new Set(
      categories
        .map(sanitizeCategoryName)
        .filter(Boolean)
    )
  );
  if (unique.length === 0) unique.push('Dados Importados');
  return unique.map(c => `[[Categoria:${c}]]`).join('\n');
}

function buildWikitable(headers: string[], rows: Array<Record<string, string>>, maxRows = 300): string {
  const limitedRows = rows.slice(0, maxRows);
  const headerLine = `! ${headers.map(h => sanitizeWikiCell(h)).join(' !! ')}`;
  const bodyLines = limitedRows.map(row => {
    const cells = headers.map(h => sanitizeWikiCell(row[h]));
    return `|-\n| ${cells.join(' || ')}`;
  });

  const truncatedNotice =
    rows.length > maxRows
      ? `\n\n''Nota: A tabela exibe os primeiros ${maxRows} de ${rows.length} registros importados.''`
      : '';

  return `{| class="wikitable sortable" style="width:100%;"\n${headerLine}\n${bodyLines.join('\n')}\n|}${truncatedNotice}`;
}

function convertMarkdownToWikitextBody(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inCodeBlock = false;
  let codeLang = 'text';
  let codeLines: string[] = [];
  let i = 0;

  const convertInline = (line: string): string => {
    return line
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '[$2 $1]')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '[$2 $1]')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '[[$2|$1]]')
      .replace(/\*\*([^*]+)\*\*/g, "'''$1'''")
      .replace(/__([^_]+)__/g, "'''$1'''")
      .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1''$2''")
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  };

  while (i < lines.length) {
    const line = lines[i];

    const fenceMatch = line.match(/^```([a-zA-Z0-9_+-]*)\s*$/);
    if (fenceMatch) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLang = fenceMatch[1] || 'text';
        codeLines = [];
      } else {
        out.push(`<syntaxhighlight lang="${codeLang}">\n${codeLines.join('\n')}\n</syntaxhighlight>`);
        inCodeBlock = false;
        codeLines = [];
      }
      i++;
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      i++;
      continue;
    }

    // Markdown table block
    if (line.trim().startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|/.test(lines[i + 1].trim())) {
      const splitMdCells = (raw: string) =>
        raw
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map(c => convertInline(c.trim()));

      const mdHeaders = splitMdCells(line);
      i += 2; // skip separator row
      const mdRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        mdRows.push(splitMdCells(lines[i]));
        i++;
      }

      const tableLines = [
        '{| class="wikitable" style="width:100%;"',
        `! ${mdHeaders.join(' !! ')}`,
        ...mdRows.map(r => `|-\n| ${r.join(' || ')}`),
        '|}',
      ];
      out.push(tableLines.join('\n'));
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      const level = Math.min(6, Math.max(2, headingMatch[1].length + 1));
      const eq = '='.repeat(level);
      out.push(`${eq} ${convertInline(headingMatch[2])} ${eq}`);
      i++;
      continue;
    }

    if (/^---+$/.test(line.trim()) || /^\*\*\*+$/.test(line.trim())) {
      out.push('----');
      i++;
      continue;
    }

    if (line.trim().startsWith('> ')) {
      out.push(`{{Citação|${sanitizeTemplateValue(line.trim().slice(2))}}}`);
      i++;
      continue;
    }

    const ulMatch = line.match(/^(\s*)[-*+]\s+(.+)$/);
    if (ulMatch) {
      const depth = Math.min(3, Math.floor(ulMatch[1].length / 2) + 1);
      out.push(`${'*'.repeat(depth)} ${convertInline(ulMatch[2])}`);
      i++;
      continue;
    }

    const olMatch = line.match(/^(\s*)\d+\.\s+(.+)$/);
    if (olMatch) {
      const depth = Math.min(3, Math.floor(olMatch[1].length / 2) + 1);
      out.push(`${'#'.repeat(depth)} ${convertInline(olMatch[2])}`);
      i++;
      continue;
    }

    out.push(convertInline(line));
    i++;
  }

  if (inCodeBlock && codeLines.length > 0) {
    out.push(`<syntaxhighlight lang="${codeLang}">\n${codeLines.join('\n')}\n</syntaxhighlight>`);
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function convertPlainTextToWikitextBody(rawText: string): string {
  const blocks = rawText.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const out: string[] = [];

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const lines = trimmed.split('\n').map(l => l.trim()).filter(Boolean);

    if (lines.length === 1 && lines[0].length <= 80 && /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ0-9][^.!?]+:$/.test(lines[0])) {
      out.push(`== ${lines[0].slice(0, -1)} ==`);
      continue;
    }

    // Key-value list block -> neat wikitable
    if (lines.length >= 3 && lines.every(l => /^[^:]{2,40}:\s+.+$/.test(l))) {
      const kvRows = lines.map(l => {
        const idx = l.indexOf(':');
        return `|-\n| '''${sanitizeWikiCell(l.slice(0, idx))}''' || ${sanitizeWikiCell(l.slice(idx + 1))}`;
      });
      out.push(`{| class="wikitable" style="width:100%;"\n! Campo !! Valor\n${kvRows.join('\n')}\n|}`);
      continue;
    }

    const formattedLines = lines.map(l => {
      if (l.startsWith('- ') || l.startsWith('• ')) {
        return `* ${l.slice(2).trim()}`;
      }
      return l;
    });
    out.push(formattedLines.join('\n'));
  }

  return out.join('\n\n').trim();
}

function buildRowArticleWikitext(params: {
  title: string;
  row: Record<string, string>;
  headers: string[];
  contentColumn?: string;
  sourceLabel: string;
  categories: string[];
  accessDate: string;
}): string {
  const { title, row, headers, contentColumn, sourceLabel, categories, accessDate } = params;

  const metaHeaders = headers.filter(h => h !== contentColumn);
  const infoboxFields = metaHeaders.slice(0, 12).map(h => {
    const val = sanitizeTemplateValue(row[h] || '—');
    const cleanKey = sanitizeTemplateValue(h).replace(/=/g, '');
    return `| ${cleanKey} = ${val.slice(0, 220)}`;
  });

  const infobox = [
    '{{Infobox Dados Importados',
    `| título = ${sanitizeTemplateValue(title)}`,
    `| origem = ${sanitizeTemplateValue(sourceLabel)}`,
    ...infoboxFields,
    `| importado_em = ${accessDate}`,
    '}}',
  ].join('\n');

  const mainText = contentColumn && row[contentColumn]?.trim()
    ? row[contentColumn].trim()
    : `'''${title}''' é um registro estruturado importado a partir de '''${sourceLabel}''' em ${accessDate}.`;

  const tableRows = headers.map(
    h => `|-\n| '''${sanitizeWikiCell(h)}''' || ${sanitizeWikiCell(row[h])}`
  );

  const table = `== Dados Estruturados do Registro ==
{| class="wikitable" style="width:100%;"
! Campo !! Valor
${tableRows.join('\n')}
|}`;

  return [infobox, '', mainText, '', table, '', buildCategoriesBlock(categories)]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .slice(0, 490000);
}

export function convertGeneralDataToDrafts(
  rawText: string,
  options: GeneralDataConversionOptions
): GeneralDataDraftPage[] {
  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    throw new Error('Informe ou envie algum conteúdo antes de gerar os artigos Wiki.');
  }

  const inspection = inspectGeneralData(trimmed, options.format, options.sourceLabel);
  const format = inspection.detectedFormat;
  const accessDate = getTodayPtBr();
  const sourceLabel = options.sourceLabel || 'Importação de Dados Gerais';
  const baseTitle = sanitizeWikiTitle(options.baseTitle || 'Conjunto de Dados Importados');
  const baseCategories = options.categories.length > 0 ? options.categories : ['Dados Importados'];

  // 1. MediaWiki XML
  if (format === 'mediawiki_xml') {
    const xmlPages = parseMediaWikiXml(trimmed);
    if (options.mode === 'single_article' && xmlPages.length === 1) {
      const p = xmlPages[0];
      const title = sanitizeWikiTitle(options.baseTitle || p.title);
      return [
        {
          title,
          slug: slugify(title).slice(0, 195),
          namespace: options.namespace || p.namespace,
          wikitext: p.wikitext,
          summary: (options.summary || p.summary).slice(0, 480),
          categories: baseCategories,
        },
      ];
    }

    return xmlPages.map(p => ({
      title: p.title,
      slug: slugify(p.title).slice(0, 195),
      namespace: p.namespace || options.namespace || 'Main',
      wikitext: p.wikitext,
      summary: (p.summary || options.summary || 'Importado via MediaWiki XML').slice(0, 480),
      categories: baseCategories,
    }));
  }

  // 2. CSV / TSV
  if (format === 'csv') {
    const tabular = inspection.tabular || parseCsvOrTsv(trimmed);
    if (tabular.headers.length === 0 || tabular.rows.length === 0) {
      throw new Error('A planilha CSV/TSV não possui cabeçalhos ou linhas de dados válidas.');
    }

    if (options.mode === 'batch_pages') {
      const titleCol = options.titleColumn || inspection.suggestedTitleColumn || tabular.headers[0];
      const contentCol = options.contentColumn || inspection.suggestedContentColumn;
      const catCol = options.categoryColumn || inspection.suggestedCategoryColumn;
      const sumCol = options.summaryColumn || inspection.suggestedSummaryColumn;

      return tabular.rows.map((row, idx) => {
        const rawTitle = row[titleCol] || `${baseTitle} — Registro ${idx + 1}`;
        const title = sanitizeWikiTitle(rawTitle) || `Registro ${idx + 1}`;
        const rowCats = [...baseCategories];
        if (catCol && row[catCol]) {
          row[catCol]
            .split(/[,;|]/)
            .map(sanitizeCategoryName)
            .filter(Boolean)
            .forEach(c => rowCats.push(c));
        }

        const wikitext = buildRowArticleWikitext({
          title,
          row,
          headers: tabular.headers,
          contentColumn: contentCol,
          sourceLabel,
          categories: rowCats,
          accessDate,
        });

        const rowSummary =
          (sumCol && row[sumCol]) ||
          options.summary ||
          `Importação em lote de "${title}" a partir de ${sourceLabel}`;

        return {
          title,
          slug: slugify(title).slice(0, 195),
          namespace: options.namespace || 'Main',
          wikitext,
          summary: rowSummary.slice(0, 480),
          categories: Array.from(new Set(rowCats)),
        };
      });
    }

    // Single article with summary Infobox + sortable wikitable
    const infobox = [
      '{{Infobox Conjunto de Dados',
      `| título = ${sanitizeTemplateValue(baseTitle)}`,
      `| formato = Planilha Tabular (${tabular.delimiter === '\t' ? 'TSV' : 'CSV'})`,
      `| colunas = ${tabular.headers.length}`,
      `| registros = ${tabular.rows.length}`,
      `| origem = ${sanitizeTemplateValue(sourceLabel)}`,
      `| importado_em = ${accessDate}`,
      '}}',
    ].join('\n');

    const intro = `'''${baseTitle}''' reúne '''${tabular.rows.length}''' registro(s) estruturado(s) em '''${tabular.headers.length}''' coluna(s), importados para o '''WikiWazzimaGiygg''' em ${accessDate} a partir de ''${sourceLabel}''.`;

    const colBullets = tabular.headers.map(h => `* '''${sanitizeWikiCell(h)}'''`).join('\n');
    const tableWiki = buildWikitable(tabular.headers, tabular.rows);

    const wikitext = [
      infobox,
      '',
      intro,
      '',
      '== Campos e Colunas ==',
      colBullets,
      '',
      '== Tabela de Dados ==',
      tableWiki,
      '',
      buildCategoriesBlock(baseCategories),
    ]
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .slice(0, 490000);

    return [
      {
        title: baseTitle,
        slug: slugify(baseTitle).slice(0, 195),
        namespace: options.namespace || 'Main',
        wikitext,
        summary: (options.summary || `Importação tabular CSV/TSV (${tabular.rows.length} linhas)`).slice(0, 480),
        categories: baseCategories,
      },
    ];
  }

  // 3. JSON
  if (format === 'json') {
    const parsed = JSON.parse(trimmed);

    // Handle Firestore Backup archive if someone imports wiki_pages from it
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      typeof parsed.format === 'string' &&
      parsed.format.startsWith('WikiWazzimaGiygg-Firestore-Backup') &&
      Array.isArray(parsed.collections?.wiki_pages)
    ) {
      const pagesArr = parsed.collections.wiki_pages as Array<Record<string, unknown>>;
      if (options.mode === 'batch_pages') {
        return pagesArr
          .filter(p => typeof p.title === 'string' && typeof p.content === 'string')
          .map(p => {
            const t = sanitizeWikiTitle(String(p.title));
            const ns = (['Main', 'Help', 'Special', 'Template', 'Category', 'User', 'Wiki', 'Talk'].includes(
              String(p.namespace)
            )
              ? p.namespace
              : 'Main') as PageNamespace;
            return {
              title: t,
              slug: slugify(String(p.slug || t)).slice(0, 195),
              namespace: ns,
              wikitext: String(p.content).slice(0, 490000),
              summary: String(p.summary || options.summary || 'Importado via JSON').slice(0, 480),
              categories: Array.isArray(p.categories)
                ? p.categories.map(String)
                : baseCategories,
            };
          });
      }
    }

    if (Array.isArray(parsed)) {
      const objItems = parsed.filter(
        item => item && typeof item === 'object' && !Array.isArray(item)
      ) as Array<Record<string, unknown>>;

      if (objItems.length > 0) {
        const isPageBatch = isWikiPageBatchArray(objItems);
        const tabular = jsonRecordsToTabular(objItems);

        if (options.mode === 'batch_pages') {
          if (isPageBatch) {
            return objItems.map((obj, idx) => {
              const t = sanitizeWikiTitle(
                String(obj.title || obj.titulo || obj.name || `${baseTitle} ${idx + 1}`)
              );
              const rawContent = String(
                obj.content || obj.wikitext || obj.conteudo || obj.text || obj.body || ''
              );
              const cats = Array.isArray(obj.categories)
                ? [...baseCategories, ...obj.categories.map(String)]
                : typeof obj.category === 'string'
                ? [...baseCategories, obj.category]
                : baseCategories;
              const nsRaw = String(obj.namespace || options.namespace || 'Main');
              const ns = (['Main', 'Help', 'Special', 'Template', 'Category', 'User', 'Wiki', 'Talk'].includes(nsRaw)
                ? nsRaw
                : 'Main') as PageNamespace;

              return {
                title: t,
                slug: slugify(t).slice(0, 195),
                namespace: ns,
                wikitext: rawContent.slice(0, 490000),
                summary: String(obj.summary || options.summary || `Importação JSON de "${t}"`).slice(0, 480),
                categories: Array.from(new Set(cats.map(sanitizeCategoryName).filter(Boolean))),
              };
            });
          }

          const titleCol = options.titleColumn || inspection.suggestedTitleColumn || tabular.headers[0];
          const contentCol = options.contentColumn || inspection.suggestedContentColumn;
          const catCol = options.categoryColumn || inspection.suggestedCategoryColumn;
          const sumCol = options.summaryColumn || inspection.suggestedSummaryColumn;

          return tabular.rows.map((row, idx) => {
            const title = sanitizeWikiTitle(row[titleCol] || `${baseTitle} — Item ${idx + 1}`);
            const rowCats = [...baseCategories];
            if (catCol && row[catCol]) {
              row[catCol]
                .split(/[,;|]/)
                .map(sanitizeCategoryName)
                .filter(Boolean)
                .forEach(c => rowCats.push(c));
            }
            return {
              title,
              slug: slugify(title).slice(0, 195),
              namespace: options.namespace || 'Main',
              wikitext: buildRowArticleWikitext({
                title,
                row,
                headers: tabular.headers,
                contentColumn: contentCol,
                sourceLabel,
                categories: rowCats,
                accessDate,
              }),
              summary: ((sumCol && row[sumCol]) || options.summary || `Importação JSON de "${title}"`).slice(0, 480),
              categories: Array.from(new Set(rowCats)),
            };
          });
        }

        // Single article summarizing JSON array
        const infobox = [
          '{{Infobox Conjunto de Dados',
          `| título = ${sanitizeTemplateValue(baseTitle)}`,
          '| formato = JSON Estruturado (Lista de Registros)',
          `| registros = ${objItems.length}`,
          `| campos = ${tabular.headers.length}`,
          `| origem = ${sanitizeTemplateValue(sourceLabel)}`,
          `| importado_em = ${accessDate}`,
          '}}',
        ].join('\n');

        const intro = `'''${baseTitle}''' documenta '''${objItems.length}''' registro(s) importado(s) em formato JSON para o '''WikiWazzimaGiygg''' em ${accessDate}.`;
        const tableWiki = buildWikitable(tabular.headers, tabular.rows);
        const jsonAppendix =
          options.includeJsonAppendix !== false
            ? `\n\n== Estrutura JSON Original ==\n<syntaxhighlight lang="json">\n${JSON.stringify(
                parsed.slice(0, 40),
                null,
                2
              ).slice(0, 60000)}\n</syntaxhighlight>`
            : '';

        const wikitext = [
          infobox,
          '',
          intro,
          '',
          '== Tabela de Registros ==',
          tableWiki,
          jsonAppendix,
          '',
          buildCategoriesBlock(baseCategories),
        ]
          .join('\n')
          .replace(/\n{3,}/g, '\n\n')
          .slice(0, 490000);

        return [
          {
            title: baseTitle,
            slug: slugify(baseTitle).slice(0, 195),
            namespace: options.namespace || 'Main',
            wikitext,
            summary: (options.summary || `Importação JSON (${objItems.length} itens)`).slice(0, 480),
            categories: baseCategories,
          },
        ];
      }
    }

    // Single JSON object or primitive array
    const obj =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : { itens: parsed };
    const entries = Object.entries(obj);

    const infoboxFields = entries
      .filter(([, v]) => typeof v !== 'object' || v === null)
      .slice(0, 10)
      .map(([k, v]) => `| ${sanitizeTemplateValue(k)} = ${sanitizeTemplateValue(String(v ?? '—')).slice(0, 180)}`);

    const infobox = [
      '{{Infobox Dados Gerais',
      `| título = ${sanitizeTemplateValue(baseTitle)}`,
      '| formato = Objeto JSON',
      `| propriedades = ${entries.length}`,
      ...infoboxFields,
      `| importado_em = ${accessDate}`,
      '}}',
    ].join('\n');

    const kvRows = entries
      .map(([k, v]) => `|-\n| '''${sanitizeWikiCell(k)}''' || ${sanitizeWikiCell(v)}`)
      .join('\n');

    const wikitext = [
      infobox,
      '',
      `'''${baseTitle}''' representa um conjunto de propriedades estruturadas importadas via JSON em ${accessDate}.`,
      '',
      '== Propriedades e Valores ==',
      `{| class="wikitable" style="width:100%;"\n! Chave !! Valor\n${kvRows}\n|}`,
      ...(options.includeJsonAppendix !== false
        ? [
            '',
            '== Fonte JSON ==',
            `<syntaxhighlight lang="json">\n${JSON.stringify(parsed, null, 2).slice(0, 80000)}\n</syntaxhighlight>`,
          ]
        : []),
      '',
      buildCategoriesBlock(baseCategories),
    ]
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .slice(0, 490000);

    return [
      {
        title: baseTitle,
        slug: slugify(baseTitle).slice(0, 195),
        namespace: options.namespace || 'Main',
        wikitext,
        summary: (options.summary || `Importação de objeto JSON "${baseTitle}"`).slice(0, 480),
        categories: baseCategories,
      },
    ];
  }

  // 4. Markdown / Plain Text
  const convertedBody =
    format === 'markdown'
      ? convertMarkdownToWikitextBody(trimmed)
      : convertPlainTextToWikitextBody(trimmed);

  const infobox = [
    '{{Infobox Documento Importado',
    `| título = ${sanitizeTemplateValue(baseTitle)}`,
    `| formato_original = ${format === 'markdown' ? 'Markdown (.md)' : 'Texto Estruturado (.txt)'}`,
    `| origem = ${sanitizeTemplateValue(sourceLabel)}`,
    `| importado_em = ${accessDate}`,
    '}}',
  ].join('\n');

  const wikitext = [infobox, '', convertedBody, '', buildCategoriesBlock(baseCategories)]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .slice(0, 490000);

  return [
    {
      title: baseTitle,
      slug: slugify(baseTitle).slice(0, 195),
      namespace: options.namespace || 'Main',
      wikitext,
      summary: (
        options.summary ||
        `Importação de documento ${format === 'markdown' ? 'Markdown' : 'texto'} para "${baseTitle}"`
      ).slice(0, 480),
      categories: baseCategories,
    },
  ];
}

export async function importGeneralDataPagesBatch(params: {
  drafts: GeneralDataDraftPage[];
  user: WikiUser;
  overwriteIfExists: boolean;
  formatLabel: string;
  sourceLabel?: string;
  onProgress?: (done: number, total: number, currentTitle: string) => void;
}): Promise<BatchImportResultItem[]> {
  if (!canUserRunWikiImport(params.user)) {
    throw new Error(
      'Acesso negado: somente Administradores (Sysops) e Burocratas autenticados podem importar dados para o banco de dados.'
    );
  }

  if (params.drafts.length === 0) {
    throw new Error('Nenhuma página gerada para importação.');
  }

  const results: BatchImportResultItem[] = [];
  let importedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < params.drafts.length; i++) {
    const draft = params.drafts[i];
    const cleanTitle = sanitizeWikiTitle(draft.title);
    const slug = slugify(draft.slug || cleanTitle).slice(0, 195);

    params.onProgress?.(i, params.drafts.length, cleanTitle || slug);

    if (!cleanTitle || !slug) {
      results.push({
        title: draft.title || `Item ${i + 1}`,
        slug: slug || 'invalido',
        status: 'error',
        message: 'Título ou identificador inválido.',
      });
      continue;
    }

    try {
      const existing = await getPage(slug);
      if (existing && !params.overwriteIfExists) {
        skippedCount++;
        results.push({
          title: cleanTitle,
          slug,
          status: 'skipped',
          message: 'Página já existente (não sobrescrita).',
        });
        continue;
      }

      const saved: WikiPage = await savePage({
        slug,
        title: cleanTitle,
        content: draft.wikitext.slice(0, 495000),
        summary: (draft.summary || `Importação de dados gerais (${params.formatLabel})`).slice(0, 480),
        author: params.user.username.slice(0, 95),
        authorId: params.user.uid,
        namespace: draft.namespace || 'Main',
        user: params.user,
      });

      if (existing) {
        updatedCount++;
      } else {
        importedCount++;
      }

      results.push({
        title: saved.title,
        slug: saved.slug,
        status: existing ? 'updated' : 'imported',
      });
    } catch (err: unknown) {
      results.push({
        title: cleanTitle,
        slug,
        status: 'error',
        message: err instanceof Error ? err.message : 'Erro ao gravar página no Firestore.',
      });
    }
  }

  params.onProgress?.(params.drafts.length, params.drafts.length, 'Concluído');

  if (importedCount > 0 || updatedCount > 0) {
    const firstSlug = results.find(r => r.status === 'imported' || r.status === 'updated')?.slug || 'batch';
    await recordAdminAuditLog({
      action: 'general_data_import',
      target: params.drafts.length === 1 ? `wiki_pages/${firstSlug}` : `wiki_pages (lote de ${params.drafts.length})`,
      details: `Importação de dados gerais (${params.formatLabel}${
        params.sourceLabel ? ` — ${params.sourceLabel}` : ''
      }): ${importedCount} criada(s), ${updatedCount} atualizada(s), ${skippedCount} ignorada(s).`,
      performedBy: params.user.username,
      performedByUid: params.user.uid,
    }).catch(() => {});
  }

  return results;
}
