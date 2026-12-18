import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Clock,
  FileText,
  Folder,
  FolderOpen,
  GitCompare,
  HardDrive,
  LayoutGrid,
  List,
  Search,
  UserCheck,
  UserX,
} from 'lucide-react';
import { CheckUserCategory, CheckUserCase, CheckUserStatus } from '../../types/wiki';

type AdminFolderId =
  | 'admin'
  | 'admin/fantoches'
  | 'admin/fantoches/status/investigando'
  | 'admin/fantoches/status/confirmado_fantoche'
  | 'admin/fantoches/status/inocente'
  | 'admin/fantoches/status/inconclusivo'
  | 'admin/fantoches/status/encerrado'
  | 'admin/fantoches/casos'
  | `admin/fantoches/caso/${string}`;

export interface EvaluatedUserFileItem {
  fileId: string;
  fileName: string;
  username: string;
  accountRole: 'fantoche' | 'principal';
  caseItem: CheckUserCase;
  rightsStatus: 'bloqueado' | 'burocrata' | 'administrador' | 'ativo' | null;
}

interface CheckUserFileExplorerProps {
  cases: CheckUserCase[];
  filteredCases: CheckUserCase[];
  loading: boolean;
  filterStatus: string;
  setFilterStatus: (val: string) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  checkCategoryLabels: Record<CheckUserCategory, string>;
  getAccountRightsStatus: (
    username: string
  ) => 'bloqueado' | 'burocrata' | 'administrador' | 'ativo' | null;
  getStatusBadge: (status: CheckUserStatus) => React.ReactNode;
  getStatusLabel: (status: CheckUserStatus) => string;
  navigateToPage: (slug: string) => void;
  openInForensicAnalyzer: (master: string, puppets: string[]) => void;
  isStaff: boolean;
  isBureaucrat: boolean;
  editingVerdictCaseId: string | null;
  setEditingVerdictCaseId: (id: string | null) => void;
  selectedVerdict: CheckUserStatus;
  setSelectedVerdict: (status: CheckUserStatus) => void;
  verdictNotes: string;
  setVerdictNotes: (notes: string) => void;
  savingVerdict: boolean;
  handleUpdateVerdict: (caseItem: CheckUserCase) => void;
  confirmBlockKey: string | null;
  setConfirmBlockKey: (key: string | null) => void;
  handleQuickBlockAccount: (
    accountUsername: string,
    roleLabel: 'fantoche' | 'principal'
  ) => void;
}

const STATUS_FOLDERS: Array<{
  status: CheckUserStatus;
  folderId: AdminFolderId;
  label: string;
}> = [
  {
    status: 'investigando',
    folderId: 'admin/fantoches/status/investigando',
    label: 'Em Investigação',
  },
  {
    status: 'confirmado_fantoche',
    folderId: 'admin/fantoches/status/confirmado_fantoche',
    label: 'Fantoche Confirmado',
  },
  {
    status: 'inocente',
    folderId: 'admin/fantoches/status/inocente',
    label: 'Inocente',
  },
  {
    status: 'inconclusivo',
    folderId: 'admin/fantoches/status/inconclusivo',
    label: 'Inconclusivo',
  },
  {
    status: 'encerrado',
    folderId: 'admin/fantoches/status/encerrado',
    label: 'Encerrado',
  },
];

export const CheckUserFileExplorer: React.FC<CheckUserFileExplorerProps> = ({
  cases,
  filteredCases,
  loading,
  filterStatus,
  setFilterStatus,
  searchQuery,
  setSearchQuery,
  checkCategoryLabels,
  getAccountRightsStatus,
  getStatusBadge,
  getStatusLabel,
  navigateToPage,
  openInForensicAnalyzer,
  isStaff,
  isBureaucrat,
  editingVerdictCaseId,
  setEditingVerdictCaseId,
  selectedVerdict,
  setSelectedVerdict,
  verdictNotes,
  setVerdictNotes,
  savingVerdict,
  handleUpdateVerdict,
  confirmBlockKey,
  setConfirmBlockKey,
  handleQuickBlockAccount,
}) => {
  const [currentFolder, setCurrentFolder] = useState<AdminFolderId>('admin/fantoches');
  const [history, setHistory] = useState<AdminFolderId[]>(['admin/fantoches']);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'details' | 'grid'>('details');
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [selectedFolderCardId, setSelectedFolderCardId] = useState<AdminFolderId | null>(null);

  // Build individual user files for every account evaluated in CheckUser cases
  const allUserFiles = useMemo<EvaluatedUserFileItem[]>(() => {
    const items: EvaluatedUserFileItem[] = [];
    for (const c of filteredCases) {
      for (const puppet of c.suspectedPuppets) {
        const cleanName = puppet.trim();
        if (!cleanName) continue;
        items.push({
          fileId: `${c.id}::fantoche::${cleanName}`,
          fileName: `${cleanName.replace(/\s+/g, '_')}.usr`,
          username: cleanName,
          accountRole: 'fantoche',
          caseItem: c,
          rightsStatus: getAccountRightsStatus(cleanName),
        });
      }
      const cleanMaster = c.suspectedMaster.trim();
      if (cleanMaster) {
        items.push({
          fileId: `${c.id}::principal::${cleanMaster}`,
          fileName: `${cleanMaster.replace(/\s+/g, '_')}.usr`,
          username: cleanMaster,
          accountRole: 'principal',
          caseItem: c,
          rightsStatus: getAccountRightsStatus(cleanMaster),
        });
      }
    }
    return items;
  }, [filteredCases, getAccountRightsStatus]);

  // Keep selected file synced with active data
  useEffect(() => {
    if (allUserFiles.length === 0) {
      setSelectedFileId(null);
      return;
    }
    if (!selectedFileId || !allUserFiles.some(f => f.fileId === selectedFileId)) {
      setSelectedFileId(allUserFiles[0].fileId);
    }
  }, [allUserFiles, selectedFileId]);

  const navigateToFolder = (nextFolder: AdminFolderId) => {
    if (nextFolder === currentFolder) return;
    const nextHistory = history.slice(0, historyIdx + 1);
    nextHistory.push(nextFolder);
    setHistory(nextHistory);
    setHistoryIdx(nextHistory.length - 1);
    setCurrentFolder(nextFolder);
    setSelectedFolderCardId(null);
  };

  const canGoBack = historyIdx > 0;
  const canGoForward = historyIdx < history.length - 1;

  const getParentFolder = (folder: AdminFolderId): AdminFolderId | null => {
    if (folder === 'admin') return null;
    if (folder === 'admin/fantoches') return 'admin';
    if (folder.startsWith('admin/fantoches/caso/')) return 'admin/fantoches/casos';
    return 'admin/fantoches';
  };

  const parentFolder = getParentFolder(currentFolder);

  const handleBack = () => {
    if (!canGoBack) return;
    const idx = historyIdx - 1;
    setHistoryIdx(idx);
    setCurrentFolder(history[idx]);
    setSelectedFolderCardId(null);
  };

  const handleForward = () => {
    if (!canGoForward) return;
    const idx = historyIdx + 1;
    setHistoryIdx(idx);
    setCurrentFolder(history[idx]);
    setSelectedFolderCardId(null);
  };

  const handleUp = () => {
    if (parentFolder) navigateToFolder(parentFolder);
  };

  const breadcrumbs = useMemo(() => {
    const list: Array<{ id: AdminFolderId; label: string }> = [
      { id: 'admin', label: 'Administração' },
    ];
    if (currentFolder === 'admin') return list;

    list.push({ id: 'admin/fantoches', label: 'Contas Fantoches' });
    if (currentFolder === 'admin/fantoches') return list;

    if (currentFolder === 'admin/fantoches/casos') {
      list.push({ id: 'admin/fantoches/casos', label: 'Por Caso' });
      return list;
    }

    if (currentFolder.startsWith('admin/fantoches/caso/')) {
      const caseId = currentFolder.replace('admin/fantoches/caso/', '');
      const matched = cases.find(c => c.id === caseId);
      list.push({ id: 'admin/fantoches/casos', label: 'Por Caso' });
      list.push({
        id: currentFolder,
        label: matched ? `Caso · ${matched.suspectedMaster}` : caseId,
      });
      return list;
    }

    const statusMeta = STATUS_FOLDERS.find(s => s.folderId === currentFolder);
    if (statusMeta) {
      list.push({ id: currentFolder, label: statusMeta.label });
    }
    return list;
  }, [currentFolder, cases]);

  // Subfolders visible inside currentFolder
  const childFolders = useMemo(() => {
    if (currentFolder === 'admin') {
      return [
        {
          id: 'admin/fantoches' as AdminFolderId,
          label: 'Contas Fantoches',
          count: allUserFiles.length,
        },
      ];
    }
    if (currentFolder === 'admin/fantoches') {
      return [
        ...STATUS_FOLDERS.map(sf => ({
          id: sf.folderId,
          label: sf.label,
          count: allUserFiles.filter(f => {
            if (sf.status === 'investigando') {
              return f.caseItem.status === 'investigando' || f.caseItem.status === 'aberto';
            }
            return f.caseItem.status === sf.status;
          }).length,
        })),
        {
          id: 'admin/fantoches/casos' as AdminFolderId,
          label: 'Investigações (Por Caso)',
          count: filteredCases.length,
        },
      ];
    }
    if (currentFolder === 'admin/fantoches/casos') {
      return filteredCases.map(c => ({
        id: `admin/fantoches/caso/${c.id}` as AdminFolderId,
        label: `Caso · ${c.suspectedMaster}`,
        count: c.suspectedPuppets.length + 1,
      }));
    }
    return [];
  }, [currentFolder, allUserFiles, filteredCases]);

  // User files visible inside currentFolder
  const filesInCurrentFolder = useMemo(() => {
    if (currentFolder === 'admin' || currentFolder === 'admin/fantoches/casos') {
      return [];
    }
    if (currentFolder === 'admin/fantoches') {
      return allUserFiles;
    }
    if (currentFolder.startsWith('admin/fantoches/status/')) {
      const targetStatus = currentFolder.replace('admin/fantoches/status/', '') as CheckUserStatus;
      return allUserFiles.filter(f => {
        if (targetStatus === 'investigando') {
          return f.caseItem.status === 'investigando' || f.caseItem.status === 'aberto';
        }
        return f.caseItem.status === targetStatus;
      });
    }
    if (currentFolder.startsWith('admin/fantoches/caso/')) {
      const targetCaseId = currentFolder.replace('admin/fantoches/caso/', '');
      return allUserFiles.filter(f => f.caseItem.id === targetCaseId);
    }
    return [];
  }, [currentFolder, allUserFiles]);

  const selectedFile = useMemo(
    () => allUserFiles.find(f => f.fileId === selectedFileId) || null,
    [allUserFiles, selectedFileId]
  );

  const selectedCase = selectedFile?.caseItem || null;
  const masterStatus = selectedCase ? getAccountRightsStatus(selectedCase.suspectedMaster) : null;
  const isEditing = selectedCase ? editingVerdictCaseId === selectedCase.id : false;

  const getFileSizeBytesLabel = (item: EvaluatedUserFileItem) => {
    const rawLen =
      (item.caseItem.evidence?.length || 0) +
      (item.caseItem.reason?.length || 0) +
      item.username.length * 4;
    const kb = Math.max(4, Math.round(rawLen / 128));
    return `${kb} KB`;
  };

  return (
    <div className="space-y-4">
      {/* OS File Browser Shell */}
      <div className="border border-[#a2a9b1] dark:border-slate-800 rounded bg-white dark:bg-slate-950 overflow-hidden text-xs">
        {/* Title Bar */}
        <div className="px-3 py-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" />
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Explorador de Contas em Avaliação (Fantoches)
            </span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
              {allUserFiles.length} arquivo(s) de usuário · {filteredCases.length} caso(s)
            </span>
          </div>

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

        {/* Toolbar: History + Breadcrumb + Filters */}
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

          <nav
            aria-label="Caminho administrativo"
            className="flex-1 min-w-[200px] px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center flex-wrap gap-1 text-[11px]"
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
                  {crumb.label}
                </button>
              </React.Fragment>
            ))}
          </nav>

          {/* Existing Search & Status Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[190px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Pesquisar conta ou motivo..."
                className="w-full pl-8 pr-2.5 py-1 text-[11px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
              />
            </div>

            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100"
            >
              <option value="todos">Todos os casos ({cases.length})</option>
              <option value="investigando">Em Investigação</option>
              <option value="confirmado_fantoche">Fantoche Confirmado</option>
              <option value="inocente">Inocente</option>
              <option value="inconclusivo">Inconclusivo</option>
              <option value="encerrado">Encerrado</option>
            </select>
          </div>
        </div>

        {/* Main 3-Pane Explorer: Sidebar Tree + File List/Grid + File Properties Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[440px]">
          {/* Left Folder Tree */}
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-2.5 space-y-1">
            <div className="px-2 py-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Diretórios da Administração
            </div>

            <button
              type="button"
              onClick={() => navigateToFolder('admin')}
              className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left cursor-pointer transition-colors ${
                currentFolder === 'admin'
                  ? 'bg-purple-700 text-white font-medium'
                  : 'text-slate-800 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <Folder className="w-4 h-4 shrink-0 text-amber-500" />
                <span className="truncate">Administração</span>
              </span>
            </button>

            <div className="pl-3 space-y-1">
              <button
                type="button"
                onClick={() => navigateToFolder('admin/fantoches')}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left cursor-pointer transition-colors ${
                  currentFolder === 'admin/fantoches'
                    ? 'bg-purple-700 text-white font-medium'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {currentFolder === 'admin/fantoches' ? (
                    <FolderOpen className="w-4 h-4 shrink-0" />
                  ) : (
                    <Folder className="w-4 h-4 shrink-0 text-purple-500" />
                  )}
                  <span className="truncate">Contas Fantoches</span>
                </span>
                <span className="text-[10px] font-mono tabular-nums opacity-75">
                  {allUserFiles.length}
                </span>
              </button>

              <div className="pl-3 space-y-0.5">
                {STATUS_FOLDERS.map(sf => {
                  const active = currentFolder === sf.folderId;
                  const count = allUserFiles.filter(f =>
                    sf.status === 'investigando'
                      ? f.caseItem.status === 'investigando' || f.caseItem.status === 'aberto'
                      : f.caseItem.status === sf.status
                  ).length;

                  return (
                    <button
                      key={sf.folderId}
                      type="button"
                      onClick={() => navigateToFolder(sf.folderId)}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-[11px] text-left cursor-pointer transition-colors ${
                        active
                          ? 'bg-purple-700 text-white font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <Folder
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? 'text-white' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{sf.label}</span>
                      </span>
                      <span className="text-[10px] font-mono tabular-nums opacity-75">
                        {count}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => navigateToFolder('admin/fantoches/casos')}
                  className={`w-full flex items-center justify-between px-2 py-1 rounded text-[11px] text-left cursor-pointer transition-colors ${
                    currentFolder === 'admin/fantoches/casos' ||
                    currentFolder.startsWith('admin/fantoches/caso/')
                      ? 'bg-purple-700 text-white font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Folder className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                    <span className="truncate">Por Caso</span>
                  </span>
                  <span className="text-[10px] font-mono tabular-nums opacity-75">
                    {filteredCases.length}
                  </span>
                </button>
              </div>
            </div>
          </aside>

          {/* Center File Browser View */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col">
            {loading ? (
              <div className="p-8 text-center text-slate-500">
                <Clock className="w-6 h-6 mx-auto mb-2 animate-spin text-purple-600" />
                <span>Carregando arquivos de contas do Firestore...</span>
              </div>
            ) : childFolders.length === 0 && filesInCurrentFolder.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                Nenhum arquivo de usuário encontrado nesta pasta.
              </div>
            ) : (
              <div className="p-2.5 flex-1 overflow-auto max-h-[540px]">
                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {childFolders.map(folder => (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => setSelectedFolderCardId(folder.id)}
                        onDoubleClick={() => navigateToFolder(folder.id)}
                        className={`p-2.5 rounded border text-left cursor-pointer transition-colors ${
                          selectedFolderCardId === folder.id
                            ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-500'
                            : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-purple-400'
                        }`}
                        title="Clique duas vezes para abrir a pasta"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <Folder className="w-6 h-6 text-amber-500" />
                          <span className="text-[10px] font-mono tabular-nums text-slate-500">
                            {folder.count}
                          </span>
                        </div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {folder.label}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">Pasta</div>
                      </button>
                    ))}

                    {filesInCurrentFolder.map(file => {
                      const active = selectedFileId === file.fileId;
                      return (
                        <button
                          key={file.fileId}
                          type="button"
                          onClick={() => {
                            setSelectedFolderCardId(null);
                            setSelectedFileId(file.fileId);
                          }}
                          className={`p-2.5 rounded border text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-500'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-purple-400'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            {file.accountRole === 'fantoche' ? (
                              <UserX className="w-6 h-6 text-rose-600 dark:text-rose-400" />
                            ) : (
                              <UserCheck className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                            )}
                            <span className="text-[10px] font-mono tabular-nums text-slate-500">
                              {getFileSizeBytesLabel(file)}
                            </span>
                          </div>
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {file.fileName}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {file.accountRole === 'fantoche' ? 'Fantoche avaliado' : 'Principal'} ·{' '}
                            {getStatusLabel(file.caseItem.status)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
                          <th className="py-2 px-2.5 font-semibold">Arquivo</th>
                          <th className="py-2 px-2.5 font-semibold">Classificação</th>
                          <th className="py-2 px-2.5 font-semibold">Status</th>
                          <th className="py-2 px-2.5 font-semibold text-right">Tamanho</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {childFolders.map(folder => (
                          <tr
                            key={folder.id}
                            onClick={() => setSelectedFolderCardId(folder.id)}
                            onDoubleClick={() => navigateToFolder(folder.id)}
                            className={`cursor-pointer transition-colors ${
                              selectedFolderCardId === folder.id
                                ? 'bg-purple-50 dark:bg-purple-950/40'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                            }`}
                          >
                            <td className="py-2 px-2.5 font-medium text-slate-900 dark:text-slate-100">
                              <div className="flex items-center gap-2">
                                <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                                <span className="truncate">{folder.label}</span>
                              </div>
                            </td>
                            <td className="py-2 px-2.5 text-slate-500">Pasta</td>
                            <td className="py-2 px-2.5 text-slate-500">
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  navigateToFolder(folder.id);
                                }}
                                className="text-purple-700 dark:text-purple-300 underline cursor-pointer"
                              >
                                Abrir
                              </button>
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-500">
                              {folder.count} itens
                            </td>
                          </tr>
                        ))}

                        {filesInCurrentFolder.map(file => {
                          const active = selectedFileId === file.fileId;
                          return (
                            <tr
                              key={file.fileId}
                              onClick={() => {
                                setSelectedFolderCardId(null);
                                setSelectedFileId(file.fileId);
                              }}
                              className={`cursor-pointer transition-colors ${
                                active
                                  ? 'bg-purple-50 dark:bg-purple-950/40'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                              }`}
                            >
                              <td className="py-2 px-2.5">
                                <div className="flex items-center gap-2">
                                  {file.accountRole === 'fantoche' ? (
                                    <UserX className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                                  ) : (
                                    <UserCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                                      {file.fileName}
                                    </div>
                                    <div className="text-[10px] text-slate-500 truncate">
                                      Mestre: {file.caseItem.suspectedMaster}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2 px-2.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                                {file.accountRole === 'fantoche'
                                  ? 'Conta Fantoche'
                                  : 'Conta Principal'}
                                {file.rightsStatus === 'bloqueado' ? ' (Bloqueada)' : ''}
                              </td>
                              <td className="py-2 px-2.5 whitespace-nowrap text-[11px] text-slate-700 dark:text-slate-300">
                                {getStatusLabel(file.caseItem.status)}
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                                {getFileSizeBytesLabel(file)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Inspector Pane (All normal case configurations preserved) */}
          <div className="lg:col-span-4 p-3 bg-slate-50/40 dark:bg-slate-900/20 overflow-auto max-h-[540px]">
            {selectedFile && selectedCase ? (
              <div className="space-y-3">
                <div className="pb-2.5 border-b border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-purple-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {selectedFile.fileName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {selectedFile.accountRole === 'fantoche'
                            ? 'Arquivo de Conta Fantoche em Avaliação'
                            : 'Arquivo de Conta Principal Suspeita'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateToPage(`Usuário:${selectedFile.username}`)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0645ad] dark:text-[#6ba4ff] text-[11px] font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Ver Usuário
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {getStatusBadge(selectedCase.status)}
                    {selectedCase.checkType && (
                      <span className="text-[11px] text-slate-600 dark:text-slate-400">
                        {checkCategoryLabels[selectedCase.checkType] || selectedCase.checkType}
                      </span>
                    )}
                    {typeof selectedCase.correlationScore === 'number' && (
                      <span className="text-[11px] font-mono tabular-nums font-semibold text-indigo-700 dark:text-indigo-300">
                        · Correlação {selectedCase.correlationScore}%
                      </span>
                    )}
                  </div>

                  <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                    <span>Requerido por: {selectedCase.requestedBy}</span>
                    <span>·</span>
                    <span>{new Date(selectedCase.timestamp).toLocaleDateString('pt-BR')}</span>
                  </div>
                </div>

                {/* Forensic Shortcut */}
                <button
                  type="button"
                  onClick={() =>
                    openInForensicAnalyzer(
                      selectedCase.suspectedMaster,
                      selectedCase.suspectedPuppets
                    )
                  }
                  className="w-full px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  <span>Analisar Contas no Forense</span>
                </button>

                {/* Motivação & Evidências */}
                <div className="space-y-1">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    Motivação da Suspeita:
                  </div>
                  <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] text-slate-800 dark:text-slate-200 whitespace-pre-line">
                    {selectedCase.reason}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    Evidências e Difs Apresentados:
                  </div>
                  <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-800 dark:text-slate-200 whitespace-pre-line max-h-32 overflow-y-auto">
                    {selectedCase.evidence}
                  </div>
                </div>

                {/* Linked Accounts + Quick Block (identical configuration) */}
                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    Contas Envolvidas (Situação no Firestore):
                  </div>

                  <div className="space-y-1.5">
                    <div className="p-2 rounded border border-purple-200 dark:border-purple-900 bg-purple-50/60 dark:bg-purple-950/30 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-purple-700 dark:text-purple-300">
                          Principal:
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateToPage(`Usuário:${selectedCase.suspectedMaster}`)}
                          className="font-semibold text-slate-900 dark:text-slate-100 hover:underline cursor-pointer"
                        >
                          {selectedCase.suspectedMaster}
                        </button>
                        {masterStatus === 'bloqueado' && (
                          <span className="text-[10px] font-bold text-red-600">· Bloqueada</span>
                        )}
                      </div>

                      {isBureaucrat &&
                        selectedCase.status === 'confirmado_fantoche' &&
                        masterStatus !== 'bloqueado' &&
                        (confirmBlockKey === `${selectedCase.id}:master` ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickBlockAccount(selectedCase.suspectedMaster, 'principal')
                              }
                              className="px-2 py-0.5 bg-red-700 text-white rounded text-[10px] font-bold cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmBlockKey(null)}
                              className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 rounded text-[10px] cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmBlockKey(`${selectedCase.id}:master`)}
                            className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            Bloquear
                          </button>
                        ))}
                    </div>

                    {selectedCase.suspectedPuppets.map((puppet, idx) => {
                      const pStatus = getAccountRightsStatus(puppet);
                      return (
                        <div
                          key={`${puppet}-${idx}`}
                          className="p-2 rounded border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300">
                              Fantoche:
                            </span>
                            <button
                              type="button"
                              onClick={() => navigateToPage(`Usuário:${puppet}`)}
                              className="font-medium text-slate-900 dark:text-slate-100 hover:underline cursor-pointer"
                            >
                              {puppet}
                            </button>
                            {pStatus === 'bloqueado' && (
                              <span className="text-[10px] font-bold text-red-600">· Bloqueada</span>
                            )}
                          </div>

                          {isBureaucrat &&
                            selectedCase.status === 'confirmado_fantoche' &&
                            pStatus !== 'bloqueado' &&
                            (confirmBlockKey === `${selectedCase.id}:${puppet}` ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleQuickBlockAccount(puppet, 'fantoche')}
                                  className="px-2 py-0.5 bg-red-700 text-white rounded text-[10px] font-bold cursor-pointer"
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmBlockKey(null)}
                                  className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 rounded text-[10px] cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmBlockKey(`${selectedCase.id}:${puppet}`)}
                                className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold cursor-pointer"
                              >
                                Bloquear
                              </button>
                            ))}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Parecer Oficial */}
                {selectedCase.verdictNotes && (
                  <div className="p-2.5 rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 space-y-1">
                    <div className="font-bold text-blue-900 dark:text-blue-200 flex items-center justify-between gap-2">
                      <span>Parecer Oficial</span>
                      <span className="font-normal text-[10px]">
                        {selectedCase.verifiedBy || 'Burocrata'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-800 dark:text-slate-200 whitespace-pre-line">
                      {selectedCase.verdictNotes}
                    </p>
                  </div>
                )}

                {/* Verdict Editor (identical configuration) */}
                {isStaff && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    {isEditing ? (
                      <div className="p-2.5 rounded border border-purple-200 dark:border-purple-800 bg-purple-50/70 dark:bg-purple-950/30 space-y-2">
                        <div className="font-bold text-purple-900 dark:text-purple-200">
                          Atualizar Veredito / Status
                        </div>
                        <select
                          value={selectedVerdict}
                          onChange={e => setSelectedVerdict(e.target.value as CheckUserStatus)}
                          className="w-full bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 rounded px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                        >
                          <option value="investigando">Em Investigação</option>
                          <option value="confirmado_fantoche">Confirmado Fantoche (Positivo)</option>
                          <option value="inocente">Inocente (Negativo)</option>
                          <option value="inconclusivo">Inconclusivo</option>
                          <option value="encerrado">Encerrado</option>
                        </select>
                        <input
                          type="text"
                          value={verdictNotes}
                          onChange={e => setVerdictNotes(e.target.value)}
                          placeholder="Justificativa técnica, notas de UID ou difs..."
                          className="w-full bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 rounded px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingVerdictCaseId(null)}
                            className="px-2.5 py-1 bg-slate-200 dark:bg-slate-700 rounded text-[11px] cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={savingVerdict}
                            onClick={() => handleUpdateVerdict(selectedCase)}
                            className="px-2.5 py-1 bg-purple-700 hover:bg-purple-800 text-white rounded text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            {savingVerdict && <Clock className="w-3 h-3 animate-spin" />}
                            <span>Salvar Veredito</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVerdictCaseId(selectedCase.id);
                          setSelectedVerdict(selectedCase.status);
                          setVerdictNotes(selectedCase.verdictNotes || '');
                        }}
                        className="w-full px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800 rounded font-medium cursor-pointer"
                      >
                        Atualizar Veredito / Status
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
                <FileText className="w-8 h-8 mb-2 text-slate-300 dark:text-slate-700" />
                <div className="font-medium text-slate-700 dark:text-slate-300">
                  Selecione um arquivo de usuário (.usr)
                </div>
                <p className="text-[11px] mt-1">
                  Clique em qualquer conta avaliada no navegador para visualizar evidências, alterar veredito ou executar bloqueios.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
