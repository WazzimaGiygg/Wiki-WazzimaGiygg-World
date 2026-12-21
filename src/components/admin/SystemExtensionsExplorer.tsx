import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  CheckCircle2,
  ChevronRight,
  Cpu,
  ExternalLink,
  FileCode2,
  Folder,
  FolderOpen,
  HardDrive,
  LayoutGrid,
  List,
  Lock,
  Play,
  RefreshCw,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import { ExtensionCategory, WikiExtensionDoc } from '../../extensions/types';
import { WikiUser } from '../../types/wiki';
import {
  BotAgentName,
  BotPatrolBatchSummary,
  runExecutableBotApp,
} from '../../services/botVerificationService';
import { useWiki } from '../../context/WikiContext';

export type OsFolderId =
  | 'sistema'
  | 'sistema/extensoes'
  | 'sistema/extensoes/extensoes'
  | 'sistema/extensoes/extensoes/parser'
  | 'sistema/extensoes/extensoes/media'
  | 'sistema/extensoes/extensoes/admin'
  | 'sistema/extensoes/extensoes/skin'
  | 'sistema/extensoes/extensoes/api'
  | 'sistema/extensoes/executaveis';

interface FolderMeta {
  id: OsFolderId;
  name: string;
  parentId: OsFolderId | null;
  description: string;
}

const FOLDER_TREE: Record<OsFolderId, FolderMeta> = {
  sistema: {
    id: 'sistema',
    name: 'Sistema',
    parentId: null,
    description: 'Diretório principal do sistema WikiWazzimaGiygg',
  },
  'sistema/extensoes': {
    id: 'sistema/extensoes',
    name: 'Extensões',
    parentId: 'sistema',
    description: 'Pasta raiz de extensões e aplicativos executáveis',
  },
  'sistema/extensoes/extensoes': {
    id: 'sistema/extensoes/extensoes',
    name: 'Extensões',
    parentId: 'sistema/extensoes',
    description: 'Pasta das extensões e módulos instalados no Wiki',
  },
  'sistema/extensoes/extensoes/parser': {
    id: 'sistema/extensoes/extensoes/parser',
    name: 'Analisador (Parser)',
    parentId: 'sistema/extensoes/extensoes',
    description: 'Módulos de análise de Wikitexto e predefinições',
  },
  'sistema/extensoes/extensoes/media': {
    id: 'sistema/extensoes/extensoes/media',
    name: 'Edição & Mídia',
    parentId: 'sistema/extensoes/extensoes',
    description: 'Editores, importadores e uploads de mídia',
  },
  'sistema/extensoes/extensoes/admin': {
    id: 'sistema/extensoes/extensoes/admin',
    name: 'Administração',
    parentId: 'sistema/extensoes/extensoes',
    description: 'Governança, segurança, CheckUser e proteção',
  },
  'sistema/extensoes/extensoes/skin': {
    id: 'sistema/extensoes/extensoes/skin',
    name: 'Aparência & Skins',
    parentId: 'sistema/extensoes/extensoes',
    description: 'Temas visuais, PWA e impressão',
  },
  'sistema/extensoes/extensoes/api': {
    id: 'sistema/extensoes/extensoes/api',
    name: 'API & Serviços',
    parentId: 'sistema/extensoes/extensoes',
    description: 'APIs de dados, busca, GitHub e SEO',
  },
  'sistema/extensoes/executaveis': {
    id: 'sistema/extensoes/executaveis',
    name: 'Aplicativos Executáveis (Bots)',
    parentId: 'sistema/extensoes',
    description: 'Verificadores de bots classificados como aplicativos executáveis',
  },
};

const CATEGORY_FOLDER_MAP: Record<ExtensionCategory, OsFolderId> = {
  parser: 'sistema/extensoes/extensoes/parser',
  media: 'sistema/extensoes/extensoes/media',
  admin: 'sistema/extensoes/extensoes/admin',
  skin: 'sistema/extensoes/extensoes/skin',
  api: 'sistema/extensoes/extensoes/api',
};

interface SystemExtensionsExplorerProps {
  extensions: WikiExtensionDoc[];
  selectedExtension: WikiExtensionDoc | null;
  onSelectExtension: (ext: WikiExtensionDoc) => void;
  onToggleActive: (ext: WikiExtensionDoc, e: React.MouseEvent) => void;
  onDeleteExtension: (ext: WikiExtensionDoc, e: React.MouseEvent) => void;
  confirmDeleteExtId: string | null;
  setConfirmDeleteExtId: (id: string | null) => void;
  togglingId: string | null;
  isBureaucrat: boolean;
  isAdmin: boolean;
  currentUser: WikiUser;
  searchFilter: string;
  setSearchFilter: (value: string) => void;
}

export const SystemExtensionsExplorer: React.FC<SystemExtensionsExplorerProps> = ({
  extensions,
  selectedExtension,
  onSelectExtension,
  onToggleActive,
  onDeleteExtension,
  confirmDeleteExtId,
  setConfirmDeleteExtId,
  togglingId,
  isBureaucrat,
  isAdmin,
  currentUser,
  searchFilter,
  setSearchFilter,
}) => {
  const { navigateToPage } = useWiki();
  const isStaff = isBureaucrat || isAdmin;

  const [currentFolder, setCurrentFolder] = useState<OsFolderId>('sistema/extensoes');
  const [history, setHistory] = useState<OsFolderId[]>(['sistema/extensoes']);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'grid' | 'details'>('details');
  const [selectedSubfolderId, setSelectedSubfolderId] = useState<OsFolderId | null>(null);

  // Executable Bot Runner State
  const [runningAppId, setRunningAppId] = useState<string | null>(null);
  const [runProgress, setRunProgress] = useState<{
    done: number;
    total: number;
    currentTitle: string;
  } | null>(null);
  const [runResult, setRunResult] = useState<{
    appName: string;
    scope: 'recent' | 'all';
    summary: BotPatrolBatchSummary;
  } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const navigateToFolder = (nextFolder: OsFolderId) => {
    if (nextFolder === currentFolder) return;
    const nextHistory = history.slice(0, historyIdx + 1);
    nextHistory.push(nextFolder);
    setHistory(nextHistory);
    setHistoryIdx(nextHistory.length - 1);
    setCurrentFolder(nextFolder);
    setSelectedSubfolderId(null);
  };

  const canGoBack = historyIdx > 0;
  const canGoForward = historyIdx < history.length - 1;
  const parentFolder = FOLDER_TREE[currentFolder].parentId;

  const handleBack = () => {
    if (!canGoBack) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    setCurrentFolder(history[nextIdx]);
    setSelectedSubfolderId(null);
  };

  const handleForward = () => {
    if (!canGoForward) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    setCurrentFolder(history[nextIdx]);
    setSelectedSubfolderId(null);
  };

  const handleUp = () => {
    if (parentFolder) {
      navigateToFolder(parentFolder);
    }
  };

  const breadcrumbs = useMemo(() => {
    const chain: FolderMeta[] = [];
    let cursor: OsFolderId | null = currentFolder;
    while (cursor) {
      chain.unshift(FOLDER_TREE[cursor]);
      cursor = FOLDER_TREE[cursor].parentId;
    }
    return chain;
  }, [currentFolder]);

  const executableApps = useMemo(
    () => extensions.filter(e => Boolean(e.config?.isExecutableApp)),
    [extensions]
  );

  const standardExtensions = useMemo(
    () => extensions.filter(e => !e.config?.isExecutableApp),
    [extensions]
  );

  const childFolders = useMemo(() => {
    return (Object.values(FOLDER_TREE) as FolderMeta[]).filter(
      f => f.parentId === currentFolder
    );
  }, [currentFolder]);

  const filesInCurrentFolder = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    let list: WikiExtensionDoc[] = [];

    if (currentFolder === 'sistema/extensoes/executaveis') {
      list = executableApps;
    } else if (currentFolder === 'sistema/extensoes/extensoes') {
      list = standardExtensions;
    } else if (currentFolder.startsWith('sistema/extensoes/extensoes/')) {
      const cat = currentFolder.split('/').pop() as ExtensionCategory;
      list = standardExtensions.filter(e => e.category === cat);
    } else if (q) {
      // When searching from Sistema or Sistema/Extensões, show matching modules & apps directly
      list = extensions;
    }

    if (!q) return list;
    return list.filter(ext => {
      const exeName = String(ext.config?.executableFileName || '').toLowerCase();
      return (
        ext.name.toLowerCase().includes(q) ||
        ext.description.toLowerCase().includes(q) ||
        exeName.includes(q) ||
        ext.hooks.some(h => h.toLowerCase().includes(q))
      );
    });
  }, [currentFolder, executableApps, standardExtensions, extensions, searchFilter]);

  const getFolderItemCount = (folderId: OsFolderId): number => {
    if (folderId === 'sistema') return 1;
    if (folderId === 'sistema/extensoes') return 2;
    if (folderId === 'sistema/extensoes/extensoes') return standardExtensions.length;
    if (folderId === 'sistema/extensoes/executaveis') return executableApps.length;
    const cat = folderId.split('/').pop() as ExtensionCategory;
    return standardExtensions.filter(e => e.category === cat).length;
  };

  const handleLaunchExecutableBot = async (ext: WikiExtensionDoc) => {
    if (!ext.config?.isExecutableApp) return;
    setRunError(null);
    if (!isStaff) {
      setRunError(
        'Execução bloqueada: apenas administradores ou burocratas podem executar verificadores de bots.'
      );
      return;
    }
    if (!ext.isActive) {
      setRunError(
        `O aplicativo "${ext.config.executableFileName || ext.name}" está desativado no sistema. Ative-o antes de executar.`
      );
      return;
    }
    if (runningAppId) return;

    const scope: 'recent' | 'all' =
      ext.config.executableScope === 'recent' ? 'recent' : 'all';
    const botFilter = ext.config.botAgent as BotAgentName | undefined;
    const appLabel = String(ext.config.executableFileName || ext.name);

    setRunningAppId(ext.id);
    setRunResult(null);
    setRunProgress({ done: 0, total: 1, currentTitle: 'Inicializando...' });

    try {
      const summary = await runExecutableBotApp({
        actingUser: currentUser,
        scope,
        botFilter,
        onProgress: (done, total, currentTitle) => {
          setRunProgress({ done, total, currentTitle });
        },
      });
      setRunResult({
        appName: appLabel,
        scope,
        summary,
      });
    } catch (err: unknown) {
      setRunError(
        err instanceof Error ? err.message : 'Falha ao executar aplicativo verificador.'
      );
    } finally {
      setRunningAppId(null);
      setRunProgress(null);
    }
  };

  const getDisplayFileName = (ext: WikiExtensionDoc) => {
    if (ext.config?.isExecutableApp) {
      return String(ext.config.executableFileName || `${ext.id}.exe`);
    }
    return `${ext.id}.ext`;
  };

  const getFileTypeLabel = (ext: WikiExtensionDoc) => {
    if (ext.config?.isExecutableApp) {
      return ext.config.executableScope === 'recent'
        ? 'Aplicativo Executável · Recentes'
        : 'Aplicativo Executável · Todos';
    }
    return `Extensão (${ext.category})`;
  };

  const getFileSizeLabel = (ext: WikiExtensionDoc) => {
    if (typeof ext.config?.executableSizeKb === 'number') {
      return `${ext.config.executableSizeKb} KB`;
    }
    const approxKb = Math.max(24, ext.description.length + ext.hooks.length * 18);
    return `${approxKb} KB`;
  };

  return (
    <div className="border border-[#a2a9b1] dark:border-slate-800 rounded bg-white dark:bg-slate-950 overflow-hidden text-xs">
      {/* OS Explorer Window Title Bar */}
      <div className="px-3 py-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Explorador de Arquivos do Sistema
          </span>
          <span className="text-slate-400" aria-hidden="true">·</span>
          <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            {extensions.length} itens registrados
          </span>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 dark:bg-slate-800 rounded">
          <button
            type="button"
            onClick={() => setViewMode('details')}
            className={`px-2.5 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              viewMode === 'details'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Lista</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-2.5 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Ícones</span>
          </button>
        </div>
      </div>

      {/* OS Navigation & Breadcrumb Address Toolbar */}
      <div className="px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleBack}
            disabled={!canGoBack}
            title="Voltar"
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleForward}
            disabled={!canGoForward}
            title="Avançar"
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleUp}
            disabled={!parentFolder}
            title="Pasta acima"
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Address Breadcrumb */}
        <nav
          aria-label="Caminho de diretórios"
          className="flex-1 min-w-[220px] px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center flex-wrap gap-1 text-[11px]"
        >
          <HardDrive className="w-3.5 h-3.5 text-slate-400 mr-1 shrink-0" />
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={crumb.id}>
              {idx > 0 && <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />}
              <button
                type="button"
                onClick={() => navigateToFolder(crumb.id)}
                className={`px-1.5 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer ${
                  idx === breadcrumbs.length - 1
                    ? 'font-semibold text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {crumb.name}
              </button>
            </React.Fragment>
          ))}
        </nav>

        {/* Search inside Explorer */}
        <div className="relative min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
          <input
            type="text"
            value={searchFilter}
            onChange={e => setSearchFilter(e.target.value)}
            placeholder="Pesquisar em Sistema..."
            className="w-full pl-8 pr-3 py-1 text-[11px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded focus:outline-hidden focus:border-blue-600 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Execution Status / Output Banner */}
      {(runProgress || runResult || runError) && (
        <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 space-y-2">
          {runProgress && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-200">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                  <span>Executando verificador: {runProgress.currentTitle}</span>
                </span>
                <span className="font-mono tabular-nums">
                  {runProgress.done}/{runProgress.total}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all"
                  style={{
                    width: `${
                      runProgress.total > 0
                        ? Math.round((runProgress.done / runProgress.total) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {runError && (
            <div className="text-[11px] text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
              <span>{runError}</span>
              <button
                type="button"
                onClick={() => setRunError(null)}
                className="underline cursor-pointer shrink-0"
              >
                Fechar
              </button>
            </div>
          )}

          {runResult && (
            <div className="text-[11px] text-emerald-800 dark:text-emerald-300 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{runResult.appName}</span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Escopo: {runResult.scope === 'recent' ? 'Artigos recentes' : 'Todos os artigos'}
                </span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {runResult.summary.scannedCount} verificados · {runResult.summary.flaggedNowCount} marcados · {runResult.summary.cleanCount} aprovados
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRunResult(null)}
                className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
              >
                Limpar log
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Split OS Explorer: Left Directory Tree + Right Directory Contents */}
      <div className="grid grid-cols-1 md:grid-cols-12 min-h-[420px]">
        {/* Left Directory Tree Sidebar */}
        <aside className="md:col-span-4 lg:col-span-3 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-2.5 space-y-1">
          <div className="px-2 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Árvore de Diretórios
          </div>

          {/* Root: Sistema */}
          <button
            type="button"
            onClick={() => navigateToFolder('sistema')}
            className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left cursor-pointer transition-colors ${
              currentFolder === 'sistema'
                ? 'bg-blue-600 text-white font-medium'
                : 'text-slate-800 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {currentFolder === 'sistema' ? (
                <FolderOpen className="w-4 h-4 shrink-0" />
              ) : (
                <Folder className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <span className="truncate">Sistema</span>
            </span>
          </button>

          {/* Level 1: Sistema / Administração (shortcut) & Sistema / Extensões */}
          <div className="pl-3 space-y-1">
            <button
              type="button"
              onClick={() => navigateToPage('Especial:Administração')}
              title="Abrir Sistema > Administração (Explorador de Pedidos)"
              className="w-full flex items-center justify-between px-2 py-1.5 rounded text-left cursor-pointer transition-colors text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Folder className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                <span className="truncate">Administração</span>
              </span>
              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => navigateToFolder('sistema/extensoes')}
              className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left cursor-pointer transition-colors ${
                currentFolder === 'sistema/extensoes'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-slate-800 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                {currentFolder === 'sistema/extensoes' ? (
                  <FolderOpen className="w-4 h-4 shrink-0" />
                ) : (
                  <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span className="truncate">Extensões</span>
              </span>
            </button>

            {/* Level 2 inside Extensões */}
            <div className="pl-3 space-y-1">
              {/* Subfolder: Extensões (pasta das extensões dentro de Extensões) */}
              <button
                type="button"
                onClick={() => navigateToFolder('sistema/extensoes/extensoes')}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left cursor-pointer transition-colors ${
                  currentFolder === 'sistema/extensoes/extensoes'
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {currentFolder === 'sistema/extensoes/extensoes' ? (
                    <FolderOpen className="w-4 h-4 shrink-0" />
                  ) : (
                    <Folder className="w-4 h-4 text-blue-500 shrink-0" />
                  )}
                  <span className="truncate">Extensões</span>
                </span>
                <span className="text-[10px] font-mono tabular-nums opacity-75">
                  {standardExtensions.length}
                </span>
              </button>

              {/* Category folders inside Extensões/Extensões */}
              <div className="pl-3 space-y-0.5">
                {(Object.entries(CATEGORY_FOLDER_MAP) as [ExtensionCategory, OsFolderId][]).map(
                  ([, folderId]) => {
                    const meta = FOLDER_TREE[folderId];
                    const active = currentFolder === folderId;
                    return (
                      <button
                        key={folderId}
                        type="button"
                        onClick={() => navigateToFolder(folderId)}
                        className={`w-full flex items-center justify-between px-2 py-1 rounded text-[11px] text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-blue-600 text-white font-medium'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Folder
                            className={`w-3.5 h-3.5 shrink-0 ${
                              active ? 'text-white' : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{meta.name}</span>
                        </span>
                        <span className="text-[10px] font-mono tabular-nums opacity-75">
                          {getFolderItemCount(folderId)}
                        </span>
                      </button>
                    );
                  }
                )}
              </div>

              {/* Subfolder: Aplicativos Executáveis (Bots) */}
              <button
                type="button"
                onClick={() => navigateToFolder('sistema/extensoes/executaveis')}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left cursor-pointer transition-colors ${
                  currentFolder === 'sistema/extensoes/executaveis'
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {currentFolder === 'sistema/extensoes/executaveis' ? (
                    <FolderOpen className="w-4 h-4 shrink-0" />
                  ) : (
                    <Folder className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span className="truncate">Aplicativos Executáveis</span>
                </span>
                <span className="text-[10px] font-mono tabular-nums opacity-75">
                  {executableApps.length}
                </span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right Content Pane: Subfolders & Files */}
        <div className="md:col-span-8 lg:col-span-9 flex flex-col">
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <span>{FOLDER_TREE[currentFolder].description}</span>
            <span className="font-mono tabular-nums">
              {childFolders.length} pasta(s) · {filesInCurrentFolder.length} item(ns)
            </span>
          </div>

          <div className="flex-1 p-3 overflow-auto">
            {childFolders.length === 0 && filesInCurrentFolder.length === 0 ? (
              <div className="py-12 text-center text-slate-500 dark:text-slate-400">
                Esta pasta está vazia ou nenhum item corresponde à pesquisa.
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {childFolders.map(folder => {
                  const isFolderSelected = selectedSubfolderId === folder.id;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setSelectedSubfolderId(folder.id)}
                      onDoubleClick={() => navigateToFolder(folder.id)}
                      className={`p-3 rounded border text-left transition-colors cursor-pointer flex flex-col items-start gap-2 ${
                        isFolderSelected
                          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500'
                          : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                      }`}
                      title="Clique duas vezes para abrir a pasta"
                    >
                      <div className="flex items-center justify-between w-full">
                        <Folder
                          className={`w-7 h-7 ${
                            folder.id.endsWith('executaveis')
                              ? 'text-rose-500'
                              : 'text-amber-500'
                          }`}
                        />
                        <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {getFolderItemCount(folder.id)} itens
                        </span>
                      </div>
                      <div className="w-full">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {folder.name}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          Pasta de arquivos
                        </div>
                      </div>
                    </button>
                  );
                })}

                {filesInCurrentFolder.map(ext => {
                  const isSelected = selectedExtension?.id === ext.id;
                  const isExe = Boolean(ext.config?.isExecutableApp);
                  const isRunning = runningAppId === ext.id;
                  return (
                    <div
                      key={ext.id}
                      onClick={() => {
                        setSelectedSubfolderId(null);
                        onSelectExtension(ext);
                      }}
                      onDoubleClick={() => {
                        if (isExe) {
                          handleLaunchExecutableBot(ext);
                        }
                      }}
                      className={`p-3 rounded border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                        isSelected
                          ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-500'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                      }`}
                      title={
                        isExe
                          ? 'Clique duas vezes para executar este aplicativo verificador'
                          : 'Clique para inspecionar esta extensão'
                      }
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          {isExe ? (
                            <Terminal className="w-7 h-7 text-rose-600 dark:text-rose-400" />
                          ) : (
                            <FileCode2 className="w-7 h-7 text-blue-600 dark:text-blue-400" />
                          )}
                          <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {getFileSizeLabel(ext)}
                          </span>
                        </div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {getDisplayFileName(ext)}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {ext.name} · {ext.isActive ? 'Ativo' : 'Desativado'}
                        </div>
                        {ext.gitTag && (
                          <div className="font-mono text-[10px] text-[#0f766e] dark:text-emerald-400 font-semibold truncate">
                            ID: {ext.gitTag}
                          </div>
                        )}
                      </div>

                      {isExe && (
                        <button
                          type="button"
                          disabled={!isStaff || !ext.isActive || Boolean(runningAppId)}
                          onClick={e => {
                            e.stopPropagation();
                            onSelectExtension(ext);
                            handleLaunchExecutableBot(ext);
                          }}
                          className="w-full px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {isRunning ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Play className="w-3 h-3" />
                          )}
                          <span>{isRunning ? 'Executando...' : 'Executar'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                      <th className="py-2 px-3 font-semibold">Nome</th>
                      <th className="py-2 px-3 font-semibold">Tipo</th>
                      <th className="py-2 px-3 font-semibold text-right">Tamanho</th>
                      <th className="py-2 px-3 font-semibold">Estado</th>
                      <th className="py-2 px-3 font-semibold text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {childFolders.map(folder => {
                      const isFolderSelected = selectedSubfolderId === folder.id;
                      return (
                        <tr
                          key={folder.id}
                          onClick={() => setSelectedSubfolderId(folder.id)}
                          onDoubleClick={() => navigateToFolder(folder.id)}
                          className={`cursor-pointer transition-colors ${
                            isFolderSelected
                              ? 'bg-blue-50 dark:bg-blue-950/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                          }`}
                        >
                          <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                            <div className="flex items-center gap-2">
                              <Folder
                                className={`w-4 h-4 shrink-0 ${
                                  folder.id.endsWith('executaveis')
                                    ? 'text-rose-500'
                                    : 'text-amber-500'
                                }`}
                              />
                              <span>{folder.name}</span>
                            </div>
                          </td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                            Pasta de arquivos
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                            {getFolderItemCount(folder.id)} itens
                          </td>
                          <td className="py-2 px-3 text-slate-500">—</td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                navigateToFolder(folder.id);
                              }}
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Abrir pasta
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {filesInCurrentFolder.map(ext => {
                      const isSelected = selectedExtension?.id === ext.id;
                      const isExe = Boolean(ext.config?.isExecutableApp);
                      const isRunning = runningAppId === ext.id;
                      const isToggling = togglingId === ext.id;

                      return (
                        <tr
                          key={ext.id}
                          onClick={() => {
                            setSelectedSubfolderId(null);
                            onSelectExtension(ext);
                          }}
                          onDoubleClick={() => {
                            if (isExe) {
                              handleLaunchExecutableBot(ext);
                            }
                          }}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-blue-50/80 dark:bg-blue-950/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                          }`}
                        >
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2">
                              {isExe ? (
                                <Bot className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                              ) : (
                                <Cpu className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                              )}
                              <div className="min-w-0">
                                <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {getDisplayFileName(ext)}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5">
                                  <span className="truncate">{ext.name} · v{ext.version}</span>
                                  {ext.gitTag && (
                                    <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/60 text-[#0f766e] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 shrink-0">
                                      {ext.gitTag}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-2 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {getFileTypeLabel(ext)}
                          </td>

                          <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {getFileSizeLabel(ext)}
                          </td>

                          <td className="py-2 px-3 whitespace-nowrap">
                            <span
                              className={`text-[11px] font-medium ${
                                ext.isActive
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {ext.isActive ? 'Ativo' : 'Desativado'}
                            </span>
                          </td>

                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {isExe && (
                                <button
                                  type="button"
                                  disabled={!isStaff || !ext.isActive || Boolean(runningAppId)}
                                  onClick={e => {
                                    e.stopPropagation();
                                    onSelectExtension(ext);
                                    handleLaunchExecutableBot(ext);
                                  }}
                                  className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  {isRunning ? (
                                    <RefreshCw className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Play className="w-3 h-3" />
                                  )}
                                  <span>{isRunning ? 'Executando' : 'Executar'}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={!isBureaucrat || isToggling}
                                onClick={e => onToggleActive(ext, e)}
                                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {!isBureaucrat && <Lock className="w-3 h-3 text-slate-400" />}
                                <span>{ext.isActive ? 'Desativar' : 'Ativar'}</span>
                              </button>

                              {isBureaucrat && ext.installedVia === 'bureaucrat' && (
                                confirmDeleteExtId === ext.id ? (
                                  <button
                                    type="button"
                                    onClick={e => onDeleteExtension(ext, e)}
                                    className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-medium cursor-pointer"
                                  >
                                    Confirmar
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setConfirmDeleteExtId(ext.id);
                                    }}
                                    className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 rounded cursor-pointer"
                                    title="Excluir extensão"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )
                              )}

                              <a
                                href={ext.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={e => e.stopPropagation()}
                                className="p-1 text-slate-400 hover:text-blue-600"
                                title="Documentação"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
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
        </div>
      </div>
    </div>
  );
};
