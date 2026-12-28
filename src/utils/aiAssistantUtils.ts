import type { AiAssistantTask, AiDuplicateMatch, AiFindingItem } from '../types/aiAssistant';
import { AI_TASK_LABELS } from '../types/aiAssistant';

export const AI_MAX_SUMMARY_LENGTH = 250;
export const AI_ATTRIBUTION_PREFIX = '[Assistido por IA:';

/**
 * Garante que apenas URLs http/https seguras possam virar referências <ref>.
 */
export function isSafeReferenceUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Gera trecho wikitexto de referência para uma fonte obtida via busca,
 * marcando explicitamente que requer verificação editorial humana.
 */
export function buildReferenceWikitextFromSource(url: string, title: string): string {
  const safeUrl = url.trim();
  if (!isSafeReferenceUrl(safeUrl)) return '';
  const cleanTitle = (title || safeUrl).replace(/[\[\]|<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
  const accessDate = new Date().toISOString().slice(0, 10);
  return `<ref>[${safeUrl} ${cleanTitle}] (sugestão de busca assistida por IA — verificar conteúdo em ${accessDate})</ref>`;
}

/**
 * Anexa ou atualiza a etiqueta transparente de assistência por IA no resumo da edição,
 * preservando o limite de caracteres compatível com Firestore.
 */
export function appendAiAssistedTag(
  currentSummary: string,
  tasks: AiAssistantTask[]
): string {
  const uniqueLabels = Array.from(
    new Set(tasks.map(t => AI_TASK_LABELS[t] || t).filter(Boolean))
  );
  if (uniqueLabels.length === 0) return currentSummary.slice(0, AI_MAX_SUMMARY_LENGTH);

  const stripped = currentSummary
    .replace(/\s*\[Assistido por IA:[^\]]*\]/gi, '')
    .trim();

  const tag = `${AI_ATTRIBUTION_PREFIX} ${uniqueLabels.join(', ')}]`;
  if (!stripped) return tag.slice(0, AI_MAX_SUMMARY_LENGTH);

  const maxBaseLen = Math.max(0, AI_MAX_SUMMARY_LENGTH - tag.length - 1);
  const base = stripped.length > maxBaseLen ? stripped.slice(0, maxBaseLen).trim() : stripped;
  return `${base} ${tag}`.trim().slice(0, AI_MAX_SUMMARY_LENGTH);
}

/**
 * Extrai afirmações numéricas/históricas sem tag <ref> no parágrafo (triagem local sem custo de API).
 */
export function detectLocalUnsourcedHints(wikitext: string): AiFindingItem[] {
  const lines = wikitext.split(/\r?\n/);
  const hints: AiFindingItem[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.length < 40) continue;
    if (
      line.startsWith('=') ||
      line.startsWith('{{') ||
      line.startsWith('[[Categoria:') ||
      line.startsWith('|') ||
      line.startsWith('{|') ||
      line.startsWith('<ref')
    ) {
      continue;
    }

    const hasCitation = /<ref[\s>]/i.test(line) || /\[https?:\/\//i.test(line);
    if (hasCitation) continue;

    const hasVerifiableClaim =
      /\b(1\d{3}|20\d{2})\b/.test(line) ||
      /\b\d+(?:[.,]\d+)?\s*(%|mil|milhões|bilhões|km|metros|kg|anos|dias)\b/i.test(line) ||
      /\b(segundo estudos|pesquisas mostram|é considerado o maior|foi fundado|foi criado|cientistas afirmam|especialistas dizem)\b/i.test(
        line
      );

    if (hasVerifiableClaim) {
      hints.push({
        excerpt: line.slice(0, 180) + (line.length > 180 ? '…' : ''),
        issue: 'Afirmação factual, data ou estatística sem citação <ref> neste parágrafo.',
        suggestion: 'Adicione uma fonte verificável independente ou marque com {{Carece de fontes}}.',
        severity: 'media',
        verificationStatus: 'nao_verificado_ia',
      });
    }

    if (hints.length >= 12) break;
  }

  return hints;
}

/**
 * Normaliza texto para comparação de similaridade (shingles de palavras).
 */
function tokenizeWords(input: string): Set<string> {
  const normalized = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
  return new Set(normalized.split(/\s+/).filter(w => w.length >= 3));
}

/**
 * Detecta rapidamente títulos existentes muito similares ao artigo em edição (custo zero de API).
 */
export function findLocalDuplicateCandidates(params: {
  currentSlug: string;
  currentTitle: string;
  existingSlugs: string[];
}): AiDuplicateMatch[] {
  const targetTokens = tokenizeWords(params.currentTitle.replace(/_/g, ' '));
  if (targetTokens.size === 0) return [];

  const matches: AiDuplicateMatch[] = [];
  const currentNorm = params.currentSlug.toLowerCase();

  for (const slug of params.existingSlugs) {
    if (!slug || slug.toLowerCase() === currentNorm) continue;
    if (
      slug.startsWith('Especial:') ||
      slug.startsWith('Usuário:') ||
      slug.startsWith('Discussão:') ||
      slug.startsWith('Predefinição:') ||
      slug.startsWith('Categoria:')
    ) {
      continue;
    }

    const title = slug.replace(/_/g, ' ');
    const candTokens = tokenizeWords(title);
    if (candTokens.size === 0) continue;

    let intersection = 0;
    for (const token of targetTokens) {
      if (candTokens.has(token)) intersection += 1;
    }
    if (intersection === 0) continue;

    const union = new Set([...targetTokens, ...candTokens]).size;
    const jaccard = union > 0 ? Math.round((intersection / union) * 100) : 0;
    if (jaccard >= 35) {
      matches.push({
        title,
        slug,
        overlapPercent: jaccard,
        reason: `Sobreposição lexical de ${jaccard}% entre os títulos.`,
      });
    }
  }

  return matches.sort((a, b) => b.overlapPercent - a.overlapPercent).slice(0, 8);
}

/**
 * Insere categoria no wikitexto se ainda não existir (compatível com sintaxe MediaWiki).
 */
export function mergeSuggestedCategories(
  wikitext: string,
  categories: string[]
): string {
  let next = wikitext;
  for (const raw of categories) {
    const clean = raw.replace(/^Categoria:/i, '').replace(/[\[\]]/g, '').trim();
    if (!clean) continue;
    const pattern = new RegExp(`\\[\\[\\s*Categoria\\s*:\\s*${clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(\\|[^\\]]*)?\\]\\]`, 'i');
    if (!pattern.test(next)) {
      next = `${next.trimEnd()}\n[[Categoria:${clean}]]`;
    }
  }
  return next;
}

/**
 * Substitui primeira ocorrência literal de um termo (fora de links já existentes) por [[slug|termo]].
 */
export function applyInternalLinkSuggestion(
  wikitext: string,
  term: string,
  targetSlug: string
): string {
  const cleanTerm = term.trim();
  const cleanSlug = targetSlug.trim().replace(/[\[\]]/g, '');
  if (!cleanTerm || !cleanSlug) return wikitext;

  // Evita alterar dentro de links [[...]], tags <ref>...</ref> ou títulos = ... =
  const parts = wikitext.split(/(\[\[[^\]]*\]\]|<ref[\s\S]*?<\/ref>|^=+.*=+$)/gim);
  let replaced = false;
  const escaped = cleanTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordRegex = new RegExp(`\\b${escaped}\\b`, 'i');

  const out = parts.map(part => {
    if (replaced) return part;
    if (part.startsWith('[[') || part.startsWith('<ref') || part.startsWith('=')) {
      return part;
    }
    const match = part.match(wordRegex);
    if (match && match.index !== undefined) {
      replaced = true;
      const original = match[0];
      const linkText =
        cleanSlug.replace(/_/g, ' ').toLowerCase() === original.toLowerCase()
          ? `[[${original}]]`
          : `[[${cleanSlug.replace(/_/g, ' ')}|${original}]]`;
      return part.slice(0, match.index) + linkText + part.slice(match.index + original.length);
    }
    return part;
  });

  return out.join('');
}
