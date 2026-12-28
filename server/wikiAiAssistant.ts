import type { GoogleGenAI } from '@google/genai';
import type {
  AiAssistantRequest,
  AiAssistantResponse,
  AiAssistantTask,
  AiQuotaInfo,
  AiSourceCitation,
} from '../src/types/aiAssistant';
import {
  findLocalDuplicateCandidates,
  isSafeReferenceUrl,
} from '../src/utils/aiAssistantUtils';

const AI_MODEL = 'gemini-helium';
const MAX_CONTENT_CHARS = 18_000;
const MAX_AUX_TEXT_CHARS = 8_000;
const MAX_TOPIC_CHARS = 400;
const MAX_TITLE_CHARS = 200;
const MAX_QUOTA_BUCKETS = 3000;

const ALLOWED_TASKS: ReadonlySet<AiAssistantTask> = new Set([
  'draft_article',
  'grammar',
  'unsourced',
  'references',
  'contradictions',
  'summarize',
  'categories',
  'internal_links',
  'duplicates',
  'neutrality',
  'compare_sources',
  'translate',
]);

export function getDailyAiLimitPerUser(): number {
  const parsed = Number.parseInt(process.env.AI_DAILY_LIMIT_PER_USER || '40', 10);
  if (Number.isNaN(parsed) || parsed < 5 || parsed > 500) return 40;
  return parsed;
}

const dailyUsageBuckets = new Map<string, number>();

function getUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getUserAiQuota(uid: string, apiAvailable: boolean): AiQuotaInfo {
  const limit = getDailyAiLimitPerUser();
  const key = `${uid}:${getUtcDayKey()}`;
  const used = dailyUsageBuckets.get(key) ?? 0;
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    model: AI_MODEL,
    available: apiAvailable,
  };
}

function consumeUserAiQuota(uid: string): { allowed: boolean; quota: AiQuotaInfo } {
  const limit = getDailyAiLimitPerUser();
  const today = getUtcDayKey();
  if (dailyUsageBuckets.size >= MAX_QUOTA_BUCKETS) {
    for (const k of dailyUsageBuckets.keys()) {
      if (!k.endsWith(today)) {
        dailyUsageBuckets.delete(k);
      }
    }
    while (dailyUsageBuckets.size >= MAX_QUOTA_BUCKETS) {
      const oldest = dailyUsageBuckets.keys().next().value;
      if (!oldest) break;
      dailyUsageBuckets.delete(oldest);
    }
  }

  const key = `${uid}:${today}`;
  const used = dailyUsageBuckets.get(key) ?? 0;
  if (used >= limit) {
    return {
      allowed: false,
      quota: {
        used,
        limit,
        remaining: 0,
        model: AI_MODEL,
        available: true,
      },
    };
  }

  const nextUsed = used + 1;
  dailyUsageBuckets.set(key, nextUsed);
  return {
    allowed: true,
    quota: {
      used: nextUsed,
      limit,
      remaining: Math.max(0, limit - nextUsed),
      model: AI_MODEL,
      available: true,
    },
  };
}

function safeStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function safeStringArray(val: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  for (const item of val) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().slice(0, maxItemLen);
    if (clean) out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

const BASE_EPISTEMIC_INSTRUCTION = [
  'Você é o Assistente Editorial do Wiki WazzimaGiygg World (enciclopédia colaborativa em português do Brasil).',
  'REGRAS INEGOCIÁVEIS:',
  '1. Nunca invente referências bibliográficas, autores, livros, ISBNs, DOIs, datas de publicação ou URLs.',
  '2. Nunca afirme que sua própria resposta é fato comprovado; diferencie claramente informações presentes no texto de pontos que exigem verificação humana.',
  '3. Use tom enciclopédico, neutro, objetivo e imparcial (ponto de vista neutro).',
  '4. Preserve sintaxe MediaWiki/wikitexto (== Seção ==, [[link]], {{predefinição}}, <ref>...</ref>, [[Categoria:...]]) quando editar ou traduzir texto.',
  '5. Quando uma afirmação não tiver fonte fornecida pelo editor, sinalize claramente que precisa de fonte verificável (ex.: {{Carece de fontes}}).',
  '6. Nunca peça nem sugira publicação automática; o editor humano revisa tudo.',
].join('\n');

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = (raw || '').trim();
  if (!trimmed) return {};
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) return {};
    try {
      const parsed = JSON.parse(match[0]);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
}

export function validateAiAssistantRequest(rawBody: unknown):
  | { ok: true; data: AiAssistantRequest }
  | { ok: false; error: string } {
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;
  const task = body.task as AiAssistantTask;
  if (!ALLOWED_TASKS.has(task)) {
    return { ok: false, error: 'Tarefa de assistência de IA inválida ou não suportada.' };
  }

  const articleTitle = safeStr(body.articleTitle, MAX_TITLE_CHARS) || 'Artigo sem título';
  const content = safeStr(body.content, MAX_CONTENT_CHARS);
  const topicPrompt = safeStr(body.topicPrompt, MAX_TOPIC_CHARS);
  const targetLanguage = safeStr(body.targetLanguage, 60) || 'Inglês';
  const sourceLanguage = safeStr(body.sourceLanguage, 60) || 'Português (Brasil)';
  const sourceA = safeStr(body.sourceA, MAX_AUX_TEXT_CHARS);
  const sourceB = safeStr(body.sourceB, MAX_AUX_TEXT_CHARS);
  const existingCategories = safeStringArray(body.existingCategories, 80, 100);
  const existingSlugs = safeStringArray(body.existingSlugs, 250, 140);

  const candidatePages: Array<{ slug: string; title: string; snippet?: string }> = [];
  if (Array.isArray(body.candidatePages)) {
    for (const c of body.candidatePages.slice(0, 15)) {
      if (!c || typeof c !== 'object') continue;
      const obj = c as Record<string, unknown>;
      const slug = safeStr(obj.slug, 140);
      const title = safeStr(obj.title, 180);
      if (!slug || !title) continue;
      candidatePages.push({
        slug,
        title,
        snippet: safeStr(obj.snippet, 400) || undefined,
      });
    }
  }

  if (task === 'draft_article' && !topicPrompt && content.length < 10) {
    return { ok: false, error: 'Informe o tema ou instruções básicas para estruturar o rascunho do artigo.' };
  }
  if (task === 'compare_sources' && (!sourceA || !sourceB)) {
    return { ok: false, error: 'Cole o texto das duas fontes (Fonte A e Fonte B) para comparação.' };
  }
  if (
    task !== 'draft_article' &&
    task !== 'compare_sources' &&
    task !== 'references' &&
    content.length < 10
  ) {
    return { ok: false, error: 'O editor precisa conter pelo menos 10 caracteres de texto para análise.' };
  }

  return {
    ok: true,
    data: {
      task,
      articleTitle,
      content,
      topicPrompt,
      targetLanguage,
      sourceLanguage,
      sourceA,
      sourceB,
      existingCategories,
      existingSlugs,
      candidatePages,
    },
  };
}

function buildDisclaimer(task: AiAssistantTask): string {
  if (task === 'references') {
    return 'Links sugeridos a partir de busca externa. A IA não garante a confiabilidade editorial de cada fonte — abra, leia e verifique manualmente antes de citar.';
  }
  return 'Conteúdo sugerido por inteligência artificial (não verificado). Revise fatos, neutralidade e fontes manualmente antes de publicar.';
}

async function runGroundedReferenceSearch(
  ai: GoogleGenAI,
  req: AiAssistantRequest
): Promise<Partial<AiAssistantResponse>> {
  const queryFocus = req.topicPrompt || req.articleTitle;
  const excerpt = req.content.slice(0, 1200);
  const prompt = [
    `Tarefa: Buscar fontes públicas reais e verificáveis para embasar o artigo "${req.articleTitle}" no Wiki WazzimaGiygg World.`,
    `Foco da busca: ${queryFocus}`,
    excerpt ? `Trecho atual do rascunho:\n${excerpt}` : '',
    'Liste em português até 6 pontos que precisam de referência e indique fontes encontradas pela busca.',
    'NUNCA invente URLs, livros, DOIs ou autores que não estejam nos resultados da busca.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const interaction = await ai.interactions.create({
    model: AI_MODEL,
    input: prompt,
    system_instruction: BASE_EPISTEMIC_INSTRUCTION,
    tools: [{ type: 'google_search' }],
    store: false,
  });

  const seenUrls = new Set<string>();
  const sources: AiSourceCitation[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && isSafeReferenceUrl(ann.url)) {
              const cleanUrl = ann.url.trim();
              if (seenUrls.has(cleanUrl)) continue;
              seenUrls.add(cleanUrl);
              sources.push({
                url: cleanUrl,
                title: (ann.title || cleanUrl).slice(0, 160),
                verifiedByHuman: false,
              });
            }
          }
        }
      }
    }
  }

  return {
    explanation:
      interaction.output_text?.trim() ||
      'A busca externa foi concluída. Confira as fontes retornadas abaixo antes de citá-las no artigo.',
    sources: sources.slice(0, 12),
    warnings: [
      sources.length === 0
        ? 'Nenhuma fonte externa direta foi retornada pela busca. Tente refinar o termo de pesquisa.'
        : 'Nenhuma das fontes acima foi validada editorialmente. Abra os links para confirmar autoria e precisão.',
    ],
  };
}

export async function runWikiAiAssistant(params: {
  ai: GoogleGenAI;
  uid: string;
  request: AiAssistantRequest;
}): Promise<{ status: number; body: AiAssistantResponse | { error: string; quota?: AiQuotaInfo } }> {
  const quotaCheck = consumeUserAiQuota(params.uid);
  if (!quotaCheck.allowed) {
    return {
      status: 429,
      body: {
        error: `Limite diário de assistência de IA atingido (${quotaCheck.quota.used}/${quotaCheck.quota.limit}). Tente novamente amanhã.`,
        quota: quotaCheck.quota,
      },
    };
  }

  const { ai, request: req } = params;

  try {
    if (req.task === 'references') {
      const grounded = await runGroundedReferenceSearch(ai, req);
      return {
        status: 200,
        body: {
          task: req.task,
          model: AI_MODEL,
          generatedAt: new Date().toISOString(),
          epistemicStatus: 'nao_verificado_ia',
          disclaimer: buildDisclaimer(req.task),
          explanation: grounded.explanation || '',
          warnings: grounded.warnings || [],
          sources: grounded.sources || [],
          quota: quotaCheck.quota,
        },
      };
    }

    const baseEnvelope = {
      task: req.task,
      model: AI_MODEL,
      generatedAt: new Date().toISOString(),
      epistemicStatus: 'nao_verificado_ia' as const,
      disclaimer: buildDisclaimer(req.task),
      quota: quotaCheck.quota,
    };

    const existingCatsList = req.existingCategories?.slice(0, 60).join(', ') || '(não informado)';
    const existingSlugsList = req.existingSlugs?.slice(0, 180).join(', ') || '(não informado)';

    const callJson = async (
      prompt: string,
      schema: Record<string, unknown>,
      thinkingLevel: 'low' | 'medium' = 'low'
    ): Promise<Record<string, unknown>> => {
      const interaction = await ai.interactions.create({
        model: AI_MODEL,
        input: prompt,
        system_instruction: BASE_EPISTEMIC_INSTRUCTION,
        generation_config: { thinking_level: thinkingLevel },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
        store: false,
      });
      return extractJsonObject(interaction.output_text || '{}');
    };

    switch (req.task) {
      case 'draft_article': {
        const data = await callJson(
          [
            `Crie um RASCUNHO ESTRUTURAL enciclopédico em wikitexto para o artigo "${req.articleTitle}".`,
            req.topicPrompt ? `Escopo solicitado pelo editor: ${req.topicPrompt}` : '',
            req.content ? `Notas/rascunho já existentes:\n${req.content}` : '',
            'Use seções == ... == neutras, uma seção == Ver também == e == Referências == com <references />.',
            'NÃO invente fatos, datas específicas ou referências; marque pontos a confirmar com {{Carece de fontes}}.',
            `Categorias existentes na wiki (priorize apenas se pertinentes): ${existingCatsList}`,
          ]
            .filter(Boolean)
            .join('\n\n'),
          {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              suggestedWikitext: { type: 'string' },
              warnings: { type: 'array', items: { type: 'string' } },
              changes: { type: 'array', items: { type: 'string' } },
            },
            required: ['explanation', 'suggestedWikitext', 'warnings'],
          }
        );
        return {
          status: 200,
          body: {
            ...baseEnvelope,
            explanation: String(data.explanation || 'Rascunho estrutural gerado para revisão humana.'),
            suggestedWikitext: String(data.suggestedWikitext || ''),
            warnings: safeStringArray(data.warnings, 10, 300),
            changes: safeStringArray(data.changes, 12, 220),
          },
        };
      }

      case 'grammar': {
        const data = await callJson(
          [
            `Revise gramática, ortografia (Acordo Ortográfico PT-BR), pontuação e clareza do artigo "${req.articleTitle}".`,
            'Preserve integralmente a sintaxe MediaWiki ([[links]], {{predefinições}}, <ref>...</ref>, [[Categoria:...]], títulos == ... ==). Não altere fatos.',
            `Wikitexto original:\n${req.content}`,
          ].join('\n\n'),
          {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              suggestedWikitext: { type: 'string' },
              changes: { type: 'array', items: { type: 'string' } },
              warnings: { type: 'array', items: { type: 'string' } },
            },
            required: ['explanation', 'suggestedWikitext', 'changes', 'warnings'],
          }
        );
        return {
          status: 200,
          body: {
            ...baseEnvelope,
            explanation: String(data.explanation || 'Revisão gramatical concluída.'),
            suggestedWikitext: String(data.suggestedWikitext || req.content),
            changes: safeStringArray(data.changes, 20, 220),
            warnings: safeStringArray(data.warnings, 10, 300),
          },
        };
      }

      case 'unsourced':
      case 'contradictions':
      case 'neutrality': {
        const taskPrompt =
          req.task === 'unsourced'
            ? `Analise o artigo "${req.articleTitle}" e identifique afirmações factuais, datas, números, citações ou alegações que NÃO possuem tag <ref> ou fonte explícita no próprio texto.`
            : req.task === 'contradictions'
            ? `Analise cuidadosamente o artigo "${req.articleTitle}" em busca de possíveis contradições internas (datas conflitantes, números divergentes, definições incompatíveis ou afirmações opostas entre seções).`
            : `Analise o artigo "${req.articleTitle}" quanto ao ponto de vista neutro (imparcialidade enciclopédica). Aponte linguagem promocional, adjetivos opinativos, generalizações ou viés e proponha reescritas neutras.`;

        const data = await callJson(
          `${taskPrompt}\n\nWikitexto:\n${req.content}`,
          {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              findings: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    excerpt: { type: 'string' },
                    issue: { type: 'string' },
                    suggestion: { type: 'string' },
                    severity: { type: 'string', enum: ['baixa', 'media', 'alta'] },
                  },
                  required: ['excerpt', 'issue', 'suggestion', 'severity'],
                },
              },
              warnings: { type: 'array', items: { type: 'string' } },
            },
            required: ['explanation', 'findings', 'warnings'],
          },
          req.task === 'contradictions' ? 'medium' : 'low'
        );

        const rawFindings = Array.isArray(data.findings) ? data.findings : [];
        const findings = rawFindings.slice(0, 15).map(item => {
          const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          const sev = obj.severity === 'alta' || obj.severity === 'baixa' ? obj.severity : 'media';
          return {
            excerpt: safeStr(obj.excerpt, 280),
            issue: safeStr(obj.issue, 400),
            suggestion: safeStr(obj.suggestion, 500),
            severity: sev as 'baixa' | 'media' | 'alta',
            verificationStatus: 'nao_verificado_ia' as const,
          };
        });

        return {
          status: 200,
          body: {
            ...baseEnvelope,
            explanation: String(data.explanation || 'Análise concluída.'),
            findings,
            warnings: safeStringArray(data.warnings, 10, 300),
          },
        };
      }

      case 'summarize': {
        const data = await callJson(
          [
            `Produza um resumo enciclopédico neutro e conciso (2 a 4 frases) para o artigo "${req.articleTitle}", baseado EXCLUSIVAMENTE no texto fornecido.`,
            'Não acrescente fatos externos nem invente referências.',
            `Texto:\n${req.content}`,
          ].join('\n\n'),
          {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              summaryText: { type: 'string' },
              changes: { type: 'array', items: { type: 'string' } },
              warnings: { type: 'array', items: { type: 'string' } },
            },
            required: ['explanation', 'summaryText', 'warnings'],
          }
        );
        return {
          status: 200,
          body: {
            ...baseEnvelope,
            explanation: String(data.explanation || 'Resumo gerado com base apenas no texto fornecido.'),
            summaryText: String(data.summaryText || ''),
            changes: safeStringArray(data.changes, 10, 220),
            warnings: safeStringArray(data.warnings, 8, 300),
          },
        };
      }

      case 'categories': {
        const data = await callJson(
          [
            `Sugira até 6 categorias adequadas para o artigo "${req.articleTitle}".`,
            `Priorize categorias já existentes na wiki: ${existingCatsList}`,
            'Para cada categoria indique se ela existe na lista acima.',
            `Texto:\n${req.content.slice(0, 8000)}`,
          ].join('\n\n'),
          {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              categories: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string' },
                    existsInWiki: { type: 'boolean' },
                    reason: { type: 'string' },
                  },
                  required: ['category', 'existsInWiki', 'reason'],
                },
              },
              warnings: { type: 'array', items: { type: 'string' } },
            },
            required: ['explanation', 'categories', 'warnings'],
          }
        );
        const existingLower = new Set((req.existingCategories || []).map(c => c.toLowerCase()));
        const categories = (Array.isArray(data.categories) ? data.categories : [])
          .slice(0, 8)
          .map(item => {
            const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
            const cat = safeStr(obj.category, 100).replace(/^Categoria:/i, '');
            return {
              category: cat,
              existsInWiki: existingLower.has(cat.toLowerCase()) || Boolean(obj.existsInWiki),
              reason: safeStr(obj.reason, 220),
            };
          })
          .filter(c => Boolean(c.category));

        return {
          status: 200,
          body: {
            ...baseEnvelope,
            explanation: String(data.explanation || 'Sugestões de categorias prontas para revisão.'),
            categories,
            warnings: safeStringArray(data.warnings, 8, 300),
          },
        };
      }

      case 'internal_links': {
        const data = await callJson(
          [
            `Identifique termos do artigo "${req.articleTitle}" que podem ser transformados em ligações internas [[Artigo|termo]].`,
            `Use EXCLUSIVAMENTE destinos existentes desta lista de páginas da wiki: ${existingSlugsList}`,
            'Não invente artigos inexistentes.',
            `Texto:\n${req.content.slice(0, 10_000)}`,
          ].join('\n\n'),
          {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              internalLinks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    term: { type: 'string' },
                    targetSlug: { type: 'string' },
                    reason: { type: 'string' },
                  },
                  required: ['term', 'targetSlug', 'reason'],
                },
              },
              warnings: { type: 'array', items: { type: 'string' } },
            },
            required: ['explanation', 'internalLinks', 'warnings'],
          }
        );

        const slugSet = new Set((req.existingSlugs || []).map(s => s.toLowerCase()));
        const internalLinks = (Array.isArray(data.internalLinks) ? data.internalLinks : [])
          .slice(0, 12)
          .map(item => {
            const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
            const targetSlug = safeStr(obj.targetSlug, 140);
            const normalized = targetSlug.replace(/\s+/g, '_').toLowerCase();
            return {
              term: safeStr(obj.term, 100),
              targetSlug,
              existsInWiki: slugSet.has(targetSlug.toLowerCase()) || slugSet.has(normalized),
              reason: safeStr(obj.reason, 220),
            };
          })
          .filter(l => l.term && l.targetSlug && l.existsInWiki);

        return {
          status: 200,
          body: {
            ...baseEnvelope,
            explanation: String(data.explanation || 'Sugestões de ligações internas verificadas contra o índice atual.'),
            internalLinks,
            warnings: safeStringArray(data.warnings, 8, 300),
          },
        };
      }

      case 'duplicates': {
        const localMatches = findLocalDuplicateCandidates({
          currentSlug: req.articleTitle.replace(/\s+/g, '_'),
          currentTitle: req.articleTitle,
          existingSlugs: req.existingSlugs || [],
        });

        const data = await callJson(
          [
            `Avalie possível sobreposição de tema/conteúdo do artigo "${req.articleTitle}" com as páginas existentes da wiki.`,
            `Lista de páginas existentes (amostra): ${existingSlugsList}`,
            req.candidatePages?.length
              ? `Candidatas detalhadas:\n${req.candidatePages.map(c => `- ${c.title} (${c.slug}): ${c.snippet || ''}`).join('\n')}`
              : '',
            `Resumo do artigo atual:\n${req.content.slice(0, 6000)}`,
          ]
            .filter(Boolean)
            .join('\n\n'),
          {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              duplicates: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    slug: { type: 'string' },
                    overlapPercent: { type: 'number' },
                    reason: { type: 'string' },
                  },
                  required: ['title', 'slug', 'overlapPercent', 'reason'],
                },
              },
              warnings: { type: 'array', items: { type: 'string' } },
            },
            required: ['explanation', 'duplicates', 'warnings'],
          }
        );

        const aiMatches = (Array.isArray(data.duplicates) ? data.duplicates : [])
          .slice(0, 8)
          .map(item => {
            const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
            const pct = Number(obj.overlapPercent);
            return {
              title: safeStr(obj.title, 180),
              slug: safeStr(obj.slug, 140),
              overlapPercent: Number.isFinite(pct) ? Math.min(100, Math.max(0, Math.round(pct))) : 0,
              reason: safeStr(obj.reason, 260),
            };
          })
          .filter(m => m.title && m.slug);

        const mergedBySlug = new Map<string, typeof localMatches[number]>();
        for (const m of [...localMatches, ...aiMatches]) {
          const key = m.slug.toLowerCase();
          if (!mergedBySlug.has(key) || (mergedBySlug.get(key)!.overlapPercent < m.overlapPercent)) {
            mergedBySlug.set(key, m);
          }
        }

        return {
          status: 200,
          body: {
            ...baseEnvelope,
            explanation: String(data.explanation || 'Verificação de duplicidade concluída.'),
            duplicates: Array.from(mergedBySlug.values()).sort((a, b) => b.overlapPercent - a.overlapPercent).slice(0, 10),
            warnings: safeStringArray(data.warnings, 8, 300),
          },
        };
      }

      case 'compare_sources': {
        const data = await callJson(
          [
            `Compare objetivamente as duas fontes abaixo sobre "${req.articleTitle}".`,
            'Identifique: (1) pontos de convergência, (2) divergências explícitas, (3) alegações presentes em apenas uma fonte sem confirmação e (4) uma síntese neutra em português que cite apenas "Fonte A" e "Fonte B" (sem inventar dados externos).',
            `--- FONTE A ---\n${req.sourceA}`,
            `--- FONTE B ---\n${req.sourceB}`,
          ].join('\n\n'),
          {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              agreements: { type: 'array', items: { type: 'string' } },
              divergences: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    topic: { type: 'string' },
                    sourceA: { type: 'string' },
                    sourceB: { type: 'string' },
                    note: { type: 'string' },
                  },
                  required: ['topic', 'sourceA', 'sourceB', 'note'],
                },
              },
              unverifiedClaims: { type: 'array', items: { type: 'string' } },
              neutralSynthesis: { type: 'string' },
              warnings: { type: 'array', items: { type: 'string' } },
            },
            required: ['explanation', 'agreements', 'divergences', 'unverifiedClaims', 'neutralSynthesis', 'warnings'],
          },
          'medium'
        );

        const divergences = (Array.isArray(data.divergences) ? data.divergences : [])
          .slice(0, 12)
          .map(item => {
            const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
            return {
              topic: safeStr(obj.topic, 160),
              sourceA: safeStr(obj.sourceA, 350),
              sourceB: safeStr(obj.sourceB, 350),
              note: safeStr(obj.note, 350),
            };
          });

        return {
          status: 200,
          body: {
            ...baseEnvelope,
            explanation: String(data.explanation || 'Comparação entre fontes concluída.'),
            comparison: {
              agreements: safeStringArray(data.agreements, 12, 300),
              divergences,
              unverifiedClaims: safeStringArray(data.unverifiedClaims, 12, 300),
              neutralSynthesis: String(data.neutralSynthesis || ''),
            },
            warnings: safeStringArray(data.warnings, 10, 300),
          },
        };
      }

      case 'translate': {
        const data = await callJson(
          [
            `Traduza o wikitexto abaixo de "${req.sourceLanguage}" para "${req.targetLanguage}".`,
            'Preserve integralmente a formatação MediaWiki (== títulos ==, [[links]], {{predefinições}}, <ref>...</ref>, tabelas e listas).',
            'Não altere URLs nem nomes de tags XML.',
            `Wikitexto:\n${req.content}`,
          ].join('\n\n'),
          {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              suggestedWikitext: { type: 'string' },
              warnings: { type: 'array', items: { type: 'string' } },
            },
            required: ['explanation', 'suggestedWikitext', 'warnings'],
          }
        );
        return {
          status: 200,
          body: {
            ...baseEnvelope,
            explanation: String(data.explanation || `Tradução para ${req.targetLanguage} concluída para revisão humana.`),
            suggestedWikitext: String(data.suggestedWikitext || ''),
            warnings: safeStringArray(data.warnings, 8, 300),
          },
        };
      }
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido ao consultar Gemini.';
    console.error('Wiki AI Assistant error:', message);
    return {
      status: 500,
      body: {
        error: 'Não foi possível concluir a assistência de IA no momento. Verifique sua cota e tente novamente.',
        quota: quotaCheck.quota,
      },
    };
  }
}
