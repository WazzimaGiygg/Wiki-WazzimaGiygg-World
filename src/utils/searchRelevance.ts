import type { WikiPage } from '../types/wiki';

export type SearchMatchReason =
  | 'exact'
  | 'prefix'
  | 'title_tokens'
  | 'title'
  | 'summary'
  | 'content';

export interface SearchRelevanceResult {
  score: number;
  reason: SearchMatchReason;
  label: string;
}

export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function scoreWikiSearchMatch(
  page: Pick<WikiPage, 'title' | 'slug' | 'summary' | 'content' | 'namespace'>,
  rawQuery: string
): SearchRelevanceResult {
  const normQuery = normalizeSearchText(rawQuery);
  const lowerQuery = rawQuery.trim().toLowerCase();
  if (!normQuery) {
    return { score: 0, reason: 'content', label: 'Recente' };
  }

  const normTitle = normalizeSearchText(page.title);
  const normSlug = normalizeSearchText(page.slug.replace(/_/g, ' '));
  const normSummary = normalizeSearchText(page.summary || '');
  const normContent = normalizeSearchText((page.content || '').slice(0, 1800));
  const tokens = normQuery.split(/\s+/).filter(t => t.length >= 2);

  if (page.title.toLowerCase() === lowerQuery || normTitle === normQuery || normSlug === normQuery) {
    return { score: 1000, reason: 'exact', label: 'Exato' };
  }

  const colonIdx = normTitle.indexOf(':');
  if (colonIdx !== -1) {
    const localTitle = normTitle.slice(colonIdx + 1).trim();
    if (localTitle === normQuery) {
      return { score: 920, reason: 'exact', label: 'Exato' };
    }
    if (localTitle.startsWith(normQuery)) {
      return { score: 800, reason: 'prefix', label: 'Título' };
    }
  }

  if (normTitle.startsWith(normQuery) || normSlug.startsWith(normQuery)) {
    return { score: 850, reason: 'prefix', label: 'Título' };
  }

  if (tokens.length > 1 && tokens.every(t => normTitle.includes(t) || normSlug.includes(t))) {
    return { score: 720, reason: 'title_tokens', label: 'Título' };
  }

  if (normTitle.includes(normQuery) || normSlug.includes(normQuery)) {
    return { score: 620, reason: 'title', label: 'Título' };
  }

  if (normSummary.includes(normQuery)) {
    return { score: 420, reason: 'summary', label: 'Resumo' };
  }

  if (tokens.length > 1 && tokens.every(t => normSummary.includes(t) || normTitle.includes(t))) {
    return { score: 380, reason: 'summary', label: 'Resumo' };
  }

  if (normContent.includes(normQuery)) {
    return { score: 260, reason: 'content', label: 'Conteúdo' };
  }

  if (tokens.length > 1 && tokens.some(t => normTitle.includes(t) || normContent.includes(t))) {
    const matchedCount = tokens.filter(
      t => normTitle.includes(t) || normSummary.includes(t) || normContent.includes(t)
    ).length;
    if (matchedCount >= Math.ceil(tokens.length / 2)) {
      return { score: 150 + matchedCount * 20, reason: 'content', label: 'Parcial' };
    }
  }

  return { score: 0, reason: 'content', label: '' };
}

export function describeSearchMatch(
  page: Pick<WikiPage, 'title' | 'slug' | 'summary' | 'content' | 'namespace'>,
  rawQuery: string
): string {
  return scoreWikiSearchMatch(page, rawQuery).label;
}
