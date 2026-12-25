import React, { useState, useEffect, useMemo } from 'react';
import {
  Bot,
  Play,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Copy,
  ShieldAlert,
  FileWarning,
  Search,
  Sparkles,
  Check,
} from 'lucide-react';
import { useWiki } from '../../context/WikiContext';
import { WikiPage } from '../../types/wiki';
import { subscribeToAllPages } from '../../services/wikiService';
import {
  analyzeArticleWithBots,
  BotAnalysisResult,
  BotPatrolBatchSummary,
  clearPossibleSpamBannerFromArticle,
  clearReevaluationBannerFromArticle,
  clearWikimediaAlertFromArticle,
  flagArticleForReevaluationManually,
  hasPossibleSpamTemplate,
  hasReevaluationTemplate,
  hasWikimediaAlertTemplate,
  runFullWikiBotScan,
  runRecentWikiBotScan,
  runWikimediaWikiBotScan,
  SPAM_BOTS_UPDATE_ID,
  WIKIMEDIA_BOT_UPDATE_ID,
} from '../../services/botVerificationService';

type PatrolFilter = 'flagged' | 'spam' | 'wikimedia' | 'needs_attention' | 'all';

export const BotPatrolPanel: React.FC = () => {
  const { currentUser, isAdmin, isBureaucrat, navigateToPage } = useWiki();
  const isStaff = isAdmin || isBureaucrat;

  const [pages, setPages] = useState<WikiPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<PatrolFilter>('flagged');
  const [searchTerm, setSearchTerm] = useState('');

  const [runningScan, setRunningScan] = useState<'recent' | 'all' | 'wikimedia' | null>(null);
  const [scanProgress, setScanProgress] = useState<{
    done: number;
    total: number;
    currentTitle: string;
  } | null>(null);
  const [lastBatchSummary, setLastBatchSummary] = useState<BotPatrolBatchSummary | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Manual flag modal/inline state
  const [manualFlagPage, setManualFlagPage] = useState<WikiPage | null>(null);
  const [manualFlagType, setManualFlagType] = useState('Sem critério');
  const [manualFlagReason, setManualFlagReason] = useState('');

  useEffect(() => {
    const unsub = subscribeToAllPages(all => {
      setPages(all);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const mainPages = useMemo(
    () =>
      pages.filter(
        p =>
          (!p.namespace || p.namespace === 'Main') &&
          !/^(?:Ajuda|Help|Discussão|Discussao|Talk|Discussão_Usuário|Especial|Special|Manual|Predefinição|Predefinicao|Template|Categoria|Category|Usuário|User|Ficheiro|File|Imagem|Image|Wiki):/i.test(
            p.slug
          )
      ),
    [pages]
  );

  const liveAnalyses = useMemo<Array<{ page: WikiPage; analysis: BotAnalysisResult }>>(() => {
    return mainPages.map(page => ({
      page,
      analysis: analyzeArticleWithBots({ page, allPages: mainPages }),
    }));
  }, [mainPages]);

  const stats = useMemo(() => {
    let withBanner = 0;
    let withWikimediaBanner = 0;
    let withSpamBanner = 0;
    let detected = 0;
    let duplicates = 0;
    let vandalism = 0;
    let criteria = 0;
    let wikimedia = 0;
    let spam = 0;
    for (const { page, analysis } of liveAnalyses) {
      if (hasReevaluationTemplate(page.content)) withBanner++;
      if (hasWikimediaAlertTemplate(page.content)) withWikimediaBanner++;
      if (hasPossibleSpamTemplate(page.content)) withSpamBanner++;
      if (analysis.needsReevaluation) detected++;
      if (analysis.findings.some(f => f.category === 'duplicado')) duplicates++;
      if (analysis.findings.some(f => f.category === 'vandalismo')) vandalism++;
      if (analysis.findings.some(f => f.category === 'sem_criterio')) criteria++;
      if (analysis.findings.some(f => f.category === 'wikimedia_nao_permitido')) wikimedia++;
      if (analysis.findings.some(f => f.category === 'spam')) spam++;
    }
    return {
      total: mainPages.length,
      withBanner,
      withWikimediaBanner,
      withSpamBanner,
      detected,
      duplicates,
      vandalism,
      criteria,
      wikimedia,
      spam,
    };
  }, [liveAnalyses, mainPages.length]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return liveAnalyses.filter(({ page, analysis }) => {
      const hasBanner = hasReevaluationTemplate(page.content);
      const hasWmBanner = hasWikimediaAlertTemplate(page.content);
      const hasSpamBanner = hasPossibleSpamTemplate(page.content);
      if (filterMode === 'flagged' && !hasBanner && !hasWmBanner && !hasSpamBanner) return false;
      if (
        filterMode === 'spam' &&
        !hasSpamBanner &&
        !analysis.findings.some(f => f.category === 'spam')
      ) {
        return false;
      }
      if (
        filterMode === 'wikimedia' &&
        !hasWmBanner &&
        !analysis.findings.some(f => f.category === 'wikimedia_nao_permitido')
      ) {
        return false;
      }
      if (
        filterMode === 'needs_attention' &&
        !analysis.needsReevaluation &&
        !hasBanner &&
        !hasWmBanner &&
        !hasSpamBanner
      ) {
        return false;
      }
      if (q) {
        return (
          page.title.toLowerCase().includes(q) ||
          page.slug.toLowerCase().includes(q) ||
          analysis.combinedReason.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [liveAnalyses, filterMode, searchTerm]);

  const handleRunScan = async (scope: 'recent' | 'all' | 'wikimedia') => {
    if (!isStaff || runningScan) return;
    setRunningScan(scope);
    setFeedback(null);
    setLastBatchSummary(null);
    try {
      const onProgress = (done: number, total: number, currentTitle: string) => {
        setScanProgress({ done, total, currentTitle });
      };
      const summary =
        scope === 'recent'
          ? await runRecentWikiBotScan({ actingUser: currentUser, onProgress })
          : scope === 'wikimedia'
          ? await runWikimediaWikiBotScan({ actingUser: currentUser, onProgress })
          : await runFullWikiBotScan({ actingUser: currentUser, onProgress });
      setLastBatchSummary(summary);
      const appName =
        scope === 'recent'
          ? 'PatrulhaRecentes.exe'
          : scope === 'wikimedia'
          ? `BotVerificadorWikimedia.exe (${WIKIMEDIA_BOT_UPDATE_ID})`
          : 'PatrulhaCompleta.exe';
      setFeedback({
        type: 'ok',
        text: `Aplicativo ${appName} concluído: ${summary.scannedCount} artigos analisados, ${summary.flaggedNowCount} novo(s) sinalizado(s), ${summary.notifiedCreatorsCount} criador(es) notificado(s) em sua página de discussão.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao executar aplicativo verificador.',
      });
    } finally {
      setRunningScan(null);
      setScanProgress(null);
    }
  };

  const handleClearWikimediaAlert = async (page: WikiPage) => {
    if (!isStaff || busySlug) return;
    setBusySlug(page.slug);
    setFeedback(null);
    try {
      await clearWikimediaAlertFromArticle({
        page,
        actingUser: currentUser,
      });
      setFeedback({
        type: 'ok',
        text: `Alerta {{Alerta_Wikimedia}} (${WIKIMEDIA_BOT_UPDATE_ID}) removido de "${page.title}".`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao remover alerta Wikimedia.',
      });
    } finally {
      setBusySlug(null);
    }
  };

  const handleClearSpamAlert = async (page: WikiPage) => {
    if (!isStaff || busySlug) return;
    setBusySlug(page.slug);
    setFeedback(null);
    try {
      await clearPossibleSpamBannerFromArticle({
        page,
        actingUser: currentUser,
      });
      setFeedback({
        type: 'ok',
        text: `Alerta {{Possível_spam}} (${SPAM_BOTS_UPDATE_ID}) removido de "${page.title}".`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao remover alerta de spam.',
      });
    } finally {
      setBusySlug(null);
    }
  };

  const handleClearBanner = async (page: WikiPage) => {
    if (!isStaff || busySlug) return;
    setBusySlug(page.slug);
    setFeedback(null);
    try {
      await clearReevaluationBannerFromArticle({
        page,
        actingUser: currentUser,
      });
      setFeedback({
        type: 'ok',
        text: `Predefinição "O conteúdo tem que ser reavaliado" removida de "${page.title}".`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao limpar predefinição.',
      });
    } finally {
      setBusySlug(null);
    }
  };

  const handleConfirmManualFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaff || !manualFlagPage || !manualFlagReason.trim()) return;
    setBusySlug(manualFlagPage.slug);
    setFeedback(null);
    try {
      await flagArticleForReevaluationManually({
        page: manualFlagPage,
        actingUser: currentUser,
        categoryLabel: manualFlagType,
        reason: manualFlagReason.trim(),
      });
      setFeedback({
        type: 'ok',
        text: `Predefinição "O conteúdo tem que ser reavaliado" inserida no topo de "${manualFlagPage.title}" e criador notificado na página de discussão.`,
      });
      setManualFlagPage(null);
      setManualFlagReason('');
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao aplicar predefinição.',
      });
    } finally {
      setBusySlug(null);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Intro Banner */}
      <div className="p-4 rounded border border-rose-200 dark:border-rose-900 bg-gradient-to-r from-rose-50/90 to-amber-50/70 dark:from-rose-950/30 dark:to-amber-950/20 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <div>
              <h2 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100 flex flex-wrap items-center gap-2">
                <span>Patrulha Automática de Bots</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800">
                  WZM1.9.1DU.42
                </span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800">
                  {WIKIMEDIA_BOT_UPDATE_ID}
                </span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-200 border border-red-300 dark:border-red-800">
                  {SPAM_BOTS_UPDATE_ID}
                </span>
              </h2>
              <p className="text-[11px] text-gray-600 dark:text-gray-300">
                Verificação contínua de <strong>duplicados</strong>, <strong>vandalismo</strong>,{' '}
                <strong>artigos sem critério</strong> e <strong>uso não permitido de dados da Wikimedia Foundation</strong>{' '}
                com inserção de <code>{'{{Reavaliar_conteúdo}}'}</code> ou <code>{'{{Alerta_Wikimedia}}'}</code> e
                notificação automática na discussão do autor (WZM1.9.1RP.42).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!isStaff || Boolean(runningScan) || loading}
              onClick={() => handleRunScan('wikimedia')}
              className="px-3.5 py-2 rounded bg-orange-600 hover:bg-orange-700 text-white font-semibold flex items-center gap-1.5 shadow-2xs disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              title={`Executar BotVerificadorWikimedia.exe (${WIKIMEDIA_BOT_UPDATE_ID})`}
            >
              {runningScan === 'wikimedia' ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldAlert className="w-4 h-4" />
              )}
              <span>
                {runningScan === 'wikimedia'
                  ? 'Verificando Wikimedia...'
                  : 'BotVerificadorWikimedia.exe'}
              </span>
            </button>

            <button
              type="button"
              disabled={!isStaff || Boolean(runningScan) || loading}
              onClick={() => handleRunScan('recent')}
              className="px-3.5 py-2 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold flex items-center gap-1.5 shadow-2xs disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              title="Executar PatrulhaRecentes.exe nos artigos recentes"
            >
              {runningScan === 'recent' ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>
                {runningScan === 'recent'
                  ? 'Executando Recentes...'
                  : 'PatrulhaRecentes.exe (Recentes)'}
              </span>
            </button>

            <button
              type="button"
              disabled={!isStaff || Boolean(runningScan) || loading}
              onClick={() => handleRunScan('all')}
              className="px-3.5 py-2 rounded bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center gap-1.5 shadow-2xs disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              title="Executar PatrulhaCompleta.exe em todos os artigos"
            >
              {runningScan === 'all' ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>
                {runningScan === 'all'
                  ? 'Executando Todos...'
                  : 'PatrulhaCompleta.exe (Todos)'}
              </span>
            </button>
          </div>
        </div>

        {scanProgress && (
          <div className="pt-2 space-y-1">
            <div className="flex justify-between text-[11px] text-rose-900 dark:text-rose-200">
              <span>Verificando: {scanProgress.currentTitle}</span>
              <span className="font-mono">
                {scanProgress.done}/{scanProgress.total}
              </span>
            </div>
            <div className="w-full h-1.5 bg-rose-200 dark:bg-rose-950 rounded overflow-hidden">
              <div
                className="h-full bg-rose-600 transition-all"
                style={{
                  width: `${
                    scanProgress.total > 0
                      ? Math.round((scanProgress.done / scanProgress.total) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`p-3 rounded border flex items-start gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        <div className="p-3 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="text-[10px] uppercase text-gray-500 font-semibold">Artigos (Main)</div>
          <div className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-0.5">
            {stats.total}
          </div>
        </div>
        <div className="p-3 rounded border border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/20">
          <div className="text-[10px] uppercase text-red-700 dark:text-red-300 font-semibold">
            Com Banner
          </div>
          <div className="text-lg font-bold text-red-700 dark:text-red-300 mt-0.5">
            {stats.withBanner}
          </div>
        </div>
        <div className="p-3 rounded border border-red-300 dark:border-red-800 bg-red-50/80 dark:bg-red-950/30">
          <div className="text-[10px] uppercase text-red-800 dark:text-red-300 font-semibold flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-red-600" />
            Spam
          </div>
          <div className="text-lg font-bold text-red-700 dark:text-red-300 mt-0.5">
            {stats.withSpamBanner + stats.spam > 0 ? `${stats.withSpamBanner}/${stats.spam}` : 0}
          </div>
        </div>
        <div className="p-3 rounded border border-orange-300 dark:border-orange-900 bg-orange-50/70 dark:bg-orange-950/20">
          <div className="text-[10px] uppercase text-orange-800 dark:text-orange-300 font-semibold flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-orange-600" />
            Wikimedia
          </div>
          <div className="text-lg font-bold text-orange-700 dark:text-orange-300 mt-0.5">
            {stats.wikimedia}
          </div>
        </div>
        <div className="p-3 rounded border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/20">
          <div className="text-[10px] uppercase text-amber-800 dark:text-amber-300 font-semibold">
            Alertas Detectados
          </div>
          <div className="text-lg font-bold text-amber-700 dark:text-amber-300 mt-0.5">
            {stats.detected}
          </div>
        </div>
        <div className="p-3 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="text-[10px] uppercase text-gray-500 font-semibold flex items-center gap-1">
            <Copy className="w-3 h-3 text-blue-600" />
            Duplicados
          </div>
          <div className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-0.5">
            {stats.duplicates}
          </div>
        </div>
        <div className="p-3 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="text-[10px] uppercase text-gray-500 font-semibold flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-rose-600" />
            Vandalismo
          </div>
          <div className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-0.5">
            {stats.vandalism}
          </div>
        </div>
        <div className="p-3 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="text-[10px] uppercase text-gray-500 font-semibold flex items-center gap-1">
            <FileWarning className="w-3 h-3 text-amber-600" />
            Sem Critério
          </div>
          <div className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-0.5">
            {stats.criteria}
          </div>
        </div>
      </div>

      {lastBatchSummary && (
        <div className="p-3 rounded border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 text-[11px] text-blue-950 dark:text-blue-200 flex flex-wrap gap-4">
          <span>
            <strong>Última execução:</strong> {lastBatchSummary.scannedCount} verificados
          </span>
          <span>Novas marcações: {lastBatchSummary.flaggedNowCount}</span>
          <span>Já sinalizados: {lastBatchSummary.alreadyFlaggedCount}</span>
          <span>Aprovados: {lastBatchSummary.cleanCount}</span>
          <span>Autores notificados na discussão: {lastBatchSummary.notifiedCreatorsCount}</span>
        </div>
      )}

      {/* Manual Flag Modal */}
      {manualFlagPage && (
        <form
          onSubmit={handleConfirmManualFlag}
          className="p-4 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/30 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-amber-950 dark:text-amber-100">
              Inserir predefinição &ldquo;O conteúdo tem que ser reavaliado&rdquo; em &quot;
              {manualFlagPage.title}&quot;
            </h3>
            <button
              type="button"
              onClick={() => setManualFlagPage(null)}
              className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block font-medium mb-1">Classificação</label>
              <select
                value={manualFlagType}
                onChange={e => setManualFlagType(e.target.value)}
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950"
              >
                <option value="Duplicado">Duplicado</option>
                <option value="Vandalismo">Vandalismo</option>
                <option value="Sem critério">Sem critério</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Motivo da reavaliação</label>
              <input
                type="text"
                required
                value={manualFlagReason}
                onChange={e => setManualFlagReason(e.target.value)}
                placeholder="Ex: Texto sem fontes verificáveis ou conteúdo duplicado de outro verbete"
                className="w-full p-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={Boolean(busySlug)}
              className="px-3.5 py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer disabled:opacity-50"
            >
              Confirmar marcação e notificar autor
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMode('flagged')}
            className={`px-3 py-1.5 rounded border font-medium cursor-pointer ${
              filterMode === 'flagged'
                ? 'bg-rose-600 text-white border-rose-700'
                : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Sinalizados no Topo ({stats.withBanner + stats.withWikimediaBanner + stats.withSpamBanner})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('spam')}
            className={`px-3 py-1.5 rounded border font-medium cursor-pointer ${
              filterMode === 'spam'
                ? 'bg-red-700 text-white border-red-800'
                : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Possível Spam ({stats.withSpamBanner || stats.spam})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('wikimedia')}
            className={`px-3 py-1.5 rounded border font-medium cursor-pointer ${
              filterMode === 'wikimedia'
                ? 'bg-orange-600 text-white border-orange-700'
                : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Alertas Wikimedia ({stats.wikimedia})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('needs_attention')}
            className={`px-3 py-1.5 rounded border font-medium cursor-pointer ${
              filterMode === 'needs_attention'
                ? 'bg-amber-600 text-white border-amber-700'
                : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Com Alertas dos Bots ({stats.detected})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 rounded border font-medium cursor-pointer ${
              filterMode === 'all'
                ? 'bg-purple-600 text-white border-purple-700'
                : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Todos os Artigos ({stats.total})
          </button>
        </div>

        <div className="relative min-w-[220px] flex-1 sm:flex-initial">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Filtrar artigo ou motivo..."
            className="w-full pl-8 pr-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950"
          />
        </div>
      </div>

      {/* Results Table */}
      {loading ? (
        <div className="py-10 text-center text-gray-500">Carregando artigos para patrulha...</div>
      ) : filteredItems.length === 0 ? (
        <div className="p-8 text-center rounded border border-dashed border-gray-300 dark:border-gray-700 text-gray-500">
          Nenhum artigo encontrado nesta visualização.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700">
                <th className="p-2.5 font-semibold">Artigo</th>
                <th className="p-2.5 font-semibold">Diagnóstico dos Bots</th>
                <th className="p-2.5 font-semibold">Predefinição no Topo</th>
                <th className="p-2.5 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredItems.map(({ page, analysis }) => {
                const hasBanner = hasReevaluationTemplate(page.content);
                const hasWmBanner = hasWikimediaAlertTemplate(page.content);
                const hasSpamBanner = hasPossibleSpamTemplate(page.content);
                return (
                  <tr key={page.slug} className="hover:bg-white dark:hover:bg-gray-800/40">
                    <td className="p-2.5 align-top">
                      <button
                        type="button"
                        onClick={() => navigateToPage(page.slug)}
                        className="font-semibold text-[#0645ad] dark:text-[#6ba4ff] hover:underline flex items-center gap-1 text-left cursor-pointer"
                      >
                        <span>{page.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </button>
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        Última edição por: {page.author}
                      </div>
                    </td>

                    <td className="p-2.5 align-top max-w-md">
                      {analysis.needsReevaluation ? (
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1">
                            {analysis.findings.map((f, idx) => (
                              <span
                                key={`${page.slug}-f-${idx}`}
                                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
                                  f.category === 'vandalismo'
                                    ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                    : f.category === 'wikimedia_nao_permitido'
                                    ? 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-300 dark:border-orange-800'
                                    : f.category === 'duplicado'
                                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                }`}
                              >
                                {f.bot}
                                {f.category === 'wikimedia_nao_permitido'
                                  ? ` · ${WIKIMEDIA_BOT_UPDATE_ID}`
                                  : ''}
                              </span>
                            ))}
                          </div>
                          <p className="text-[11px] text-gray-700 dark:text-gray-300 leading-snug">
                            {analysis.combinedReason}
                          </p>
                          {analysis.duplicateOfSlug && (
                            <div className="text-[10px] text-blue-700 dark:text-blue-300">
                              Comparado com:{' '}
                              <button
                                type="button"
                                onClick={() => navigateToPage(analysis.duplicateOfSlug!)}
                                className="underline cursor-pointer"
                              >
                                {analysis.duplicateOfTitle || analysis.duplicateOfSlug}
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                          <Sparkles className="w-3.5 h-3.5" />
                          Dentro dos critérios enciclopédicos
                        </span>
                      )}
                    </td>

                    <td className="p-2.5 align-top whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        {hasSpamBanner && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200 border border-red-300 dark:border-red-800 font-semibold text-[10px]">
                            {'{{Possível_spam}}'} · {SPAM_BOTS_UPDATE_ID}
                          </span>
                        )}
                        {hasWmBanner && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200 border border-orange-300 dark:border-orange-800 font-semibold text-[10px]">
                            {'{{Alerta_Wikimedia}}'} · {WIKIMEDIA_BOT_UPDATE_ID}
                          </span>
                        )}
                        {hasBanner ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border border-red-300 dark:border-red-800 font-semibold text-[10px]">
                            Ativa (&ldquo;O conteúdo tem que ser reavaliado&rdquo;)
                          </span>
                        ) : !hasWmBanner && !hasSpamBanner ? (
                          <span className="text-[11px] text-gray-500">Não inserida</span>
                        ) : null}
                      </div>
                    </td>

                    <td className="p-2.5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {hasSpamBanner && (
                          <button
                            type="button"
                            disabled={!isStaff || busySlug === page.slug}
                            onClick={() => handleClearSpamAlert(page)}
                            className="px-2.5 py-1 rounded bg-red-700 hover:bg-red-800 text-white font-medium text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3 h-3" />
                            <span>Remover Alerta Spam</span>
                          </button>
                        )}
                        {hasWmBanner && (
                          <button
                            type="button"
                            disabled={!isStaff || busySlug === page.slug}
                            onClick={() => handleClearWikimediaAlert(page)}
                            className="px-2.5 py-1 rounded bg-orange-600 hover:bg-orange-700 text-white font-medium text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3 h-3" />
                            <span>Remover Alerta Wikimedia</span>
                          </button>
                        )}
                        {hasBanner ? (
                          <button
                            type="button"
                            disabled={!isStaff || busySlug === page.slug}
                            onClick={() => handleClearBanner(page)}
                            className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3 h-3" />
                            <span>Aprovar e Remover Banner</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!isStaff || busySlug === page.slug}
                            onClick={() => {
                              setManualFlagPage(page);
                              setManualFlagType(
                                analysis.needsReevaluation
                                  ? analysis.primaryCategoryLabel
                                  : 'Sem critério'
                              );
                              setManualFlagReason(analysis.combinedReason || '');
                            }}
                            className="px-2.5 py-1 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 font-medium text-[11px] cursor-pointer disabled:opacity-50"
                          >
                            Sinalizar Reavaliação
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
