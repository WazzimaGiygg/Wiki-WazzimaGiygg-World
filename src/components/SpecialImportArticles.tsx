import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Database,
  DownloadCloud,
  ExternalLink,
  Eye,
  FilePlus2,
  Flame,
  Globe,
  Link2,
  Loader2,
  Lock,
  LogIn,
  RefreshCw,
  Search,
  ShieldAlert,
  Tag,
} from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import { parseWikitext, slugify } from '../core/parser';
import {
  convertExtractedArticleToWikitext,
  extractExternalArticle,
  extractExternalWikiFromUrl,
  fetchPopularInternetArticles,
  importWikiArticleToDatabase,
  isWikipediaOrSisterUrl,
  PopularArticleCandidate,
  PopularFeedCategory,
  searchExternalWikiArticles,
  searchPopularInternetArticles,
  WikiImportDraft,
} from '../services/articleImportService';

interface ImportHistoryEntry {
  title: string;
  slug: string;
  sourceName: string;
  sourceUrl: string;
  status: 'imported' | 'updated' | 'skipped' | 'error';
  message?: string;
  timestamp: string;
}

const FEED_CATEGORY_OPTIONS: Array<{
  id: PopularFeedCategory;
  label: string;
  hint: string;
}> = [
  { id: 'all', label: 'Mais Lidos (Geral)', hint: 'Agregado multi-fonte em tempo real' },
  {
    id: 'scielo',
    label: 'SciELO & Biblioteca Científica',
    hint: 'SciELO (Brasil/Chile/Espanha), DOAJ, Europe PMC e OpenAlex em tempo real',
  },
  { id: 'news_br', label: 'Brasil & Notícias', hint: 'BBC Brasil, Agência Brasil, G1 Tech' },
  { id: 'tech', label: 'Tecnologia & Código', hint: 'Hacker News Top, DEV.to Mais Lidos' },
  { id: 'science', label: 'Ciência & Acadêmico', hint: 'SciELO, DOAJ, Europe PMC, OpenAlex e NASA/SpaceNews' },
  { id: 'world', label: 'Mundo & Ciência', hint: 'BBC World News, Ars Technica' },
];

function getSourceKindLabel(kind: PopularArticleCandidate['sourceKind']): string {
  switch (kind) {
    case 'news':
      return 'Jornalismo';
    case 'tech':
      return 'Tecnologia';
    case 'academic':
      return 'Científico';
    case 'science':
      return 'Ciência';
    case 'external_wiki':
      return 'Wiki Externo';
    default:
      return 'Web';
  }
}

export const SpecialImportArticles: React.FC = () => {
  const {
    currentUser,
    isAdmin,
    isBureaucrat,
    existingPageSlugs,
    disabledExtensionIds,
    loginWithGoogle,
    navigateToPage,
  } = useWiki();

  const canImport = !currentUser.isAnonymous && !currentUser.isBlocked && (isAdmin || isBureaucrat);

  const [activeTab, setActiveTab] = useState<'popular' | 'external_wiki' | 'url' | 'preview'>('popular');

  // External Wiki tab state (WC5.07.PA.00)
  const [wikiSearchQuery, setWikiSearchQuery] = useState('');
  const [wikiArticles, setWikiArticles] = useState<PopularArticleCandidate[]>([]);
  const [wikiActiveSources, setWikiActiveSources] = useState<string[]>([]);
  const [loadingWikis, setLoadingWikis] = useState(false);
  const [wikiCustomUrl, setWikiCustomUrl] = useState('');
  const [wikiTitleOverride, setWikiTitleOverride] = useState('');

  // Popular feed & search state
  const [feedCategory, setFeedCategory] = useState<PopularFeedCategory>('all');
  const [topicQuery, setTopicQuery] = useState('');
  const [activeTopicSearch, setActiveTopicSearch] = useState('');
  const [articles, setArticles] = useState<PopularArticleCandidate[]>([]);
  const [activeSources, setActiveSources] = useState<string[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Batch selection & import state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [overwriteDuplicates, setOverwriteDuplicates] = useState(false);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{
    done: number;
    total: number;
    currentTitle: string;
  } | null>(null);

  // Direct URL import state
  const [customUrl, setCustomUrl] = useState('');
  const [customTitleOverride, setCustomTitleOverride] = useState('');
  const [extractingId, setExtractingId] = useState<string | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);

  // Preview & edit before saving to Firestore
  const [draft, setDraft] = useState<WikiImportDraft | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftWikitext, setDraftWikitext] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [previewMode, setPreviewMode] = useState<'rendered' | 'wikitext'>('rendered');
  const [savingSingle, setSavingSingle] = useState(false);
  const [saveSingleFeedback, setSaveSingleFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
    slug?: string;
  } | null>(null);

  // Session import log
  const [importLog, setImportLog] = useState<ImportHistoryEntry[]>([]);

  const isAuthBlocked = !canImport;

  const loadPopularFeed = async (category: PopularFeedCategory) => {
    if (!canImport) return;
    setLoadingFeed(true);
    setFeedError(null);
    setActiveTopicSearch('');
    try {
      const res = await fetchPopularInternetArticles(category);
      setArticles(res.articles);
      setActiveSources(res.activeSources);
      setSelectedIds(new Set());
    } catch (err: unknown) {
      setFeedError(
        err instanceof Error ? err.message : 'Não foi possível buscar artigos populares.'
      );
    } finally {
      setLoadingFeed(false);
    }
  };

  useEffect(() => {
    if (!canImport) return;
    loadPopularFeed(feedCategory);
  }, [feedCategory, canImport]);

  const handleTopicSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = topicQuery.trim();
    if (!q) {
      loadPopularFeed(feedCategory);
      return;
    }
    setLoadingFeed(true);
    setFeedError(null);
    setActiveTopicSearch(q);
    try {
      const res = await searchPopularInternetArticles({
        query: q,
        includeWebGrounding: true,
      });
      setArticles(res.articles);
      setActiveSources(res.activeSources);
      setSelectedIds(new Set());
    } catch (err: unknown) {
      setFeedError(
        err instanceof Error ? err.message : 'Erro ao pesquisar artigos na internet.'
      );
    } finally {
      setLoadingFeed(false);
    }
  };

  const openDraftEditor = (converted: WikiImportDraft) => {
    setDraft(converted);
    setDraftTitle(converted.title);
    setDraftWikitext(converted.wikitext);
    setDraftSummary(converted.summary);
    setSaveSingleFeedback(null);
    setPreviewMode('rendered');
    setActiveTab('preview');
  };

  const handlePrepareCandidate = async (candidate: PopularArticleCandidate) => {
    setExtractingId(candidate.id);
    setExtractError(null);
    try {
      const extracted = await extractExternalArticle(candidate);
      const converted = convertExtractedArticleToWikitext(extracted);
      openDraftEditor(converted);
    } catch (err: unknown) {
      setExtractError(
        err instanceof Error ? err.message : 'Falha ao extrair artigo para formato Wiki.'
      );
    } finally {
      setExtractingId(null);
    }
  };

  const handleQuickDirectImport = async (candidate: PopularArticleCandidate) => {
    if (isAuthBlocked) {
      setExtractError(
        currentUser.isBlocked
          ? 'Sua conta está bloqueada para gravações no Firestore.'
          : 'Faça login com sua conta Google antes de gravar artigos no banco de dados.'
      );
      return;
    }

    setExtractingId(candidate.id);
    setExtractError(null);
    try {
      const extracted = await extractExternalArticle(candidate);
      const converted = convertExtractedArticleToWikitext(extracted);
      const result = await importWikiArticleToDatabase({
        title: converted.title,
        wikitext: converted.wikitext,
        summary: converted.summary,
        user: currentUser,
        overwriteIfExists: overwriteDuplicates,
        sourceUrl: converted.sourceUrl,
      });

      const logEntry: ImportHistoryEntry = {
        title: converted.title,
        slug: result.slug,
        sourceName: converted.sourceName,
        sourceUrl: converted.sourceUrl,
        status: result.status,
        message:
          result.status === 'skipped'
            ? 'Já existia no Firestore (marque "Sobrescrever existentes" para atualizar).'
            : result.status === 'updated'
            ? 'Artigo existente atualizado com nova revisão.'
            : 'Inserido em versão Wiki no Firestore.',
        timestamp: new Date().toISOString(),
      };
      setImportLog(prev => [logEntry, ...prev]);

      if (result.status === 'skipped') {
        openDraftEditor(converted);
        setSaveSingleFeedback({
          type: 'info',
          text: `O artigo "${converted.title}" já existe no banco. Você pode renomeá-lo ou marcar a opção de atualizar revisão.`,
          slug: result.slug,
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao importar artigo.';
      setExtractError(msg);
      setImportLog(prev => [
        {
          title: candidate.title,
          slug: slugify(candidate.title),
          sourceName: candidate.sourceName,
          sourceUrl: candidate.url,
          status: 'error',
          message: msg,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    } finally {
      setExtractingId(null);
    }
  };

  const handleExtractCustomUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = customUrl.trim();
    if (!trimmedUrl) return;
    if (isWikipediaOrSisterUrl(trimmedUrl)) {
      setExtractError(
        'URLs da Wikipédia e projetos Wikimedia estão bloqueadas neste importador. Utilize outras fontes da internet.'
      );
      return;
    }

    setExtractingId('custom_url');
    setExtractError(null);
    try {
      const extracted = await extractExternalArticle(trimmedUrl);
      const converted = convertExtractedArticleToWikitext(
        extracted,
        customTitleOverride.trim() || undefined
      );
      openDraftEditor(converted);
    } catch (err: unknown) {
      setExtractError(
        err instanceof Error ? err.message : 'Não foi possível extrair a URL informada.'
      );
    } finally {
      setExtractingId(null);
    }
  };

  const handleSearchExternalWikis = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoadingWikis(true);
    setExtractError(null);
    try {
      const res = await searchExternalWikiArticles({
        query: wikiSearchQuery.trim() || 'Linux',
        includeWebGrounding: true,
      });
      setWikiArticles(res.articles);
      setWikiActiveSources(res.activeSources);
    } catch (err: unknown) {
      setExtractError(
        err instanceof Error ? err.message : 'Erro ao pesquisar artigos em wikis externos.'
      );
    } finally {
      setLoadingWikis(false);
    }
  };

  const handleExtractExternalWikiUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = wikiCustomUrl.trim();
    if (!trimmed) return;
    if (isWikipediaOrSisterUrl(trimmed)) {
      setExtractError(
        'Páginas da Wikipédia e domínios Wikimedia estão bloqueados. Informe um wiki externo independente (Fandom, Wiki.gg, Miraheze, ArchWiki, wikiHow, Wikidot, DokuWiki).'
      );
      return;
    }
    setExtractingId('external_wiki_url');
    setExtractError(null);
    try {
      const extracted = await extractExternalWikiFromUrl(trimmed);
      const converted = convertExtractedArticleToWikitext(
        extracted,
        wikiTitleOverride.trim() || undefined
      );
      openDraftEditor(converted);
    } catch (err: unknown) {
      setExtractError(
        err instanceof Error ? err.message : 'Não foi possível adaptar a página do wiki externo.'
      );
    } finally {
      setExtractingId(null);
    }
  };

  const handleSaveSingleDraft = async () => {
    if (!draft) return;
    if (isAuthBlocked) {
      setSaveSingleFeedback({
        type: 'error',
        text: currentUser.isBlocked
          ? 'Sua conta está impedida de gravar no banco de dados.'
          : 'Autentique-se com sua conta Google para salvar o artigo no Firestore.',
      });
      return;
    }

    setSavingSingle(true);
    setSaveSingleFeedback(null);
    try {
      const result = await importWikiArticleToDatabase({
        title: draftTitle,
        wikitext: draftWikitext,
        summary: draftSummary,
        user: currentUser,
        overwriteIfExists: overwriteDuplicates,
        sourceUrl: draft.sourceUrl,
      });

      setImportLog(prev => [
        {
          title: draftTitle.trim() || draft.title,
          slug: result.slug,
          sourceName: draft.sourceName,
          sourceUrl: draft.sourceUrl,
          status: result.status,
          message:
            result.status === 'skipped'
              ? 'Já existe no banco de dados (sobrescrita desmarcada).'
              : result.status === 'updated'
              ? 'Revisão atualizada no Firestore.'
              : 'Novo artigo Wiki gravado no Firestore.',
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);

      if (result.status === 'skipped') {
        setSaveSingleFeedback({
          type: 'info',
          text: `Já existe uma página em "#/wiki/${result.slug}". Altere o título acima ou ative "Atualizar se já existir" para gravar uma nova revisão.`,
          slug: result.slug,
        });
      } else {
        setSaveSingleFeedback({
          type: 'success',
          text:
            result.status === 'updated'
              ? `Artigo atualizado como nova revisão em "${result.slug}" no Firestore!`
              : `Artigo importado em versão Wiki e salvo em "${result.slug}" no Firestore!`,
          slug: result.slug,
        });
      }
    } catch (err: unknown) {
      setSaveSingleFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao salvar artigo no Firestore.',
      });
    } finally {
      setSavingSingle(false);
    }
  };

  const toggleSelectCandidate = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllNewCandidates = () => {
    const newIds = articles
      .filter(a => !existingPageSlugs.has(slugify(a.title)))
      .slice(0, 12)
      .map(a => a.id);
    setSelectedIds(new Set(newIds));
  };

  const handleBatchImport = async () => {
    if (isAuthBlocked || selectedIds.size === 0 || batchRunning) return;
    const queue = articles.filter(a => selectedIds.has(a.id));
    if (queue.length === 0) return;

    setBatchRunning(true);
    setExtractError(null);
    let done = 0;

    for (const candidate of queue) {
      setBatchProgress({
        done,
        total: queue.length,
        currentTitle: candidate.title,
      });
      try {
        const extracted = await extractExternalArticle(candidate);
        const converted = convertExtractedArticleToWikitext(extracted);
        const result = await importWikiArticleToDatabase({
          title: converted.title,
          wikitext: converted.wikitext,
          summary: converted.summary,
          user: currentUser,
          overwriteIfExists: overwriteDuplicates,
          sourceUrl: converted.sourceUrl,
        });

        setImportLog(prev => [
          {
            title: converted.title,
            slug: result.slug,
            sourceName: converted.sourceName,
            sourceUrl: converted.sourceUrl,
            status: result.status,
            message:
              result.status === 'skipped'
                ? 'Já existia no Firestore.'
                : result.status === 'updated'
                ? 'Atualizado em lote.'
                : 'Importado em lote para o Firestore.',
            timestamp: new Date().toISOString(),
          },
          ...prev,
        ]);
      } catch (err: unknown) {
        setImportLog(prev => [
          {
            title: candidate.title,
            slug: slugify(candidate.title),
            sourceName: candidate.sourceName,
            sourceUrl: candidate.url,
            status: 'error',
            message: err instanceof Error ? err.message : 'Falha na extração/gravação.',
            timestamp: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      done++;
    }

    setBatchProgress({
      done: queue.length,
      total: queue.length,
      currentTitle: 'Concluído',
    });
    setSelectedIds(new Set());
    setBatchRunning(false);
  };

  const draftSlug = useMemo(
    () => (draftTitle.trim() ? slugify(draftTitle.trim()).slice(0, 195) : ''),
    [draftTitle]
  );
  const draftAlreadyExists = Boolean(draftSlug && existingPageSlugs.has(draftSlug));

  const parsedPreview = useMemo(() => {
    if (!draftWikitext) return null;
    return parseWikitext(draftWikitext, existingPageSlugs, {
      pageTitle: draftTitle || 'Artigo Importado',
      pageSlug: draftSlug || 'Artigo_Importado',
      namespace: 'Main',
      totalPages: existingPageSlugs.size,
      disabledExtensions: disabledExtensionIds,
    });
  }, [draftWikitext, draftTitle, draftSlug, existingPageSlugs, disabledExtensionIds]);

  const customUrlIsWikipedia = useMemo(
    () => Boolean(customUrl.trim() && isWikipediaOrSisterUrl(customUrl)),
    [customUrl]
  );

  const wikiCustomUrlIsWikipedia = useMemo(
    () => Boolean(wikiCustomUrl.trim() && isWikipediaOrSisterUrl(wikiCustomUrl)),
    [wikiCustomUrl]
  );

  if (!canImport) {
    return (
      <div className="py-4 space-y-5 text-xs">
        <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-3">
          <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Lock className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            <span>Acesso Restrito — Importação de Artigos</span>
          </h1>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Esta ferramenta é reservada exclusivamente aos grupos <strong>Administradores (Sysops)</strong> e <strong>Burocratas</strong>.
          </p>
        </div>

        <div className="p-5 bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 rounded text-amber-950 dark:text-amber-200 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h2 className="font-serif font-bold text-sm">Permissão Administrativa Obrigatória</h2>
              <p className="leading-relaxed">
                Somente usuários autenticados com cargo de <strong>Administrador</strong> ou <strong>Burocrata</strong> (e não bloqueados) podem descobrir e importar artigos externos para o banco de dados do WikiWazzimaGiygg.
              </p>
              {!currentUser.isAnonymous && (
                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                  Sessão atual: <strong>{currentUser.username}</strong> ({currentUser.email || currentUser.uid}) — grupos atuais:{' '}
                  <code>{currentUser.groups?.length ? currentUser.groups.join(', ') : 'usuário padrão'}</code>.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-200 dark:border-amber-900/60">
            {currentUser.isAnonymous ? (
              <button
                type="button"
                onClick={loginWithGoogle}
                className="px-3.5 py-1.5 bg-[#3366cc] hover:bg-[#254b99] text-white rounded font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar com Conta Google</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateToPage('Página_principal')}
                className="px-3.5 py-1.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded font-medium cursor-pointer"
              >
                Voltar à Página Principal
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-2 space-y-5 text-xs">
      {/* Page Title & Policy Header */}
      <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <DownloadCloud className="w-6 h-6 text-[#3366cc] dark:text-[#6ba4ff]" />
            <span>Importar Artigos da Internet (Versão Wiki)</span>
          </h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-medium text-[11px]">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Exceto Wikipédia / Wikimedia</span>
          </span>
        </div>

        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
          Descubra os artigos mais lidos e mais citados da internet (noticiários, ciência aberta, tecnologia e portais independentes) ou informe qualquer link externo. O sistema extrai texto, autoria, datas e referências externas, converte automaticamente para a sintaxe Wiki (<code>{'{{Infobox}}'}</code>, seções, <code>&lt;ref&gt;{'{{Citar web}}'}&lt;/ref&gt;</code>, <code>&lt;references /&gt;</code> e categorias) e grava no Firebase Firestore.
        </p>

        {/* Auth guard alert for anonymous visitors */}
        {currentUser.isAnonymous && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded flex flex-wrap items-center justify-between gap-3 text-amber-950 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Você pode navegar pelos artigos mais lidos e visualizar a conversão Wiki livremente. Para gravar no banco de dados Firestore, faça login com sua conta Google.
              </span>
            </div>
            <button
              type="button"
              onClick={loginWithGoogle}
              className="px-3 py-1.5 bg-[#3366cc] hover:bg-[#254b99] text-white rounded font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Entrar com Google</span>
            </button>
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div className="pt-1 flex flex-wrap items-center gap-1.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'popular'}
            onClick={() => setActiveTab('popular')}
            className={`px-3 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'popular'
                ? 'bg-[#3366cc] text-white border-[#254b99]'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Mais Lidos da Internet</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'external_wiki'}
            onClick={() => {
              setActiveTab('external_wiki');
              if (wikiArticles.length === 0 && !loadingWikis) {
                handleSearchExternalWikis();
              }
            }}
            className={`px-3 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'external_wiki'
                ? 'bg-[#3366cc] text-white border-[#254b99]'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Wikis Externos (Exceto Wikipédia)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'url'}
            onClick={() => setActiveTab('url')}
            className={`px-3 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'url'
                ? 'bg-[#3366cc] text-white border-[#254b99]'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Importar por URL</span>
          </button>

          {draft && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preview'}
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'preview'
                  ? 'bg-[#3366cc] text-white border-[#254b99]'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Revisar &amp; Salvar Versão Wiki</span>
            </button>
          )}
        </div>
      </div>

      {extractError && (
        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded text-red-800 dark:text-red-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{extractError}</span>
        </div>
      )}

      {/* TAB 1: MOST READ INTERNET ARTICLES */}
      {activeTab === 'popular' && (
        <div className="space-y-4">
          {/* Search + Category Bar */}
          <div className="p-3.5 bg-[#f8f9fa] dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded space-y-3">
            <form onSubmit={handleTopicSearch} className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={topicQuery}
                  onChange={e => setTopicQuery(e.target.value)}
                  placeholder="Buscar artigos mais lidos/citados por assunto (ex: Inteligência Artificial, Astronomia, Brasil, Energia)..."
                  className="w-full pl-8 pr-3 py-2 bg-white dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc]"
                />
              </div>
              <button
                type="submit"
                disabled={loadingFeed}
                className="px-3.5 py-2 bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white rounded font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                {loadingFeed ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>Buscar na Internet</span>
              </button>
              <button
                type="button"
                disabled={loadingFeed}
                onClick={() => {
                  setTopicQuery('');
                  loadPopularFeed(feedCategory);
                }}
                className="px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingFeed ? 'animate-spin' : ''}`} />
                <span>Atualizar Feed</span>
              </button>
            </form>

            {/* Category filter chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {FEED_CATEGORY_OPTIONS.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setTopicQuery('');
                    if (feedCategory === cat.id && activeTopicSearch) {
                      loadPopularFeed(cat.id);
                    } else {
                      setFeedCategory(cat.id);
                    }
                  }}
                  title={cat.hint}
                  className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer transition-colors ${
                    !activeTopicSearch && feedCategory === cat.id
                      ? 'bg-[#3366cc]/15 border-[#3366cc] text-[#0645ad] dark:text-[#6ba4ff] font-semibold'
                      : 'bg-white dark:bg-gray-950 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {activeSources.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-gray-200 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-400">
                <span className="font-semibold">Fontes ativas (sem Wikipédia):</span>
                {activeSources.map(src => (
                  <span
                    key={src}
                    className="px-1.5 py-0.5 rounded bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300"
                  >
                    {src}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Batch Action Bar */}
          <div className="p-3 bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={selectAllNewCandidates}
                disabled={loadingFeed || articles.length === 0}
                className="px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 font-medium cursor-pointer disabled:opacity-50"
              >
                Selecionar novos ({articles.filter(a => !existingPageSlugs.has(slugify(a.title))).length})
              </button>
              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 underline cursor-pointer"
                >
                  Limpar seleção ({selectedIds.size})
                </button>
              )}
              <label className="inline-flex items-center gap-1.5 text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={overwriteDuplicates}
                  onChange={e => setOverwriteDuplicates(e.target.checked)}
                  className="rounded border-gray-300"
                />
                <span>Atualizar se o artigo já existir no Firestore</span>
              </label>
            </div>

            <button
              type="button"
              disabled={batchRunning || selectedIds.size === 0 || isAuthBlocked}
              onClick={handleBatchImport}
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-medium inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              {batchRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Database className="w-3.5 h-3.5" />
              )}
              <span>
                {batchRunning
                  ? `Importando (${batchProgress?.done || 0}/${batchProgress?.total || 0})...`
                  : `Importar Selecionados para o Banco (${selectedIds.size})`}
              </span>
            </button>
          </div>

          {batchProgress && batchRunning && (
            <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded text-blue-900 dark:text-blue-200 space-y-1.5">
              <div className="flex items-center justify-between font-medium">
                <span>Extraindo fontes e salvando em versão Wiki no Firestore...</span>
                <span className="font-mono">
                  {batchProgress.done} / {batchProgress.total}
                </span>
              </div>
              <div className="text-[11px] truncate text-blue-700 dark:text-blue-300">
                Atual: {batchProgress.currentTitle}
              </div>
              <div className="w-full h-1.5 bg-blue-200 dark:bg-blue-900 rounded overflow-hidden">
                <div
                  className="h-full bg-[#3366cc] transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      (batchProgress.done / Math.max(1, batchProgress.total)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Articles List */}
          {feedError ? (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-800 rounded text-red-800 dark:text-red-200">
              {feedError}
            </div>
          ) : loadingFeed ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-gray-500 dark:text-gray-400">
              <Loader2 className="w-7 h-7 animate-spin text-[#3366cc]" />
              <span>Consultando os artigos mais lidos e mais citados da internet (exceto Wikipédia)...</span>
            </div>
          ) : articles.length === 0 ? (
            <div className="p-8 text-center border border-gray-200 dark:border-gray-800 rounded bg-white dark:bg-[#1a1f2c] text-gray-500 dark:text-gray-400">
              Nenhum artigo encontrado para esta consulta. Tente outro tema ou utilize a aba{' '}
              <button
                type="button"
                onClick={() => setActiveTab('url')}
                className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-medium cursor-pointer"
              >
                Importar por URL
              </button>
              .
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {articles.map(article => {
                const candidateSlug = slugify(article.title.slice(0, 180));
                const existsInWiki = existingPageSlugs.has(candidateSlug);
                const isSelected = selectedIds.has(article.id);
                const isExtracting = extractingId === article.id;

                return (
                  <article
                    key={article.id}
                    className={`p-3.5 rounded border transition-colors bg-white dark:bg-[#1a1f2c] ${
                      isSelected
                        ? 'border-[#3366cc] ring-1 ring-[#3366cc]/40 bg-blue-50/30 dark:bg-blue-950/15'
                        : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectCandidate(article.id)}
                        aria-label={`Selecionar ${article.title}`}
                        className="mt-1 rounded border-gray-300 cursor-pointer shrink-0"
                      />

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-[#0645ad] dark:text-[#6ba4ff] border border-blue-200 dark:border-blue-800 font-semibold">
                              {article.sourceName}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium">
                              {getSourceKindLabel(article.sourceKind)}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 font-mono uppercase">
                              {article.language}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-medium">
                              {article.popularityLabel}
                            </span>
                          </div>

                          {existsInWiki ? (
                            <button
                              type="button"
                              onClick={() => navigateToPage(candidateSlug)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-semibold hover:underline cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Já no Wiki (Abrir)</span>
                            </button>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-medium">
                              Novo no Wiki
                            </span>
                          )}
                        </div>

                        <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 leading-snug">
                          {article.title}
                        </h2>

                        {article.excerpt && (
                          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed line-clamp-3">
                            {article.excerpt}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-gray-800/80">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400 min-w-0">
                            <span>
                              Autor: <strong className="text-gray-700 dark:text-gray-300">{article.author}</strong>
                            </span>
                            <span>
                              Data:{' '}
                              {new Date(article.publishedAt).toLocaleDateString('pt-BR')}
                            </span>
                            <a
                              href={article.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#0645ad] dark:text-[#6ba4ff] hover:underline truncate max-w-[260px]"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span className="truncate">{article.domain}</span>
                            </a>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={isExtracting || batchRunning}
                              onClick={() => handlePrepareCandidate(article)}
                              className="px-2.5 py-1 rounded border border-[#3366cc] text-[#0645ad] dark:text-[#6ba4ff] hover:bg-blue-50 dark:hover:bg-blue-950/40 font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {isExtracting ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Eye className="w-3 h-3" />
                              )}
                              <span>Preparar Versão Wiki</span>
                            </button>

                            <button
                              type="button"
                              disabled={isExtracting || batchRunning || isAuthBlocked}
                              onClick={() => handleQuickDirectImport(article)}
                              className="px-2.5 py-1 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              {isExtracting ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <FilePlus2 className="w-3 h-3" />
                              )}
                              <span>Importar para o Banco</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EXTERNAL WIKIS IMPORTER & ADAPTER (WC5.07.PA.00 — EXCEPT WIKIPEDIA) */}
      {activeTab === 'external_wiki' && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded space-y-3">
            <div className="space-y-1">
              <h2 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#3366cc]" />
                <span>Importar e Adaptar Artigos de Wikis Externos (Exceto Wikipédia)</span>
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                Importe páginas diretamente de wikis públicos independentes (ArchWiki, wikiHow, Fandom, Wiki.gg, Miraheze, Wikidot, DokuWiki, BookStack). O motor detecta automaticamente a API MediaWiki (<code>/w/api.php</code> ou <code>/api.php</code>) ou o HTML semântico, converte categorias, tabelas, predefinições e gera todas as referências (ABNT, APA, Vancouver, BibTeX, RIS e Wiki).
              </p>
            </div>

            {/* Search across public external wikis */}
            <form onSubmit={handleSearchExternalWikis} className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={wikiSearchQuery}
                  onChange={e => setWikiSearchQuery(e.target.value)}
                  placeholder="Pesquisar em wikis externos (ex: systemd, Minecraft, Docker, Segurança)..."
                  className="w-full pl-8 pr-3 py-2 bg-[#f8f9fa] dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc]"
                />
              </div>
              <button
                type="submit"
                disabled={loadingWikis}
                className="px-3.5 py-2 bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white rounded font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                {loadingWikis ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>Buscar em Wikis Externos</span>
              </button>
            </form>

            {/* Direct External Wiki URL Form */}
            <form
              onSubmit={handleExtractExternalWikiUrl}
              className="p-3 bg-[#f8f9fa] dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded space-y-2.5"
            >
              <div className="font-semibold text-gray-800 dark:text-gray-200">
                Ou informe diretamente a URL de qualquer página de Wiki externo:
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  type="url"
                  value={wikiCustomUrl}
                  onChange={e => {
                    setWikiCustomUrl(e.target.value);
                    setExtractError(null);
                  }}
                  placeholder="https://wiki.archlinux.org/title/Systemd"
                  className="md:col-span-2 p-2 bg-white dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc]"
                />
                <input
                  type="text"
                  value={wikiTitleOverride}
                  onChange={e => setWikiTitleOverride(e.target.value)}
                  placeholder="Título na Wiki (opcional)"
                  className="p-2 bg-white dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc]"
                />
              </div>
              {wikiCustomUrlIsWikipedia && (
                <p className="text-[11px] text-red-600 dark:text-red-400 font-medium flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Wikipédia e projetos Wikimedia estão bloqueados neste importador.</span>
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={extractingId === 'external_wiki_url' || wikiCustomUrlIsWikipedia || !wikiCustomUrl.trim()}
                  className="px-3.5 py-1.5 bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white rounded font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {extractingId === 'external_wiki_url' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <DownloadCloud className="w-3.5 h-3.5" />
                  )}
                  <span>Extrair e Adaptar Página de Wiki Externo</span>
                </button>
              </div>
            </form>

            {wikiActiveSources.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-600 dark:text-gray-400">
                <span className="font-semibold">Wikis conectados (sem Wikipédia):</span>
                {wikiActiveSources.map(src => (
                  <span
                    key={src}
                    className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                  >
                    {src}
                  </span>
                ))}
              </div>
            )}
          </div>

          {loadingWikis ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-gray-500 dark:text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#3366cc]" />
              <span>Consultando wikis externos (exceto Wikipédia)...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {wikiArticles.map(article => {
                const candidateSlug = slugify(article.title.slice(0, 180));
                const existsInWiki = existingPageSlugs.has(candidateSlug);
                const isExtracting = extractingId === article.id;

                return (
                  <article
                    key={article.id}
                    className="p-3.5 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#1a1f2c] space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-semibold">
                          {article.wikiSiteName || article.sourceName}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-mono uppercase">
                          {article.language}
                        </span>
                      </div>
                      {existsInWiki && (
                        <button
                          type="button"
                          onClick={() => navigateToPage(candidateSlug)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Já existe na Wiki</span>
                        </button>
                      )}
                    </div>

                    <h3 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100">
                      {article.title}
                    </h3>

                    {article.excerpt && (
                      <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed line-clamp-3">
                        {article.excerpt}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-gray-800">
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#0645ad] dark:text-[#6ba4ff] hover:underline truncate max-w-sm"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{article.domain}</span>
                      </a>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isExtracting}
                          onClick={() => handlePrepareCandidate(article)}
                          className="px-2.5 py-1 rounded border border-[#3366cc] text-[#0645ad] dark:text-[#6ba4ff] hover:bg-blue-50 dark:hover:bg-blue-950/40 font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          {isExtracting ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                          <span>Preparar Adaptação Wiki</span>
                        </button>
                        <button
                          type="button"
                          disabled={isExtracting || isAuthBlocked}
                          onClick={() => handleQuickDirectImport(article)}
                          className="px-2.5 py-1 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          {isExtracting ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <FilePlus2 className="w-3 h-3" />
                          )}
                          <span>Adaptar e Salvar no Banco</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: IMPORT BY EXTERNAL URL */}
      {activeTab === 'url' && (
        <div className="p-4 bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#3366cc]" />
              <span>Importar Artigo Diretamente de uma URL Externa</span>
            </h2>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              Cole o endereço completo de qualquer reportagem, ensaio, documentação técnica ou artigo científico (exceto Wikipédia e projetos Wikimedia). O servidor extrai texto principal, autor, data, domínio e links citados, convertendo tudo para Wikitexto completo com <code>{'{{Citar web}}'}</code>.
            </p>
          </div>

          <form onSubmit={handleExtractCustomUrl} className="space-y-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                URL do Artigo Original (https://...)
              </label>
              <input
                type="url"
                required
                value={customUrl}
                onChange={e => {
                  setCustomUrl(e.target.value);
                  setExtractError(null);
                }}
                placeholder="https://www.bbc.com/portuguese/articles/..."
                className="w-full p-2.5 bg-[#f8f9fa] dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc]"
              />
              {customUrlIsWikipedia && (
                <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400 font-medium flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Domínios da Wikipédia e Wikimedia são bloqueados neste importador.</span>
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Título desejado na Wiki (opcional — deixe em branco para usar o título original)
              </label>
              <input
                type="text"
                value={customTitleOverride}
                onChange={e => setCustomTitleOverride(e.target.value)}
                placeholder="Ex: Exploração Espacial Contemporânea"
                className="w-full p-2 bg-[#f8f9fa] dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={extractingId === 'custom_url' || customUrlIsWikipedia || !customUrl.trim()}
                className="px-4 py-2 bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white rounded font-medium inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                {extractingId === 'custom_url' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <DownloadCloud className="w-3.5 h-3.5" />
                )}
                <span>
                  {extractingId === 'custom_url'
                    ? 'Extraindo e convertendo para Wiki...'
                    : 'Extrair e Gerar Versão Wiki'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: WIKI PREVIEW, EDIT & SAVE TO FIRESTORE */}
      {activeTab === 'preview' && draft && (
        <div className="space-y-4">
          <div className="p-4 bg-[#f8f9fa] dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#3366cc]" />
                <span>Conversão em Versão Wiki Pronta para o Banco de Dados</span>
              </h2>
              <a
                href={draft.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-[#0645ad] dark:text-[#6ba4ff] hover:underline"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Fonte: {draft.sourceName}</span>
              </a>
            </div>

            {draft.extractionNote && (
              <div className="p-2.5 rounded bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-[11px]">
                <strong>Nota de extração:</strong> {draft.extractionNote} Você pode complementar o código Wikitexto abaixo antes de salvar.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Título do Artigo na Wiki
                </label>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={e => setDraftTitle(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc]"
                />
                {draftSlug && (
                  <div className="mt-1 text-[10px] font-mono text-gray-500 dark:text-gray-400 truncate">
                    Identificador no banco: <code>wiki_pages/{draftSlug}</code>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Sumário da Edição / Importação
                </label>
                <input
                  type="text"
                  value={draftSummary}
                  onChange={e => setDraftSummary(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc]"
                />
              </div>
            </div>

            {draftAlreadyExists && (
              <div className="p-2.5 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span>
                  Já existe uma página com o identificador <code>{draftSlug}</code> no Firestore.
                </span>
                <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overwriteDuplicates}
                    onChange={e => setOverwriteDuplicates(e.target.checked)}
                    className="rounded border-amber-400"
                  />
                  <span>Sobrescrever criando nova revisão</span>
                </label>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="inline-flex rounded border border-gray-300 dark:border-gray-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setPreviewMode('rendered')}
                  className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                    previewMode === 'rendered'
                      ? 'bg-[#3366cc] text-white'
                      : 'bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Pré-visualização Wiki</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('wikitext')}
                  className={`px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                    previewMode === 'wikitext'
                      ? 'bg-[#3366cc] text-white'
                      : 'bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Editar Código Wikitexto</span>
                </button>
              </div>

              <button
                type="button"
                disabled={savingSingle || isAuthBlocked || !draftTitle.trim() || !draftWikitext.trim()}
                onClick={handleSaveSingleDraft}
                className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-medium inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                {savingSingle ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Database className="w-3.5 h-3.5" />
                )}
                <span>
                  {savingSingle ? 'Gravando no Firestore...' : 'Importar para o Banco de Dados'}
                </span>
              </button>
            </div>

            {saveSingleFeedback && (
              <div
                className={`p-3 rounded border flex flex-wrap items-center justify-between gap-2 ${
                  saveSingleFeedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : saveSingleFeedback.type === 'info'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-900 dark:text-blue-200'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
                }`}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  {saveSingleFeedback.type === 'success' ? (
                    <Check className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{saveSingleFeedback.text}</span>
                </span>
                {saveSingleFeedback.slug && (
                  <button
                    type="button"
                    onClick={() => navigateToPage(saveSingleFeedback.slug!)}
                    className="px-3 py-1 bg-[#3366cc] hover:bg-[#254b99] text-white rounded font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Abrir Artigo na Wiki</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Preview or Wikitext Editor Canvas */}
          {previewMode === 'wikitext' ? (
            <div className="bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded p-3">
              <textarea
                value={draftWikitext}
                onChange={e => setDraftWikitext(e.target.value)}
                rows={22}
                className="w-full p-3 font-mono text-xs bg-[#f8f9fa] dark:bg-gray-950 border border-gray-300 dark:border-gray-700 rounded text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc] leading-relaxed"
              />
            </div>
          ) : (
            <div className="bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded p-5 space-y-4">
              <h1 className="text-3xl font-serif font-normal text-gray-900 dark:text-gray-100 border-b border-[#a2a9b1] dark:border-gray-700 pb-2">
                {draftTitle || draft.title}
              </h1>
              <div
                className="mw-body-content leading-relaxed text-gray-800 dark:text-gray-200"
                dangerouslySetInnerHTML={{ __html: parsedPreview?.html || '' }}
              />
              {parsedPreview && parsedPreview.categories.length > 0 && (
                <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                  <span className="font-semibold inline-flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    <span>Categorias:</span>
                  </span>
                  {parsedPreview.categories.map(c => (
                    <span
                      key={c}
                      className="px-2 py-0.5 rounded bg-[#f8f9fa] dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-[#0645ad] dark:text-[#6ba4ff]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Session Import Log */}
      {importLog.length > 0 && (
        <section className="p-4 bg-[#f8f9fa] dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded space-y-2.5">
          <h3 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Registro de Importações desta Sessão ({importLog.length})</span>
          </h3>
          <div className="divide-y divide-gray-200 dark:divide-gray-800 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded">
            {importLog.map((entry, idx) => (
              <div
                key={`${entry.slug}-${idx}`}
                className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                        entry.status === 'imported'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : entry.status === 'updated'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                          : entry.status === 'skipped'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                      }`}
                    >
                      {entry.status === 'imported'
                        ? 'Importado'
                        : entry.status === 'updated'
                        ? 'Atualizado'
                        : entry.status === 'skipped'
                        ? 'Existente'
                        : 'Erro'}
                    </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {entry.title}
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      ({entry.sourceName})
                    </span>
                  </div>
                  {entry.message && (
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {entry.message}
                    </div>
                  )}
                </div>

                {entry.status !== 'error' && (
                  <button
                    type="button"
                    onClick={() => navigateToPage(entry.slug)}
                    className="px-2.5 py-1 rounded border border-[#3366cc] text-[#0645ad] dark:text-[#6ba4ff] hover:bg-blue-50 dark:hover:bg-blue-950/40 font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <span>Abrir na Wiki</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
