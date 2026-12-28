import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  Check,
  Copy,
  FileSearch,
  Globe,
  Languages,
  Link2,
  Loader2,
  Scale,
  SearchCheck,
  ShieldAlert,
  Sparkles,
  SpellCheck2,
  Tags,
  Trash2,
  Wand2,
  X,
  FileText,
  GitCompareArrows,
  ExternalLink,
} from 'lucide-react';
import {
  AI_TASK_LABELS,
  type AiAssistantResponse,
  type AiAssistantTask,
  type AiQuotaInfo,
} from '../../types/aiAssistant';
import {
  applyInternalLinkSuggestion,
  buildReferenceWikitextFromSource,
  detectLocalUnsourcedHints,
  findLocalDuplicateCandidates,
  isSafeReferenceUrl,
  mergeSuggestedCategories,
} from '../../utils/aiAssistantUtils';
import {
  callWikiAiAssistant,
  fetchAiQuota,
  WikiAiServiceError,
} from '../../services/wikiAiService';
import { computeRevisionDiff } from '../../core/diff';
import { DiffViewer } from './DiffViewer';

interface EditorAiAssistantPanelProps {
  articleTitle: string;
  currentSlug: string;
  wikitext: string;
  existingPageSlugs: Set<string>;
  existingCategories: string[];
  disabledExtensionIds?: string[];
  onApplyContent: (nextWikitext: string, task: AiAssistantTask) => void;
  onInsertSnippet: (snippet: string, task: AiAssistantTask) => void;
  onClose: () => void;
}

interface TaskDefinition {
  id: AiAssistantTask;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TASK_GROUPS: Array<{ label: string; tasks: TaskDefinition[] }> = [
  {
    label: 'Criar & Reescrever',
    tasks: [
      {
        id: 'draft_article',
        shortLabel: 'Criar artigo',
        description: 'Gera um rascunho enciclopédico estruturado com marcações para revisão e fontes.',
        icon: Wand2,
      },
      {
        id: 'summarize',
        shortLabel: 'Resumir',
        description: 'Condensa artigos extensos em resumo claro e propõe uma seção de introdução.',
        icon: FileText,
      },
      {
        id: 'translate',
        shortLabel: 'Traduzir',
        description: 'Traduz preservando a sintaxe MediaWiki, links, predefinições e citações.',
        icon: Languages,
      },
    ],
  },
  {
    label: 'Revisar & Qualidade',
    tasks: [
      {
        id: 'grammar',
        shortLabel: 'Gramática',
        description: 'Corrige ortografia, concordância e pontuação sem alterar os fatos do texto.',
        icon: SpellCheck2,
      },
      {
        id: 'neutrality',
        shortLabel: 'Neutralidade',
        description: 'Aponta linguagem parcial, adjetivos opinativos ou viés no texto.',
        icon: Scale,
      },
      {
        id: 'contradictions',
        shortLabel: 'Contradições',
        description: 'Sinaliza possíveis inconsistências internas de datas, números ou afirmações.',
        icon: AlertTriangle,
      },
    ],
  },
  {
    label: 'Fontes & Fatos',
    tasks: [
      {
        id: 'unsourced',
        shortLabel: 'Sem fontes',
        description: 'Localiza afirmações factuais sem citação <ref> (com triagem local gratuita).',
        icon: SearchCheck,
      },
      {
        id: 'references',
        shortLabel: 'Referências',
        description: 'Busca fontes reais na web via Google Search sem inventar bibliografia.',
        icon: Globe,
      },
      {
        id: 'compare_sources',
        shortLabel: 'Comparar fontes',
        description: 'Compara duas fontes fornecidas por você, destacando convergências e divergências.',
        icon: GitCompareArrows,
      },
    ],
  },
  {
    label: 'Estrutura & Wiki',
    tasks: [
      {
        id: 'categories',
        shortLabel: 'Categorias',
        description: 'Sugere categorias da enciclopédia adequadas ao assunto do verbete.',
        icon: Tags,
      },
      {
        id: 'internal_links',
        shortLabel: 'Links internos',
        description: 'Sugere ligações [[...]] para verbetes relacionados no Wiki.',
        icon: Link2,
      },
      {
        id: 'duplicates',
        shortLabel: 'Duplicados',
        description: 'Verifica títulos e temas semelhantes já existentes na enciclopédia.',
        icon: FileSearch,
      },
    ],
  },
];

const LANGUAGE_OPTIONS = [
  'Português (Brasil)',
  'Inglês',
  'Espanhol',
  'Francês',
  'Alemão',
  'Italiano',
  'Japonês',
];

function severityBadgeClass(severity: 'baixa' | 'media' | 'alta'): string {
  if (severity === 'alta') {
    return 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-200 border-red-300 dark:border-red-800';
  }
  if (severity === 'media') {
    return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-800';
  }
  return 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border-sky-300 dark:border-sky-800';
}

export const EditorAiAssistantPanel: React.FC<EditorAiAssistantPanelProps> = ({
  articleTitle,
  currentSlug,
  wikitext,
  existingPageSlugs,
  existingCategories,
  disabledExtensionIds,
  onApplyContent,
  onInsertSnippet,
  onClose,
}) => {
  const [selectedTask, setSelectedTask] = useState<AiAssistantTask>('grammar');
  const [topicPrompt, setTopicPrompt] = useState('');
  const [sourceLanguage, setSourceLanguage] = useState('Português (Brasil)');
  const [targetLanguage, setTargetLanguage] = useState('Inglês');
  const [sourceA, setSourceA] = useState('');
  const [sourceB, setSourceB] = useState('');

  const [quota, setQuota] = useState<AiQuotaInfo | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AiAssistantResponse | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAiQuota()
      .then(info => {
        if (!active) return;
        setQuota(info);
        setQuotaError(null);
      })
      .catch(err => {
        if (!active) return;
        setQuotaError(err instanceof Error ? err.message : 'Cota indisponível no momento.');
      });
    return () => {
      active = false;
    };
  }, []);

  const existingSlugsArray = useMemo(() => Array.from(existingPageSlugs), [existingPageSlugs]);

  const localUnsourcedHints = useMemo(
    () => (selectedTask === 'unsourced' ? detectLocalUnsourcedHints(wikitext) : []),
    [selectedTask, wikitext]
  );

  const localDuplicateCandidates = useMemo(
    () =>
      selectedTask === 'duplicates'
        ? findLocalDuplicateCandidates({
            currentSlug,
            currentTitle: articleTitle,
            existingSlugs: existingSlugsArray,
          })
        : [],
    [selectedTask, currentSlug, articleTitle, existingSlugsArray]
  );

  const currentTaskMeta = useMemo(
    () =>
      TASK_GROUPS.flatMap(g => g.tasks).find(t => t.id === selectedTask) ||
      TASK_GROUPS[0].tasks[0],
    [selectedTask]
  );

  const diffRows = useMemo(() => {
    if (!result?.suggestedWikitext) return [];
    return computeRevisionDiff(wikitext, result.suggestedWikitext);
  }, [wikitext, result?.suggestedWikitext]);

  const showNotice = (msg: string) => {
    setFeedbackNotice(msg);
    window.setTimeout(() => {
      setFeedbackNotice(prev => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleSelectTask = (task: AiAssistantTask) => {
    setSelectedTask(task);
    setErrorMessage(null);
    setResult(null);
    setSelectedCategories([]);
    setFeedbackNotice(null);
  };

  const handleRunTask = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setFeedbackNotice(null);
    setResult(null);

    try {
      const candidatePages =
        selectedTask === 'duplicates'
          ? localDuplicateCandidates.map(d => ({ slug: d.slug, title: d.title }))
          : undefined;

      const { response } = await callWikiAiAssistant({
        task: selectedTask,
        articleTitle,
        content: wikitext,
        topicPrompt: topicPrompt.trim() || undefined,
        sourceLanguage: selectedTask === 'translate' ? sourceLanguage : undefined,
        targetLanguage: selectedTask === 'translate' ? targetLanguage : undefined,
        sourceA: selectedTask === 'compare_sources' ? sourceA.trim() : undefined,
        sourceB: selectedTask === 'compare_sources' ? sourceB.trim() : undefined,
        existingCategories:
          selectedTask === 'categories' || selectedTask === 'draft_article'
            ? existingCategories.slice(0, 80)
            : undefined,
        existingSlugs:
          selectedTask === 'internal_links' || selectedTask === 'duplicates'
            ? existingSlugsArray.slice(0, 250)
            : undefined,
        candidatePages,
      });

      setResult(response);
      setQuota(response.quota);
      setQuotaError(null);
      if (response.categories && response.categories.length > 0) {
        setSelectedCategories(response.categories.slice(0, 5).map(c => c.category));
      } else {
        setSelectedCategories([]);
      }
    } catch (err: unknown) {
      if (err instanceof WikiAiServiceError) {
        setErrorMessage(err.message);
        if (err.quota) setQuota(err.quota);
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : 'Erro ao executar o Assistente de IA.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyFullWikitext = (nextWikitext: string, task: AiAssistantTask) => {
    onApplyContent(nextWikitext, task);
    showNotice('Sugestão aplicada ao rascunho no editor. Revise antes de publicar.');
  };

  const handleApplySelectedCategories = () => {
    if (selectedCategories.length === 0) return;
    const nextWikitext = mergeSuggestedCategories(wikitext, selectedCategories);
    onApplyContent(nextWikitext, 'categories');
    showNotice(
      `${selectedCategories.length} categoria(s) adicionada(s) ao rascunho. Revise antes de publicar.`
    );
  };

  const handleApplySingleLink = (term: string, targetSlug: string) => {
    const nextWikitext = applyInternalLinkSuggestion(wikitext, term, targetSlug);
    if (nextWikitext === wikitext) {
      showNotice(`O termo "${term}" não foi encontrado fora de links/títulos no texto atual.`);
      return;
    }
    onApplyContent(nextWikitext, 'internal_links');
    showNotice(`Ligação interna aplicada para "${term}" no rascunho.`);
  };

  const handleInsertReference = (url: string, title: string) => {
    const snippet = buildReferenceWikitextFromSource(url, title);
    if (!snippet) return;
    onInsertSnippet(snippet, 'references');
    showNotice('Tag <ref> inserida no cursor do editor. Confirme o conteúdo da fonte antes de salvar.');
  };

  const handleCopySummary = (text: string) => {
    if (!navigator.clipboard) return;
    navigator.clipboard
      .writeText(text)
      .then(() => showNotice('Texto copiado para a área de transferência.'))
      .catch(() => showNotice('Não foi possível copiar automaticamente.'));
  };

  const toggleCategory = (name: string) => {
    setSelectedCategories(prev =>
      prev.includes(name) ? prev.filter(item => item !== name) : [...prev, name]
    );
  };

  const quotaReached = Boolean(quota && quota.remaining <= 0);
  const apiUnavailable = Boolean(quota && !quota.available);

  return (
    <section
      aria-label="Assistente Editorial de Inteligência Artificial"
      className="bg-indigo-50/50 dark:bg-indigo-950/20 border-x border-b border-indigo-300/80 dark:border-indigo-800/70 text-xs text-gray-800 dark:text-gray-200 p-3 space-y-3"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-indigo-200/80 dark:border-indigo-800/60">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-bold text-sm text-gray-900 dark:text-gray-100">
              Assistente Editorial de IA
            </h3>
            {quota && (
              <span
                className={`px-1.5 py-0.5 rounded border text-[11px] font-medium ${
                  quotaReached
                    ? 'bg-red-100 dark:bg-red-950/70 border-red-300 dark:border-red-800 text-red-800 dark:text-red-200'
                    : 'bg-white dark:bg-gray-900 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200'
                }`}
              >
                {quota.used}/{quota.limit} hoje · {quota.model}
              </span>
            )}
          </div>
          <p className="text-[11px] text-gray-600 dark:text-gray-400">
            Apoio editorial opcional com revisão humana obrigatória. Edições assistidas são
            registradas automaticamente no resumo da revisão.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 cursor-pointer"
          aria-label="Fechar Assistente de IA"
          title="Fechar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Persistent epistemic safety banner */}
      <div className="flex items-start gap-2 p-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/70 text-[11px] text-amber-950 dark:text-amber-100">
        <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold">
            Conteúdo não verificado até revisão humana — a IA nunca publica artigos sozinha.
          </p>
          <p>
            Confira fatos, datas e fontes reais antes de salvar. Referências bibliográficas nunca
            são inventadas; apenas URLs retornadas por busca externa aparecem para verificação.
          </p>
        </div>
      </div>

      {quotaError && (
        <div className="p-2 rounded bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-[11px] text-red-800 dark:text-red-200">
          {quotaError}
        </div>
      )}

      {apiUnavailable && (
        <div className="p-2 rounded bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-[11px] text-red-800 dark:text-red-200">
          A chave GEMINI_API_KEY não está configurada no servidor. As triagens locais gratuitas
          (Sem fontes e Duplicados) continuam disponíveis abaixo.
        </div>
      )}

      {/* Task selector grouped into 4 clear categories */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {TASK_GROUPS.map(group => (
          <div
            key={group.label}
            className="bg-white/80 dark:bg-gray-900/70 border border-indigo-200/70 dark:border-indigo-900/60 rounded p-2 space-y-1.5"
          >
            <div className="text-[10px] font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
              {group.label}
            </div>
            <div className="flex flex-col gap-1">
              {group.tasks.map(task => {
                const Icon = task.icon;
                const active = selectedTask === task.id;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => handleSelectTask(task.id)}
                    className={`w-full flex items-center gap-1.5 px-2 py-1 rounded text-left text-[11px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-700'
                        : 'bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{task.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Selected task form */}
      <form
        onSubmit={handleRunTask}
        className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded p-3 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold text-gray-900 dark:text-gray-100">
              {AI_TASK_LABELS[selectedTask]}
            </div>
            <p className="text-[11px] text-gray-600 dark:text-gray-400">
              {currentTaskMeta.description}
            </p>
          </div>
          <span className="text-[11px] text-gray-500">
            Artigo: <strong className="text-gray-700 dark:text-gray-300">{articleTitle}</strong>
          </span>
        </div>

        {(selectedTask === 'draft_article' || selectedTask === 'references') && (
          <div>
            <label className="block text-[11px] font-medium text-gray-700 dark:text-gray-300 mb-1">
              {selectedTask === 'draft_article'
                ? 'Tema, escopo ou fatos já conhecidos (obrigatório se o editor estiver vazio):'
                : 'Foco opcional da busca por fontes (ex.: data de fundação, estudo específico):'}
            </label>
            <textarea
              value={topicPrompt}
              onChange={e => setTopicPrompt(e.target.value)}
              rows={2}
              maxLength={400}
              placeholder={
                selectedTask === 'draft_article'
                  ? 'Ex.: História e arquitetura do projeto X, principais características e impacto...'
                  : 'Deixe em branco para usar o título e o conteúdo do artigo.'
              }
              className="w-full p-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
          </div>
        )}

        {selectedTask === 'translate' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px]">
              <span className="font-medium text-gray-700 dark:text-gray-300">Idioma de origem</span>
              <select
                value={sourceLanguage}
                onChange={e => setSourceLanguage(e.target.value)}
                className="w-full p-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              >
                {LANGUAGE_OPTIONS.map(lang => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-medium text-gray-700 dark:text-gray-300">Idioma de destino</span>
              <select
                value={targetLanguage}
                onChange={e => setTargetLanguage(e.target.value)}
                className="w-full p-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              >
                {LANGUAGE_OPTIONS.map(lang => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {selectedTask === 'compare_sources' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px]">
              <span className="font-medium text-gray-700 dark:text-gray-300">Fonte A</span>
              <textarea
                value={sourceA}
                onChange={e => setSourceA(e.target.value)}
                rows={4}
                maxLength={8000}
                placeholder="Cole o trecho da primeira fonte para comparação..."
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="font-medium text-gray-700 dark:text-gray-300">Fonte B</span>
              <textarea
                value={sourceB}
                onChange={e => setSourceB(e.target.value)}
                rows={4}
                maxLength={8000}
                placeholder="Cole o trecho da segunda fonte para comparação..."
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-gray-500">
            {wikitext.length.toLocaleString('pt-BR')} caracteres no editor atual
          </span>
          <div className="flex items-center gap-2">
            {result && (
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setSelectedCategories([]);
                  setFeedbackNotice(null);
                }}
                className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Descartar
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading || quotaReached || apiUnavailable}
              className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Analisando...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Executar análise
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Instant free local triage for unsourced claims */}
      {selectedTask === 'unsourced' && localUnsourcedHints.length > 0 && !result && (
        <div className="bg-white dark:bg-gray-900 border border-amber-200 dark:border-amber-900/60 rounded p-2.5 space-y-1.5">
          <div className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
            <BookOpenCheck className="w-3.5 h-3.5" />
            Triagem local imediata (sem custo de API): {localUnsourcedHints.length} trecho(s)
          </div>
          <ul className="space-y-1.5">
            {localUnsourcedHints.slice(0, 6).map((hint, idx) => (
              <li
                key={idx}
                className="p-2 rounded bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 space-y-0.5"
              >
                <p className="font-mono text-[11px] text-gray-800 dark:text-gray-200">
                  “{hint.excerpt}”
                </p>
                <p className="text-[11px] text-amber-900 dark:text-amber-200">{hint.issue}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Instant free local triage for duplicates */}
      {selectedTask === 'duplicates' && localDuplicateCandidates.length > 0 && !result && (
        <div className="bg-white dark:bg-gray-900 border border-sky-200 dark:border-sky-900/60 rounded p-2.5 space-y-1.5">
          <div className="font-semibold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
            <FileSearch className="w-3.5 h-3.5" />
            Títulos semelhantes encontrados localmente (sem custo de API):
          </div>
          <ul className="space-y-1">
            {localDuplicateCandidates.map(match => (
              <li
                key={match.slug}
                className="flex flex-wrap items-center justify-between gap-2 p-1.5 rounded bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-900/50"
              >
                <span className="font-medium text-gray-900 dark:text-gray-100">{match.title}</span>
                <span className="text-[11px] text-sky-800 dark:text-sky-200">
                  {match.overlapPercent}% de similaridade
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {errorMessage && (
        <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-900 dark:text-red-200 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {feedbackNotice && (
        <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedbackNotice}</span>
        </div>
      )}

      {/* Results area */}
      {result && (
        <div className="bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-800 rounded p-3 space-y-3">
          {/* Epistemic status header */}
          <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-gray-200 dark:border-gray-800">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-gray-900 dark:text-gray-100">
                  Resultado: {AI_TASK_LABELS[result.task]}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-[10px] font-semibold text-amber-900 dark:text-amber-200">
                  Não verificado (IA)
                </span>
              </div>
              <p className="text-[11px] text-gray-700 dark:text-gray-300">{result.explanation}</p>
            </div>
            <span className="text-[10px] text-gray-500">
              {new Date(result.generatedAt).toLocaleString('pt-BR')}
            </span>
          </div>

          {result.warnings && result.warnings.length > 0 && (
            <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1">
              <div className="font-semibold text-[11px] text-amber-900 dark:text-amber-200">
                Alertas para verificação humana:
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-900 dark:text-amber-100">
                {result.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {result.changes && result.changes.length > 0 && (
            <div className="space-y-1">
              <div className="font-semibold text-[11px] text-gray-800 dark:text-gray-200">
                Principais alterações sugeridas:
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-gray-700 dark:text-gray-300">
                {result.changes.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {result.summaryText && (
            <div className="p-2.5 rounded bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[11px] text-gray-800 dark:text-gray-200">
                  Resumo gerado (para revisão):
                </span>
                <button
                  type="button"
                  onClick={() => handleCopySummary(result.summaryText || '')}
                  className="px-2 py-0.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-[11px] flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copiar
                </button>
              </div>
              <p className="text-xs text-gray-800 dark:text-gray-200 whitespace-pre-wrap leading-relaxed">
                {result.summaryText}
              </p>
            </div>
          )}

          {/* Diff preview for suggested wikitext */}
          {result.suggestedWikitext && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  Pré-visualização das diferenças antes de aplicar
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyFullWikitext(result.suggestedWikitext || '', result.task)
                  }
                  className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Aplicar ao editor (sem publicar)
                </button>
              </div>
              <div className="max-h-80 overflow-auto rounded border border-gray-200 dark:border-gray-800 p-2 bg-gray-50 dark:bg-gray-950">
                <DiffViewer
                  oldText={wikitext}
                  newText={result.suggestedWikitext}
                  oldLabel="Rascunho atual"
                  newLabel="Sugestão da IA"
                  rows={diffRows}
                  existingPageSlugs={existingPageSlugs}
                  pageTitle={articleTitle}
                  pageSlug={currentSlug}
                  disabledExtensionIds={disabledExtensionIds}
                  defaultMode="unified"
                  compact
                />
              </div>
            </div>
          )}

          {/* Findings list (unsourced / contradictions / neutrality) */}
          {result.findings && result.findings.length > 0 && (
            <div className="space-y-2">
              <div className="font-semibold text-gray-900 dark:text-gray-100">
                Apontamentos encontrados ({result.findings.length}):
              </div>
              <ul className="space-y-2">
                {result.findings.map((finding, idx) => (
                  <li
                    key={idx}
                    className="p-2.5 rounded border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold uppercase ${severityBadgeClass(
                          finding.severity
                        )}`}
                      >
                        {finding.severity}
                      </span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {finding.issue}
                      </span>
                    </div>
                    {finding.excerpt && (
                      <p className="font-mono text-[11px] text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-900 p-1.5 rounded border border-gray-200 dark:border-gray-800">
                        “{finding.excerpt}”
                      </p>
                    )}
                    <p className="text-[11px] text-gray-800 dark:text-gray-200">
                      <strong>Sugestão:</strong> {finding.suggestion}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Grounded web references */}
          {result.sources && (
            <div className="space-y-2">
              <div className="font-semibold text-gray-900 dark:text-gray-100">
                Fontes reais encontradas via Google Search ({result.sources.length}):
              </div>
              {result.sources.length === 0 ? (
                <p className="text-[11px] text-gray-600 dark:text-gray-400">
                  Nenhuma URL verificável foi retornada nesta busca. Tente refinar o foco acima ou
                  inserir fontes manualmente no painel de Referências.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {result.sources
                    .filter(src => isSafeReferenceUrl(src.url))
                    .map((src, idx) => (
                      <li
                        key={`${src.url}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 p-2 rounded border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1 break-all"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                          <div className="text-[10px] text-gray-500 break-all">{src.url}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleInsertReference(src.url, src.title)}
                          className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium shrink-0 cursor-pointer"
                        >
                          Inserir &lt;ref&gt;
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          )}

          {/* Category suggestions */}
          {result.categories && result.categories.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  Categorias sugeridas:
                </span>
                <button
                  type="button"
                  disabled={selectedCategories.length === 0}
                  onClick={handleApplySelectedCategories}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-[11px] cursor-pointer"
                >
                  Aplicar selecionadas ({selectedCategories.length})
                </button>
              </div>
              <ul className="space-y-1.5">
                {result.categories.map(cat => {
                  const checked = selectedCategories.includes(cat.category);
                  return (
                    <li
                      key={cat.category}
                      className="flex items-start gap-2 p-2 rounded border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategory(cat.category)}
                        className="mt-0.5 rounded border-gray-300 text-indigo-600 cursor-pointer"
                      />
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            [[Categoria:{cat.category}]]
                          </span>
                          <span className="text-[10px] text-gray-500">
                            {cat.existsInWiki ? 'Existente na wiki' : 'Nova categoria'}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-600 dark:text-gray-400">{cat.reason}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Internal link suggestions */}
          {result.internalLinks && result.internalLinks.length > 0 && (
            <div className="space-y-2">
              <div className="font-semibold text-gray-900 dark:text-gray-100">
                Ligações internas sugeridas:
              </div>
              <ul className="space-y-1.5">
                {result.internalLinks.map((lnk, idx) => (
                  <li
                    key={`${lnk.targetSlug}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 p-2 rounded border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          “{lnk.term}” → [[{lnk.targetSlug.replace(/_/g, ' ')}]]
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {lnk.existsInWiki ? 'Verbete existente' : 'Link vermelho (futuro)'}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 dark:text-gray-400">{lnk.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplySingleLink(lnk.term, lnk.targetSlug)}
                      className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium shrink-0 cursor-pointer"
                    >
                      Aplicar link
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Duplicate detection results */}
          {result.duplicates && (
            <div className="space-y-2">
              <div className="font-semibold text-gray-900 dark:text-gray-100">
                Verbetes possivelmente semelhantes ({result.duplicates.length}):
              </div>
              {result.duplicates.length === 0 ? (
                <p className="text-[11px] text-gray-600 dark:text-gray-400">
                  Nenhum duplicado relevante identificado entre os títulos analisados.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {result.duplicates.map(dup => (
                    <li
                      key={dup.slug}
                      className="p-2 rounded border border-sky-200 dark:border-sky-900/60 bg-sky-50/50 dark:bg-sky-950/20 space-y-0.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {dup.title}
                        </span>
                        <span className="text-[11px] font-medium text-sky-800 dark:text-sky-200">
                          {dup.overlapPercent}% sobreposição
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-700 dark:text-gray-300">{dup.reason}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Source comparison results */}
          {result.comparison && (
            <div className="space-y-2.5">
              {result.comparison.agreements.length > 0 && (
                <div className="p-2 rounded border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-1">
                  <div className="font-semibold text-emerald-900 dark:text-emerald-200 text-[11px]">
                    Convergências entre Fonte A e Fonte B:
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                    {result.comparison.agreements.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.comparison.divergences.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-semibold text-amber-900 dark:text-amber-200 text-[11px]">
                    Divergências identificadas:
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px] border border-gray-300 dark:border-gray-700">
                      <thead className="bg-gray-100 dark:bg-gray-800">
                        <tr>
                          <th className="p-1.5 text-left border border-gray-300 dark:border-gray-700">
                            Tópico
                          </th>
                          <th className="p-1.5 text-left border border-gray-300 dark:border-gray-700">
                            Fonte A
                          </th>
                          <th className="p-1.5 text-left border border-gray-300 dark:border-gray-700">
                            Fonte B
                          </th>
                          <th className="p-1.5 text-left border border-gray-300 dark:border-gray-700">
                            Nota editorial
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.comparison.divergences.map((div, i) => (
                          <tr key={i}>
                            <td className="p-1.5 border border-gray-300 dark:border-gray-700 font-medium">
                              {div.topic}
                            </td>
                            <td className="p-1.5 border border-gray-300 dark:border-gray-700">
                              {div.sourceA}
                            </td>
                            <td className="p-1.5 border border-gray-300 dark:border-gray-700">
                              {div.sourceB}
                            </td>
                            <td className="p-1.5 border border-gray-300 dark:border-gray-700">
                              {div.note}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {result.comparison.unverifiedClaims.length > 0 && (
                <div className="p-2 rounded border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 space-y-1">
                  <div className="font-semibold text-amber-900 dark:text-amber-200 text-[11px]">
                    Alegações em apenas uma fonte (requerem confirmação independente):
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                    {result.comparison.unverifiedClaims.map((u, i) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.comparison.neutralSynthesis && (
                <div className="p-2.5 rounded border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[11px] text-indigo-900 dark:text-indigo-200">
                      Síntese neutra sugerida (para revisão):
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onInsertSnippet(
                          `\n\n${result.comparison?.neutralSynthesis || ''}\n`,
                          'compare_sources'
                        );
                        showNotice('Síntese inserida no editor para revisão humana.');
                      }}
                      className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium cursor-pointer"
                    >
                      Inserir no cursor
                    </button>
                  </div>
                  <p className="text-xs whitespace-pre-wrap leading-relaxed">
                    {result.comparison.neutralSynthesis}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Persistent footer disclaimer */}
          <p className="text-[10px] text-gray-500 pt-1.5 border-t border-gray-200 dark:border-gray-800">
            {result.disclaimer}
          </p>
        </div>
      )}
    </section>
  );
};
