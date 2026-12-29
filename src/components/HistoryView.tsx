import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  GitCompare,
  RotateCcw,
  Clock,
  ArrowLeft,
  Eye,
  Copy,
  Check,
  Link2,
  AlertCircle,
  Search,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { useWiki } from '../context/WikiContext';
import { PageRevision, WikiPage } from '../types/wiki';
import { fetchPageRevisionsPage, savePage } from '../services/wikiService';
import { classifyFirestoreError } from '../utils/firestoreQuotaMonitor';
import {
  resolveOriginalPageCreator,
  notifyArticleCreatorOnAction,
  notifyUserTalkPage,
} from '../services/userNotificationService';
import { computeRevisionDiff, DiffRow } from '../core/diff';
import { expandWikitextTemplates } from '../services/templateService';
import { DiffViewer } from './editor/DiffViewer';
import { formatBytesCompact, saveEditorDraft } from '../utils/editorDrafts';

interface HistoryViewProps {
  page: WikiPage | null;
  slug: string;
  onBackToArticle: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ page, slug, onBackToArticle }) => {
  const {
    currentUser,
    existingPageSlugs,
    loginWithGoogle,
    navigateToPage,
    navigateToDiff,
    diffTarget,
    disabledExtensionIds,
  } = useWiki();

  const [revisions, setRevisions] = useState<PageRevision[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);

  // Selected revisions for comparison (indices; oldRevIndex === -1 means empty baseline for initial creation)
  const [oldRevIndex, setOldRevIndex] = useState<number>(1);
  const [newRevIndex, setNewRevIndex] = useState<number>(0);

  // Viewing a specific snapshot
  const [viewingRev, setViewingRev] = useState<PageRevision | null>(null);

  // Rollback confirmation & feedback (no window.confirm / alert)
  const [confirmRollbackRev, setConfirmRollbackRev] = useState<PageRevision | null>(null);
  const [rollbackSummary, setRollbackSummary] = useState<string>('');
  const [rollbackMinor, setRollbackMinor] = useState<boolean>(false);
  const [revertingRevId, setRevertingRevId] = useState<string | null>(null);
  const [rollbackError, setRollbackError] = useState<string | null>(null);
  const [rollbackSuccess, setRollbackSuccess] = useState<string | null>(null);

  // History filters (client-side over already loaded revisions -> 0 extra Firestore reads!)
  const [historySearch, setHistorySearch] = useState('');
  const [onlyMajorEdits, setOnlyMajorEdits] = useState(false);

  // Copy feedback states
  const [copiedDiffUrl, setCopiedDiffUrl] = useState(false);
  const [copiedWikitext, setCopiedWikitext] = useState(false);
  const [copiedRowRevId, setCopiedRowRevId] = useState<string | null>(null);

  const diffSectionRef = useRef<HTMLDivElement | null>(null);

  const loadRevisions = React.useCallback(async (targetSlug: string) => {
    setLoading(true);
    setLoadError(null);
    setConfirmRollbackRev(null);
    setRollbackError(null);
    try {
      const res = await fetchPageRevisionsPage(targetSlug, { limitCount: 25 });
      setRevisions(res.items);
      setLastDoc(res.lastDoc);
      setHasMore(res.hasMore);
      if (res.items.length > 1) {
        setOldRevIndex(1);
        setNewRevIndex(0);
      } else {
        setOldRevIndex(-1);
        setNewRevIndex(0);
      }
    } catch (err) {
      setLoadError(classifyFirestoreError(err).userMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRollbackSuccess(null);
    loadRevisions(slug);
  }, [slug, loadRevisions]);

  const handleLoadMoreRevisions = async () => {
    if (!hasMore || loadingMore || !lastDoc) return;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const res = await fetchPageRevisionsPage(slug, { limitCount: 25, cursor: lastDoc });
      setRevisions(prev => {
        const seen = new Set(prev.map(r => r.revId));
        return [...prev, ...res.items.filter(r => !seen.has(r.revId))];
      });
      setLastDoc(res.lastDoc);
      setHasMore(res.hasMore);
    } catch (err) {
      setLoadError(classifyFirestoreError(err).userMessage);
    } finally {
      setLoadingMore(false);
    }
  };

  // Apply incoming diffTarget from URL (?diff=...&oldid=...) or Especial:Diff/...
  useEffect(() => {
    if (loading || revisions.length === 0) return;
    if (!diffTarget || diffTarget.slug !== slug) return;

    const targetNewIdx = revisions.findIndex(r => r.revId === diffTarget.diffRevId);
    const resolvedNewIdx = targetNewIdx >= 0 ? targetNewIdx : 0;

    let resolvedOldIdx = resolvedNewIdx + 1 < revisions.length ? resolvedNewIdx + 1 : -1;
    if (diffTarget.oldRevId) {
      const targetOldIdx = revisions.findIndex(r => r.revId === diffTarget.oldRevId);
      if (targetOldIdx >= 0) {
        resolvedOldIdx = targetOldIdx;
      }
    }

    setNewRevIndex(resolvedNewIdx);
    setOldRevIndex(resolvedOldIdx);

    requestAnimationFrame(() => {
      diffSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [diffTarget, slug, revisions, loading]);

  const olderRevision = oldRevIndex >= 0 ? revisions[oldRevIndex] : undefined;
  const newerRevision = revisions[newRevIndex];

  // Compute diff between selected revisions (supports 1-revision creation diff vs empty baseline)
  const diffRows: DiffRow[] = useMemo(() => {
    if (!newerRevision) return [];
    const olderContent = olderRevision ? olderRevision.content : '';
    return computeRevisionDiff(olderContent, newerRevision.content);
  }, [olderRevision, newerRevision]);

  const buildDiffUrl = (diffRevId: string, oldRevId?: string) => {
    const base = `${window.location.origin}${window.location.pathname}#/wiki/${encodeURIComponent(slug)}?action=history&diff=${encodeURIComponent(diffRevId)}`;
    return oldRevId ? `${base}&oldid=${encodeURIComponent(oldRevId)}` : base;
  };

  const buildDiffWikitext = (diffRevId: string, oldRevId?: string) => {
    return oldRevId
      ? `[[Especial:Diff/${slug}/${oldRevId}/${diffRevId}]]`
      : `[[Especial:Diff/${slug}/${diffRevId}]]`;
  };

  const copyText = async (text: string, onDone: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
      onDone();
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSelectPairDiff = (newIdx: number, oldIdx: number) => {
    const nRev = revisions[newIdx];
    const oRev = oldIdx >= 0 ? revisions[oldIdx] : undefined;
    if (!nRev) return;
    setNewRevIndex(newIdx);
    setOldRevIndex(oldIdx);
    navigateToDiff(slug, nRev.revId, oRev?.revId);
    requestAnimationFrame(() => {
      diffSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // Initiate rollback confirmation UI
  const requestRollback = (targetRev: PageRevision) => {
    setRollbackError(null);
    setRollbackSuccess(null);
    if (currentUser.isAnonymous) {
      setRollbackError('Contribuições não são permitidas sem login. Autentique-se para reverter edições.');
      loginWithGoogle();
      return;
    }
    setRollbackSummary(`Reversão para a revisão ${targetRev.revId.slice(0, 8)} de ${targetRev.author}`);
    setRollbackMinor(false);
    setConfirmRollbackRev(targetRev);
  };

  // Load revision content into local draft and open editor for manual adjustment
  const handleLoadRevisionInEditor = (targetRev: PageRevision) => {
    saveEditorDraft({
      slug,
      userUid: currentUser.uid || 'anon',
      content: targetRev.content,
      summary: `Restauração manual da revisão ${targetRev.revId.slice(0, 8)} de ${targetRev.author}`,
      isMinor: false,
      baseRevisionId: page?.latestRevisionId,
    });
    navigateToPage(slug, 'edit');
  };

  // Filtered revision entries keeping original index so diff pairs stay accurate
  const filteredRevisions = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return revisions
      .map((rev, originalIndex) => ({ rev, originalIndex }))
      .filter(({ rev }) => {
        if (onlyMajorEdits && rev.minorEdit) return false;
        if (!q) return true;
        return (
          rev.author.toLowerCase().includes(q) ||
          (rev.summary || '').toLowerCase().includes(q) ||
          rev.revId.toLowerCase().includes(q)
        );
      });
  }, [revisions, historySearch, onlyMajorEdits]);

  // Execute confirmed rollback
  const executeRollback = async () => {
    if (!confirmRollbackRev) return;
    const targetRev = confirmRollbackRev;
    try {
      setRollbackError(null);
      setRevertingRevId(targetRev.revId);
      const preResolvedCreator = page
        ? await resolveOriginalPageCreator(page).catch(() => null)
        : null;
      const latestRevAuthor = revisions[0]?.author;
      const latestRevAuthorId = revisions[0]?.authorId;

      const saved = await savePage({
        slug,
        title: page?.title || slug.replace(/_/g, ' '),
        content: targetRev.content,
        summary:
          rollbackSummary.trim() ||
          `Reversão para a revisão ${targetRev.revId.slice(0, 8)} de ${targetRev.author}`,
        author: currentUser.username,
        authorId: currentUser.uid,
        minorEdit: rollbackMinor,
        user: currentUser,
      });

      // Notify article creator on their Talk Page (WZM1.9.1RP.42)
      await notifyArticleCreatorOnAction({
        page: saved,
        category: 'reversao_artigo',
        topicTitle: `Reversão de edição na página "${saved.title}"`,
        details: `O conteúdo da página "${saved.title}" criada por você foi revertido para a revisão de ${targetRev.author}.`,
        reason: `Reversão aplicada por ${currentUser.username} via Histórico de Revisões.`,
        performedBy: currentUser.username,
        performedByUid: currentUser.uid,
        performedByRole: currentUser.isBureaucrat
          ? 'Burocrata'
          : currentUser.isAdmin
          ? 'Administrador'
          : 'Reversor / Editor',
        skipIfSelf: !(currentUser.isAdmin || currentUser.isBureaucrat),
        preResolvedCreator,
      }).catch(() => {});

      // Also notify the author of the reverted revision if different from actor and creator
      if (
        latestRevAuthor &&
        latestRevAuthor !== currentUser.username &&
        latestRevAuthor !== preResolvedCreator?.author
      ) {
        await notifyUserTalkPage({
          targetUsername: latestRevAuthor,
          targetUid: latestRevAuthorId,
          category: 'reversao_artigo',
          topicTitle: `Sua edição em "${saved.title}" foi revertida`,
          details: `A edição mais recente atribuída a você em "${saved.title}" foi revertida para a revisão de ${targetRev.author}.`,
          reason: `Reversão realizada por ${currentUser.username}.`,
          performedBy: currentUser.username,
          performedByUid: currentUser.uid,
          performedByRole: currentUser.isBureaucrat
            ? 'Burocrata'
            : currentUser.isAdmin
            ? 'Administrador'
            : 'Reversor / Editor',
          relatedPageSlug: saved.slug,
          relatedPageTitle: saved.title,
        }).catch(() => {});
      }

      setConfirmRollbackRev(null);
      setViewingRev(null);
      setRollbackSuccess(`Página revertida para a revisão de ${formatDate(targetRev.timestamp)} (${targetRev.author}).`);
      await loadRevisions(slug);
    } catch (err) {
      console.error('Error reverting revision:', err);
      setRollbackError('Erro ao reverter revisão: ' + String(err));
    } finally {
      setRevertingRevId(null);
    }
  };

  const formatDate = (isoStr: string) => {
    try {
      return new Date(isoStr).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-gray-500">
        <Clock className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
        Sincronizando histórico de revisões em tempo real com o Firestore...
      </div>
    );
  }

  return (
    <div className="py-2">
      {/* Title */}
      <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-2 mb-3">
        <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex flex-wrap items-center justify-between gap-2">
          <span>
            Histórico de revisões de <span className="font-bold underline">{page?.title || slug.replace(/_/g, ' ')}</span>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => loadRevisions(slug)}
              className="text-xs font-sans font-normal text-[#0645ad] dark:text-[#6ba4ff] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={onBackToArticle}
              className="text-xs font-sans text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao artigo</span>
            </button>
          </div>
        </h1>
        {loadError && (
          <div className="mt-2 p-2.5 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-900 dark:text-red-200 flex items-center justify-between gap-2">
            <span>{loadError}</span>
            <button type="button" onClick={() => loadRevisions(slug)} className="underline cursor-pointer shrink-0">
              Tentar novamente
            </button>
          </div>
        )}
        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
          No WikiWazzimaGiygg, cada edição cria uma revisão imutável com link permanente de diff e registro no Firestore.
        </div>
      </div>

      {/* Inline Rollback Error / Success / Confirmation */}
      {rollbackError && (
        <div className="mb-4 p-3 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-900 dark:text-red-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{rollbackError}</span>
          </div>
          <button
            type="button"
            onClick={() => setRollbackError(null)}
            className="text-[11px] underline cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {rollbackSuccess && (
        <div className="mb-4 p-3 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
          <span>{rollbackSuccess}</span>
          <button
            type="button"
            onClick={() => setRollbackSuccess(null)}
            className="text-[11px] underline cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {confirmRollbackRev && (
        <div className="mb-4 p-3.5 rounded border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-950 dark:text-amber-100 space-y-2.5">
          <div>
            <strong>Confirmar restauração:</strong> restaurar esta página para a revisão de{' '}
            <span className="font-semibold">{formatDate(confirmRollbackRev.timestamp)}</span> por{' '}
            <span className="font-semibold">{confirmRollbackRev.author}</span> (criará uma nova revisão sem apagar o histórico).
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <input
              type="text"
              value={rollbackSummary}
              onChange={e => setRollbackSummary(e.target.value)}
              maxLength={250}
              placeholder="Resumo da restauração..."
              className="sm:col-span-9 px-2.5 py-1.5 rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
            />
            <label className="sm:col-span-3 inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
              <input
                type="checkbox"
                checked={rollbackMinor}
                onChange={e => setRollbackMinor(e.target.checked)}
              />
              <span>Edição menor</span>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={executeRollback}
              disabled={revertingRevId === confirmRollbackRev.revId}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded font-medium cursor-pointer disabled:opacity-60"
            >
              {revertingRevId === confirmRollbackRev.revId ? 'Restaurando...' : 'Confirmar restauração'}
            </button>
            <button
              type="button"
              onClick={() => handleLoadRevisionInEditor(confirmRollbackRev)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-gray-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 rounded font-medium cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Abrir no editor antes de salvar</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmRollbackRev(null)}
              className="px-2.5 py-1.5 bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded cursor-pointer ml-auto"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Snapshot Preview Modal if viewing past revision */}
      {viewingRev && (
        <div className="mb-6 p-4 rounded border-2 border-amber-400 bg-amber-50/50 dark:bg-amber-950/20 text-xs shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-amber-200 dark:border-amber-800">
            <div className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <Eye className="w-4 h-4 text-amber-600" />
              <span>Você está visualizando uma revisão antiga desta página ({formatDate(viewingRev.timestamp)})</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => requestRollback(viewingRev)}
                disabled={revertingRevId === viewingRev.revId}
                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-medium shadow-2xs flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar esta versão</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingRev(null)}
                className="px-2 py-1 bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded cursor-pointer"
              >
                Fechar prévia
              </button>
            </div>
          </div>

          <div
            className="mw-body-content max-h-[380px] overflow-y-auto p-3 bg-white dark:bg-gray-900 rounded border border-amber-200 dark:border-amber-800"
            dangerouslySetInnerHTML={{
              __html: expandWikitextTemplates(viewingRev.content, existingPageSlugs, {
                pageTitle: page?.title || slug.replace(/_/g, ' '),
                pageSlug: slug,
                namespace: page?.namespace,
                disabledExtensions: disabledExtensionIds,
              }).html,
            }}
          />
        </div>
      )}

      {/* Side-by-side Diff Section */}
      {revisions.length >= 1 && newerRevision && (
        <div
          id="diff-viewer"
          ref={diffSectionRef}
          className="mb-6 p-4 bg-white dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded shadow-xs text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-gray-200 dark:border-gray-800">
            <div className="font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
              <GitCompare className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                {olderRevision
                  ? `Comparação: Revisão de ${formatDate(olderRevision.timestamp)} vs Revisão de ${formatDate(newerRevision.timestamp)}`
                  : `Criação da página: Revisão inicial de ${formatDate(newerRevision.timestamp)}`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  copyText(buildDiffUrl(newerRevision.revId, olderRevision?.revId), () => {
                    setCopiedDiffUrl(true);
                    setTimeout(() => setCopiedDiffUrl(false), 2000);
                  })
                }
                className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center gap-1 text-[11px] cursor-pointer"
                title="Copiar URL direta deste diff"
              >
                {copiedDiffUrl ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-700 dark:text-emerald-400">Link copiado!</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3 h-3" />
                    <span>Copiar link deste diff</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  copyText(buildDiffWikitext(newerRevision.revId, olderRevision?.revId), () => {
                    setCopiedWikitext(true);
                    setTimeout(() => setCopiedWikitext(false), 2000);
                  })
                }
                className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center gap-1 text-[11px] cursor-pointer font-mono"
                title="Copiar sintaxe wikilink Especial:Diff"
              >
                {copiedWikitext ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-700 dark:text-emerald-400">Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copiar wikitexto</span>
                  </>
                )}
              </button>
              <span className="text-[10px] text-gray-500 font-mono">
                Linhas analisadas: {diffRows.length}
              </span>
            </div>
          </div>

          <DiffViewer
            oldText={olderRevision ? olderRevision.content : ''}
            newText={newerRevision.content}
            oldLabel={
              olderRevision
                ? `Anterior (${olderRevision.author} · ${formatDate(olderRevision.timestamp)})`
                : 'Estado anterior (inexistente)'
            }
            newLabel={`Selecionada (${newerRevision.author} · ${formatDate(newerRevision.timestamp)})`}
            rows={diffRows}
            existingPageSlugs={existingPageSlugs}
            pageTitle={page?.title || slug.replace(/_/g, ' ')}
            pageSlug={slug}
            disabledExtensionIds={disabledExtensionIds}
          />
        </div>
      )}

      {/* Revisions Table */}
      <div className="border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 overflow-hidden text-xs">
        <div className="p-2.5 bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700 flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-gray-800 dark:text-gray-200">
            Histórico de versões ({filteredRevisions.length} de {revisions.length})
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={e => setHistorySearch(e.target.value)}
                placeholder="Filtrar por autor ou resumo..."
                className="w-full pl-7 pr-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
              />
            </div>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-gray-700 dark:text-gray-300 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyMajorEdits}
                onChange={e => setOnlyMajorEdits(e.target.checked)}
              />
              <span>Ocultar menores</span>
            </label>
          </div>
        </div>

        <ul className="divide-y divide-gray-200 dark:divide-gray-800">
          {filteredRevisions.map(({ rev, originalIndex: index }) => {
            const isCurrent = index === 0;
            const prevIdx = index + 1 < revisions.length ? index + 1 : -1;
            const prevRev = prevIdx >= 0 ? revisions[prevIdx] : undefined;
            const byteDelta = prevRev ? rev.byteSize - prevRev.byteSize : rev.byteSize;
            const isSelectedPair =
              newRevIndex === index && oldRevIndex === prevIdx;

            return (
              <li
                key={rev.revId}
                className={`p-2.5 hover:bg-white dark:hover:bg-gray-800/60 flex flex-wrap items-center gap-2 sm:gap-2.5 transition-colors ${
                  isSelectedPair ? 'bg-blue-50/60 dark:bg-blue-950/20' : ''
                }`}
              >
                {/* MediaWiki-style (atu | ant) diff links */}
                <span className="text-gray-500 shrink-0 font-sans">
                  (
                  {isCurrent ? (
                    <span className="text-gray-400">atu</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSelectPairDiff(0, index)}
                      className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                      title="Comparar esta revisão com a versão atual"
                    >
                      atu
                    </button>
                  )}
                  {' | '}
                  <button
                    type="button"
                    onClick={() => handleSelectPairDiff(index, prevIdx)}
                    className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                    title={prevRev ? 'Comparar com a revisão anterior' : 'Ver diff da criação inicial'}
                  >
                    ant
                  </button>
                  )
                </span>

                {/* Radio buttons for custom comparison */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="radio"
                    name="oldRev"
                    checked={oldRevIndex === index}
                    onChange={() => setOldRevIndex(index)}
                    title="Definir como versão antiga"
                    className="text-blue-600 cursor-pointer"
                  />
                  <input
                    type="radio"
                    name="newRev"
                    checked={newRevIndex === index}
                    onChange={() => setNewRevIndex(index)}
                    title="Definir como versão recente"
                    className="text-blue-600 cursor-pointer"
                  />
                </div>

                {/* Timestamp */}
                <button
                  type="button"
                  onClick={() => setViewingRev(rev)}
                  className="font-medium text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer tabular-nums"
                >
                  {formatDate(rev.timestamp)}
                </button>

                {isCurrent && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#0645ad] dark:text-[#6ba4ff]">
                    atual
                  </span>
                )}

                {rev.minorEdit && (
                  <span
                    className="font-bold text-gray-500 text-[11px]"
                    title="Esta é uma edição menor"
                  >
                    m
                  </span>
                )}

                {/* Author */}
                <button
                  type="button"
                  onClick={() => navigateToPage(`Usuário:${rev.author}`)}
                  className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-medium cursor-pointer"
                >
                  {rev.author}
                </button>

                {/* Byte size + delta */}
                <span className="text-gray-500 font-mono text-[11px] tabular-nums whitespace-nowrap">
                  {formatBytesCompact(rev.byteSize)}{' '}
                  <span
                    className={
                      byteDelta > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : byteDelta < 0
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-gray-400'
                    }
                  >
                    ({byteDelta > 0 ? `+${byteDelta}` : byteDelta})
                  </span>
                </span>

                {/* Summary */}
                <span className="text-gray-600 dark:text-gray-400 italic flex-1 min-w-[140px] truncate">
                  {rev.summary || 'sem resumo'}
                </span>

                {/* Row actions */}
                <div className="flex items-center gap-2.5 ml-auto shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      copyText(buildDiffUrl(rev.revId, prevRev?.revId), () => {
                        setCopiedRowRevId(rev.revId);
                        setTimeout(() => setCopiedRowRevId(null), 1800);
                      })
                    }
                    className="text-[11px] text-gray-500 hover:text-[#0645ad] dark:hover:text-[#6ba4ff] flex items-center gap-0.5 cursor-pointer"
                    title="Copiar link permanente deste diff"
                  >
                    {copiedRowRevId === rev.revId ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600">copiado</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3 h-3" />
                        <span>link</span>
                      </>
                    )}
                  </button>

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => requestRollback(rev)}
                      disabled={revertingRevId === rev.revId}
                      className="text-[11px] text-red-700 dark:text-red-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>restaurar</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
          {filteredRevisions.length === 0 && (
            <li className="p-4 text-center text-gray-500 dark:text-gray-400">
              Nenhuma revisão corresponde ao filtro atual.
            </li>
          )}
        </ul>
        {hasMore && (
          <div className="p-3 border-t border-gray-200 dark:border-gray-800 text-center bg-white dark:bg-gray-950">
            <button
              type="button"
              onClick={handleLoadMoreRevisions}
              disabled={loadingMore}
              className="px-4 py-1.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-medium text-[#0645ad] dark:text-[#6ba4ff] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {loadingMore && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>{loadingMore ? 'Carregando...' : 'Carregar revisões anteriores'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
