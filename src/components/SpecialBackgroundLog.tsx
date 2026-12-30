import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollText,
  Download,
  Copy,
  Check,
  Trash2,
  Search,
  ChevronDown,
  ChevronRight,
  X,
  AlertTriangle,
  AlertCircle,
  Info,
  Bug,
} from 'lucide-react';
import {
  BackgroundLogCategory,
  BackgroundLogEntry,
  BackgroundLogLevel,
  clearBackgroundLogs,
  downloadBackgroundLogsTxt,
  formatBackgroundLogsAsTxt,
  getBackgroundLogSessionInfo,
  getBackgroundLogs,
  getBackgroundLogStats,
  subscribeBackgroundLogs,
} from '../utils/backgroundLogger';
import {
  BACKGROUND_LOG_DOWNLOAD_UPDATE_ID,
  BACKGROUND_LOG_UPDATE_ID,
} from '../core/version';
import { UpdateIdBadge } from './UpdateIdBadge';

const LEVEL_BADGE: Record<BackgroundLogLevel, string> = {
  info: 'bg-blue-50 dark:bg-blue-950/60 text-[#0645ad] dark:text-[#6ba4ff] border-blue-200 dark:border-blue-800',
  warn: 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800',
  error: 'bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border-red-300 dark:border-red-800',
  debug: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700',
};

const LEVEL_ICON: Record<BackgroundLogLevel, React.ReactNode> = {
  info: <Info className="w-3 h-3 shrink-0" />,
  warn: <AlertTriangle className="w-3 h-3 shrink-0" />,
  error: <AlertCircle className="w-3 h-3 shrink-0" />,
  debug: <Bug className="w-3 h-3 shrink-0" />,
};

const CATEGORY_LABELS: Record<BackgroundLogCategory, string> = {
  sessao: 'Sessão',
  navegacao: 'Navegação',
  acao: 'Ação',
  console: 'Console',
  erro: 'Erro',
  rede: 'Rede',
  firestore: 'Firestore',
  auth: 'Autenticação',
  ui: 'Interface (UI)',
  sistema: 'Sistema',
};

interface BackgroundLogPanelProps {
  compact?: boolean;
}

export const BackgroundLogPanel: React.FC<BackgroundLogPanelProps> = ({ compact = false }) => {
  const [logs, setLogs] = useState<BackgroundLogEntry[]>(() => getBackgroundLogs());
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | BackgroundLogLevel>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | BackgroundLogCategory>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [copiedAll, setCopiedAll] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const sessionInfo = useMemo(() => getBackgroundLogSessionInfo(), []);

  useEffect(() => {
    setLogs(getBackgroundLogs());
    return subscribeBackgroundLogs(snapshot => {
      setLogs(snapshot);
    });
  }, []);

  const stats = useMemo(() => getBackgroundLogStats(logs), [logs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matched = logs.filter(item => {
      if (levelFilter !== 'all' && item.level !== levelFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.message.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.route.toLowerCase().includes(q) ||
        (item.details && item.details.toLowerCase().includes(q))
      );
    });
    return sortOrder === 'newest' ? matched.slice().reverse() : matched;
  }, [logs, search, levelFilter, categoryFilter, sortOrder]);

  const filterSummary = useMemo(() => {
    const parts: string[] = [];
    if (levelFilter !== 'all') parts.push(`nível=${levelFilter}`);
    if (categoryFilter !== 'all') parts.push(`categoria=${categoryFilter}`);
    if (search.trim()) parts.push(`busca="${search.trim()}"`);
    return parts.length > 0 ? parts.join(', ') : 'Nenhum (log completo)';
  }, [levelFilter, categoryFilter, search]);

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopyAll = async () => {
    const txt = formatBackgroundLogsAsTxt(filteredLogs, { filterSummary });
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleDownloadTxt = (onlyFiltered: boolean) => {
    const listToExport = onlyFiltered ? filteredLogs : logs;
    const filename = downloadBackgroundLogsTxt(listToExport, {
      filterSummary: onlyFiltered ? filterSummary : 'Nenhum (log completo)',
    });
    setDownloadNotice(`Arquivo exportado: ${filename}`);
    setTimeout(() => setDownloadNotice(null), 3500);
  };

  return (
    <div className="space-y-3 text-xs" data-bglog-ignore="true">
      {/* Header summary & actions */}
      <div className="p-3 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-200">
              Sessão: {sessionInfo.sessionId}
            </span>
            <UpdateIdBadge id={BACKGROUND_LOG_UPDATE_ID} tone="teal" />
            <UpdateIdBadge id={BACKGROUND_LOG_DOWNLOAD_UPDATE_ID} tone="blue" />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleDownloadTxt(false)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar log completo (.txt)</span>
            </button>
            {filteredLogs.length !== logs.length && (
              <button
                type="button"
                onClick={() => handleDownloadTxt(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 cursor-pointer font-medium"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar filtrado (.txt)</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer font-medium"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedAll ? 'Copiado' : 'Copiar'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setExpandedIds(new Set());
                clearBackgroundLogs();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 cursor-pointer font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpar</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono text-[11px]">
          <div className="p-1.5 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            <div className="font-bold text-gray-900 dark:text-gray-100 tabular-nums">{stats.total}</div>
            <div className="text-[10px] text-gray-500">Total</div>
          </div>
          <div className="p-1.5 rounded bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
            <div className="font-bold text-[#0645ad] dark:text-[#6ba4ff] tabular-nums">{stats.info}</div>
            <div className="text-[10px] text-gray-600 dark:text-gray-400">Info</div>
          </div>
          <div className="p-1.5 rounded bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900">
            <div className="font-bold text-amber-800 dark:text-amber-300 tabular-nums">{stats.warn}</div>
            <div className="text-[10px] text-gray-600 dark:text-gray-400">Avisos</div>
          </div>
          <div className="p-1.5 rounded bg-red-50/70 dark:bg-red-950/40 border border-red-200 dark:border-red-900">
            <div className="font-bold text-red-800 dark:text-red-300 tabular-nums">{stats.error}</div>
            <div className="text-[10px] text-gray-600 dark:text-gray-400">Erros</div>
          </div>
          <div className="col-span-2 sm:col-span-1 p-1.5 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            <div className="font-bold text-gray-800 dark:text-gray-200 tabular-nums">{stats.debug}</div>
            <div className="text-[10px] text-gray-500">Debug/UI</div>
          </div>
        </div>

        <p className="text-[11px] text-gray-600 dark:text-gray-400">
          O log é mantido apenas localmente na sessão do navegador (sem gravações no Firestore / compatível com Spark). Tokens, senhas e chaves são redigidos automaticamente.
        </p>

        {downloadNotice && (
          <div
            role="status"
            className="px-2.5 py-1.5 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 text-[11px] font-medium"
          >
            {downloadNotice}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filtrar por mensagem, rota, categoria ou detalhe..."
            aria-label="Filtrar log de fundo"
            className="w-full pl-8 pr-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs text-gray-900 dark:text-gray-100"
          />
        </div>
        <select
          value={levelFilter}
          onChange={e => setLevelFilter(e.target.value as 'all' | BackgroundLogLevel)}
          aria-label="Filtrar por nível"
          className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs text-gray-900 dark:text-gray-100"
        >
          <option value="all">Todos os níveis</option>
          <option value="info">Info</option>
          <option value="warn">Aviso (Warn)</option>
          <option value="error">Erro (Error)</option>
          <option value="debug">Debug / UI</option>
        </select>
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value as 'all' | BackgroundLogCategory)}
          aria-label="Filtrar por categoria"
          className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs text-gray-900 dark:text-gray-100"
        >
          <option value="all">Todas as categorias</option>
          {(Object.keys(CATEGORY_LABELS) as BackgroundLogCategory[]).map(cat => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
        <select
          value={sortOrder}
          onChange={e => setSortOrder(e.target.value as 'newest' | 'oldest')}
          aria-label="Ordenação dos registros"
          className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs text-gray-900 dark:text-gray-100"
        >
          <option value="newest">Mais recentes primeiro</option>
          <option value="oldest">Cronológico (antigos primeiro)</option>
        </select>
      </div>

      {/* Entries list */}
      <div
        className={`border border-[#a2a9b1] dark:border-gray-700 rounded bg-white dark:bg-[#1a1f2c] overflow-y-auto divide-y divide-gray-200 dark:divide-gray-800 ${
          compact ? 'max-h-[55vh]' : 'max-h-[65vh]'
        }`}
      >
        {filteredLogs.length === 0 ? (
          <div className="p-6 text-center text-gray-500 dark:text-gray-400">
            Nenhum registro corresponde aos filtros selecionados.
          </div>
        ) : (
          filteredLogs.map(entry => {
            const isExpanded = expandedIds.has(entry.id);
            const hasDetails = Boolean(entry.details);
            return (
              <div key={entry.id} className="p-2.5 hover:bg-gray-50 dark:hover:bg-gray-900/60">
                <div className="flex flex-wrap items-start gap-2">
                  <button
                    type="button"
                    onClick={() => toggleExpand(entry.id)}
                    aria-expanded={isExpanded}
                    aria-label={`Ver detalhes do registro #${entry.seq}`}
                    className="mt-0.5 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 cursor-pointer shrink-0"
                  >
                    {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] text-gray-500 tabular-nums">
                        #{String(entry.seq).padStart(4, '0')}
                      </span>
                      <span className="font-mono text-[10px] text-gray-500 dark:text-gray-400">
                        {new Date(entry.timestamp).toLocaleTimeString('pt-BR')}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded border text-[10px] font-semibold uppercase ${LEVEL_BADGE[entry.level]}`}
                      >
                        {LEVEL_ICON[entry.level]}
                        <span>{entry.level}</span>
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-[10px] font-medium text-gray-700 dark:text-gray-300">
                        {CATEGORY_LABELS[entry.category] || entry.category}
                      </span>
                      <span className="font-mono text-[10px] text-gray-500 truncate max-w-[260px]" title={entry.route}>
                        {entry.route}
                      </span>
                    </div>

                    <div
                      className="text-gray-900 dark:text-gray-100 break-words cursor-pointer"
                      onClick={() => toggleExpand(entry.id)}
                    >
                      {entry.message}
                    </div>

                    {isExpanded && (
                      <div className="mt-2 p-2.5 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-[11px] space-y-1 overflow-x-auto">
                        <div className="text-gray-600 dark:text-gray-400">
                          <strong>Timestamp ISO:</strong> {entry.timestamp}
                        </div>
                        <div className="text-gray-600 dark:text-gray-400">
                          <strong>ID:</strong> {entry.id} • <strong>Rota:</strong> {entry.route}
                        </div>
                        {hasDetails ? (
                          <pre className="whitespace-pre-wrap break-all text-gray-800 dark:text-gray-200 pt-1 border-t border-gray-200 dark:border-gray-800">
                            {entry.details}
                          </pre>
                        ) : (
                          <div className="text-gray-500 italic pt-1 border-t border-gray-200 dark:border-gray-800">
                            Sem payload adicional neste evento.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const SpecialBackgroundLog: React.FC = () => {
  return (
    <div className="py-2 space-y-4">
      <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-2">
        <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <ScrollText className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
          <span>Log de Fundo da Sessão</span>
        </h1>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
          Acompanhe em tempo real todas as ações, navegações, mensagens de console, erros e transições de rede registradas durante o uso, e exporte o relatório completo em arquivo <code>.txt</code>.
        </p>
      </div>
      <BackgroundLogPanel />
    </div>
  );
};

interface BackgroundLogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackgroundLogModal: React.FC<BackgroundLogModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bglog-modal-title"
      data-bglog-ignore="true"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded-md shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 bg-[#f8f9fa] dark:bg-gray-900 border-b border-[#a2a9b1] dark:border-gray-700 flex items-center justify-between gap-2">
          <h2
            id="bglog-modal-title"
            className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2"
          >
            <ScrollText className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>Log de Fundo da Sessão</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar log de fundo"
            className="p-1.5 rounded text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3 sm:p-4 overflow-y-auto flex-1">
          <BackgroundLogPanel compact />
        </div>
      </div>
    </div>
  );
};
