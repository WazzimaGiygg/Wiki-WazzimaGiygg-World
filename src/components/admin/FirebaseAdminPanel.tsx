import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Database,
  RefreshCw,
  Download,
  Upload,
  FileJson,
  Megaphone,
  Wrench,
  Trash2,
  Search,
  CheckCircle2,
  AlertTriangle,
  History,
  ExternalLink,
  ShieldCheck,
  Layers,
  Lock,
  X,
} from 'lucide-react';
import { useWiki } from '../../context/WikiContext';
import {
  getFirebaseProjectMeta,
  getFirestoreCollectionStats,
  subscribeToAdminAuditLogs,
  recordAdminAuditLog,
  deleteWikiPageWithAudit,
  exportFirestoreBackupJson,
  inspectBackupJsonText,
  importFirestoreBackupJson,
  resyncCoreSystemData,
  FirestoreCollectionStat,
  ParsedFirestoreBackup,
  BackupCollectionKey,
  BackupOperationProgress,
} from '../../services/firebaseAdminService';
import { subscribeToAllPages } from '../../services/wikiService';
import { AdminAuditAction, AdminAuditLogEntry, WikiPage } from '../../types/wiki';

const ACTION_LABELS: Record<AdminAuditAction, { label: string; cls: string }> = {
  page_delete: { label: 'Eliminação de Página', cls: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300' },
  site_notice_update: { label: 'Aviso Global', cls: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' },
  maintenance_toggle: { label: 'Modo Manutenção', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  backup_export: { label: 'Backup JSON (Download)', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
  backup_import: { label: 'Restauração JSON (Upload)', cls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300' },
  article_import: { label: 'Importação de Artigo Web', cls: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
  general_data_import: { label: 'Importação de Dados Gerais', cls: 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300' },
  bot_patrol: { label: 'Patrulha de Bots (WZM1.9)', cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
  user_notify: { label: 'Aviso em Discussão de Usuário', cls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300' },
  two_factor_reset: { label: 'Redefinição de 2FA', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  system_resync: { label: 'Ressincronização', cls: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' },
  settings_update: { label: 'Configurações', cls: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300' },
  spam_ignored: { label: 'Alerta Anti-Spam Ignorado', cls: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200' },
  admin_notification: { label: 'Notificação Administrativa', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' },
  admin_dossier: { label: 'Dossiê Interno Admin', cls: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200' },
  admin_policy: { label: 'Política Interna Admin', cls: 'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200' },
  admin_snapshot: { label: 'Snapshot do Sistema', cls: 'bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200' },
};

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const FirebaseAdminPanel: React.FC = () => {
  const { currentUser, isBureaucrat, settings, updateSettings, navigateToPage } = useWiki();
  const projectMeta = getFirebaseProjectMeta();

  const [stats, setStats] = useState<FirestoreCollectionStat[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>([]);
  const [pages, setPages] = useState<WikiPage[]>([]);
  const [pageSearch, setPageSearch] = useState('');

  // SiteNotice & Maintenance controls
  const [siteNotice, setSiteNotice] = useState(settings.siteNotice || '');
  const [siteNoticeLevel, setSiteNoticeLevel] = useState<'info' | 'warning' | 'alert'>(
    settings.siteNoticeLevel || 'info'
  );
  const [maintenanceMode, setMaintenanceMode] = useState(Boolean(settings.maintenanceMode));
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    settings.maintenanceMessage ||
      'O WikiWazzimaGiygg está temporariamente em modo somente leitura para manutenção programada do banco de dados.'
  );

  // Page delete confirmation state
  const [pendingDeletePage, setPendingDeletePage] = useState<WikiPage | null>(null);
  const [deleteReason, setDeleteReason] = useState('');

  // Backup upload/restore state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedFileSize, setUploadedFileSize] = useState<number>(0);
  const [parsedBackup, setParsedBackup] = useState<ParsedFirestoreBackup | null>(null);
  const [selectedBackupKeys, setSelectedBackupKeys] = useState<Set<BackupCollectionKey>>(new Set());
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [confirmReplaceChecked, setConfirmReplaceChecked] = useState(false);
  const [backupProgress, setBackupProgress] = useState<BackupOperationProgress | null>(null);
  const [restoreErrors, setRestoreErrors] = useState<string[]>([]);

  // Action busy/feedback state
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setSiteNotice(settings.siteNotice || '');
    setSiteNoticeLevel(settings.siteNoticeLevel || 'info');
    setMaintenanceMode(Boolean(settings.maintenanceMode));
    if (settings.maintenanceMessage) {
      setMaintenanceMessage(settings.maintenanceMessage);
    }
  }, [settings.siteNotice, settings.siteNoticeLevel, settings.maintenanceMode, settings.maintenanceMessage]);

  const loadStats = async () => {
    setLoadingStats(true);
    try {
      const data = await getFirestoreCollectionStats();
      setStats(data);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    loadStats();
    const unsubPages = subscribeToAllPages(list => setPages(list));
    const unsubAudit = isBureaucrat ? subscribeToAdminAuditLogs(setAuditLogs, 60) : () => {};
    return () => {
      unsubPages();
      unsubAudit();
    };
  }, [isBureaucrat]);

  const filteredPages = useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    if (!q) return pages.slice(0, 30);
    return pages
      .filter(
        p =>
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          (p.author || '').toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [pages, pageSearch]);

  const handleSaveGlobalControls = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBureaucrat) return;
    setBusyAction('controls');
    setFeedback(null);
    try {
      const maintenanceChanged = maintenanceMode !== Boolean(settings.maintenanceMode);
      await updateSettings({
        siteNotice: siteNotice.trim(),
        siteNoticeLevel,
        maintenanceMode,
        maintenanceMessage: maintenanceMessage.trim(),
      });
      await recordAdminAuditLog({
        action: maintenanceChanged ? 'maintenance_toggle' : 'site_notice_update',
        target: 'wiki_settings/global',
        details: maintenanceChanged
          ? `Modo manutenção ${maintenanceMode ? 'ATIVADO' : 'DESATIVADO'}. Aviso global: "${siteNotice.trim() || '(vazio)'}".`
          : `Aviso global (${siteNoticeLevel}) atualizado para: "${siteNotice.trim() || '(removido)'}".`,
        performedBy: currentUser.username,
        performedByUid: currentUser.uid,
      });
      setFeedback({
        type: 'ok',
        text: 'Controles globais salvos no Firestore e sincronizados em tempo real para todos os visitantes.',
      });
      loadStats();
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao atualizar controles globais no Firestore.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportBackup = async () => {
    if (!isBureaucrat) return;
    setBusyAction('backup');
    setFeedback(null);
    setRestoreErrors([]);
    setBackupProgress({
      phase: 'reading',
      currentCollection: 'wiki_pages',
      completed: 0,
      total: 18,
    });
    try {
      const summary = await exportFirestoreBackupJson({
        performedBy: currentUser.username,
        performedByUid: currentUser.uid,
        onProgress: p => setBackupProgress(p),
      });
      const warnNote =
        summary.warnings.length > 0 ? ` (${summary.warnings.length} aviso(s) de leitura parcial)` : '';
      setFeedback({
        type: 'ok',
        text: `Backup completo JSON baixado com sucesso ("${summary.fileName}"): ${summary.totalDocuments} documentos em ${summary.collectionsCount} coleções (${summary.pagesCount} páginas, ${summary.revisionsCount} revisões, ${summary.talksCount} discussões, ${summary.rolesCount} perfis, ${summary.extensionsCount} extensões)${warnNote}.`,
      });
      if (summary.warnings.length > 0) {
        setRestoreErrors(summary.warnings);
      }
      loadStats();
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao exportar backup completo do Firestore.',
      });
    } finally {
      setBusyAction(null);
      setBackupProgress(null);
    }
  };

  const clearSelectedBackupFile = () => {
    setParsedBackup(null);
    setUploadedFileName('');
    setUploadedFileSize(0);
    setSelectedBackupKeys(new Set());
    setRestoreMode('merge');
    setConfirmReplaceChecked(false);
    setRestoreErrors([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setRestoreErrors([]);
    try {
      const text = await file.text();
      const parsed = inspectBackupJsonText(text);
      setParsedBackup(parsed);
      setUploadedFileName(file.name);
      setUploadedFileSize(file.size);
      setSelectedBackupKeys(new Set(parsed.collectionSummaries.map(c => c.key)));
      setRestoreMode('merge');
      setConfirmReplaceChecked(false);
    } catch (err: unknown) {
      clearSelectedBackupFile();
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao ler o arquivo JSON de backup.',
      });
    }
  };

  const toggleBackupCollectionKey = (key: BackupCollectionKey) => {
    setSelectedBackupKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectedDocsCount = useMemo(() => {
    if (!parsedBackup) return 0;
    return parsedBackup.collectionSummaries
      .filter(c => selectedBackupKeys.has(c.key))
      .reduce((acc, c) => acc + c.count, 0);
  }, [parsedBackup, selectedBackupKeys]);

  const handleImportBackup = async () => {
    if (!isBureaucrat || !parsedBackup || selectedBackupKeys.size === 0) return;
    if (restoreMode === 'replace' && !confirmReplaceChecked) return;

    setBusyAction('restore');
    setFeedback(null);
    setRestoreErrors([]);
    setBackupProgress({
      phase: restoreMode === 'replace' ? 'clearing' : 'writing',
      currentCollection: 'Preparando...',
      completed: 0,
      total: selectedDocsCount || 1,
    });

    try {
      const result = await importFirestoreBackupJson({
        parsed: parsedBackup,
        selectedCollectionKeys: Array.from(selectedBackupKeys),
        mode: restoreMode,
        performedBy: currentUser.username,
        performedByUid: currentUser.uid,
        onProgress: p => setBackupProgress(p),
      });

      if (result.errors.length > 0) {
        setRestoreErrors(result.errors.slice(0, 30));
      }

      setFeedback({
        type: result.errorCount === 0 ? 'ok' : 'err',
        text:
          result.errorCount === 0
            ? `Backup JSON restaurado com sucesso! ${result.importedCount} documento(s) gravado(s) em ${result.collectionsProcessed} coleção(ões)${result.skippedExistingCount > 0 ? `, ${result.skippedExistingCount} log(s) imutáveis preservado(s)` : ''}${result.deletedCount > 0 ? `, ${result.deletedCount} registro(s) anterior(es) substituído(s)` : ''}.`
            : `Restauração concluída com ${result.errorCount} aviso(s)/erro(s): ${result.importedCount} gravado(s), ${result.skippedExistingCount} preservado(s). Verifique os detalhes abaixo.`,
      });
      loadStats();
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Falha ao restaurar o backup JSON no Firestore.',
      });
    } finally {
      setBusyAction(null);
      setBackupProgress(null);
    }
  };

  const handleResyncSystem = async () => {
    if (!isBureaucrat) return;
    setBusyAction('resync');
    setFeedback(null);
    try {
      await resyncCoreSystemData({
        performedBy: currentUser.username,
        performedByUid: currentUser.uid,
      });
      setFeedback({
        type: 'ok',
        text: 'Páginas institucionais padrão e extensões verificadas e ressincronizadas no Firestore.',
      });
      loadStats();
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao ressincronizar dados do sistema.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmDeletePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBureaucrat || !pendingDeletePage || !deleteReason.trim()) return;
    setBusyAction('delete');
    setFeedback(null);
    try {
      await deleteWikiPageWithAudit({
        page: pendingDeletePage,
        reason: deleteReason,
        performedBy: currentUser.username,
        performedByUid: currentUser.uid,
      });
      setFeedback({
        type: 'ok',
        text: `Página "${pendingDeletePage.title}" eliminada do Firestore e registrada na auditoria.`,
      });
      setPendingDeletePage(null);
      setDeleteReason('');
      loadStats();
    } catch (err: unknown) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao eliminar página do Firestore.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Feedback banner */}
      {feedback && (
        <div
          className={`p-3 rounded border flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Section 1: Firestore Overview & Quick Ops */}
      <div className="p-4 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Database className="w-4 h-4 text-purple-600" />
              <span>Administração da Base de Dados Firebase Firestore</span>
            </h2>
            <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
              Projeto: {projectMeta.projectId} · Database ID: {projectMeta.databaseId}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadStats}
              disabled={loadingStats}
              className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingStats ? 'animate-spin' : ''}`} />
              <span>Atualizar contagens</span>
            </button>
            <button
              type="button"
              disabled={!isBureaucrat || busyAction !== null}
              onClick={handleResyncSystem}
              className="px-2.5 py-1.5 rounded border border-purple-300 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 disabled:opacity-50 text-purple-800 dark:text-purple-200 font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{busyAction === 'resync' ? 'Sincronizando...' : 'Ressincronizar Padrões'}</span>
            </button>
            <button
              type="button"
              disabled={!isBureaucrat || busyAction !== null}
              onClick={handleExportBackup}
              className="px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{busyAction === 'backup' ? 'Exportando...' : 'Download Backup Completo (JSON)'}</span>
            </button>
          </div>
        </div>

        {/* Collection count cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {stats.map(col => (
            <div
              key={col.id}
              className="p-2.5 rounded bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-gray-800 dark:text-gray-200 truncate" title={col.label}>
                  {col.label}
                </span>
                <span className="font-mono font-bold text-sm text-[#0645ad] dark:text-[#6ba4ff] tabular-nums">
                  {col.count >= 0 ? col.count : '—'}
                </span>
              </div>
              <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 truncate">{col.description}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Full Database Backup Download & Upload (JSON) */}
      <div className="p-4 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-900 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 dark:border-gray-800 pb-2.5">
          <div>
            <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <FileJson className="w-4 h-4 text-emerald-600" />
              <span>Backup Completo do Banco de Dados em JSON (Download &amp; Upload)</span>
            </h2>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
              Exporte todas as 16 coleções e subcoleções (páginas, revisões históricas, discussões, arquivos, permissões, configurações e registros) ou restaure um arquivo JSON salvo anteriormente.
            </p>
          </div>
          {!isBureaucrat && (
            <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-semibold text-[10px]">
              Exclusivo para Burocratas
            </span>
          )}
        </div>

        {/* Live progress bar during export/import */}
        {backupProgress && (
          <div className="p-3 rounded border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#0645ad] dark:text-[#6ba4ff]">
              <span>
                {backupProgress.phase === 'reading' && 'Lendo coleções do Firestore: '}
                {backupProgress.phase === 'clearing' && 'Limpando coleção para substituição: '}
                {backupProgress.phase === 'writing' && 'Gravando documentos no Firestore: '}
                {backupProgress.phase === 'auditing' && 'Registrando ação na auditoria: '}
                <span className="font-mono">{backupProgress.currentCollection}</span>
              </span>
              <span className="font-mono tabular-nums">
                {backupProgress.completed} / {backupProgress.total}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-blue-100 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full bg-[#3366cc] transition-all duration-200"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((backupProgress.completed / Math.max(1, backupProgress.total)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Card A: Download Full JSON Backup */}
          <div className="p-3.5 rounded border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/15 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                <Download className="w-4 h-4 text-emerald-600" />
                <span>1. Download de Todo o Banco de Dados (JSON)</span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed">
                Gera um arquivo <code className="font-mono">.json</code> (esquema{' '}
                <code className="font-mono">WikiWazzimaGiygg-Firestore-Backup-v2</code>) contendo todas as páginas, todas as revisões (<code>revisions</code>), discussões (<code>talks</code>), mudanças recentes, cargos de usuários, extensões, configurações, mídias, solicitações LGPD, casos de governança e logs.
              </p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                disabled={!isBureaucrat || busyAction !== null}
                onClick={handleExportBackup}
                className="w-full sm:w-auto px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>
                  {busyAction === 'backup'
                    ? 'Exportando banco completo...'
                    : 'Baixar Todo o Banco de Dados (JSON)'}
                </span>
              </button>
            </div>
          </div>

          {/* Card B: Upload JSON Backup */}
          <div className="p-3.5 rounded border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/15 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-indigo-600" />
                <span>2. Upload de Backup para Restauração (JSON)</span>
              </div>
              <p className="text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed">
                Carregue um arquivo de backup JSON (<code className="font-mono">v1</code> ou <code className="font-mono">v2</code>) para inspecionar seu conteúdo, escolher as coleções desejadas e restaurar os registros no Firestore em lote.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                disabled={!isBureaucrat || busyAction !== null}
                onChange={handleBackupFileSelected}
                className="hidden"
              />
              <button
                type="button"
                disabled={!isBureaucrat || busyAction !== null}
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto px-4 py-2 rounded bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Selecionar Arquivo JSON para Upload</span>
              </button>

              {parsedBackup && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={clearSelectedBackupFile}
                  className="px-2.5 py-2 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Parsed Backup Preview & Restore Controls */}
        {parsedBackup && (
          <div className="p-4 rounded border border-indigo-300 dark:border-indigo-800 bg-[#f8f9fa] dark:bg-gray-950 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 dark:border-gray-800 pb-3">
              <div className="space-y-1">
                <div className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <FileJson className="w-4 h-4 text-indigo-600" />
                  <span>Arquivo carregado: {uploadedFileName}</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300">
                    {formatByteSize(uploadedFileSize)}
                  </span>
                </div>
                <div className="text-[11px] text-gray-600 dark:text-gray-400 flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>
                    Esquema: <code className="font-mono">{parsedBackup.schema}</code>
                  </span>
                  <span>
                    Versão: <code className="font-mono">{parsedBackup.wikiSiteVersion}</code>
                  </span>
                  <span>
                    Exportado por: <strong>{parsedBackup.exportedBy}</strong>
                  </span>
                  {parsedBackup.exportedAt && (
                    <span>
                      Data: {new Date(parsedBackup.exportedAt).toLocaleString('pt-BR')}
                    </span>
                  )}
                  <span>
                    Total de documentos: <strong className="font-mono">{parsedBackup.totalDocuments}</strong>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSelectedBackupKeys(new Set(parsedBackup.collectionSummaries.map(c => c.key)))}
                  className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
                >
                  Selecionar todas
                </button>
                <span className="text-gray-400">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedBackupKeys(new Set())}
                  className="text-gray-600 dark:text-gray-400 hover:underline cursor-pointer"
                >
                  Desmarcar todas
                </button>
              </div>
            </div>

            {/* Collections checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {parsedBackup.collectionSummaries.map(col => {
                const checked = selectedBackupKeys.has(col.key);
                return (
                  <label
                    key={col.key}
                    className={`p-2.5 rounded border flex items-start gap-2 cursor-pointer transition-colors ${
                      checked
                        ? 'bg-white dark:bg-gray-900 border-indigo-400 dark:border-indigo-700'
                        : 'bg-gray-50 dark:bg-gray-900/40 border-gray-200 dark:border-gray-800 opacity-70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBackupCollectionKey(col.key)}
                      className="mt-0.5 rounded text-indigo-600"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-gray-800 dark:text-gray-200 truncate">
                          {col.label}
                        </span>
                        <span className="font-mono font-bold text-[#0645ad] dark:text-[#6ba4ff] shrink-0">
                          {col.count}
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                        {col.isAppendOnly ? 'Append-only (preserva logs existentes)' : col.description}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Restore Mode */}
            <div className="p-3 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-2.5">
              <div className="font-semibold text-gray-800 dark:text-gray-200">Modo de Restauração:</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <label
                  className={`p-2.5 rounded border flex items-start gap-2 cursor-pointer ${
                    restoreMode === 'merge'
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'border-gray-200 dark:border-gray-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={restoreMode === 'merge'}
                    onChange={() => {
                      setRestoreMode('merge');
                      setConfirmReplaceChecked(false);
                    }}
                    className="mt-0.5 text-emerald-600"
                  />
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-gray-100">
                      Mesclar e Atualizar (Recomendado)
                    </div>
                    <div className="text-[11px] text-gray-600 dark:text-gray-400">
                      Grava e atualiza os documentos do backup mantendo outros registros já existentes no Firestore.
                    </div>
                  </div>
                </label>

                <label
                  className={`p-2.5 rounded border flex items-start gap-2 cursor-pointer ${
                    restoreMode === 'replace'
                      ? 'border-red-500 bg-red-50/50 dark:bg-red-950/20'
                      : 'border-gray-200 dark:border-gray-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={restoreMode === 'replace'}
                    onChange={() => setRestoreMode('replace')}
                    className="mt-0.5 text-red-600"
                  />
                  <div>
                    <div className="font-semibold text-red-800 dark:text-red-300">
                      Substituir Coleções Selecionadas
                    </div>
                    <div className="text-[11px] text-gray-600 dark:text-gray-400">
                      Apaga os documentos atuais das coleções selecionadas (exceto logs imutáveis e LGPD) antes de restaurar exatamente este backup.
                    </div>
                  </div>
                </label>
              </div>

              {restoreMode === 'replace' && (
                <label className="flex items-center gap-2 p-2.5 rounded bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-900 dark:text-red-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmReplaceChecked}
                    onChange={e => setConfirmReplaceChecked(e.target.checked)}
                    className="rounded text-red-600"
                  />
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span className="font-medium">
                    Confirmo que desejo substituir os dados atuais das coleções selecionadas pelo conteúdo deste arquivo JSON.
                  </span>
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="text-[11px] text-gray-600 dark:text-gray-400">
                Selecionado para envio: <strong className="font-mono">{selectedDocsCount}</strong> documento(s) em{' '}
                <strong className="font-mono">{selectedBackupKeys.size}</strong> coleção(ões).
              </div>
              <button
                type="button"
                disabled={
                  !isBureaucrat ||
                  busyAction !== null ||
                  selectedBackupKeys.size === 0 ||
                  (restoreMode === 'replace' && !confirmReplaceChecked)
                }
                onClick={handleImportBackup}
                className={`px-4 py-2 rounded font-semibold text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 ${
                  restoreMode === 'replace'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>
                  {busyAction === 'restore'
                    ? 'Restaurando no Firestore...'
                    : restoreMode === 'replace'
                    ? 'Substituir e Restaurar Backup JSON'
                    : 'Importar e Mesclar Backup JSON'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Partial warnings / error log */}
        {restoreErrors.length > 0 && (
          <div className="p-3 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 space-y-1">
            <div className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Avisos / Ocorrências da operação ({restoreErrors.length}):</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-[11px] max-h-40 overflow-y-auto font-mono">
              {restoreErrors.map((errMsg, i) => (
                <li key={i}>{errMsg}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Section 3: Real-Time SiteNotice & Maintenance Mode */}
      <form
        onSubmit={handleSaveGlobalControls}
        className="p-4 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-900 space-y-4"
      >
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 dark:border-gray-800 pb-2">
          <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-blue-600" />
            <span>Controles Globais em Tempo Real (wiki_settings/global)</span>
          </h2>
          {maintenanceMode && (
            <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-semibold text-[10px]">
              Modo Manutenção Ativo
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Aviso Global do Site (SiteNotice — deixe vazio para ocultar):
            </label>
            <input
              type="text"
              maxLength={400}
              disabled={!isBureaucrat}
              value={siteNotice}
              onChange={e => setSiteNotice(e.target.value)}
              placeholder="Ex: Bem-vindo(a) à nova versão WC1.16.C7.1 do WikiWazzimaGiygg!"
              className="w-full px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">Nível do Aviso:</label>
            <select
              disabled={!isBureaucrat}
              value={siteNoticeLevel}
              onChange={e => setSiteNoticeLevel(e.target.value as 'info' | 'warning' | 'alert')}
              className="w-full px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 disabled:opacity-60"
            >
              <option value="info">Informativo (Azul)</option>
              <option value="warning">Atenção (Âmbar)</option>
              <option value="alert">Alerta Crítico (Vermelho)</option>
            </select>
          </div>
        </div>

        <div className="p-3 rounded bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 space-y-2.5">
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-gray-900 dark:text-gray-100">
            <input
              type="checkbox"
              disabled={!isBureaucrat}
              checked={maintenanceMode}
              onChange={e => setMaintenanceMode(e.target.checked)}
              className="rounded text-amber-600"
            />
            <Wrench className="w-3.5 h-3.5 text-amber-600" />
            <span>Ativar Modo de Manutenção (Somente Leitura para não-Burocratas)</span>
          </label>
          <div>
            <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
              Mensagem exibida durante a manutenção:
            </label>
            <input
              type="text"
              maxLength={400}
              disabled={!isBureaucrat}
              value={maintenanceMessage}
              onChange={e => setMaintenanceMessage(e.target.value)}
              className="w-full px-3 py-1.5 rounded border border-amber-300 dark:border-amber-800 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 disabled:opacity-60"
            />
          </div>
        </div>

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={!isBureaucrat || busyAction !== null}
            className="px-4 py-1.5 rounded bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{busyAction === 'controls' ? 'Salvando no Firestore...' : 'Aplicar Controles Globais'}</span>
          </button>
        </div>
      </form>

      {/* Section 4: Firestore Page Manager (wiki_pages) */}
      <div className="p-4 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100">
            Gerenciador de Páginas no Firestore ({pages.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={pageSearch}
              onChange={e => setPageSearch(e.target.value)}
              placeholder="Filtrar por título, slug ou autor..."
              className="w-full pl-8 pr-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs"
            />
          </div>
        </div>

        {pendingDeletePage && (
          <form
            onSubmit={handleConfirmDeletePage}
            className="p-3 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 space-y-2"
          >
            <div className="font-bold text-red-900 dark:text-red-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <span>Confirmar eliminação permanente de &quot;{pendingDeletePage.title}&quot;</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                required
                value={deleteReason}
                onChange={e => setDeleteReason(e.target.value)}
                placeholder="Informe o motivo obrigatório para o registro de auditoria..."
                className="flex-1 min-w-[220px] px-2.5 py-1.5 rounded border border-red-300 dark:border-red-700 bg-white dark:bg-gray-950 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  setPendingDeletePage(null);
                  setDeleteReason('');
                }}
                className="px-3 py-1.5 rounded bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busyAction === 'delete'}
                className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer"
              >
                {busyAction === 'delete' ? 'Eliminando...' : 'Eliminar definitivamente'}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded bg-white dark:bg-gray-950 max-h-80 overflow-y-auto">
          <table className="wikitable w-full text-left">
            <thead>
              <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                <th className="p-2 font-semibold">Página</th>
                <th className="p-2 font-semibold">Namespace</th>
                <th className="p-2 font-semibold">Último autor</th>
                <th className="p-2 font-semibold">Rev.</th>
                <th className="p-2 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredPages.map(p => (
                <tr key={p.slug} className="hover:bg-gray-50 dark:hover:bg-gray-900/60">
                  <td className="p-2 font-medium">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigateToPage(p.slug)}
                        className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline text-left cursor-pointer"
                      >
                        {p.title}
                      </button>
                      {(p.isLocked || p.protectionLevel === 'locked') && (
                        <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                      )}
                    </div>
                  </td>
                  <td className="p-2 font-mono text-[10px] text-gray-500">{p.namespace}</td>
                  <td className="p-2 text-gray-600 dark:text-gray-400">{p.author}</td>
                  <td className="p-2 font-mono text-[11px]">{p.revisionCount}</td>
                  <td className="p-2 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigateToPage(p.slug)}
                        className="p-1 text-gray-500 hover:text-[#0645ad] cursor-pointer"
                        title="Abrir página"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={!isBureaucrat || p.slug === 'Página_principal'}
                        onClick={() => {
                          setPendingDeletePage(p);
                          setDeleteReason('');
                        }}
                        title={
                          p.slug === 'Página_principal'
                            ? 'A Página Principal não pode ser eliminada'
                            : 'Eliminar página do Firestore'
                        }
                        className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 5: Centralized Admin Audit Logs */}
      <div className="p-4 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-900 space-y-3">
        <h2 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <History className="w-4 h-4 text-purple-600" />
          <span>Registro Central de Auditoria do Banco de Dados ({auditLogs.length})</span>
        </h2>

        {!isBureaucrat ? (
          <p className="text-gray-500 dark:text-gray-400">
            A visualização dos registros de auditoria administrativa é restrita a Burocratas autenticados.
          </p>
        ) : auditLogs.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400">
            Nenhuma ação registrada em <code>admin_audit_logs</code> até o momento.
          </p>
        ) : (
          <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded">
            <table className="wikitable w-full text-left">
              <thead>
                <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <th className="p-2 font-semibold">Data/Hora</th>
                  <th className="p-2 font-semibold">Ação</th>
                  <th className="p-2 font-semibold">Alvo</th>
                  <th className="p-2 font-semibold">Executado por</th>
                  <th className="p-2 font-semibold">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {auditLogs.map((log, idx) => {
                  const badge = ACTION_LABELS[log.action] || ACTION_LABELS.settings_update;
                  return (
                    <tr key={log.id || idx}>
                      <td className="p-2 font-mono text-[10px] whitespace-nowrap text-gray-500">
                        {new Date(log.timestamp).toLocaleString('pt-BR')}
                      </td>
                      <td className="p-2 whitespace-nowrap">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="p-2 font-mono text-[11px] text-gray-800 dark:text-gray-200">{log.target}</td>
                      <td className="p-2 font-medium text-gray-800 dark:text-gray-200">{log.performedBy}</td>
                      <td className="p-2 text-gray-600 dark:text-gray-400">{log.details}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
