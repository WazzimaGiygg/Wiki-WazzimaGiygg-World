import { TOCItem } from '../types/wiki';

export interface ParsedRedirect {
  target: string; // Raw display target e.g. "Página principal#Introdução"
  slug: string; // Normalized slug without anchor
  section?: string; // Optional section anchor
}

const REDIRECT_RE = /^\s*#(?:REDIRECIONAMENTO|REDIRECT)\s*\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|[^\]]*)?\]\]/i;

export function extractRedirectTarget(wikitext: string): ParsedRedirect | null {
  if (!wikitext) return null;
  const match = wikitext.match(REDIRECT_RE);
  if (!match) return null;
  const pagePart = match[1].trim();
  if (!pagePart) return null;
  const section = match[2]?.trim() || undefined;
  const slug = pagePart.replace(/\s+/g, '_');
  return {
    target: section ? `${pagePart}#${section}` : pagePart,
    slug,
    section,
  };
}

export function buildRedirectWikitext(target: string, section?: string, extraNote?: string): string {
  const cleanTarget = target.trim().replace(/^\[\[/, '').replace(/\]\]$/, '').split('#')[0].trim();
  const cleanSection = (section || '').trim().replace(/^#/, '');
  const fullTarget = cleanSection ? `${cleanTarget}#${cleanSection}` : cleanTarget;
  const base = `#REDIRECIONAMENTO [[${fullTarget}]]`;
  if (extraNote?.trim()) {
    return `${base}\n\n${extraNote.trim()}`;
  }
  return base;
}

export function stripRedirectDirective(wikitext: string): string {
  return wikitext.replace(
    /^\s*#(?:REDIRECIONAMENTO|REDIRECT)\s*\[\[[^\]]+\]\]\s*/i,
    ''
  );
}

/**
 * Extracts active [[Categoria:...]] tags ignoring code/nowiki/pre blocks.
 */
export function extractCategoriesFromWikitext(wikitext: string): string[] {
  if (!wikitext) return [];
  const stripped = wikitext
    .replace(/<nowiki>[\s\S]*?<\/nowiki>/gi, '')
    .replace(/<pre[^>]*>[\s\S]*?<\/pre>/gi, '')
    .replace(/<syntaxhighlight[^>]*>[\s\S]*?<\/syntaxhighlight>/gi, '')
    .replace(/<code[^>]*>[\s\S]*?<\/code>/gi, '')
    .replace(/`[^`\n]+`/g, '');

  const found: string[] = [];
  const seen = new Set<string>();
  const re = /\[\[\s*(?:Categoria|Category)\s*:\s*([^\]|]+?)(?:\s*\|[^\]]*)?\s*\]\]/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(stripped)) !== null) {
    const clean = m[1].replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean || clean.includes('{{')) continue;
    const key = clean.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      found.push(clean);
    }
  }
  return found;
}

function normalizeCatKey(name: string): string {
  return name
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function addCategoryToWikitext(wikitext: string, categoryName: string): string {
  const clean = categoryName.replace(/^(?:Categoria|Category):/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return wikitext;
  const existing = extractCategoriesFromWikitext(wikitext);
  if (existing.some(c => normalizeCatKey(c) === normalizeCatKey(clean))) {
    return wikitext;
  }
  const trimmed = wikitext.replace(/\s+$/, '');
  const hasTrailingCategory = /\[\[\s*(?:Categoria|Category)\s*:[^\]]+\]\]\s*$/i.test(trimmed);
  const sep = !trimmed ? '' : hasTrailingCategory ? '\n' : '\n\n';
  return `${trimmed}${sep}[[Categoria:${clean}]]`;
}

export function removeCategoryFromWikitext(wikitext: string, categoryName: string): string {
  const targetKey = normalizeCatKey(categoryName);
  return wikitext
    .replace(/\[\[\s*(?:Categoria|Category)\s*:\s*([^\]|]+?)(?:\s*\|[^\]]*)?\s*\]\]\s*\n?/gi, (full, rawName) => {
      if (normalizeCatKey(rawName) === targetKey) {
        return '';
      }
      return full;
    })
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd();
}

export interface ExtractedCitationItem {
  id: string;
  kind: 'ref' | 'note';
  name?: string;
  content: string;
  raw: string;
  index: number;
  isReuse: boolean;
}

export function extractCitationsAndNotes(wikitext: string): ExtractedCitationItem[] {
  if (!wikitext) return [];
  const items: ExtractedCitationItem[] = [];
  let refCount = 0;
  let noteCount = 0;

  // Match <ref ...>...</ref> or <ref ... />
  const refRe = /<ref((?:\s+[^/>]*?)?)(?:\/>|>([\s\S]*?)<\/ref>)/gi;
  let m: RegExpExecArray | null;
  while ((m = refRe.exec(wikitext)) !== null) {
    const attrs = m[1] || '';
    const inner = (m[2] || '').trim();
    const isSelfClosing = m[0].trim().endsWith('/>');
    const nameMatch = attrs.match(/\bname\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/i);
    const groupMatch = attrs.match(/\bgroup\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/i);
    const name = (nameMatch?.[1] ?? nameMatch?.[2] ?? nameMatch?.[3] ?? '').trim() || undefined;
    const group = (groupMatch?.[1] ?? groupMatch?.[2] ?? groupMatch?.[3] ?? '').trim().toLowerCase();
    const isNote = ['nota', 'notas', 'note', 'efn'].includes(group);

    if (isNote) {
      noteCount++;
      items.push({
        id: `note_${noteCount}`,
        kind: 'note',
        name,
        content: inner || (name ? `Reutilização da nota "${name}"` : ''),
        raw: m[0],
        index: noteCount,
        isReuse: isSelfClosing,
      });
    } else {
      refCount++;
      items.push({
        id: `ref_${refCount}`,
        kind: 'ref',
        name,
        content: inner || (name ? `Reutilização de "${name}"` : ''),
        raw: m[0],
        index: refCount,
        isReuse: isSelfClosing,
      });
    }
  }

  // Match {{Efn|...}} or {{Nota_de_rodapé|...}}
  const efnRe = /\{\{\s*(?:Efn|Nota_de_rodapé|Nota_de_rodape)\s*\|([\s\S]*?)\}\}/gi;
  while ((m = efnRe.exec(wikitext)) !== null) {
    noteCount++;
    items.push({
      id: `note_efn_${noteCount}`,
      kind: 'note',
      content: m[1].trim(),
      raw: m[0],
      index: noteCount,
      isReuse: false,
    });
  }

  return items;
}

export interface ImageSyntaxOptions {
  fileName: string;
  caption?: string;
  alt?: string;
  description?: string;
  align?: 'right' | 'left' | 'center' | 'none';
  width?: string;
  style?: 'thumb' | 'frame' | 'border' | 'none';
}

export function buildEnhancedImageSyntax(opts: ImageSyntaxOptions): string {
  const clean = opts.fileName
    .replace(/^(?:ficheiro|file|imagem|image):/i, '')
    .trim()
    .replace(/\s+/g, '_');
  if (!clean) return '';
  const parts = [`Ficheiro:${clean}`];
  const style = opts.style || 'thumb';
  if (style === 'thumb') parts.push('thumb');
  else if (style === 'frame') parts.push('quadro');
  else if (style === 'border') parts.push('border');

  if (opts.align && opts.align !== 'right') {
    parts.push(opts.align);
  }
  if (opts.width && opts.width.trim() && opts.width.trim() !== '300px' && style !== 'frame') {
    parts.push(opts.width.trim());
  }
  if (opts.alt?.trim()) {
    parts.push(`alt=${opts.alt.trim().replace(/[|\]]/g, '')}`);
  }
  if (opts.description?.trim()) {
    parts.push(`desc=${opts.description.trim().replace(/[|\]]/g, '')}`);
  }
  if (opts.caption?.trim()) {
    parts.push(opts.caption.trim().replace(/[|\]]/g, ''));
  }
  return `[[${parts.join('|')}]]\n`;
}

export interface OutlineHeadingItem extends TOCItem {
  lineNumber: number;
  hasWarning?: string;
}

export function extractOutlineFromWikitext(wikitext: string): OutlineHeadingItem[] {
  if (!wikitext) return [];
  const lines = wikitext.split('\n');
  const outline: OutlineHeadingItem[] = [];
  const counters = [0, 0, 0];
  const usedIds = new Map<string, number>();
  let inCode = false;
  let prevLevel = 1;

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (/^<(?:syntaxhighlight|pre)\b/i.test(trimmed)) inCode = true;
    if (/<\/(?:syntaxhighlight|pre)>/i.test(trimmed)) {
      inCode = false;
      return;
    }
    if (inCode) return;

    const match = trimmed.match(/^(={2,4})\s*(.*?)\s*\1$/);
    if (!match) return;
    const level = match[1].length;
    const text = match[2].trim();
    if (!text) return;

    if (level === 2) {
      counters[0]++;
      counters[1] = 0;
      counters[2] = 0;
    } else if (level === 3) {
      counters[1]++;
      counters[2] = 0;
    } else {
      counters[2]++;
    }

    const baseId = text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'secao';
    const seen = (usedIds.get(baseId) ?? 0) + 1;
    usedIds.set(baseId, seen);

    let hasWarning: string | undefined;
    if (level > prevLevel + 1) {
      hasWarning = `Salto de nível (H${prevLevel} → H${level})`;
    } else if (seen > 1) {
      hasWarning = 'Título de seção duplicado';
    }
    prevLevel = level;

    const number =
      level === 2
        ? `${counters[0]}`
        : level === 3
        ? `${counters[0]}.${counters[1]}`
        : `${counters[0]}.${counters[1]}.${counters[2]}`;

    outline.push({
      id: seen === 1 ? baseId : `${baseId}_${seen}`,
      level,
      text,
      number,
      lineNumber: idx + 1,
      hasWarning,
    });
  });

  return outline;
}
