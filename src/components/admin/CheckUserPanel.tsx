import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  UserX,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Activity,
  Fingerprint,
  GitCompare,
  Radar,
  RefreshCw,
  FileText,
  Copy,
  Check,
  FolderTree,
  List,
} from 'lucide-react';
import { CheckUserFileExplorer } from './CheckUserFileExplorer';
import { useWiki } from '../../context/WikiContext';
import {
  CheckUserCase,
  CheckUserStatus,
  CheckUserCategory,
  UserRightsRecord,
  BureaucratLogEntry,
} from '../../types/wiki';
import {
  subscribeToCheckUserCases,
  createCheckUserCase,
  updateCheckUserCase,
  saveUserRights,
  subscribeToAllUserRights,
  subscribeToBureaucratLogs,
} from '../../services/wikiService';
import {
  CheckUserDataset,
  fetchCheckUserTelemetryDataset,
  extractKnownAccountsList,
  resolveRealUidForAccount,
  buildAccountForensicProfile,
  compareAccountsForensics,
  scanRecentChangesAnomalies,
  formatForensicDraft,
  ForensicConfidenceLevel,
} from '../../services/checkUserForensics';

type CheckUserSubTab = 'cases' | 'forensics' | 'radar';

const CHECK_CATEGORY_LABELS: Record<CheckUserCategory, string> = {
  evasao_bloqueio: 'Evasão de bloqueio',
  manipulacao_votacao: 'Manipulação de votação/consenso',
  guerra_edicoes: 'Guerra de edições (R3R)',
  edicao_nao_declarada: 'Edição múltipla não declarada',
  analise_comportamental: 'Análise comportamental / temporal',
};

const CONFIDENCE_STYLES: Record<
  ForensicConfidenceLevel,
  { label: string; cls: string }
> = {
  deterministica: {
    label: 'Determinística (Mesmo UID)',
    cls: 'bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-200 border-red-300 dark:border-red-800',
  },
  alta: {
    label: 'Confiança Alta',
    cls: 'bg-orange-100 text-orange-900 dark:bg-orange-950/70 dark:text-orange-200 border-orange-300 dark:border-orange-800',
  },
  media: {
    label: 'Confiança Média',
    cls: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 border-amber-300 dark:border-amber-800',
  },
  baixa: {
    label: 'Confiança Baixa',
    cls: 'bg-blue-100 text-blue-900 dark:bg-blue-950/60 dark:text-blue-200 border-blue-300 dark:border-blue-800',
  },
  insuficiente: {
    label: 'Dados Insuficientes',
    cls: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-300 dark:border-gray-700',
  },
};

export const CheckUserPanel: React.FC = () => {
  const { currentUser, isBureaucrat, isAdmin, navigateToPage, navigateToDiff } = useWiki();
  const isStaff = isBureaucrat || isAdmin;

  const [activeSubTab, setActiveSubTab] = useState<CheckUserSubTab>('cases');
  const [casesDisplayMode, setCasesDisplayMode] = useState<'explorer' | 'classic'>('explorer');
  const [cases, setCases] = useState<CheckUserCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCaseId, setExpandedCaseId] = useState<string | null>(null);

  // Live Firestore telemetry for precision account verification
  const [telemetry, setTelemetry] = useState<CheckUserDataset>({
    recentChanges: [],
    pages: [],
  });
  const [loadingTelemetry, setLoadingTelemetry] = useState(false);
  const [allRights, setAllRights] = useState<UserRightsRecord[]>([]);
  const [bureaucratLogs, setBureaucratLogs] = useState<BureaucratLogEntry[]>([]);

  // Forensic Analyzer inputs
  const [forensicPrimaryInput, setForensicPrimaryInput] = useState('');
  const [forensicSuspectsInput, setForensicSuspectsInput] = useState('');
  const [copiedDraft, setCopiedDraft] = useState(false);

  // Modal / Form state for new investigation
  const [showNewModal, setShowNewModal] = useState(false);
  const [suspectedMaster, setSuspectedMaster] = useState('');
  const [suspectedPuppetsInput, setSuspectedPuppetsInput] = useState('');
  const [checkType, setCheckType] = useState<CheckUserCategory>('analise_comportamental');
  const [evidence, setEvidence] = useState('');
  const [reason, setReason] = useState('');
  const [pendingScore, setPendingScore] = useState<number | undefined>(undefined);
  const [pendingConfidence, setPendingConfidence] = useState<ForensicConfidenceLevel | undefined>(
    undefined
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmBlockKey, setConfirmBlockKey] = useState<string | null>(null);

  // Verdict state for active staff review
  const [editingVerdictCaseId, setEditingVerdictCaseId] = useState<string | null>(null);
  const [selectedVerdict, setSelectedVerdict] = useState<CheckUserStatus>('investigando');
  const [verdictNotes, setVerdictNotes] = useState('');
  const [savingVerdict, setSavingVerdict] = useState(false);

  const loadTelemetry = async () => {
    setLoadingTelemetry(true);
    try {
      const ds = await fetchCheckUserTelemetryDataset();
      setTelemetry(ds);
    } finally {
      setLoadingTelemetry(false);
    }
  };

  useEffect(() => {
    const unsubCases = subscribeToCheckUserCases(fetchedCases => {
      setCases(fetchedCases);
      setLoading(false);
    });
    const unsubRights = subscribeToAllUserRights(setAllRights);
    const unsubBLogs = subscribeToBureaucratLogs(setBureaucratLogs);
    loadTelemetry();

    return () => {
      unsubCases();
      unsubRights();
      unsubBLogs();
    };
  }, []);

  const knownAccounts = useMemo(
    () => extractKnownAccountsList(telemetry.recentChanges, allRights, telemetry.pages),
    [telemetry.recentChanges, allRights, telemetry.pages]
  );

  const anomalyAlerts = useMemo(
    () => scanRecentChangesAnomalies(telemetry.recentChanges, allRights),
    [telemetry.recentChanges, allRights]
  );

  const forensicAnalysis = useMemo(() => {
    const primaryName = forensicPrimaryInput.trim();
    const suspectNames = forensicSuspectsInput
      .split(/[,;\n]/)
      .map(s => s.trim())
      .filter(Boolean);

    if (!primaryName) return null;

    const primaryProfile = buildAccountForensicProfile(
      primaryName,
      telemetry.recentChanges,
      allRights,
      bureaucratLogs,
      telemetry.pages
    );

    const comparisons = suspectNames.map(sName => {
      const suspectProfile = buildAccountForensicProfile(
        sName,
        telemetry.recentChanges,
        allRights,
        bureaucratLogs,
        telemetry.pages
      );
      return compareAccountsForensics(primaryProfile, suspectProfile);
    });

    return {
      primaryProfile,
      comparisons,
      draftText:
        comparisons.length > 0 ? formatForensicDraft(primaryProfile, comparisons) : '',
    };
  }, [
    forensicPrimaryInput,
    forensicSuspectsInput,
    telemetry.recentChanges,
    telemetry.pages,
    allRights,
    bureaucratLogs,
  ]);

  const openInForensicAnalyzer = (master: string, puppets: string[]) => {
    setForensicPrimaryInput(master);
    setForensicSuspectsInput(puppets.join(', '));
    setActiveSubTab('forensics');
  };

  const getAccountRightsStatus = (username: string) => {
    const clean = username.trim().toLowerCase();
    const rec = allRights.find(r => r.username.trim().toLowerCase() === clean);
    if (!rec) return null;
    if (rec.groups.includes('bloqueado')) return 'bloqueado';
    if (rec.groups.includes('burocrata')) return 'burocrata';
    if (rec.groups.includes('administrador')) return 'administrador';
    return 'ativo';
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspectedMaster.trim()) {
      setFormError('Informe a conta principal suspeita (mestre dos fantoches).');
      return;
    }
    const puppets = suspectedPuppetsInput
      .split(/[,;\n]/)
      .map(s => s.trim())
      .filter(Boolean);

    if (puppets.length === 0) {
      setFormError('Informe pelo menos uma conta fantoche suspeita.');
      return;
    }
    if (!evidence.trim()) {
      setFormError('Apresente os indícios, padrões comportamentais ou difs comprobatórios.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      await createCheckUserCase({
        suspectedMaster: suspectedMaster.trim(),
        suspectedPuppets: puppets,
        requestedBy: currentUser.username || 'Editor da Comunidade',
        requestedByUid: currentUser.uid || 'anonymous',
        checkType,
        ...(pendingScore !== undefined ? { correlationScore: pendingScore } : {}),
        ...(pendingConfidence ? { confidenceLevel: pendingConfidence } : {}),
        evidence: evidence.trim(),
        reason: reason.trim() || 'Verificação de identidade e abuso de múltiplas contas',
        status: 'investigando',
      });

      setShowNewModal(false);
      setSuspectedMaster('');
      setSuspectedPuppetsInput('');
      setCheckType('analise_comportamental');
      setEvidence('');
      setReason('');
      setPendingScore(undefined);
      setPendingConfidence(undefined);
      setActionSuccess('Investigação de contas fantoche registrada com sucesso no Firestore.');
      setTimeout(() => setActionSuccess(null), 5000);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Erro ao criar caso no Firestore.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateVerdict = async (caseItem: CheckUserCase) => {
    if (!verdictNotes.trim()) {
      setActionError('Por favor, informe a nota técnica ou parecer da verificação.');
      return;
    }
    setActionError(null);
    setSavingVerdict(true);
    try {
      // Compute live correlation snapshot to attach to verdict if available
      const primary = buildAccountForensicProfile(
        caseItem.suspectedMaster,
        telemetry.recentChanges,
        allRights,
        bureaucratLogs,
        telemetry.pages
      );
      const comps = caseItem.suspectedPuppets.map(p =>
        compareAccountsForensics(
          primary,
          buildAccountForensicProfile(
            p,
            telemetry.recentChanges,
            allRights,
            bureaucratLogs,
            telemetry.pages
          )
        )
      );
      const maxScore = comps.reduce((m, c) => Math.max(m, c.score), 0);
      const bestConfidence = comps.find(c => c.score === maxScore)?.confidence;

      await updateCheckUserCase(caseItem.id, {
        status: selectedVerdict,
        verdictNotes: verdictNotes.trim(),
        verifiedBy: currentUser.username || 'Administrador / Verificador',
        ...(comps.length > 0 ? { correlationScore: maxScore } : {}),
        ...(bestConfidence ? { confidenceLevel: bestConfidence } : {}),
      });
      setEditingVerdictCaseId(null);
      setVerdictNotes('');
      setActionSuccess(`Veredito atualizado para "${getStatusLabel(selectedVerdict)}" com sucesso!`);
      setTimeout(() => setActionSuccess(null), 5000);
    } catch (err: unknown) {
      setActionError(
        'Erro ao atualizar veredito: ' + (err instanceof Error ? err.message : 'falha inesperada')
      );
    } finally {
      setSavingVerdict(false);
    }
  };

  // Block confirmed accounts directly using their real resolved UID from Firestore
  const handleQuickBlockAccount = async (accountUsername: string, roleLabel: 'fantoche' | 'principal') => {
    setActionError(null);
    try {
      const targetUid = resolveRealUidForAccount(
        accountUsername,
        telemetry.recentChanges,
        allRights,
        telemetry.pages
      );
      const existingRec = allRights.find(
        r =>
          r.uid === targetUid ||
          r.username.trim().toLowerCase() === accountUsername.trim().toLowerCase()
      );
      await saveUserRights({
        bureaucrat: {
          uid: currentUser.uid || 'admin',
          username: currentUser.username || 'Burocrata Verificador',
        },
        targetUid,
        targetName: accountUsername,
        targetEmail: existingRec?.email,
        newGroups: ['bloqueado'],
        previousGroups: existingRec?.groups || [],
        reason:
          roleLabel === 'principal'
            ? 'Conta principal sancionada por operação de contas fantoches (Sockpuppetry) confirmada em CheckUser'
            : 'Uso abusivo de conta fantoche (Sockpuppet) confirmado em verificação formal de contas',
      });
      setConfirmBlockKey(null);
      setActionSuccess(`Conta "${accountUsername}" (UID: ${targetUid}) bloqueada com sucesso!`);
      setTimeout(() => setActionSuccess(null), 5000);
    } catch (err: unknown) {
      setActionError(
        'Erro ao bloquear conta: ' + (err instanceof Error ? err.message : 'falha inesperada')
      );
    }
  };

  const getStatusBadge = (status: CheckUserStatus) => {
    switch (status) {
      case 'confirmado_fantoche':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300 border border-red-300 dark:border-red-800">
            <UserX className="w-3 h-3" />
            Fantoche Confirmado
          </span>
        );
      case 'investigando':
      case 'aberto':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <Clock className="w-3 h-3" />
            Em Investigação
          </span>
        );
      case 'inocente':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3" />
            Inocente (Diferentes)
          </span>
        );
      case 'inconclusivo':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-gray-200 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border border-gray-400 dark:border-gray-700">
            <HelpCircle className="w-3 h-3" />
            Inconclusivo
          </span>
        );
      case 'encerrado':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
            <ShieldCheck className="w-3 h-3" />
            Encerrado
          </span>
        );
      default:
        return null;
    }
  };

  const getStatusLabel = (s: CheckUserStatus) => {
    switch (s) {
      case 'confirmado_fantoche':
        return 'Fantoche Confirmado';
      case 'investigando':
      case 'aberto':
        return 'Em Investigação';
      case 'inocente':
        return 'Inocente';
      case 'inconclusivo':
        return 'Inconclusivo';
      case 'encerrado':
        return 'Encerrado';
    }
  };

  const filteredCases = cases.filter(c => {
    if (filterStatus !== 'todos' && c.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchMaster = c.suspectedMaster.toLowerCase().includes(q);
      const matchPuppets = c.suspectedPuppets.some(p => p.toLowerCase().includes(q));
      const matchReason = (c.reason || '').toLowerCase().includes(q);
      return matchMaster || matchPuppets || matchReason;
    }
    return true;
  });

  const handleCopyDraft = () => {
    if (!forensicAnalysis?.draftText) return;
    navigator.clipboard.writeText(forensicAnalysis.draftText);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  };

  const handleOpenCaseFromForensics = () => {
    if (!forensicAnalysis) return;
    const topComp = forensicAnalysis.comparisons[0];
    setSuspectedMaster(forensicAnalysis.primaryProfile.username);
    setSuspectedPuppetsInput(
      forensicAnalysis.comparisons.map(c => c.suspectUsername).join(', ')
    );
    setEvidence(forensicAnalysis.draftText || '');
    setReason('Cruzamento forense de contas via CheckUser (UID, páginas em comum e padrão temporal)');
    setPendingScore(topComp?.score);
    setPendingConfidence(topComp?.confidence);
    setShowNewModal(true);
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Intro Box */}
      <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30 border border-purple-200 dark:border-purple-800/60 rounded space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Fingerprint className="w-5 h-5 text-purple-700 dark:text-purple-400" />
            <h2 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100">
              Verificação de Contas (CheckUser &amp; Análise Forense)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadTelemetry}
              disabled={loadingTelemetry}
              className="px-2.5 py-1 text-[11px] bg-white dark:bg-gray-800 hover:bg-gray-50 border border-gray-300 dark:border-gray-700 rounded text-gray-700 dark:text-gray-200 font-medium inline-flex items-center gap-1 cursor-pointer"
              title="Recarregar até 500 edições recentes do Firestore para análise"
            >
              <RefreshCw className={`w-3 h-3 ${loadingTelemetry ? 'animate-spin' : ''}`} />
              <span>Atualizar Telemetria ({telemetry.recentChanges.length} edições)</span>
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('Wiki:Verificação_de_contas')}
              className="px-2.5 py-1 text-[11px] bg-white dark:bg-gray-800 hover:bg-gray-50 border border-gray-300 dark:border-gray-700 rounded text-purple-700 dark:text-purple-300 font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Política Oficial</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingScore(undefined);
                setPendingConfidence(undefined);
                setShowNewModal(true);
              }}
              className="px-3 py-1 bg-purple-700 hover:bg-purple-800 text-white font-medium rounded shadow-2xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Abrir Nova Investigação</span>
            </button>
          </div>
        </div>
        <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-[11px]">
          Ferramenta de verificação técnica em conformidade com a LGPD (sem exposição pública de endereços IP). Correlaciona <strong>UIDs reais do Firebase</strong>, sobreposição de páginas editadas, proximidade temporal entre difs, janelas horárias 24h e vocabulário de sumários em tempo real.
        </p>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('cases')}
            className={`px-3 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeSubTab === 'cases'
                ? 'bg-purple-700 text-white border-purple-800'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-purple-200 dark:border-purple-800/60 hover:bg-purple-50 dark:hover:bg-gray-800'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Casos de Verificação ({cases.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('forensics')}
            className={`px-3 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeSubTab === 'forensics'
                ? 'bg-purple-700 text-white border-purple-800'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-purple-200 dark:border-purple-800/60 hover:bg-purple-50 dark:hover:bg-gray-800'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>Analisador Forense &amp; Cruzamento</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('radar')}
            className={`px-3 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeSubTab === 'radar'
                ? 'bg-purple-700 text-white border-purple-800'
                : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-purple-200 dark:border-purple-800/60 hover:bg-purple-50 dark:hover:bg-gray-800'
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            <span>Radar de Sinais ({anomalyAlerts.length})</span>
          </button>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded flex items-center gap-2 text-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-200 rounded flex items-center gap-2 text-xs">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 1: CHECKUSER CASES LIST / OS FILE EXPLORER                */}
      {/* ================================================================= */}
      {activeSubTab === 'cases' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-gray-500 dark:text-gray-400">
              Todos os usuários avaliados como contas fantoches exibidos em modo de exibição do explorador (configurações preservadas).
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 dark:bg-slate-800 rounded">
              <button
                type="button"
                onClick={() => setCasesDisplayMode('explorer')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  casesDisplayMode === 'explorer'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <FolderTree className="w-3.5 h-3.5" />
                <span>Navegador de Arquivos</span>
              </button>
              <button
                type="button"
                onClick={() => setCasesDisplayMode('classic')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  casesDisplayMode === 'classic'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Lista de Casos</span>
              </button>
            </div>
          </div>

          {casesDisplayMode === 'explorer' ? (
            <CheckUserFileExplorer
              cases={cases}
              filteredCases={filteredCases}
              loading={loading}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              checkCategoryLabels={CHECK_CATEGORY_LABELS}
              getAccountRightsStatus={getAccountRightsStatus}
              getStatusBadge={getStatusBadge}
              getStatusLabel={getStatusLabel}
              navigateToPage={navigateToPage}
              openInForensicAnalyzer={openInForensicAnalyzer}
              isStaff={isStaff}
              isBureaucrat={isBureaucrat}
              editingVerdictCaseId={editingVerdictCaseId}
              setEditingVerdictCaseId={setEditingVerdictCaseId}
              selectedVerdict={selectedVerdict}
              setSelectedVerdict={setSelectedVerdict}
              verdictNotes={verdictNotes}
              setVerdictNotes={setVerdictNotes}
              savingVerdict={savingVerdict}
              handleUpdateVerdict={handleUpdateVerdict}
              confirmBlockKey={confirmBlockKey}
              setConfirmBlockKey={setConfirmBlockKey}
              handleQuickBlockAccount={handleQuickBlockAccount}
            />
          ) : (
            <>
              <div className="p-3 bg-[#f8f9fa] dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Pesquisar por suspeito mestre, conta fantoche ou motivo..."
                className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded px-2.5 py-1 text-xs text-gray-900 dark:text-gray-100"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-gray-600 dark:text-gray-400 font-medium text-[11px]">Status:</label>
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded px-2.5 py-1 text-xs text-gray-900 dark:text-gray-100"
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

          {loading ? (
            <div className="p-8 text-center text-gray-500">
              <Clock className="w-6 h-6 mx-auto mb-2 animate-spin text-purple-600" />
              <span>Carregando investigações do Firestore...</span>
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="p-8 text-center bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded text-gray-500">
              <Search className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p className="font-medium text-sm text-gray-700 dark:text-gray-300">Nenhuma investigação encontrada</p>
              <p className="text-[11px] mt-1">Não há registros correspondentes aos filtros selecionados.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCases.map(caseItem => {
                const isExpanded = expandedCaseId === caseItem.id;
                const isEditing = editingVerdictCaseId === caseItem.id;
                const masterStatus = getAccountRightsStatus(caseItem.suspectedMaster);

                return (
                  <div
                    key={caseItem.id}
                    className="bg-white dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded overflow-hidden shadow-2xs"
                  >
                    {/* Header */}
                    <div
                      onClick={() => setExpandedCaseId(isExpanded ? null : caseItem.id)}
                      className="p-3 bg-[#f8f9fa] dark:bg-gray-800/80 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer flex flex-wrap items-center justify-between gap-2 border-b border-[#a2a9b1]/60 dark:border-gray-700"
                    >
                      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                        {getStatusBadge(caseItem.status)}
                        {caseItem.checkType && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-[10px]">
                            {CHECK_CATEGORY_LABELS[caseItem.checkType] || caseItem.checkType}
                          </span>
                        )}
                        {typeof caseItem.correlationScore === 'number' && (
                          <span className="px-1.5 py-0.5 rounded font-mono font-bold text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">
                            Correlação: {caseItem.correlationScore}%
                          </span>
                        )}
                        <span className="font-bold text-gray-900 dark:text-gray-100 text-sm">
                          {caseItem.suspectedMaster}
                        </span>
                        <span className="text-gray-400">vs.</span>
                        <span className="font-mono text-purple-700 dark:text-purple-300">
                          {caseItem.suspectedPuppets.join(', ')}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-gray-500 text-[11px]">
                        <span>Requerido por: <strong>{caseItem.requestedBy}</strong></span>
                        <span>{new Date(caseItem.timestamp).toLocaleDateString('pt-BR')}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>

                    {/* Body Details */}
                    {isExpanded && (
                      <div className="p-4 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                          <div className="text-[11px] text-gray-500">
                            Cruze em tempo real as edições, UIDs e horários destas contas no analisador CheckUser.
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              openInForensicAnalyzer(
                                caseItem.suspectedMaster,
                                caseItem.suspectedPuppets
                              )
                            }
                            className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <GitCompare className="w-3.5 h-3.5" />
                            <span>Analisar Contas no Forense</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <span className="font-bold text-gray-700 dark:text-gray-300 block">
                              Motivação da Suspeita:
                            </span>
                            <div className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 whitespace-pre-line">
                              {caseItem.reason}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <span className="font-bold text-gray-700 dark:text-gray-300 block">
                              Evidências e Difs Apresentados:
                            </span>
                            <div className="p-2.5 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 whitespace-pre-line font-mono text-[11px] max-h-44 overflow-y-auto">
                              {caseItem.evidence}
                            </div>
                          </div>
                        </div>

                        {/* Suspected Master & Puppets List with Live Status & Action Badges */}
                        <div className="pt-2 border-t border-gray-200 dark:border-gray-800">
                          <span className="font-bold text-gray-700 dark:text-gray-300 block mb-1.5">
                            Contas Envolvidas na Análise (Situação Real no Firestore):
                          </span>
                          <div className="flex flex-wrap gap-2">
                            <div className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 rounded flex items-center gap-2">
                              <span className="text-[10px] uppercase font-bold text-purple-700 dark:text-purple-300">
                                Principal:
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  navigateToPage(`Usuário:${caseItem.suspectedMaster}`)
                                }
                                className="font-semibold text-gray-900 dark:text-gray-100 hover:underline cursor-pointer"
                              >
                                {caseItem.suspectedMaster}
                              </button>
                              {masterStatus === 'bloqueado' && (
                                <span className="px-1.5 py-0.2 rounded bg-red-600 text-white text-[9px] font-bold uppercase">
                                  Bloqueada
                                </span>
                              )}
                              {isBureaucrat &&
                                caseItem.status === 'confirmado_fantoche' &&
                                masterStatus !== 'bloqueado' && (
                                  confirmBlockKey === `${caseItem.id}:master` ? (
                                    <span className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleQuickBlockAccount(
                                            caseItem.suspectedMaster,
                                            'principal'
                                          )
                                        }
                                        className="px-1.5 py-0.5 bg-red-700 hover:bg-red-800 text-white rounded text-[10px] font-bold cursor-pointer"
                                      >
                                        Confirmar bloqueio
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmBlockKey(null)}
                                        className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded text-[10px] cursor-pointer"
                                      >
                                        Cancelar
                                      </button>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmBlockKey(`${caseItem.id}:master`)}
                                      className="px-1.5 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold cursor-pointer"
                                      title="Bloquear conta principal no Firestore"
                                    >
                                      Bloquear
                                    </button>
                                  )
                                )}
                            </div>

                            {caseItem.suspectedPuppets.map((puppet, idx) => {
                              const pStatus = getAccountRightsStatus(puppet);
                              return (
                                <div
                                  key={idx}
                                  className="px-2.5 py-1 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded flex items-center gap-2"
                                >
                                  <span className="text-[10px] uppercase font-bold text-red-700 dark:text-red-300">
                                    Fantoche:
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => navigateToPage(`Usuário:${puppet}`)}
                                    className="font-medium text-gray-900 dark:text-gray-100 hover:underline cursor-pointer"
                                  >
                                    {puppet}
                                  </button>
                                  {pStatus === 'bloqueado' && (
                                    <span className="px-1.5 py-0.2 rounded bg-red-600 text-white text-[9px] font-bold uppercase">
                                      Bloqueada
                                    </span>
                                  )}
                                  {isBureaucrat &&
                                    caseItem.status === 'confirmado_fantoche' &&
                                    pStatus !== 'bloqueado' && (
                                      confirmBlockKey === `${caseItem.id}:${puppet}` ? (
                                        <span className="inline-flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleQuickBlockAccount(puppet, 'fantoche')
                                            }
                                            className="px-1.5 py-0.5 bg-red-700 hover:bg-red-800 text-white rounded text-[10px] font-bold cursor-pointer"
                                          >
                                            Confirmar bloqueio
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmBlockKey(null)}
                                            className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded text-[10px] cursor-pointer"
                                          >
                                            Cancelar
                                          </button>
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setConfirmBlockKey(`${caseItem.id}:${puppet}`)
                                          }
                                          className="px-1.5 py-0.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold cursor-pointer"
                                          title="Bloquear esta conta usando UID real no Firestore"
                                        >
                                          Bloquear
                                        </button>
                                      )
                                    )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Verdict Notes if already resolved */}
                        {caseItem.verdictNotes && (
                          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded space-y-1">
                            <div className="flex items-center justify-between text-blue-900 dark:text-blue-200 font-bold">
                              <span>Parecer Oficial do Verificador:</span>
                              <span className="text-[11px] font-normal">
                                Verificado por: {caseItem.verifiedBy || 'Burocrata'}
                              </span>
                            </div>
                            <p className="text-gray-800 dark:text-gray-200 leading-relaxed text-[11px] whitespace-pre-line">
                              {caseItem.verdictNotes}
                            </p>
                          </div>
                        )}

                        {/* Bureaucrat / Admin Action Panel */}
                        {isStaff && (
                          <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
                            {isEditing ? (
                              <div className="w-full p-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 rounded space-y-3">
                                <h4 className="font-bold text-purple-900 dark:text-purple-200">
                                  Emitir Parecer Técnico de Verificação
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                  <select
                                    value={selectedVerdict}
                                    onChange={e =>
                                      setSelectedVerdict(e.target.value as CheckUserStatus)
                                    }
                                    className="bg-white dark:bg-gray-800 border border-purple-300 dark:border-purple-700 rounded px-2.5 py-1.5 text-xs text-gray-900 dark:text-gray-100"
                                  >
                                    <option value="investigando">Em Investigação</option>
                                    <option value="confirmado_fantoche">
                                      Confirmado Fantoche (Positivo)
                                    </option>
                                    <option value="inocente">Inocente (Negativo)</option>
                                    <option value="inconclusivo">Inconclusivo</option>
                                    <option value="encerrado">Encerrado</option>
                                  </select>
                                  <input
                                    type="text"
                                    value={verdictNotes}
                                    onChange={e => setVerdictNotes(e.target.value)}
                                    placeholder="Justificativa técnica, notas de UID ou difs..."
                                    className="md:col-span-2 bg-white dark:bg-gray-800 border border-purple-300 dark:border-purple-700 rounded px-2.5 py-1.5 text-xs text-gray-900 dark:text-gray-100"
                                  />
                                </div>
                                <div className="flex items-center gap-2 justify-end">
                                  <button
                                    type="button"
                                    onClick={() => setEditingVerdictCaseId(null)}
                                    className="px-3 py-1 bg-gray-200 hover:bg-gray-300 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded font-medium cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    disabled={savingVerdict}
                                    onClick={() => handleUpdateVerdict(caseItem)}
                                    className="px-3 py-1 bg-purple-700 hover:bg-purple-800 text-white rounded font-medium flex items-center gap-1.5 cursor-pointer"
                                  >
                                    {savingVerdict && <Clock className="w-3 h-3 animate-spin" />}
                                    <span>Salvar Veredito no Firestore</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="w-full flex items-center justify-between">
                                <span className="text-[11px] text-gray-500">
                                  Painel administrativo para Administradores, Burocratas e Verificadores credenciados.
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingVerdictCaseId(caseItem.id);
                                    setSelectedVerdict(caseItem.status);
                                    setVerdictNotes(caseItem.verdictNotes || '');
                                  }}
                                  className="px-3 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800 rounded font-medium cursor-pointer"
                                >
                                  Atualizar Veredito / Status
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: FORENSIC MULTI-ACCOUNT CORRELATION ANALYZER            */}
      {/* ================================================================= */}
      {activeSubTab === 'forensics' && (
        <div className="space-y-4">
          {!isStaff && (
            <div className="p-3 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                O cruzamento técnico detalhado de contas é destinado a Administradores e Burocratas credenciados.
              </span>
            </div>
          )}

          {/* Account Picker Form */}
          <div className="p-4 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <GitCompare className="w-4 h-4 text-indigo-600" />
                <span>Cruzamento Forense de Contas (Dados Reais do Firestore)</span>
              </h3>
              <span className="text-[11px] text-gray-500 font-mono">
                {knownAccounts.length} conta(s) identificadas na base
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Conta Principal (Nome de usuário ou UID):
                </label>
                <input
                  type="text"
                  list="checkuser-accounts-datalist"
                  value={forensicPrimaryInput}
                  onChange={e => setForensicPrimaryInput(e.target.value)}
                  placeholder="Ex: EditorAlpha_SP ou Firebase UID..."
                  className="w-full px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Contas Suspeitas para Comparação (vírgula ou linha):
                </label>
                <input
                  type="text"
                  list="checkuser-accounts-datalist"
                  value={forensicSuspectsInput}
                  onChange={e => setForensicSuspectsInput(e.target.value)}
                  placeholder="Ex: ContaSecundaria1, ContaSecundaria2"
                  className="w-full px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono"
                />
              </div>
            </div>

            <datalist id="checkuser-accounts-datalist">
              {knownAccounts.map(acc => (
                <option key={acc.username} value={acc.username}>
                  {acc.editCount} edições{acc.isBlocked ? ' [Bloqueada]' : ''}
                </option>
              ))}
            </datalist>

            {/* Quick active account chips */}
            {knownAccounts.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-gray-200 dark:border-gray-800 text-[11px]">
                <span className="text-gray-500 font-medium">Contas recentes ativas:</span>
                {knownAccounts.slice(0, 8).map(acc => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => {
                      if (!forensicPrimaryInput.trim()) {
                        setForensicPrimaryInput(acc.username);
                      } else if (
                        forensicPrimaryInput.trim().toLowerCase() !== acc.username.toLowerCase()
                      ) {
                        const cur = forensicSuspectsInput
                          .split(/[,;\n]/)
                          .map(s => s.trim())
                          .filter(Boolean);
                        if (!cur.includes(acc.username)) {
                          setForensicSuspectsInput([...cur, acc.username].join(', '));
                        }
                      }
                    }}
                    className={`px-2 py-0.5 rounded border cursor-pointer transition-colors ${
                      acc.isBlocked
                        ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                        : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    {acc.username} ({acc.editCount})
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Account Profile Card */}
          {forensicAnalysis && (
            <div className="p-4 rounded border border-purple-300 dark:border-purple-800 bg-white dark:bg-gray-900 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 dark:border-gray-800 pb-3">
                <div className="space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-purple-600 dark:text-purple-400 font-bold">
                    Perfil Forense da Conta Principal
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100">
                      {forensicAnalysis.primaryProfile.username}
                    </h4>
                    {forensicAnalysis.primaryProfile.isBlocked && (
                      <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold uppercase">
                        Bloqueada
                      </span>
                    )}
                    {forensicAnalysis.primaryProfile.groups.map(g => (
                      <span
                        key={g}
                        className="px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-mono text-[10px]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] font-mono text-gray-500">
                    UIDs observados:{' '}
                    {forensicAnalysis.primaryProfile.resolvedUids.length > 0
                      ? forensicAnalysis.primaryProfile.resolvedUids.join(', ')
                      : 'nenhum UID registrado'}
                  </div>
                </div>

                {forensicAnalysis.comparisons.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyDraft}
                      className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 text-gray-700 dark:text-gray-200 font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedDraft ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedDraft ? 'Laudo copiado!' : 'Copiar Laudo Técnico'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenCaseFromForensics}
                      className="px-3 py-1.5 rounded bg-purple-700 hover:bg-purple-800 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Abrir Caso com este Laudo</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Primary metrics + 24h activity histogram */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-2.5 rounded bg-[#f8f9fa] dark:bg-gray-950 border border-gray-200 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">Edições na janela</div>
                  <div className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100">
                    {forensicAnalysis.primaryProfile.edits.length}
                  </div>
                </div>
                <div className="p-2.5 rounded bg-[#f8f9fa] dark:bg-gray-950 border border-gray-200 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">Páginas distintas</div>
                  <div className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100">
                    {forensicAnalysis.primaryProfile.editedPages.size}
                  </div>
                </div>
                <div className="p-2.5 rounded bg-[#f8f9fa] dark:bg-gray-950 border border-gray-200 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">Variação média / dif</div>
                  <div className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100">
                    {forensicAnalysis.primaryProfile.avgAbsByteDelta} B
                  </div>
                </div>
                <div className="p-2.5 rounded bg-[#f8f9fa] dark:bg-gray-950 border border-gray-200 dark:border-gray-800">
                  <div className="text-[10px] text-gray-500">Edições menores</div>
                  <div className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100">
                    {Math.round(forensicAnalysis.primaryProfile.minorEditRatio * 100)}%
                  </div>
                </div>
              </div>

              {/* 24h Distribution Bar Chart */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-purple-600" />
                  <span>Distribuição Horária de Edições (00h–23h)</span>
                </div>
                <div className="flex items-end gap-1 h-14 p-2 rounded bg-[#f8f9fa] dark:bg-gray-950 border border-gray-200 dark:border-gray-800">
                  {(() => {
                    const maxVal = Math.max(
                      1,
                      ...forensicAnalysis.primaryProfile.hourlyHistogram
                    );
                    return forensicAnalysis.primaryProfile.hourlyHistogram.map((count, hr) => (
                      <div
                        key={hr}
                        className="flex-1 flex flex-col items-center justify-end h-full"
                        title={`${String(hr).padStart(2, '0')}h: ${count} edição(ões)`}
                      >
                        <div
                          className={`w-full rounded-t ${
                            count > 0 ? 'bg-purple-600 dark:bg-purple-500' : 'bg-gray-200 dark:bg-gray-800'
                          }`}
                          style={{
                            height: `${count > 0 ? Math.max(18, Math.round((count / maxVal) * 100)) : 8}%`,
                          }}
                        />
                      </div>
                    ));
                  })()}
                </div>
                <div className="flex justify-between text-[9px] font-mono text-gray-400 px-1">
                  <span>00h</span>
                  <span>06h</span>
                  <span>12h</span>
                  <span>18h</span>
                  <span>23h</span>
                </div>
              </div>

              {/* Comparisons Results */}
              {forensicAnalysis.comparisons.length === 0 ? (
                <div className="p-4 rounded border border-dashed border-gray-300 dark:border-gray-700 text-center text-gray-500">
                  Informe uma ou mais contas suspeitas no campo acima para calcular correlação de UID, páginas em comum, proximidade temporal e janela horária.
                </div>
              ) : (
                <div className="space-y-4">
                  {forensicAnalysis.comparisons.map(comp => {
                    const confStyle = CONFIDENCE_STYLES[comp.confidence];
                    return (
                      <div
                        key={comp.suspectUsername}
                        className="p-4 rounded border border-indigo-200 dark:border-indigo-900 bg-[#f8f9fa] dark:bg-gray-950 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 dark:border-gray-800 pb-2.5">
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-gray-900 dark:text-gray-100">
                                {comp.primaryUsername} ↔ {comp.suspectUsername}
                              </span>
                              <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${confStyle.cls}`}>
                                {confStyle.label}
                              </span>
                              {comp.suspectProfile.isBlocked && (
                                <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold uppercase">
                                  Suspeita já bloqueada
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-gray-500">
                              UIDs de {comp.suspectUsername}:{' '}
                              {comp.suspectProfile.resolvedUids.join(', ') || 'nenhum UID'} ·{' '}
                              {comp.suspectProfile.edits.length} edição(ões) recente(s)
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-[10px] uppercase text-gray-500 font-semibold">
                              Índice de Correlação
                            </div>
                            <div
                              className={`text-xl font-mono font-bold ${
                                comp.score >= 70
                                  ? 'text-red-600 dark:text-red-400'
                                  : comp.score >= 40
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {comp.score}%
                            </div>
                          </div>
                        </div>

                        {/* Breakdown Signals */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {comp.signals.map((sig, i) => (
                            <div
                              key={i}
                              className={`p-2 rounded border text-[11px] ${
                                sig.severity === 'critical'
                                  ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
                                  : sig.severity === 'high'
                                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                                  : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300'
                              }`}
                            >
                              <div className="font-semibold">{sig.label}</div>
                              <div className="font-mono text-[10px] mt-0.5">{sig.valueText}</div>
                            </div>
                          ))}
                        </div>

                        {/* Shared Pages */}
                        {comp.sharedPages.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="font-semibold text-gray-800 dark:text-gray-200">
                              Páginas Editadas por Ambas as Contas ({comp.sharedPages.length}):
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {comp.sharedPages.slice(0, 12).map(sp => (
                                <button
                                  key={sp.pageId}
                                  type="button"
                                  onClick={() => navigateToPage(sp.pageId)}
                                  className="px-2 py-1 rounded bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 hover:border-indigo-500 text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <span className="text-[#0645ad] dark:text-[#6ba4ff] font-medium">
                                    {sp.pageTitle}
                                  </span>
                                  <span className="font-mono text-[10px] text-gray-500">
                                    ({sp.primaryEdits}/{sp.suspectEdits}
                                    {sp.minGapMinutes !== null ? ` · ${sp.minGapMinutes}m` : ''})
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Coincident Edit Timeline with Direct Diff Links */}
                        {comp.coincidentEdits.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="font-semibold text-gray-800 dark:text-gray-200">
                              Edições Temporalmente Próximas &amp; Difs ({comp.coincidentEdits.length}):
                            </div>
                            <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded bg-white dark:bg-gray-900 max-h-56 overflow-y-auto">
                              <table className="wikitable w-full text-left text-[11px]">
                                <thead>
                                  <tr className="bg-[#eaecf0] dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                                    <th className="p-2">Intervalo</th>
                                    <th className="p-2">Página</th>
                                    <th className="p-2">{comp.primaryUsername}</th>
                                    <th className="p-2">{comp.suspectUsername}</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                                  {comp.coincidentEdits.slice(0, 12).map((pair, idx) => (
                                    <tr key={idx}>
                                      <td className="p-2 font-mono whitespace-nowrap">
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                            pair.samePage && pair.gapMinutes <= 15
                                              ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                              : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                                          }`}
                                        >
                                          {pair.gapMinutes} min
                                        </span>
                                      </td>
                                      <td className="p-2">
                                        {pair.samePage ? (
                                          <button
                                            type="button"
                                            onClick={() => navigateToPage(pair.pageId)}
                                            className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-medium cursor-pointer"
                                          >
                                            {pair.pageTitle} (mesma página)
                                          </button>
                                        ) : (
                                          <span className="text-gray-500">Páginas distintas</span>
                                        )}
                                      </td>
                                      <td className="p-2">
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-mono text-[10px] text-gray-500">
                                            {new Date(pair.editA.timestamp).toLocaleTimeString('pt-BR')}
                                          </span>
                                          {pair.editA.revId && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                navigateToDiff(pair.editA.pageId, pair.editA.revId)
                                              }
                                              className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-semibold cursor-pointer"
                                            >
                                              Ver diff
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                      <td className="p-2">
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-mono text-[10px] text-gray-500">
                                            {new Date(pair.editB.timestamp).toLocaleTimeString('pt-BR')}
                                          </span>
                                          {pair.editB.revId && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                navigateToDiff(pair.editB.pageId, pair.editB.revId)
                                              }
                                              className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-semibold cursor-pointer"
                                            >
                                              Ver diff
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: RECENT CHANGES AUTOMATED SIGNAL RADAR                  */}
      {/* ================================================================= */}
      {activeSubTab === 'radar' && (
        <div className="space-y-3">
          <div className="p-3.5 rounded border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Radar className="w-4 h-4 text-purple-600" />
                <span>Detector Automático de Sinais em Mudanças Recentes</span>
              </h3>
              <p className="text-[11px] text-gray-600 dark:text-gray-400">
                Varredura automática das últimas {telemetry.recentChanges.length} edições no Firestore procurando colisões de UID e alternâncias rápidas na mesma página (&lt;= 30 min).
              </p>
            </div>
            <button
              type="button"
              onClick={loadTelemetry}
              disabled={loadingTelemetry}
              className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 text-gray-700 dark:text-gray-200 font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingTelemetry ? 'animate-spin' : ''}`} />
              <span>Reescanear</span>
            </button>
          </div>

          {anomalyAlerts.length === 0 ? (
            <div className="p-8 text-center rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-500">
              <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
              <p className="font-medium text-sm text-gray-800 dark:text-gray-200">
                Nenhuma colisão de UID ou alternância suspeita detectada nas edições recentes
              </p>
              <p className="text-[11px] mt-1">
                Você ainda pode cruzar quaisquer contas manualmente na aba Analisador Forense.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {anomalyAlerts.map(alert => (
                <div
                  key={alert.id}
                  className={`p-3.5 rounded border flex flex-wrap items-center justify-between gap-3 ${
                    alert.severity === 'critical'
                      ? 'bg-red-50/70 dark:bg-red-950/30 border-red-300 dark:border-red-800'
                      : alert.severity === 'high'
                      ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800'
                      : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700'
                  }`}
                >
                  <div className="space-y-1 flex-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          alert.severity === 'critical'
                            ? 'bg-red-600 text-white'
                            : alert.severity === 'high'
                            ? 'bg-amber-600 text-white'
                            : 'bg-blue-600 text-white'
                        }`}
                      >
                        {alert.severity === 'critical'
                          ? 'Crítico · Mesmo UID'
                          : alert.severity === 'high'
                          ? 'Alto'
                          : 'Atenção'}
                      </span>
                      <span className="font-bold text-gray-900 dark:text-gray-100">
                        {alert.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-700 dark:text-gray-300">
                      {alert.description}
                    </p>
                    <div className="text-[10px] font-mono text-gray-500">
                      {new Date(alert.timestamp).toLocaleString('pt-BR')}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openInForensicAnalyzer(
                          alert.accountA,
                          alert.accountB ? [alert.accountB] : []
                        )
                      }
                      className="px-2.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      <span>Cruzar no Forense</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSuspectedMaster(alert.accountA);
                        setSuspectedPuppetsInput(alert.accountB || '');
                        setEvidence(alert.description);
                        setReason(alert.title);
                        setCheckType(
                          alert.kind === 'shared_uid'
                            ? 'edicao_nao_declarada'
                            : 'guerra_edicoes'
                        );
                        setShowNewModal(true);
                      }}
                      className="px-2.5 py-1.5 rounded border border-purple-300 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-200 font-semibold cursor-pointer"
                    >
                      Abrir Caso
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: NOVA INVESTIGAÇÃO */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded-lg max-w-xl w-full p-5 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 pb-2">
              <h3 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Search className="w-5 h-5 text-purple-600" />
                <span>Abrir Pedido de Verificação de Contas</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateCase} className="space-y-3">
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Categoria da Verificação:
                </label>
                <select
                  value={checkType}
                  onChange={e => setCheckType(e.target.value as CheckUserCategory)}
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded p-2 text-xs text-gray-900 dark:text-gray-100"
                >
                  <option value="analise_comportamental">Análise comportamental / temporal</option>
                  <option value="evasao_bloqueio">Evasão de bloqueio</option>
                  <option value="manipulacao_votacao">Manipulação de votação / consenso</option>
                  <option value="guerra_edicoes">Guerra de edições (R3R)</option>
                  <option value="edicao_nao_declarada">Edição múltipla não declarada</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Conta Principal Suspeita (Puppetmaster) *
                </label>
                <input
                  type="text"
                  required
                  list="checkuser-accounts-datalist"
                  value={suspectedMaster}
                  onChange={e => setSuspectedMaster(e.target.value)}
                  placeholder="Nome de usuário da conta de controle..."
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded p-2 text-xs text-gray-900 dark:text-gray-100"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Contas Fantoche Suspeitas (separadas por vírgula ou linha) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={suspectedPuppetsInput}
                  onChange={e => setSuspectedPuppetsInput(e.target.value)}
                  placeholder="Exemplo: UsuarioTeste1, EditorSecundario_123, ContaB"
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded p-2 text-xs text-gray-900 dark:text-gray-100 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Evidências Técnicas e Comportamentais *
                </label>
                <textarea
                  rows={4}
                  required
                  value={evidence}
                  onChange={e => setEvidence(e.target.value)}
                  placeholder="Difs de edição, UIDs, horários coincidentes de atividade, padrões de sumário de edição..."
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded p-2 text-xs text-gray-900 dark:text-gray-100 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Justificativa / Motivação
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder="Ex: Guerra de edições em artigo protegido, manipulação de votação de eliminação..."
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded p-2 text-xs text-gray-900 dark:text-gray-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-200 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:text-gray-200 rounded font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Clock className="w-3.5 h-3.5 animate-spin" />}
                  <span>Submeter Investigação</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
