import { WikiPage, WikiUser } from '../types/wiki';
import { getAllPagesList, getRecentChangesList, savePage } from './wikiService';
import { recordAdminAuditLog } from './firebaseAdminService';
import { notifyArticleCreatorOnAction } from './userNotificationService';

export type BotIssueCategory =
  | 'duplicado'
  | 'vandalismo'
  | 'sem_criterio'
  | 'wikimedia_nao_permitido'
  | 'spam';

export type BotAgentName =
  | 'BotAntiDuplicados'
  | 'BotAntiVandalismo'
  | 'BotVerificadorCritérios'
  | 'BotVerificadorWikimedia'
  | 'BotAntiSpamLinks'
  | 'BotAntiSpamPromocional'
  | 'BotAntiSpamRepetição'
  | 'BotAntiSpamContato';

export const WIKIMEDIA_BOT_UPDATE_ID = 'WZW.14.C.111618.7EA';
export const SPAM_BOTS_UPDATE_ID = 'WZW.18.C.1236.7EA';

export interface BotFinding {
  bot: BotAgentName;
  category: BotIssueCategory;
  severity: 'alta' | 'media';
  reason: string;
  duplicateOfSlug?: string;
  duplicateOfTitle?: string;
  similarityScore?: number;
}

export interface BotAnalysisResult {
  slug: string;
  title: string;
  needsReevaluation: boolean;
  findings: BotFinding[];
  primaryCategoryLabel: string;
  primaryBotName: BotAgentName;
  combinedReason: string;
  duplicateOfSlug?: string;
  duplicateOfTitle?: string;
  alreadyHasBanner: boolean;
}

export interface BotPatrolItemResult {
  slug: string;
  title: string;
  analysis: BotAnalysisResult;
  actionTaken: 'flagged' | 'already_flagged' | 'clean';
  notifiedCreator?: string;
}

export interface BotPatrolBatchSummary {
  scannedCount: number;
  flaggedNowCount: number;
  alreadyFlaggedCount: number;
  cleanCount: number;
  notifiedCreatorsCount: number;
  items: BotPatrolItemResult[];
}

const STOPWORDS_PT = new Set([
  'a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas',
  'um', 'uma', 'uns', 'umas', 'para', 'por', 'com', 'sem', 'sob', 'sobre', 'entre',
  'que', 'se', 'como', 'mais', 'menos', 'muito', 'muita', 'foi', 'ser', 'sao', 'são',
  'esta', 'está', 'este', 'esse', 'essa', 'isso', 'aquele', 'aquela', 'ao', 'aos',
  'pela', 'pelo', 'pelas', 'pelos', 'ou', 'nem', 'mas', 'tambem', 'também', 'the',
  'and', 'for', 'with', 'from', 'that', 'this', 'are', 'was',
]);

const VANDALISM_PROFANITY_PATTERNS: RegExp[] = [
  /\b(caralho|porra|buceta|piroca|cuz[aã]o|arrombado|vagabundo|desgra[çc]ad[oa]|filh[oa]\s+da\s+puta|puta\s+que\s+pariu|vai\s+se\s+f[ou]der|fdp|vsf|tnc|pqp)\b/i,
  /\b(fuck\s+you|motherfucker|shitpost|cocksucker|bitch\s+ass)\b/i,
  /\b(hackeado\s+por|vandalizado\s+por|owned\s+by|defaced\s+by|lixo\s+total)\b/i,
];

const PROMOTIONAL_SPAM_PATTERNS: RegExp[] = [
  /\b(compre\s+agora|clique\s+aqui|promo[çc][aã]o\s+imperd[ií]vel|ganhe\s+dinheiro\s+r[aá]pido|chama\s+no\s+whatsapp|fa[çc]a\s+seu\s+or[çc]amento\s+gr[aá]tis|melhor\s+pre[çc]o\s+do\s+mercado|cupom\s+de\s+desconto)\b/i,
];

const MALICIOUS_HTML_PATTERNS: RegExp[] = [
  /<script\b/i,
  /<iframe\b/i,
  /javascript\s*:/i,
  /\bon(?:error|load|click|mouseover)\s*=/i,
];

const URL_SHORTENER_PATTERN =
  /\b(?:bit\.ly|tinyurl\.com|cutt\.ly|t\.co|goo\.gl|is\.gd|shorturl\.at|rebrand\.ly|rb\.gy|ow\.ly|t\.me|wa\.me|chat\.whatsapp\.com)\/\S+/gi;

const SUSPICIOUS_TLD_PATTERN =
  /https?:\/\/[a-z0-9.-]+\.(?:xyz|top|click|loan|win|gq|ml|cf|tk|shop|bet|casino|vip)\b/gi;

const COMMERCIAL_SPAM_PATTERNS: RegExp[] = [
  /\b(compre\s+agora|clique\s+aqui|promo[çc][aã]o\s+imperd[ií]vel|ganhe\s+dinheiro\s+r[aá]pido|renda\s+extra\s+garantida|lucro\s+garantido|multiplique\s+seu\s+dinheiro|investimento\s+sem\s+risco|fa[çc]a\s+seu\s+or[çc]amento\s+gr[aá]tis|melhor\s+pre[çc]o\s+do\s+mercado|cupom\s+de\s+desconto|desconto\s+exclusivo|oferta\s+por\s+tempo\s+limitado|vendas?\s+direta|pe[çc]a\s+j[aá]|atendimento\s+24h|fale\s+conosco\s+agora|empr[eé]stimo\s+f[aá]cil|negativado|aposta\s+esportiva|tigrinho|fortune\s+tiger|casa\s+de\s+apostas|b[oô]nus\s+de\s+cadastro|sinais?\s+cripto|pump\s+and\s+dump|airdrop\s+gr[aá]tis)\b/i,
  /\b(buy\s+now|free\s+money|click\s+here|limited\s+offer|guaranteed\s+profit|crypto\s+giveaway|online\s+casino|cheap\s+viagra|work\s+from\s+home\s+\$)\b/i,
];

const CONTACT_SPAM_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'WhatsApp/Telegram', regex: /\b(?:whatsapp|zap|wpp|telegram|chama\s+no\s+dm|chama\s+no\s+direct)\b/i },
  { label: 'chave Pix / pagamento', regex: /\b(?:chave\s+pix|mande\s+um\s+pix|fa[çc]a\s+um\s+pix|pix\s*:)\b/i },
  { label: 'telefone comercial', regex: /(?:\+?55\s*)?(?:\(\d{2}\)|\b\d{2}\b)[\s.-]*9?\d{4}[\s.-]*\d{4}\b/ },
  { label: 'e-mail direto no corpo', regex: /\b[a-z0-9._%+-]+@(?:gmail|hotmail|yahoo|outlook|live|uol|bol|terra)\.com(?:\.br)?\b/i },
];

function sanitizeTemplateField(val: string): string {
  return String(val || '')
    .replace(/[|{}[\]\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hasPossibleSpamTemplate(content: string): boolean {
  return /\{\{\s*(?:Poss[ií]vel[_\s]+spam|Alerta[_\s]+spam)\b/i.test(content || '');
}

export function stripPossibleSpamTemplate(content: string): string {
  if (!content) return '';
  let out = content;
  let match = out.match(/\{\{\s*(?:Poss[ií]vel[_\s]+spam|Alerta[_\s]+spam)\b/i);
  while (match && match.index !== undefined) {
    const startIdx = match.index;
    let depth = 0;
    let endIdx = -1;
    for (let i = startIdx; i < out.length - 1; i++) {
      if (out[i] === '{' && out[i + 1] === '{') {
        depth++;
        i++;
      } else if (out[i] === '}' && out[i + 1] === '}') {
        depth--;
        i++;
        if (depth === 0) {
          endIdx = i + 1;
          break;
        }
      }
    }
    if (endIdx === -1) break;
    out = out.slice(0, startIdx) + out.slice(endIdx);
    match = out.match(/\{\{\s*(?:Poss[ií]vel[_\s]+spam|Alerta[_\s]+spam)\b/i);
  }
  return out.replace(/^\s+/, '');
}

export function prependPossibleSpamTemplate(
  content: string,
  params: {
    reason: string;
    bots: string[];
    author: string;
  }
): string {
  const cleaned = stripPossibleSpamTemplate(content || '');
  const dateStr = new Date().toLocaleDateString('pt-BR');
  const safeReason = sanitizeTemplateField(params.reason).slice(0, 320);
  const safeBots = sanitizeTemplateField(params.bots.join(', ')).slice(0, 140) || 'BotAntiSpamLinks';
  const safeAuthor = sanitizeTemplateField(params.author).slice(0, 80) || 'Editor';
  const template = `{{Possível_spam|motivo=${safeReason}|bots=${safeBots}|autor=${safeAuthor}|data=${dateStr}|id=${SPAM_BOTS_UPDATE_ID}}}`;
  return cleaned ? `${template}\n\n${cleaned}` : template;
}

export interface SpamBotFinding {
  bot:
    | 'BotAntiSpamLinks'
    | 'BotAntiSpamPromocional'
    | 'BotAntiSpamRepetição'
    | 'BotAntiSpamContato';
  severity: 'alta' | 'media';
  reason: string;
  matches?: string[];
}

export function detectSpamWithBots(rawContent: string, title = ''): SpamBotFinding[] {
  const content = String(rawContent || '');
  const body = stripPossibleSpamTemplate(stripReevaluationTemplate(content));
  const combined = `${title}\n${body}`;
  const findings: SpamBotFinding[] = [];

  // 1. BotAntiSpamLinks
  const allUrls = body.match(/https?:\/\/[^\s<>\]"']+/gi) || [];
  const shortenerMatches = Array.from(new Set((body.match(URL_SHORTENER_PATTERN) || []).map(m => m.slice(0, 48))));
  const suspiciousTldMatches = Array.from(new Set((body.match(SUSPICIOUS_TLD_PATTERN) || []).map(m => m.slice(0, 48))));

  if (shortenerMatches.length > 0 || suspiciousTldMatches.length > 0) {
    const flagged = [...shortenerMatches, ...suspiciousTldMatches].slice(0, 5);
    findings.push({
      bot: 'BotAntiSpamLinks',
      severity: 'alta',
      reason: `Links encurtados ou domínios de alto risco de spam detectados (${flagged.join(', ')}).`,
      matches: flagged,
    });
  } else if (allUrls.length >= 8) {
    // Allow heavily referenced articles if URLs are inside <ref> tags
    const outsideRefs = body.replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '');
    const externalOutsideRefs = outsideRefs.match(/https?:\/\/[^\s<>\]"']+/gi) || [];
    if (externalOutsideRefs.length >= 6) {
      findings.push({
        bot: 'BotAntiSpamLinks',
        severity: 'media',
        reason: `Excesso de links externos fora de referências (${externalOutsideRefs.length} URLs detectadas).`,
        matches: externalOutsideRefs.slice(0, 5).map(u => u.slice(0, 60)),
      });
    }
  }

  // 2. BotAntiSpamPromocional
  const promoHits: string[] = [];
  for (const pat of COMMERCIAL_SPAM_PATTERNS) {
    const m = combined.match(pat);
    if (m && m[0]) promoHits.push(m[0].trim());
  }
  if (promoHits.length > 0) {
    const uniqueHits = Array.from(new Set(promoHits)).slice(0, 5);
    findings.push({
      bot: 'BotAntiSpamPromocional',
      severity: 'alta',
      reason: `Linguagem promocional, publicitária ou de golpe comercial detectada (${uniqueHits.join(', ')}).`,
      matches: uniqueHits,
    });
  }

  // 3. BotAntiSpamRepetição
  const plainWords = body
    .replace(/\{\{[\s\S]*?\}\}/g, ' ')
    .replace(/\[\[Categoria:[^\]]+\]\]/gi, ' ')
    .toLowerCase()
    .replace(/[^a-zà-öø-ÿ0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 4 && !STOPWORDS_PT.has(w));

  if (plainWords.length >= 20) {
    const freq = new Map<string, number>();
    for (const w of plainWords) {
      freq.set(w, (freq.get(w) || 0) + 1);
    }
    let worstWord = '';
    let worstCount = 0;
    for (const [w, c] of freq.entries()) {
      if (c > worstCount) {
        worstWord = w;
        worstCount = c;
      }
    }
    if (worstCount >= 8 && worstCount / plainWords.length >= 0.16) {
      findings.push({
        bot: 'BotAntiSpamRepetição',
        severity: 'media',
        reason: `Repetição excessiva da palavra "${worstWord}" (${worstCount} vezes — possível keyword stuffing).`,
        matches: [worstWord],
      });
    }
  }

  const lines = body
    .split(/\r?\n/)
    .map(l => l.trim().toLowerCase())
    .filter(l => l.length >= 20);
  if (lines.length >= 4) {
    const lineCounts = new Map<string, number>();
    for (const line of lines) {
      lineCounts.set(line, (lineCounts.get(line) || 0) + 1);
    }
    const maxDupLine = Math.max(...Array.from(lineCounts.values()));
    if (maxDupLine >= 3) {
      findings.push({
        bot: 'BotAntiSpamRepetição',
        severity: 'alta',
        reason: `Linha ou frase idêntica repetida ${maxDupLine} vezes (flood de texto / spam).`,
      });
    }
  }

  if (/[!?]{5,}|[$€£]{3,}/.test(body)) {
    findings.push({
      bot: 'BotAntiSpamRepetição',
      severity: 'media',
      reason: 'Excesso de pontuação ou símbolos monetários repetidos característicos de propaganda/spam.',
    });
  }

  // 4. BotAntiSpamContato
  const contactHits: string[] = [];
  for (const item of CONTACT_SPAM_PATTERNS) {
    if (item.regex.test(body)) {
      contactHits.push(item.label);
    }
  }
  if (contactHits.length > 0) {
    findings.push({
      bot: 'BotAntiSpamContato',
      severity: contactHits.length >= 2 ? 'alta' : 'media',
      reason: `Dados de contato comercial ou cobrança detectados no corpo do artigo (${contactHits.join(', ')}).`,
      matches: contactHits,
    });
  }

  return findings;
}

export interface DraftSpamCheckResult {
  hasSpamAlert: boolean;
  spamFindings: SpamBotFinding[];
  botsTriggered: string[];
  combinedReason: string;
}

/**
 * Executa pré-verificação rápida dos robôs anti-spam antes de salvar um artigo/página (WZW.18.C.1236.7EA).
 */
export function analyzeDraftForSpamAndIrregularities(params: {
  title: string;
  content: string;
  namespace?: string;
}): DraftSpamCheckResult {
  const ns = params.namespace || 'Main';
  if (['Special', 'Talk', 'Category', 'File'].includes(ns)) {
    return {
      hasSpamAlert: false,
      spamFindings: [],
      botsTriggered: [],
      combinedReason: '',
    };
  }
  const spamFindings = detectSpamWithBots(params.content, params.title);
  const botsTriggered = Array.from(new Set(spamFindings.map(f => f.bot)));
  const combinedReason = spamFindings.map(f => f.reason).join(' ');
  return {
    hasSpamAlert: spamFindings.length > 0,
    spamFindings,
    botsTriggered,
    combinedReason,
  };
}

/**
 * Checks whether the article already includes the WZM1.9 re-evaluation template at the top.
 */
export function hasReevaluationTemplate(content: string): boolean {
  return /\{\{\s*Reavaliar(?:_| )conteúdo\b/i.test(content || '');
}

/**
 * Strips any existing `{{Reavaliar conteúdo|...}}` / `{{Reavaliar_conteúdo|...}}` block cleanly
 * using balanced brace scanning so banners never stack.
 */
export function stripReevaluationTemplate(content: string): string {
  if (!content) return '';
  let out = content;
  const startMatch = out.match(/\{\{\s*Reavaliar(?:_| )conteúdo\b/i);
  while (startMatch && startMatch.index !== undefined) {
    const startIdx = startMatch.index;
    let depth = 0;
    let endIdx = -1;
    for (let i = startIdx; i < out.length - 1; i++) {
      if (out[i] === '{' && out[i + 1] === '{') {
        depth++;
        i++;
      } else if (out[i] === '}' && out[i + 1] === '}') {
        depth--;
        i++;
        if (depth === 0) {
          endIdx = i + 1;
          break;
        }
      }
    }
    if (endIdx === -1) break;
    out = (out.slice(0, startIdx) + out.slice(endIdx)).replace(/^\s*\n+/, '');
    const nextMatch = out.match(/\{\{\s*Reavaliar(?:_| )conteúdo\b/i);
    if (!nextMatch || nextMatch.index === undefined) break;
    startMatch.index = nextMatch.index;
  }
  return out.trimStart();
}

/**
 * Prepends `{{Reavaliar_conteúdo|...}}` ("O conteúdo tem que ser reavaliado") at the VERY TOP
 * of an article without duplicating existing banners.
 */
export function prependReevaluationTemplate(
  content: string,
  analysis: Pick<
    BotAnalysisResult,
    'primaryCategoryLabel' | 'combinedReason' | 'primaryBotName' | 'duplicateOfSlug'
  >
): string {
  const cleanBody = stripReevaluationTemplate(content || '');
  const formattedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const params: string[] = [
    `tipo=${sanitizeTemplateField(analysis.primaryCategoryLabel)}`,
    `motivo=${sanitizeTemplateField(analysis.combinedReason).slice(0, 320)}`,
    `bot=${sanitizeTemplateField(analysis.primaryBotName)}`,
    ...(analysis.duplicateOfSlug
      ? [`duplicado_de=${sanitizeTemplateField(analysis.duplicateOfSlug)}`]
      : []),
    `data=${formattedDate}`,
  ];

  const banner = `{{Reavaliar_conteúdo|${params.join('|')}}}`;
  return cleanBody ? `${banner}\n${cleanBody}` : banner;
}

const WIKIMEDIA_DETECTION_RULES: Array<{ label: string; pattern: RegExp }> = [
  {
    label: 'Domínio Wikimedia/Wikipédia',
    pattern:
      /\b(?:[a-z-]+\.)?(?:wikipedia|wikimedia|wikidata|wiktionary|wikisource|wikiquote|wikibooks|wikinews|wikivoyage|wikiversity|wikispecies|mediawiki|toolforge|wmflabs)\.org\b/gi,
  },
  {
    label: 'Fundação Wikimedia / Wikimedia Foundation',
    pattern: /\b(?:wikimedia\s+foundation|funda[çc][aã]o\s+wikimedia)\b/gi,
  },
  {
    label: 'Projetos Wikimedia',
    pattern:
      /\b(?:wikip[eé]dia|wikimedia\s+commons|wikidata|wikcion[aá]rio|wiktionary|wikisource|wikiquote|wikilivros|wikibooks|wikinot[ií]cias|wikinews|wikiviagem|wikivoyage|wikiversidade|wikiversity|wikispecies)\b/gi,
  },
  {
    label: 'Parâmetro de revisão MediaWiki/Wikipédia',
    pattern: /(?:\/w\/index\.php\?|\boldid=\d+)/gi,
  },
];

export function hasWikimediaAlertTemplate(content: string): boolean {
  return /\{\{\s*Alerta[_\s]+Wikimedia\b/i.test(content || '');
}

export function stripWikimediaAlertTemplate(content: string): string {
  if (!content) return '';
  let out = content;
  let match = out.match(/\{\{\s*Alerta[_\s]+Wikimedia\b/i);
  while (match && match.index !== undefined) {
    const startIdx = match.index;
    let depth = 0;
    let endIdx = -1;
    for (let i = startIdx; i < out.length - 1; i++) {
      if (out[i] === '{' && out[i + 1] === '{') {
        depth++;
        i++;
      } else if (out[i] === '}' && out[i + 1] === '}') {
        depth--;
        i++;
        if (depth === 0) {
          endIdx = i + 1;
          break;
        }
      }
    }
    if (endIdx === -1) break;
    out = (out.slice(0, startIdx) + out.slice(endIdx)).replace(/^\s*\n+/, '');
    match = out.match(/\{\{\s*Alerta[_\s]+Wikimedia\b/i);
  }
  return out.trimStart();
}

export function detectWikimediaFoundationUsage(rawContent: string): {
  detected: boolean;
  matches: string[];
  reason: string;
} {
  const withoutAlerts = stripWikimediaAlertTemplate(
    stripReevaluationTemplate(rawContent || '')
  );
  // Ignore documentation/policy references inside explicit code blocks about bots? Still scan visible text.
  const matchedTokens = new Set<string>();
  const matchedLabels = new Set<string>();

  for (const rule of WIKIMEDIA_DETECTION_RULES) {
    const found = withoutAlerts.match(rule.pattern);
    if (found && found.length > 0) {
      matchedLabels.add(rule.label);
      found.slice(0, 6).forEach(item => matchedTokens.add(item.trim()));
    }
  }

  const matches = Array.from(matchedTokens).slice(0, 8);
  const detected = matches.length > 0;
  const reason = detected
    ? `Possível referência ou dado oriundo da Wikimedia Foundation detectado (${Array.from(matchedLabels).join(', ')}). O uso de dados da Wikimedia Foundation não é permitido no ecossistema WazzimaGiygg.`
    : '';

  return { detected, matches, reason };
}

export function prependWikimediaAlertTemplate(
  content: string,
  details: { reason: string; matches?: string[]; botName?: BotAgentName }
): string {
  const cleanBody = stripWikimediaAlertTemplate(content || '');
  const formattedDate = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const params: string[] = [
    `motivo=${sanitizeTemplateField(details.reason).slice(0, 320)}`,
    ...(details.matches && details.matches.length > 0
      ? [`termos=${sanitizeTemplateField(details.matches.join(', ')).slice(0, 220)}`]
      : []),
    `bot=${sanitizeTemplateField(details.botName || 'BotVerificadorWikimedia')}`,
    `data=${formattedDate}`,
    `id=${WIKIMEDIA_BOT_UPDATE_ID}`,
  ];
  const banner = `{{Alerta_Wikimedia|${params.join('|')}}}`;
  return cleanBody ? `${banner}\n${cleanBody}` : banner;
}

function normalizePlainText(rawWikitext: string): string {
  const withoutBanner = stripReevaluationTemplate(rawWikitext || '');
  return withoutBanner
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, ' ')
    .replace(/<references\s*\/?>/gi, ' ')
    .replace(/\{\{[\s\S]*?\}\}/g, ' ')
    .replace(/\{\|[\s\S]*?\|\}/g, ' ')
    .replace(/\[\[\s*(?:Categoria|Category)\s*:[^\]]+\]\]/gi, ' ')
    .replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/\[https?:\/\/[^\s\]]+\s*([^\]]*)\]/gi, '$1')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/={2,6}|'''|''|[*#;:_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTokens(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 3 && !STOPWORDS_PT.has(w));
}

function build3Shingles(tokens: string[]): Set<string> {
  const shingles = new Set<string>();
  if (tokens.length < 3) {
    if (tokens.length > 0) shingles.add(tokens.join(' '));
    return shingles;
  }
  for (let i = 0; i <= tokens.length - 3; i++) {
    shingles.add(`${tokens[i]} ${tokens[i + 1]} ${tokens[i + 2]}`);
  }
  return shingles;
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  a.forEach(item => {
    if (b.has(item)) intersection++;
  });
  const union = a.size + b.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function normalizedTitleString(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const matrix: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

function isMainEligibleArticle(page: WikiPage): boolean {
  if (page.namespace && page.namespace !== 'Main') return false;
  if (/^(?:Ajuda|Help|Discussão|Discussao|Talk|Discussão_Usuário|Especial|Special|Manual|Predefinição|Predefinicao|Template|Categoria|Category|Usuário|User|Ficheiro|File|Imagem|Image|Wiki):/i.test(page.slug)) {
    return false;
  }
  if (/^\s*#(?:REDIRECIONAMENTO|REDIRECT)\b/i.test(page.content || '')) return false;
  if (/\(desambigua[çc][aã]o\)/i.test(page.title || page.slug)) return false;
  return true;
}

/**
 * Runs all three verification bots (Duplicates, Vandalism, Encyclopedic Criteria)
 * over a single WikiPage against the current wiki corpus (WZM1.9.1DU.42).
 */
export function analyzeArticleWithBots(params: {
  page: WikiPage;
  allPages: WikiPage[];
  previousContent?: string;
}): BotAnalysisResult {
  const { page, allPages, previousContent } = params;
  const findings: BotFinding[] = [];
  const rawBody = stripReevaluationTemplate(page.content || '');
  const plainText = normalizePlainText(rawBody);
  const tokens = normalizeTokens(plainText);
  const alreadyHasBanner = hasReevaluationTemplate(page.content || '');

  if (!isMainEligibleArticle(page)) {
    return {
      slug: page.slug,
      title: page.title,
      needsReevaluation: false,
      findings: [],
      primaryCategoryLabel: 'Aprovado',
      primaryBotName: 'BotVerificadorCritérios',
      combinedReason: '',
      alreadyHasBanner,
    };
  }

  // =========================================================================
  // 1. BOT ANTI-VANDALISMO (Vandalism, Blanking, Profanity, Gibberish, Injections)
  // =========================================================================
  if (previousContent) {
    const prevPlain = normalizePlainText(previousContent);
    if (prevPlain.length >= 400 && plainText.length < 120 && plainText.length < prevPlain.length * 0.25) {
      findings.push({
        bot: 'BotAntiVandalismo',
        category: 'vandalismo',
        severity: 'alta',
        reason: `Possível branqueamento ou remoção em massa de conteúdo (${prevPlain.length} para ${plainText.length} caracteres).`,
      });
    }
  }

  for (const pat of MALICIOUS_HTML_PATTERNS) {
    if (pat.test(rawBody)) {
      findings.push({
        bot: 'BotAntiVandalismo',
        category: 'vandalismo',
        severity: 'alta',
        reason: 'Presença de tags ou atributos HTML/JavaScript potencialmente maliciosos.',
      });
      break;
    }
  }

  for (const pat of VANDALISM_PROFANITY_PATTERNS) {
    if (pat.test(plainText) || pat.test(page.title)) {
      findings.push({
        bot: 'BotAntiVandalismo',
        category: 'vandalismo',
        severity: 'alta',
        reason: 'Linguagem imprópria, pichação ou termos típicos de vandalismo detectados no texto.',
      });
      break;
    }
  }

  // Repeated characters / keyboard mashing (e.g. aaaaaaa, asdfasdf, kkkkkkk)
  if (
    /(.)\1{6,}/.test(plainText) ||
    /\b(?:asdf|qwer|zxcv|hjkl){2,}/i.test(plainText) ||
    /[bcdfghjklmnpqrstvwxyz]{9,}/i.test(plainText)
  ) {
    findings.push({
      bot: 'BotAntiVandalismo',
      category: 'vandalismo',
      severity: 'alta',
      reason: 'Sequência anômala de caracteres repetidos ou digitação aleatória (possível vandalismo ou teste).',
    });
  }

  // Link spam outside references
  const bodyWithoutRefs = rawBody.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, ' ');
  const externalUrls = bodyWithoutRefs.match(/https?:\/\/\S+/gi) || [];
  if (externalUrls.length >= 10 && plainText.length < 400) {
    findings.push({
      bot: 'BotAntiVandalismo',
      category: 'vandalismo',
      severity: 'alta',
      reason: `Excesso de ligações externas sem contexto (${externalUrls.length} URLs em texto curto), caracterizando possível spam.`,
    });
  }

  // =========================================================================
  // 2. BOT ANTI-DUPLICADOS (Title Similarity & Shingle Jaccard Overlap)
  // =========================================================================
  const currentShingles = build3Shingles(tokens);
  const currentNormTitle = normalizedTitleString(page.title || page.slug);
  const currentTitleTokens = new Set(normalizeTokens(currentNormTitle));

  let bestDuplicate: { page: WikiPage; score: number; reason: string } | null = null;

  for (const other of allPages) {
    if (!other || other.slug === page.slug) continue;
    if (!isMainEligibleArticle(other)) continue;

    const otherPlain = normalizePlainText(other.content || '');
    const otherTokens = normalizeTokens(otherPlain);
    const otherShingles = build3Shingles(otherTokens);

    const contentSimilarity =
      tokens.length >= 20 && otherTokens.length >= 20
        ? jaccardSimilarity(currentShingles, otherShingles)
        : 0;

    const otherNormTitle = normalizedTitleString(other.title || other.slug);
    const titleDist = levenshtein(currentNormTitle, otherNormTitle);
    const titleSim = jaccardSimilarity(
      currentTitleTokens,
      new Set(normalizeTokens(otherNormTitle))
    );

    const isNearIdenticalTitle =
      currentNormTitle.length >= 5 &&
      otherNormTitle.length >= 5 &&
      (currentNormTitle === otherNormTitle ||
        (titleDist <= 2 && Math.min(currentNormTitle.length, otherNormTitle.length) >= 6) ||
        titleSim >= 0.85);

    if (contentSimilarity >= 0.55) {
      const pct = Math.round(contentSimilarity * 100);
      if (!bestDuplicate || contentSimilarity > bestDuplicate.score) {
        bestDuplicate = {
          page: other,
          score: contentSimilarity,
          reason: `Sobreposição textual elevada (${pct}%) com o artigo existente "${other.title}".`,
        };
      }
    } else if (isNearIdenticalTitle && (contentSimilarity >= 0.25 || tokens.length < 30)) {
      const score = Math.max(contentSimilarity, 0.8);
      if (!bestDuplicate || score > bestDuplicate.score) {
        bestDuplicate = {
          page: other,
          score,
          reason: `Título quase idêntico ao do artigo existente "${other.title}", indicando possível duplicidade.`,
        };
      }
    }
  }

  if (bestDuplicate) {
    findings.push({
      bot: 'BotAntiDuplicados',
      category: 'duplicado',
      severity: 'media',
      reason: bestDuplicate.reason,
      duplicateOfSlug: bestDuplicate.page.slug,
      duplicateOfTitle: bestDuplicate.page.title,
      similarityScore: Math.round(bestDuplicate.score * 100),
    });
  }

  // =========================================================================
  // 3. BOT VERIFICADOR DE CRITÉRIOS (Substance, Sources, Tone, Formatting)
  // =========================================================================
  const hasRefs =
    /<ref\b/i.test(rawBody) ||
    /\{\{\s*Citar/i.test(rawBody) ||
    /==\s*Refer[êe]ncias\s*==/i.test(rawBody) ||
    /https?:\/\//i.test(rawBody);
  const hasInternalLinks = /\[\[[^\]|]+(?:\|[^\]]+)?\]\]/.test(rawBody);
  const hasStubTemplate = /\{\{\s*(?:Esbo[çc]o|Stub|Sem_fontes|Carece_de_fontes)\b/i.test(rawBody);

  // Ultra-short or uninformative text
  if (plainText.length < 80 || tokens.length < 10) {
    findings.push({
      bot: 'BotVerificadorCritérios',
      category: 'sem_criterio',
      severity: 'alta',
      reason: `Conteúdo insuficiente ou vago (${plainText.length} caracteres úteis), sem desenvolvimento enciclopédico mínimo.`,
    });
  } else if (!hasRefs && !hasInternalLinks && !hasStubTemplate && plainText.length < 400) {
    findings.push({
      bot: 'BotVerificadorCritérios',
      category: 'sem_criterio',
      severity: 'media',
      reason:
        'Artigo sem fontes verificáveis (<ref> ou citações), sem ligações internas e sem contextualização enciclopédica mínima.',
    });
  } else if (!hasRefs && !hasStubTemplate && tokens.length >= 25 && (page.categories || []).length === 0) {
    findings.push({
      bot: 'BotVerificadorCritérios',
      category: 'sem_criterio',
      severity: 'media',
      reason:
        'Artigo sem referências verificáveis nem categorização enciclopédica definida.',
    });
  }

  // All-caps shouting
  const letters = plainText.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || [];
  const upperLetters = plainText.match(/[A-ZÀ-ÖØ-Þ]/g) || [];
  if (letters.length >= 40 && upperLetters.length / letters.length >= 0.65) {
    findings.push({
      bot: 'BotVerificadorCritérios',
      category: 'sem_criterio',
      severity: 'media',
      reason: 'Uso excessivo de letras maiúsculas fora do padrão enciclopédico neutro.',
    });
  }

  // Promotional / advertising tone
  for (const pat of PROMOTIONAL_SPAM_PATTERNS) {
    if (pat.test(plainText)) {
      findings.push({
        bot: 'BotVerificadorCritérios',
        category: 'sem_criterio',
        severity: 'alta',
        reason: 'Tom promocional, publicitário ou panfletário incompatível com a neutralidade enciclopédica.',
      });
      break;
    }
  }

  // =========================================================================
  // 4. BOT VERIFICADOR WIKIMEDIA (WZW.14.C.111618.7EA)
  // =========================================================================
  const wikimediaCheck = detectWikimediaFoundationUsage(page.content || '');
  if (wikimediaCheck.detected) {
    findings.push({
      bot: 'BotVerificadorWikimedia',
      category: 'wikimedia_nao_permitido',
      severity: 'alta',
      reason: `${wikimediaCheck.reason} Termos: ${wikimediaCheck.matches.join(', ')}.`,
    });
  }

  // =========================================================================
  // 5. ROBÔS ANTI-SPAM (WZW.18.C.1236.7EA)
  // =========================================================================
  const spamFindings = detectSpamWithBots(page.content || '', page.title || '');
  for (const sf of spamFindings) {
    findings.push({
      bot: sf.bot,
      category: 'spam',
      severity: sf.severity,
      reason: sf.reason,
    });
  }

  const needsReevaluation = findings.length > 0;
  const categoryLabelsMap: Record<BotIssueCategory, string> = {
    vandalismo: 'Vandalismo',
    spam: 'Possível spam',
    duplicado: 'Duplicado',
    sem_criterio: 'Sem critério',
    wikimedia_nao_permitido: 'Wikimedia Foundation não permitido',
  };

  // Prioritize vandalism > spam > wikimedia compliance > duplicate > criteria
  const sortedFindings = [...findings].sort((a, b) => {
    const order: Record<BotIssueCategory, number> = {
      vandalismo: 0,
      spam: 1,
      wikimedia_nao_permitido: 2,
      duplicado: 3,
      sem_criterio: 4,
    };
    return order[a.category] - order[b.category];
  });

  const uniqueCategories = Array.from(new Set(sortedFindings.map(f => categoryLabelsMap[f.category])));
  const primaryCategoryLabel = uniqueCategories.join(' / ') || 'Revisão';
  const primaryBotName: BotAgentName =
    sortedFindings[0]?.bot || 'BotVerificadorCritérios';
  const combinedReason = sortedFindings.map(f => f.reason).join(' ');
  const dupFinding = sortedFindings.find(f => f.duplicateOfSlug);

  return {
    slug: page.slug,
    title: page.title,
    needsReevaluation,
    findings: sortedFindings,
    primaryCategoryLabel,
    primaryBotName,
    combinedReason,
    duplicateOfSlug: dupFinding?.duplicateOfSlug,
    duplicateOfTitle: dupFinding?.duplicateOfTitle,
    alreadyHasBanner,
  };
}

/**
 * Automatically verifies a newly saved/imported article and prepends
 * `{{Reavaliar_conteúdo|...}}` ("O conteúdo tem que ser reavaliado") at the top if flagged,
 * plus notifies the article creator on their Talk page (WZM1.9.1DU.42 + WZM1.9.1RP.42).
 */
export async function verifyAndFlagArticleAfterSave(params: {
  page: WikiPage;
  actingUser: WikiUser;
  previousContent?: string;
  allPagesCache?: WikiPage[];
}): Promise<{ flagged: boolean; analysis: BotAnalysisResult; updatedPage: WikiPage }> {
  const { page, actingUser, previousContent } = params;
  const allPages = params.allPagesCache || (await getAllPagesList('Main'));

  const analysis = analyzeArticleWithBots({
    page,
    allPages,
    previousContent,
  });

  if (!analysis.needsReevaluation) {
    return { flagged: false, analysis, updatedPage: page };
  }

  const nextContent = prependReevaluationTemplate(page.content, analysis);
  if (nextContent === page.content && analysis.alreadyHasBanner) {
    return { flagged: true, analysis, updatedPage: page };
  }

  const updatedPage = await savePage({
    slug: page.slug,
    title: page.title,
    content: nextContent,
    summary: `[${analysis.primaryBotName}] Predefinição inserida no topo: O conteúdo tem que ser reavaliado (${analysis.primaryCategoryLabel}).`,
    author: analysis.primaryBotName,
    authorId: actingUser.uid,
    namespace: page.namespace,
    minorEdit: true,
    user: actingUser,
  });

  // Notify article creator on Discussão_Usuário:<Nome> (WZM1.9.1RP.42)
  await notifyArticleCreatorOnAction({
    page: updatedPage,
    category: 'bot_reavaliacao',
    topicTitle: `Aviso de Bot: "${updatedPage.title}" marcado como "O conteúdo tem que ser reavaliado"`,
    details: `O sistema automático (${analysis.primaryBotName}) inseriu a predefinição superior "O conteúdo tem que ser reavaliado" no artigo criado por você.`,
    reason: analysis.combinedReason,
    performedBy: analysis.primaryBotName,
    performedByUid: actingUser.uid,
    performedByRole: 'Bot de Verificação WZM1.9',
    skipIfSelf: false,
    extraBullets: [
      `'''Classificação detectada:''' ${analysis.primaryCategoryLabel}`,
      ...(analysis.duplicateOfSlug
        ? [`'''Artigo potencialmente duplicado:''' [[${analysis.duplicateOfSlug}|${analysis.duplicateOfTitle || analysis.duplicateOfSlug}]]`]
        : []),
    ],
  }).catch(() => {});

  return { flagged: true, analysis, updatedPage };
}

/**
 * Runs a full patrol scan across all Main-namespace articles in Firestore,
 * inserting `{{Reavaliar_conteúdo|...}}` on flagged articles and notifying creators.
 */
export async function runFullWikiBotScan(params: {
  actingUser: WikiUser;
  onProgress?: (done: number, total: number, currentTitle: string) => void;
}): Promise<BotPatrolBatchSummary> {
  const { actingUser, onProgress } = params;
  const allPages = await getAllPagesList('Main');
  const eligible = allPages.filter(isMainEligibleArticle);
  return executeBotBatchOverTargets({
    targets: eligible,
    corpus: eligible,
    actingUser,
    scopeLabel: 'todos',
    onProgress,
  });
}

/**
 * Runs bot verification strictly over recently modified / created Main-namespace
 * articles (from recent_changes + recent updatedAt window), comparing against the
 * full corpus so duplicate detection remains accurate.
 */
export async function runRecentWikiBotScan(params: {
  actingUser: WikiUser;
  maxRecent?: number;
  lookbackDays?: number;
  botFilter?: BotAgentName;
  onProgress?: (done: number, total: number, currentTitle: string) => void;
}): Promise<BotPatrolBatchSummary> {
  const {
    actingUser,
    maxRecent = 25,
    lookbackDays = 7,
    botFilter,
    onProgress,
  } = params;

  const [allPages, recentChanges] = await Promise.all([
    getAllPagesList('Main'),
    getRecentChangesList(80).catch(() => []),
  ]);

  const eligible = allPages.filter(isMainEligibleArticle);
  const recentSlugs = new Set<string>(
    recentChanges.map(rc => rc.pageId).filter(Boolean)
  );
  const cutoffMs = Date.now() - lookbackDays * 24 * 60 * 60 * 1000;

  let targets = eligible.filter(page => {
    if (recentSlugs.has(page.slug)) return true;
    const updatedMs = Date.parse(page.updatedAt || '');
    return Number.isFinite(updatedMs) && updatedMs >= cutoffMs;
  });

  // Sort most recent first and cap
  targets.sort((a, b) => {
    const tA = Date.parse(a.updatedAt || '') || 0;
    const tB = Date.parse(b.updatedAt || '') || 0;
    return tB - tA;
  });

  if (targets.length === 0) {
    targets = [...eligible]
      .sort((a, b) => (Date.parse(b.updatedAt || '') || 0) - (Date.parse(a.updatedAt || '') || 0))
      .slice(0, maxRecent);
  } else {
    targets = targets.slice(0, maxRecent);
  }

  return executeBotBatchOverTargets({
    targets,
    corpus: eligible,
    actingUser,
    botFilter,
    scopeLabel: 'recentes',
    onProgress,
  });
}

/**
 * Runs a configurable executable bot verifier over either recent articles or all articles,
 * optionally filtered to a single specialist bot engine.
 */
export async function runExecutableBotApp(params: {
  actingUser: WikiUser;
  scope: 'recent' | 'all';
  botFilter?: BotAgentName;
  onProgress?: (done: number, total: number, currentTitle: string) => void;
}): Promise<BotPatrolBatchSummary> {
  const { actingUser, scope, botFilter, onProgress } = params;
  if (scope === 'recent') {
    return runRecentWikiBotScan({ actingUser, botFilter, onProgress });
  }

  const allPages = await getAllPagesList('Main');
  const eligible = allPages.filter(isMainEligibleArticle);
  return executeBotBatchOverTargets({
    targets: eligible,
    corpus: eligible,
    actingUser,
    botFilter,
    scopeLabel: 'todos',
    onProgress,
  });
}

async function executeBotBatchOverTargets(params: {
  targets: WikiPage[];
  corpus: WikiPage[];
  actingUser: WikiUser;
  botFilter?: BotAgentName;
  scopeLabel: 'recentes' | 'todos';
  onProgress?: (done: number, total: number, currentTitle: string) => void;
}): Promise<BotPatrolBatchSummary> {
  const { targets, corpus, actingUser, botFilter, scopeLabel, onProgress } = params;

  const items: BotPatrolItemResult[] = [];
  let flaggedNowCount = 0;
  let alreadyFlaggedCount = 0;
  let cleanCount = 0;
  let notifiedCreatorsCount = 0;

  for (let i = 0; i < targets.length; i++) {
    const page = targets[i];
    onProgress?.(i, targets.length, page.title);

    const rawAnalysis = analyzeArticleWithBots({
      page,
      allPages: corpus,
    });

    const filteredFindings = botFilter
      ? rawAnalysis.findings.filter(f => f.bot === botFilter)
      : rawAnalysis.findings;

    const analysis: BotAnalysisResult = botFilter
      ? {
          ...rawAnalysis,
          needsReevaluation: filteredFindings.length > 0,
          findings: filteredFindings,
          primaryBotName: filteredFindings[0]?.bot || botFilter,
          combinedReason: filteredFindings.map(f => f.reason).join(' '),
        }
      : rawAnalysis;

    if (!analysis.needsReevaluation) {
      cleanCount++;
      items.push({
        slug: page.slug,
        title: page.title,
        analysis,
        actionTaken: 'clean',
      });
      continue;
    }

    const hasWmFinding = analysis.findings.some(f => f.category === 'wikimedia_nao_permitido');
    const hasSpamFinding = analysis.findings.some(f => f.category === 'spam');
    const hasNonSpecialFinding = analysis.findings.some(
      f => f.category !== 'wikimedia_nao_permitido' && f.category !== 'spam'
    );
    const alreadyWmAlert = hasWikimediaAlertTemplate(page.content);
    const alreadySpamAlert = hasPossibleSpamTemplate(page.content);

    const needsWmInsert = hasWmFinding && !alreadyWmAlert;
    const needsSpamInsert = hasSpamFinding && !alreadySpamAlert;
    const needsReevalInsert = hasNonSpecialFinding && !analysis.alreadyHasBanner;

    if (!needsWmInsert && !needsSpamInsert && !needsReevalInsert) {
      alreadyFlaggedCount++;
      items.push({
        slug: page.slug,
        title: page.title,
        analysis,
        actionTaken: 'already_flagged',
      });
      continue;
    }

    let nextContent = page.content;
    if (needsReevalInsert) {
      const regularFindings = analysis.findings.filter(
        f => f.category !== 'wikimedia_nao_permitido' && f.category !== 'spam'
      );
      const regularReason = regularFindings.map(f => f.reason).join(' ');
      nextContent = prependReevaluationTemplate(nextContent, {
        primaryCategoryLabel: analysis.primaryCategoryLabel,
        combinedReason: regularReason || analysis.combinedReason,
        primaryBotName: regularFindings[0]?.bot || analysis.primaryBotName,
        duplicateOfSlug: analysis.duplicateOfSlug,
      });
    }
    if (needsSpamInsert) {
      const spamOnly = analysis.findings.filter(f => f.category === 'spam');
      nextContent = prependPossibleSpamTemplate(nextContent, {
        reason: spamOnly.map(f => f.reason).join(' '),
        bots: Array.from(new Set(spamOnly.map(f => f.bot))),
        author: page.author || 'Editor',
      });
    }
    if (needsWmInsert) {
      const wmCheck = detectWikimediaFoundationUsage(page.content);
      nextContent = prependWikimediaAlertTemplate(nextContent, {
        reason: wmCheck.reason,
        matches: wmCheck.matches,
        botName: 'BotVerificadorWikimedia',
      });
    }

    const updatedPage = await savePage({
      slug: page.slug,
      title: page.title,
      content: nextContent,
      summary: needsWmInsert
        ? `[BotVerificadorWikimedia · ${WIKIMEDIA_BOT_UPDATE_ID}] Inserido alerta de possível uso não permitido de dados da Wikimedia Foundation.`
        : `[${analysis.primaryBotName}] Inserida predefinição "O conteúdo tem que ser reavaliado" (${analysis.primaryCategoryLabel}).`,
      author: needsWmInsert ? 'BotVerificadorWikimedia' : analysis.primaryBotName,
      authorId: actingUser.uid,
      namespace: page.namespace,
      minorEdit: true,
      user: actingUser,
    });

    const notifyRes = await notifyArticleCreatorOnAction({
      page: updatedPage,
      category: 'bot_reavaliacao',
      topicTitle: needsWmInsert
        ? `Alerta de Bot (${WIKIMEDIA_BOT_UPDATE_ID}): Possível uso de dados da Wikimedia Foundation em "${updatedPage.title}"`
        : `Aviso de Bot: "${updatedPage.title}" marcado como "O conteúdo tem que ser reavaliado"`,
      details: needsWmInsert
        ? `O bot verificador (BotVerificadorWikimedia · ${WIKIMEDIA_BOT_UPDATE_ID}) detectou possível uso ou referência a dados da Wikimedia Foundation (não permitido no ecossistema WazzimaGiygg) e inseriu a predefinição {{Alerta_Wikimedia}} no topo do artigo.`
        : `Durante a execução do verificador (${analysis.primaryBotName} · escopo ${scopeLabel}), o artigo "${updatedPage.title}" recebeu no topo a predefinição "O conteúdo tem que ser reavaliado".`,
      reason: analysis.combinedReason,
      performedBy: analysis.primaryBotName,
      performedByUid: actingUser.uid,
      performedByRole: 'Aplicativo Bot WZM1.9',
      skipIfSelf: false,
      extraBullets: [
        `'''Classificação:''' ${analysis.primaryCategoryLabel}`,
        ...(analysis.duplicateOfSlug
          ? [
              `'''Possível duplicado de:''' [[${analysis.duplicateOfSlug}|${
                analysis.duplicateOfTitle || analysis.duplicateOfSlug
              }]]`,
            ]
          : []),
      ],
    }).catch(() => ({ sent: false, creatorName: undefined }));

    if (notifyRes.sent) {
      notifiedCreatorsCount++;
    }
    flaggedNowCount++;

    items.push({
      slug: page.slug,
      title: page.title,
      analysis,
      actionTaken: 'flagged',
      notifiedCreator: notifyRes.sent ? notifyRes.creatorName : undefined,
    });
  }

  onProgress?.(targets.length, targets.length, 'Execução concluída');

  await recordAdminAuditLog({
    action: 'bot_patrol',
    target: `wiki_pages (${scopeLabel}: ${targets.length} artigos${botFilter ? ` · ${botFilter}` : ''})`,
    details: `Execução de bot (${scopeLabel}) concluída: ${flaggedNowCount} marcado(s) com "O conteúdo tem que ser reavaliado", ${alreadyFlaggedCount} já sinalizado(s), ${cleanCount} aprovado(s), ${notifiedCreatorsCount} criador(es) notificado(s).`,
    performedBy: actingUser.username,
    performedByUid: actingUser.uid,
  }).catch(() => {});

  return {
    scannedCount: targets.length,
    flaggedNowCount,
    alreadyFlaggedCount,
    cleanCount,
    notifiedCreatorsCount,
    items,
  };
}

/**
 * Allows an Administrator or Bureaucrat to approve an article and remove
 * the top `{{Reavaliar_conteúdo|...}}` template after human review.
 */
export async function clearReevaluationBannerFromArticle(params: {
  page: WikiPage;
  actingUser: WikiUser;
  note?: string;
}): Promise<WikiPage> {
  const { page, actingUser, note } = params;
  const cleanedContent = stripReevaluationTemplate(page.content);
  const finalSummary = note?.trim()
    ? `Reavaliação concluída por ${actingUser.username}: ${note.trim()}`
    : `Predefinição "O conteúdo tem que ser reavaliado" removida após revisão de ${actingUser.username}.`;

  const updatedPage = await savePage({
    slug: page.slug,
    title: page.title,
    content: cleanedContent,
    summary: finalSummary.slice(0, 480),
    author: actingUser.username,
    authorId: actingUser.uid,
    namespace: page.namespace,
    user: actingUser,
  });

  await notifyArticleCreatorOnAction({
    page: updatedPage,
    category: 'edicao_artigo',
    topicTitle: `Reavaliação aprovada em "${updatedPage.title}"`,
    details: `A predefinição "O conteúdo tem que ser reavaliado" foi removida do artigo "${updatedPage.title}" após revisão editorial.`,
    reason: note?.trim() || 'Conteúdo aprovado na revisão administrativa.',
    performedBy: actingUser.username,
    performedByUid: actingUser.uid,
    performedByRole: actingUser.isBureaucrat ? 'Burocrata' : 'Administrador',
    skipIfSelf: true,
  }).catch(() => {});

  return updatedPage;
}

/**
 * Removes the {{Possível_spam|...}} template after administrative review (WZW.18.C.1236.7EA).
 */
export async function clearPossibleSpamBannerFromArticle(params: {
  page: WikiPage;
  actingUser: WikiUser;
  note?: string;
}): Promise<WikiPage> {
  const { page, actingUser, note } = params;
  const cleanedContent = stripPossibleSpamTemplate(page.content);
  const finalSummary = note?.trim()
    ? `[${SPAM_BOTS_UPDATE_ID}] Predefinição {{Possível_spam}} removida por ${actingUser.username}: ${note.trim()}`
    : `[${SPAM_BOTS_UPDATE_ID}] Predefinição {{Possível_spam}} removida após revisão administrativa de ${actingUser.username}.`;

  const updatedPage = await savePage({
    slug: page.slug,
    title: page.title,
    content: cleanedContent,
    summary: finalSummary.slice(0, 480),
    author: actingUser.username,
    authorId: actingUser.uid,
    namespace: page.namespace,
    user: actingUser,
  });

  await notifyArticleCreatorOnAction({
    page: updatedPage,
    category: 'edicao_artigo',
    topicTitle: `Marcação de possível spam removida em "${updatedPage.title}" (${SPAM_BOTS_UPDATE_ID})`,
    details: `A predefinição {{Possível_spam}} foi removida do artigo "${updatedPage.title}" após revisão da administração.`,
    reason: note?.trim() || 'Publicação liberada pela administração.',
    performedBy: actingUser.username,
    performedByUid: actingUser.uid,
    performedByRole: actingUser.isBureaucrat ? 'Burocrata' : 'Administrador',
    skipIfSelf: true,
  }).catch(() => {});

  return updatedPage;
}

/**
 * Allows an Administrator or Bureaucrat to manually apply the top
 * `{{Reavaliar_conteúdo|...}}` template and notify the article creator.
 */
export async function flagArticleForReevaluationManually(params: {
  page: WikiPage;
  actingUser: WikiUser;
  categoryLabel: string;
  reason: string;
}): Promise<WikiPage> {
  const { page, actingUser, categoryLabel, reason } = params;
  const nextContent = prependReevaluationTemplate(page.content, {
    primaryCategoryLabel: categoryLabel || 'Revisão',
    combinedReason: reason.trim() || 'Conteúdo marcado pela administração para reavaliação.',
    primaryBotName: 'BotVerificadorCritérios',
  });

  const updatedPage = await savePage({
    slug: page.slug,
    title: page.title,
    content: nextContent,
    summary: `Predefinição "O conteúdo tem que ser reavaliado" aplicada no topo (${categoryLabel}).`,
    author: actingUser.username,
    authorId: actingUser.uid,
    namespace: page.namespace,
    user: actingUser,
  });

  await notifyArticleCreatorOnAction({
    page: updatedPage,
    category: 'bot_reavaliacao',
    topicTitle: `Artigo "${updatedPage.title}" marcado como "O conteúdo tem que ser reavaliado"`,
    details: `A administração aplicou a predefinição superior "O conteúdo tem que ser reavaliado" em "${updatedPage.title}".`,
    reason: reason.trim(),
    performedBy: actingUser.username,
    performedByUid: actingUser.uid,
    performedByRole: actingUser.isBureaucrat ? 'Burocrata' : 'Administrador',
    skipIfSelf: false,
  }).catch(() => {});

  return updatedPage;
}

/**
 * Runs a dedicated Wikimedia Foundation compliance scan across all articles (WZW.14.C.111618.7EA).
 */
export async function runWikimediaWikiBotScan(params: {
  actingUser: WikiUser;
  onProgress?: (done: number, total: number, currentTitle: string) => void;
}): Promise<BotPatrolBatchSummary> {
  return runExecutableBotApp({
    actingUser: params.actingUser,
    scope: 'all',
    botFilter: 'BotVerificadorWikimedia',
    onProgress: params.onProgress,
  });
}

/**
 * Removes the {{Alerta_Wikimedia}} banner after human administrative review (WZW.14.C.111618.7EA).
 */
export async function clearWikimediaAlertFromArticle(params: {
  page: WikiPage;
  actingUser: WikiUser;
  note?: string;
}): Promise<WikiPage> {
  const { page, actingUser, note } = params;
  const cleanedContent = stripWikimediaAlertTemplate(page.content);
  const finalSummary = note?.trim()
    ? `[${WIKIMEDIA_BOT_UPDATE_ID}] Alerta Wikimedia removido por ${actingUser.username}: ${note.trim()}`
    : `[${WIKIMEDIA_BOT_UPDATE_ID}] Alerta de conformidade Wikimedia Foundation removido após revisão de ${actingUser.username}.`;

  const updatedPage = await savePage({
    slug: page.slug,
    title: page.title,
    content: cleanedContent,
    summary: finalSummary.slice(0, 480),
    author: actingUser.username,
    authorId: actingUser.uid,
    namespace: page.namespace,
    user: actingUser,
  });

  await notifyArticleCreatorOnAction({
    page: updatedPage,
    category: 'edicao_artigo',
    topicTitle: `Alerta Wikimedia removido em "${updatedPage.title}" (${WIKIMEDIA_BOT_UPDATE_ID})`,
    details: `A predefinição {{Alerta_Wikimedia}} foi removida do artigo "${updatedPage.title}" após revisão editorial.`,
    reason: note?.trim() || 'Conformidade confirmada pela administração.',
    performedBy: actingUser.username,
    performedByUid: actingUser.uid,
    performedByRole: actingUser.isBureaucrat ? 'Burocrata' : 'Administrador',
    skipIfSelf: true,
  }).catch(() => {});

  return updatedPage;
}
