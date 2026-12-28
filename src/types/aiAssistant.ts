export type AiAssistantTask =
  | 'draft_article'
  | 'grammar'
  | 'unsourced'
  | 'references'
  | 'contradictions'
  | 'summarize'
  | 'categories'
  | 'internal_links'
  | 'duplicates'
  | 'neutrality'
  | 'compare_sources'
  | 'translate';

export interface AiSourceCitation {
  url: string;
  title: string;
  verifiedByHuman: false;
}

export interface AiFindingItem {
  excerpt: string;
  issue: string;
  suggestion: string;
  severity: 'baixa' | 'media' | 'alta';
  verificationStatus: 'nao_verificado_ia';
}

export interface AiCategorySuggestion {
  category: string;
  existsInWiki: boolean;
  reason: string;
}

export interface AiInternalLinkSuggestion {
  term: string;
  targetSlug: string;
  existsInWiki: boolean;
  reason: string;
}

export interface AiDuplicateMatch {
  title: string;
  slug: string;
  overlapPercent: number;
  reason: string;
}

export interface AiSourceComparisonResult {
  agreements: string[];
  divergences: Array<{
    topic: string;
    sourceA: string;
    sourceB: string;
    note: string;
  }>;
  unverifiedClaims: string[];
  neutralSynthesis: string;
}

export interface AiQuotaInfo {
  used: number;
  limit: number;
  remaining: number;
  model: string;
  available: boolean;
}

export interface AiAssistantRequest {
  task: AiAssistantTask;
  articleTitle: string;
  content: string;
  topicPrompt?: string;
  targetLanguage?: string;
  sourceLanguage?: string;
  sourceA?: string;
  sourceB?: string;
  existingCategories?: string[];
  existingSlugs?: string[];
  candidatePages?: Array<{ slug: string; title: string; snippet?: string }>;
}

export interface AiAssistantResponse {
  task: AiAssistantTask;
  model: string;
  generatedAt: string;
  epistemicStatus: 'nao_verificado_ia';
  disclaimer: string;
  explanation: string;
  warnings: string[];
  suggestedWikitext?: string;
  summaryText?: string;
  changes?: string[];
  findings?: AiFindingItem[];
  sources?: AiSourceCitation[];
  categories?: AiCategorySuggestion[];
  internalLinks?: AiInternalLinkSuggestion[];
  duplicates?: AiDuplicateMatch[];
  comparison?: AiSourceComparisonResult;
  quota: AiQuotaInfo;
}

export const AI_TASK_LABELS: Record<AiAssistantTask, string> = {
  draft_article: 'Criação de artigo',
  grammar: 'Correção gramatical',
  unsourced: 'Informações sem fontes',
  references: 'Sugestões de referências',
  contradictions: 'Possíveis contradições',
  summarize: 'Resumo do artigo',
  categories: 'Sugestões de categorias',
  internal_links: 'Ligações internas',
  duplicates: 'Conteúdo duplicado',
  neutrality: 'Melhoria de neutralidade',
  compare_sources: 'Comparação entre fontes',
  translate: 'Tradução',
};
