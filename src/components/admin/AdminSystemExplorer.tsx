import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Clock,
  ExternalLink,
  FileCheck2,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  LayoutGrid,
  List,
  Lock,
  MessageSquare,
  Scale,
  Search,
  ShieldAlert,
  Siren,
  Unlock,
  UserSearch,
} from 'lucide-react';
import { useWiki } from '../../context/WikiContext';
import {
  ADMIN_DISCUSSION_CATEGORY_LABELS,
  subscribeToAdminDiscussions,
} from '../../services/adminDiscussionService';
import {
  PRIVACY_REQUEST_LABELS,
  subscribeToAllPrivacyRequests,
} from '../../services/privacyService';
import {
  subscribeToArbComCases,
  subscribeToCheckUserCases,
  subscribeToUCoCReports,
  subscribeToUnblockRequests,
} from '../../services/wikiService';
import {
  AdminDiscussionTopic,
  ArbComCase,
  CheckUserCase,
  PrivacyRequestRecord,
  UCoCCategory,
  UCoCReport,
  UnblockRequest,
} from '../../types/wiki';

export type AdminExplorerTabTarget =
  | 'manage'
  | 'bots'
  | 'protected_pages'
  | 'logs'
  | 'users'
  | 'checkuser'
  | 'lgpd'
  | 'admin_discussion'
  | 'unblock'
  | 'arbcom'
  | 'ucoc'
  | 'seo'
  | 'database';

export type SystemAdminFolderId =
  | 'sistema'
  | 'sistema/administracao'
  | 'sistema/administracao/arbcom'
  | 'sistema/administracao/checkuser'
  | 'sistema/administracao/desbloqueio'
  | 'sistema/administracao/lgpd'
  | 'sistema/administracao/emergencia'
  | 'sistema/extensoes';

interface FolderMeta {
  id: SystemAdminFolderId;
  name: string;
  shortName: string;
  parentId: SystemAdminFolderId | null;
  description: string;
  fileHint: string;
  accentClass: string;
  targetTab?: AdminExplorerTabTarget;
  wikiPageSlug?: string;
}

const FOLDER_TREE: Record<SystemAdminFolderId, FolderMeta> = {
  sistema: {
    id: 'sistema',
    name: 'Sistema',
    shortName: 'Sistema',
    parentId: null,
    description: 'Diretório principal do sistema WikiWazzimaGiygg',
    fileHint: 'Pastas principais',
    accentClass: 'text-amber-500',
  },
  'sistema/administracao': {
    id: 'sistema/administracao',
    name: 'Administração',
    shortName: 'Administração',
    parentId: 'sistema',
    description: 'Central de pastas de pedidos, documentos de governança e plantão administrativo',
    fileHint: '5 pastas de pedidos',
    accentClass: 'text-purple-600 dark:text-purple-400',
  },
  'sistema/administracao/arbcom': {
    id: 'sistema/administracao/arbcom',
    name: 'Conselho de Arbitragem (ArbCom)',
    shortName: 'ArbCom',
    parentId: 'sistema/administracao',
    description: 'Petições arbitrais (.arb) e acórdãos publicados (.acordao) do Conselho de Arbitragem',
    fileHint: 'Documentos .arb · .acordao',
    accentClass: 'text-purple-600 dark:text-purple-400',
    targetTab: 'arbcom',
    wikiPageSlug: 'Wiki:Conselho_de_Arbitragem',
  },
  'sistema/administracao/checkuser': {
    id: 'sistema/administracao/checkuser',
    name: 'Gestão de Verificação de Contas & Correlação Automática',
    shortName: 'Verificação & Correlação',
    parentId: 'sistema/administracao',
    description: 'Pedidos de verificação (.chk) e dossiês de correlação automática de contas (.correl)',
    fileHint: 'Documentos .chk · .correl',
    accentClass: 'text-indigo-600 dark:text-indigo-400',
    targetTab: 'checkuser',
    wikiPageSlug: 'Especial:CheckUser',
  },
  'sistema/administracao/desbloqueio': {
    id: 'sistema/administracao/desbloqueio',
    name: 'Avaliação de Desbloqueio (Revisão de Sanções)',
    shortName: 'Desbloqueio / Sanções',
    parentId: 'sistema/administracao',
    description: 'Apelações de desbloqueio (.apelo) e revisões de sanções encerradas (.rev)',
    fileHint: 'Documentos .apelo · .rev',
    accentClass: 'text-blue-600 dark:text-blue-400',
    targetTab: 'unblock',
    wikiPageSlug: 'Wiki:Discussão_de_bloqueio',
  },
  'sistema/administracao/lgpd': {
    id: 'sistema/administracao/lgpd',
    name: 'Central de Solicitações de Exclusão (LGPD / Oversight)',
    shortName: 'Exclusão (LGPD / Oversight)',
    parentId: 'sistema/administracao',
    description: 'Protocolos LGPD Art. 18 (.lgpd) e remoções urgentes Oversight / Marco Civil (.ovr)',
    fileHint: 'Documentos .lgpd · .ovr',
    accentClass: 'text-emerald-600 dark:text-emerald-400',
    targetTab: 'lgpd',
    wikiPageSlug: 'Especial:Privacidade',
  },
  'sistema/administracao/emergencia': {
    id: 'sistema/administracao/emergencia',
    name: 'Contato de Emergência & Plantão 24/7',
    shortName: 'Emergência & Plantão 24/7',
    parentId: 'sistema/administracao',
    description: 'Ocorrências críticas de conduta/privacidade (.emg) e pautas de plantão interno (.plt)',
    fileHint: 'Documentos .emg · .plt',
    accentClass: 'text-rose-600 dark:text-rose-400',
    targetTab: 'ucoc',
    wikiPageSlug: 'Especial:Denúncias',
  },
  'sistema/extensoes': {
    id: 'sistema/extensoes',
    name: 'Extensões',
    shortName: 'Extensões',
    parentId: 'sistema',
    description: 'Atalho para o explorador de extensões e aplicativos executáveis de bots',
    fileHint: 'Especial:Extensões',
    accentClass: 'text-sky-600 dark:text-sky-400',
    wikiPageSlug: 'Especial:Extensões',
  },
};

const REQUEST_FOLDER_IDS: SystemAdminFolderId[] = [
  'sistema/administracao/arbcom',
  'sistema/administracao/checkuser',
  'sistema/administracao/desbloqueio',
  'sistema/administracao/lgpd',
  'sistema/administracao/emergencia',
];

type DocumentKind =
  | 'arbcom'
  | 'checkuser'
  | 'desbloqueio'
  | 'lgpd'
  | 'emergencia_ucoc'
  | 'emergencia_plantao';

interface AdminDocumentItem {
  id: string;
  folderId: SystemAdminFolderId;
  kind: DocumentKind;
  fileName: string;
  extension: string;
  title: string;
  typeLabel: string;
  statusKey: string;
  statusLabel: string;
  statusTone: 'amber' | 'blue' | 'purple' | 'emerald' | 'rose' | 'slate';
  priorityLabel?: string;
  requesterOrAuthor: string;
  targetOrParty?: string;
  createdAt: string;
  updatedAt?: string;
  sizeKb: number;
  summaryText: string;
  secondaryLabel?: string;
  secondaryText?: string;
  metaLine: string;
  targetTab: AdminExplorerTabTarget;
  wikiPageSlug?: string;
  votesSummary?: string;
  correlationScore?: number;
  rawId: string;
}

const STATUS_TONE_CLASSES: Record<AdminDocumentItem['statusTone'], string> = {
  amber: 'text-amber-700 dark:text-amber-400',
  blue: 'text-blue-700 dark:text-blue-400',
  purple: 'text-purple-700 dark:text-purple-400',
  emerald: 'text-emerald-700 dark:text-emerald-400',
  rose: 'text-rose-700 dark:text-rose-400',
  slate: 'text-slate-600 dark:text-slate-400',
};

const URGENT_UCOC_CATEGORIES: UCoCCategory[] = [
  'doxxing',
  'assedio_perseguicao',
  'assedio',
  'discriminacao_odio',
  'discriminacao',
  'abuso_de_poder',
  'incitacao_ao_odio',
  'vandalismo_psicologico',
];

function sanitizeFileSegment(value: string, maxLen = 28): string {
  const cleaned = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (cleaned || 'Documento').slice(0, maxLen);
}

function estimateSizeKb(parts: Array<string | undefined | null>): number {
  const totalChars = parts.reduce((acc, p) => acc + (p ? p.length : 0), 0);
  return Math.max(4, Math.round(totalChars / 110) + 3);
}

function getShortId(id: string): string {
  return id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'DOC';
}

function getArbComStatusInfo(status: ArbComCase['status']): {
  label: string;
  tone: AdminDocumentItem['statusTone'];
} {
  switch (status) {
    case 'aberto':
    case 'admissibilidade':
      return { label: 'Aberto', tone: 'amber' };
    case 'instrucao':
    case 'deliberacao':
    case 'em_deliberacao':
      return { label: 'Em deliberação', tone: 'purple' };
    case 'decidido':
      return { label: 'Decidido', tone: 'emerald' };
    case 'rejeitado':
      return { label: 'Rejeitado', tone: 'rose' };
    default:
      return { label: 'Arquivado', tone: 'slate' };
  }
}

function getCheckUserStatusInfo(status: CheckUserCase['status']): {
  label: string;
  tone: AdminDocumentItem['statusTone'];
} {
  switch (status) {
    case 'aberto':
    case 'investigando':
      return { label: 'Em investigação', tone: 'amber' };
    case 'confirmado_fantoche':
      return { label: 'Fantoche confirmado', tone: 'rose' };
    case 'inocente':
      return { label: 'Inocente', tone: 'emerald' };
    case 'inconclusivo':
      return { label: 'Inconclusivo', tone: 'blue' };
    default:
      return { label: 'Encerrado', tone: 'slate' };
  }
}

function getUnblockStatusInfo(status: UnblockRequest['status']): {
  label: string;
  tone: AdminDocumentItem['statusTone'];
} {
  switch (status) {
    case 'pendente':
      return { label: 'Pendente', tone: 'amber' };
    case 'em_discussao':
      return { label: 'Em discussão', tone: 'blue' };
    case 'aprovado':
      return { label: 'Aprovado', tone: 'emerald' };
    case 'rejeitado':
    case 'recusado':
      return { label: 'Bloqueio mantido', tone: 'rose' };
    default:
      return { label: 'Encerrado', tone: 'slate' };
  }
}

function getLgpdStatusInfo(status: PrivacyRequestRecord['status']): {
  label: string;
  tone: AdminDocumentItem['statusTone'];
} {
  switch (status) {
    case 'recebida':
      return { label: 'Recebida', tone: 'blue' };
    case 'em_analise':
      return { label: 'Em análise', tone: 'amber' };
    case 'atendida':
      return { label: 'Atendida', tone: 'emerald' };
    case 'indeferida':
      return { label: 'Indeferida', tone: 'rose' };
    default:
      return { label: 'Recebida', tone: 'slate' };
  }
}

function getUCoCCategoryLabel(cat: UCoCCategory): string {
  switch (cat) {
    case 'doxxing':
      return 'Doxxing / Privacidade';
    case 'assedio':
    case 'assedio_perseguicao':
      return 'Assédio / Perseguição';
    case 'discriminacao':
    case 'discriminacao_odio':
      return 'Discriminação / Ódio';
    case 'abuso_de_poder':
      return 'Abuso de poder';
    case 'guerra_de_edicoes':
      return 'Guerra de edições';
    case 'incitacao_ao_odio':
      return 'Incitamento ao ódio';
    case 'vandalismo_psicologico':
      return 'Vandalismo psicológico';
    default:
      return 'Ocorrência UCoC';
  }
}

function getUCoCStatusInfo(status: UCoCReport['status']): {
  label: string;
  tone: AdminDocumentItem['statusTone'];
} {
  switch (status) {
    case 'pendente':
      return { label: 'Urgente / Pendente', tone: 'rose' };
    case 'em_analise':
    case 'sob_analise':
      return { label: 'Em atendimento', tone: 'amber' };
    case 'resolvido':
    case 'sancionado':
      return { label: 'Resolvido', tone: 'emerald' };
    case 'improcedente':
      return { label: 'Improcedente', tone: 'slate' };
    default:
      return { label: 'Arquivado', tone: 'slate' };
  }
}

export interface AdminSystemExplorerProps {
  initialFolder?: SystemAdminFolderId;
  onOpenTab?: (tab: AdminExplorerTabTarget) => void;
  title?: string;
}

export const AdminSystemExplorer: React.FC<AdminSystemExplorerProps> = ({
  initialFolder = 'sistema/administracao',
  onOpenTab,
  title = 'Explorador de Pedidos e Documentos',
}) => {
  const { isBureaucrat, isAdmin, currentUser, loginWithGoogle, navigateToPage } = useWiki();
  const isStaff = isBureaucrat || isAdmin;

  const [currentFolder, setCurrentFolder] = useState<SystemAdminFolderId>(initialFolder);
  const [history, setHistory] = useState<SystemAdminFolderId[]>([initialFolder]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'details' | 'grid'>('details');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'abertos' | 'concluidos'>('todos');
  const [selectedFolderId, setSelectedFolderId] = useState<SystemAdminFolderId | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  // Real Firestore data
  const [arbComCases, setArbComCases] = useState<ArbComCase[]>([]);
  const [checkUserCases, setCheckUserCases] = useState<CheckUserCase[]>([]);
  const [unblockRequests, setUnblockRequests] = useState<UnblockRequest[]>([]);
  const [privacyRequests, setPrivacyRequests] = useState<PrivacyRequestRecord[]>([]);
  const [ucocReports, setUcocReports] = useState<UCoCReport[]>([]);
  const [adminDiscussions, setAdminDiscussions] = useState<AdminDiscussionTopic[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCurrentFolder(initialFolder);
    setHistory([initialFolder]);
    setHistoryIdx(0);
  }, [initialFolder]);

  useEffect(() => {
    let settled = false;
    const markReady = () => {
      if (!settled) {
        settled = true;
        setLoading(false);
      }
    };

    const unsubArbCom = subscribeToArbComCases(items => {
      setArbComCases(items);
      markReady();
    });
    const unsubCheckUser = subscribeToCheckUserCases(items => {
      setCheckUserCases(items);
      markReady();
    });
    const unsubUnblock = subscribeToUnblockRequests(items => {
      setUnblockRequests(items);
      markReady();
    });
    const unsubUcoc = subscribeToUCoCReports(items => {
      setUcocReports(items);
      markReady();
    });

    const unsubLgpd = isStaff
      ? subscribeToAllPrivacyRequests(items => {
          setPrivacyRequests(items);
          markReady();
        })
      : (() => {
          setPrivacyRequests([]);
          return () => {};
        })();

    const unsubDiscussions = isStaff
      ? subscribeToAdminDiscussions(items => {
          setAdminDiscussions(items);
          markReady();
        })
      : (() => {
          setAdminDiscussions([]);
          return () => {};
        })();

    const timer = setTimeout(markReady, 2000);

    return () => {
      clearTimeout(timer);
      unsubArbCom();
      unsubCheckUser();
      unsubUnblock();
      unsubUcoc();
      unsubLgpd();
      unsubDiscussions();
    };
  }, [isStaff]);

  // Convert real Firestore records into adapted document files per folder
  const allDocuments = useMemo<AdminDocumentItem[]>(() => {
    const docs: AdminDocumentItem[] = [];

    // 1. Conselho de Arbitragem (ArbCom)
    for (const c of arbComCases) {
      const hasRuling = Boolean(c.decision || c.finalDecision) && c.status === 'decidido';
      const ext = hasRuling ? '.acordao' : '.arb';
      const info = getArbComStatusInfo(c.status);
      const summary = c.summary || c.description || 'Sem resumo registrado.';
      const decision = c.decision || c.finalDecision;
      const remediesText = c.remedies && c.remedies.length > 0 ? `\n\nRemédios:\n- ${c.remedies.join('\n- ')}` : '';
      docs.push({
        id: `arbcom:${c.id}`,
        folderId: 'sistema/administracao/arbcom',
        kind: 'arbcom',
        fileName: `ARB_${getShortId(c.id)}_${sanitizeFileSegment(c.title)}${ext}`,
        extension: ext,
        title: c.title,
        typeLabel: hasRuling ? 'Acórdão Arbitral' : 'Petição Arbitral',
        statusKey: c.status,
        statusLabel: info.label,
        statusTone: info.tone,
        requesterOrAuthor: c.plaintiff,
        targetOrParty: c.respondent,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        sizeKb: estimateSizeKb([c.title, summary, c.evidence, decision, remediesText]),
        summaryText: summary,
        secondaryLabel: decision ? 'Acórdão e Remédios' : 'Evidências e Difs',
        secondaryText: decision ? `${decision}${remediesText}` : c.evidence || 'Nenhuma evidência anexada.',
        metaLine: `${c.plaintiff} vs. ${c.respondent}`,
        targetTab: 'arbcom',
        wikiPageSlug: 'Wiki:Conselho_de_Arbitragem',
        rawId: c.id,
      });
    }

    // 2. Gestão de Verificação de Contas & Correlação Automática
    for (const c of checkUserCases) {
      const hasScore = typeof c.correlationScore === 'number';
      const ext = hasScore ? '.correl' : '.chk';
      const info = getCheckUserStatusInfo(c.status);
      const master = c.suspectedMaster || c.primarySuspect || 'Conta';
      const puppets = (c.suspectedPuppets || []).filter(Boolean);
      docs.push({
        id: `checkuser:${c.id}`,
        folderId: 'sistema/administracao/checkuser',
        kind: 'checkuser',
        fileName: `CHK_${getShortId(c.id)}_${sanitizeFileSegment(master)}${ext}`,
        extension: ext,
        title: c.title || `Verificação: ${master}`,
        typeLabel: hasScore ? 'Dossiê de Correlação' : 'Pedido de Verificação',
        statusKey: c.status,
        statusLabel: info.label,
        statusTone: info.tone,
        requesterOrAuthor: c.requestedBy || c.openedBy || 'Administração',
        targetOrParty: puppets.length > 0 ? `${master} (+${puppets.length})` : master,
        createdAt: c.timestamp,
        updatedAt: c.updatedAt,
        sizeKb: estimateSizeKb([c.reason, c.evidence, c.verdictNotes, puppets.join(', ')]),
        summaryText: c.reason || 'Verificação de possíveis contas múltiplas / correlação comportamental.',
        secondaryLabel: c.verdictNotes ? 'Parecer Oficial' : 'Evidências e Difs',
        secondaryText: c.verdictNotes || c.evidence || 'Sem evidências anexadas.',
        metaLine: puppets.length > 0 ? `Suspeitas: ${puppets.join(', ')}` : `Principal: ${master}`,
        targetTab: 'checkuser',
        wikiPageSlug: 'Especial:CheckUser',
        correlationScore: c.correlationScore,
        rawId: c.id,
      });
    }

    // 3. Avaliação de Desbloqueio (Revisão de Sanções)
    for (const r of unblockRequests) {
      const isClosed = ['aprovado', 'rejeitado', 'recusado', 'encerrado'].includes(r.status);
      const ext = isClosed ? '.rev' : '.apelo';
      const info = getUnblockStatusInfo(r.status);
      const userName = r.userName || r.username || 'Usuário';
      const votes = r.votes || [];
      const up = votes.filter(v => v.vote === 'desbloquear').length;
      const down = votes.filter(v => v.vote === 'manter_bloqueio').length;
      const neutral = votes.filter(v => v.vote === 'neutro').length;
      docs.push({
        id: `desbloqueio:${r.id}`,
        folderId: 'sistema/administracao/desbloqueio',
        kind: 'desbloqueio',
        fileName: `REV_${getShortId(r.id)}_${sanitizeFileSegment(userName)}${ext}`,
        extension: ext,
        title: `Revisão de sanção: ${userName}`,
        typeLabel: isClosed ? 'Revisão de Sanção' : 'Apelação de Desbloqueio',
        statusKey: r.status,
        statusLabel: info.label,
        statusTone: info.tone,
        requesterOrAuthor: userName,
        targetOrParty: r.reviewedBy || 'Comunidade / Burocracia',
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        sizeKb: estimateSizeKb([r.blockReason, r.appealReason, r.verdictNote, JSON.stringify(votes)]),
        summaryText: r.appealReason,
        secondaryLabel: r.verdictNote ? 'Parecer Burocrático' : 'Motivo Original do Bloqueio',
        secondaryText: r.verdictNote || r.blockReason,
        metaLine: `Bloqueio: ${r.blockReason}`,
        votesSummary: `${up} favor · ${down} manter · ${neutral} neutro`,
        targetTab: 'unblock',
        wikiPageSlug: 'Wiki:Discussão_de_bloqueio',
        rawId: r.id,
      });
    }

    // 4. Central de Solicitações de Exclusão (LGPD / Oversight) — staff only per PII rules
    if (isStaff) {
      for (const req of privacyRequests) {
        const isOversight =
          req.type === 'marco_civil_art19' || req.type === 'marco_civil_art21';
        const ext = isOversight ? '.ovr' : '.lgpd';
        const info = getLgpdStatusInfo(req.status);
        docs.push({
          id: `lgpd:${req.id}`,
          folderId: 'sistema/administracao/lgpd',
          kind: 'lgpd',
          fileName: `${isOversight ? 'OVR' : 'LGPD'}_${getShortId(req.id)}_${sanitizeFileSegment(req.requesterName)}${ext}`,
          extension: ext,
          title: `${PRIVACY_REQUEST_LABELS[req.type] || req.type}`,
          typeLabel: isOversight ? 'Oversight / Marco Civil' : 'Solicitação LGPD',
          statusKey: req.status,
          statusLabel: info.label,
          statusTone: info.tone,
          priorityLabel: req.type === 'marco_civil_art21' ? 'Urgente (Art. 21)' : undefined,
          requesterOrAuthor: req.requesterName,
          targetOrParty: req.targetUrlOrPage || req.requesterEmail || 'Dados do titular',
          createdAt: req.createdAt,
          updatedAt: req.updatedAt,
          sizeKb: estimateSizeKb([req.details, req.responseNote, req.targetUrlOrPage]),
          summaryText: req.details,
          secondaryLabel: req.responseNote ? 'Despacho do DPO' : 'Alvo / URL Indicada',
          secondaryText:
            req.responseNote || req.targetUrlOrPage || 'Nenhuma página específica informada.',
          metaLine: req.requesterEmail
            ? `${req.requesterName} · ${req.requesterEmail}`
            : req.requesterName,
          targetTab: 'lgpd',
          wikiPageSlug: 'Especial:Privacidade',
          rawId: req.id,
        });
      }
    }

    // 5. Contato de Emergência & Plantão 24/7
    for (const rep of ucocReports) {
      const isUrgentCat = URGENT_UCOC_CATEGORIES.includes(rep.category);
      const isOpen = ['pendente', 'em_analise', 'sob_analise'].includes(rep.status);
      const info = getUCoCStatusInfo(rep.status);
      const reporter = rep.reporter || rep.reporterUser || 'Colaborador';
      docs.push({
        id: `ucoc:${rep.id}`,
        folderId: 'sistema/administracao/emergencia',
        kind: 'emergencia_ucoc',
        fileName: `EMG_${getShortId(rep.id)}_${sanitizeFileSegment(rep.reportedUser)}.emg`,
        extension: '.emg',
        title: `${getUCoCCategoryLabel(rep.category)}: ${rep.reportedUser}`,
        typeLabel: isUrgentCat && isOpen ? 'Emergência Prioritária (UCoC)' : 'Ocorrência de Conduta (UCoC)',
        statusKey: rep.status,
        statusLabel: info.label,
        statusTone: info.tone,
        priorityLabel: isUrgentCat && isOpen ? 'Prioridade alta' : undefined,
        requesterOrAuthor: reporter,
        targetOrParty: rep.reportedUser,
        createdAt: rep.createdAt,
        updatedAt: rep.updatedAt,
        sizeKb: estimateSizeKb([rep.description, rep.evidence, rep.resolution]),
        summaryText: rep.description,
        secondaryLabel: rep.resolution ? 'Resolução Registrada' : 'Evidências e Difs',
        secondaryText: rep.resolution || rep.evidence || 'Nenhuma evidência anexada.',
        metaLine: `Denunciante: ${reporter} · Denunciado: ${rep.reportedUser}`,
        targetTab: 'ucoc',
        wikiPageSlug: 'Especial:Denúncias',
        rawId: rep.id,
      });
    }

    if (isStaff) {
      for (const topic of adminDiscussions) {
        const isPriority = topic.category === 'seguranca' || topic.category === 'bloqueios';
        const statusTone: AdminDocumentItem['statusTone'] =
          topic.status === 'aberto'
            ? 'amber'
            : topic.status === 'em_votacao'
            ? 'purple'
            : topic.status === 'resolvido'
            ? 'emerald'
            : 'slate';
        const statusLabel =
          topic.status === 'aberto'
            ? 'Plantão aberto'
            : topic.status === 'em_votacao'
            ? 'Em votação'
            : topic.status === 'resolvido'
            ? 'Resolvido'
            : 'Arquivado';
        docs.push({
          id: `plantao:${topic.id}`,
          folderId: 'sistema/administracao/emergencia',
          kind: 'emergencia_plantao',
          fileName: `PLT_${getShortId(topic.id)}_${sanitizeFileSegment(topic.title)}.plt`,
          extension: '.plt',
          title: topic.title,
          typeLabel: `Pauta de Plantão (${ADMIN_DISCUSSION_CATEGORY_LABELS[topic.category] || topic.category})`,
          statusKey: topic.status,
          statusLabel,
          statusTone,
          priorityLabel: isPriority && topic.status === 'aberto' ? 'Segurança / Plantão' : undefined,
          requesterOrAuthor: `${topic.author} (${topic.authorRole})`,
          targetOrParty: `${(topic.replies || []).length} resposta(s)`,
          createdAt: topic.createdAt,
          updatedAt: topic.updatedAt,
          sizeKb: estimateSizeKb([topic.title, topic.content, JSON.stringify(topic.replies || [])]),
          summaryText: topic.content,
          secondaryLabel: 'Última atividade / Respostas',
          secondaryText:
            topic.replies && topic.replies.length > 0
              ? topic.replies
                  .slice(-2)
                  .map(rep => `${rep.author}: ${rep.content}`)
                  .join('\n\n')
              : 'Nenhuma resposta registrada nesta pauta.',
          metaLine: `${ADMIN_DISCUSSION_CATEGORY_LABELS[topic.category] || topic.category} · ${(topic.replies || []).length} resposta(s)`,
          targetTab: 'admin_discussion',
          wikiPageSlug: 'Especial:Discussão_Administrativa',
          rawId: topic.id,
        });
      }
    }

    return docs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [arbComCases, checkUserCases, unblockRequests, privacyRequests, ucocReports, adminDiscussions, isStaff]);

  const navigateToFolder = (nextFolder: SystemAdminFolderId) => {
    if (nextFolder === 'sistema/extensoes') {
      navigateToPage('Especial:Extensões');
      return;
    }
    if (nextFolder === currentFolder) return;
    const nextHistory = history.slice(0, historyIdx + 1);
    nextHistory.push(nextFolder);
    setHistory(nextHistory);
    setHistoryIdx(nextHistory.length - 1);
    setCurrentFolder(nextFolder);
    setSelectedFolderId(null);
  };

  const canGoBack = historyIdx > 0;
  const canGoForward = historyIdx < history.length - 1;
  const parentFolder = FOLDER_TREE[currentFolder].parentId;

  const handleBack = () => {
    if (!canGoBack) return;
    const idx = historyIdx - 1;
    setHistoryIdx(idx);
    setCurrentFolder(history[idx]);
    setSelectedFolderId(null);
  };

  const handleForward = () => {
    if (!canGoForward) return;
    const idx = historyIdx + 1;
    setHistoryIdx(idx);
    setCurrentFolder(history[idx]);
    setSelectedFolderId(null);
  };

  const handleUp = () => {
    if (parentFolder) navigateToFolder(parentFolder);
  };

  const breadcrumbs = useMemo(() => {
    const chain: FolderMeta[] = [];
    let cursor: SystemAdminFolderId | null = currentFolder;
    while (cursor) {
      chain.unshift(FOLDER_TREE[cursor]);
      cursor = FOLDER_TREE[cursor].parentId;
    }
    return chain;
  }, [currentFolder]);

  const childFolders = useMemo(() => {
    return (Object.values(FOLDER_TREE) as FolderMeta[]).filter(f => f.parentId === currentFolder);
  }, [currentFolder]);

  const getFolderItemCount = (folderId: SystemAdminFolderId): number => {
    if (folderId === 'sistema') return 2;
    if (folderId === 'sistema/administracao') return REQUEST_FOLDER_IDS.length;
    if (folderId === 'sistema/extensoes') return 0;
    return allDocuments.filter(d => d.folderId === folderId).length;
  };

  const isDocClosed = (doc: AdminDocumentItem) =>
    [
      'decidido',
      'rejeitado',
      'recusado',
      'arquivado',
      'encerrado',
      'inocente',
      'confirmado_fantoche',
      'aprovado',
      'atendida',
      'indeferida',
      'resolvido',
      'sancionado',
      'improcedente',
    ].includes(doc.statusKey);

  const filesInCurrentFolder = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list: AdminDocumentItem[] = [];

    if (REQUEST_FOLDER_IDS.includes(currentFolder)) {
      list = allDocuments.filter(d => d.folderId === currentFolder);
    } else if (q || statusFilter !== 'todos') {
      // Allow searching across all Sistema / Administração documents directly from parent folders
      list = allDocuments;
    }

    return list.filter(doc => {
      if (statusFilter === 'abertos' && isDocClosed(doc)) return false;
      if (statusFilter === 'concluidos' && !isDocClosed(doc)) return false;
      if (!q) return true;
      return (
        doc.fileName.toLowerCase().includes(q) ||
        doc.title.toLowerCase().includes(q) ||
        doc.typeLabel.toLowerCase().includes(q) ||
        doc.requesterOrAuthor.toLowerCase().includes(q) ||
        (doc.targetOrParty || '').toLowerCase().includes(q) ||
        doc.summaryText.toLowerCase().includes(q) ||
        doc.statusLabel.toLowerCase().includes(q)
      );
    });
  }, [allDocuments, currentFolder, searchQuery, statusFilter]);

  useEffect(() => {
    if (filesInCurrentFolder.length === 0) {
      setSelectedDocId(null);
      return;
    }
    if (!selectedDocId || !filesInCurrentFolder.some(d => d.id === selectedDocId)) {
      setSelectedDocId(filesInCurrentFolder[0].id);
    }
  }, [filesInCurrentFolder, selectedDocId]);

  const selectedDoc = useMemo(
    () => filesInCurrentFolder.find(d => d.id === selectedDocId) || null,
    [filesInCurrentFolder, selectedDocId]
  );

  const handleOpenDocumentTarget = (doc: AdminDocumentItem) => {
    if (onOpenTab) {
      onOpenTab(doc.targetTab);
    } else if (doc.wikiPageSlug) {
      navigateToPage(doc.wikiPageSlug);
    }
  };

  const renderDocumentIcon = (doc: AdminDocumentItem, sizeClass = 'w-4 h-4') => {
    switch (doc.kind) {
      case 'arbcom':
        return <Scale className={`${sizeClass} text-purple-600 dark:text-purple-400 shrink-0`} />;
      case 'checkuser':
        return <UserSearch className={`${sizeClass} text-indigo-600 dark:text-indigo-400 shrink-0`} />;
      case 'desbloqueio':
        return <Unlock className={`${sizeClass} text-blue-600 dark:text-blue-400 shrink-0`} />;
      case 'lgpd':
        return doc.extension === '.ovr' ? (
          <ShieldAlert className={`${sizeClass} text-amber-600 dark:text-amber-400 shrink-0`} />
        ) : (
          <FileCheck2 className={`${sizeClass} text-emerald-600 dark:text-emerald-400 shrink-0`} />
        );
      case 'emergencia_ucoc':
        return <Siren className={`${sizeClass} text-rose-600 dark:text-rose-400 shrink-0`} />;
      case 'emergencia_plantao':
        return <MessageSquare className={`${sizeClass} text-amber-600 dark:text-amber-400 shrink-0`} />;
      default:
        return <FileText className={`${sizeClass} text-slate-500 shrink-0`} />;
    }
  };

  const isLgpdRestricted = currentFolder === 'sistema/administracao/lgpd' && !isStaff;

  return (
    <div className="border border-[#a2a9b1] dark:border-slate-800 rounded bg-white dark:bg-slate-950 overflow-hidden text-xs">
      {/* OS Window Title Bar */}
      <div className="px-3 py-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <HardDrive className="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </span>
          <span className="text-slate-400" aria-hidden="true">·</span>
          <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
            {allDocuments.length} documento(s) · 5 pastas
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

      {/* Navigation, Address Breadcrumb & Search Toolbar */}
      <div className="px-3 py-2 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 shrink-0">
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

        {/* Clickable Breadcrumb */}
        <nav
          aria-label="Caminho de diretórios do sistema"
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

        {/* Search & Status Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[190px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Pesquisar documentos..."
              className="w-full pl-8 pr-2.5 py-1 text-[11px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded focus:outline-hidden focus:border-blue-600 text-slate-900 dark:text-slate-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'todos' | 'abertos' | 'concluidos')}
            className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100"
          >
            <option value="todos">Todos os status</option>
            <option value="abertos">Abertos / Em análise</option>
            <option value="concluidos">Concluídos / Arquivados</option>
          </select>
        </div>
      </div>

      {/* Main 3-Pane OS Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[460px]">
        {/* Left Directory Tree Sidebar */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-2.5 space-y-1">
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

          {/* Level 1: Administração */}
          <div className="pl-3 space-y-1">
            <button
              type="button"
              onClick={() => navigateToFolder('sistema/administracao')}
              className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left cursor-pointer transition-colors ${
                currentFolder === 'sistema/administracao'
                  ? 'bg-blue-600 text-white font-medium'
                  : 'text-slate-800 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                {currentFolder === 'sistema/administracao' ? (
                  <FolderOpen className="w-4 h-4 shrink-0" />
                ) : (
                  <Folder className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                )}
                <span className="truncate">Administração</span>
              </span>
              <span className="text-[10px] font-mono tabular-nums opacity-75">
                {REQUEST_FOLDER_IDS.length}
              </span>
            </button>

            {/* Level 2: 5 Petition / Request Folders */}
            <div className="pl-3 space-y-0.5">
              {REQUEST_FOLDER_IDS.map(folderId => {
                const meta = FOLDER_TREE[folderId];
                const active = currentFolder === folderId;
                const count = getFolderItemCount(folderId);
                return (
                  <button
                    key={folderId}
                    type="button"
                    onClick={() => navigateToFolder(folderId)}
                    title={meta.name}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-[11px] text-left cursor-pointer transition-colors ${
                      active
                        ? 'bg-blue-600 text-white font-medium'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      {active ? (
                        <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Folder className={`w-3.5 h-3.5 shrink-0 ${meta.accentClass}`} />
                      )}
                      <span className="truncate">{meta.shortName}</span>
                    </span>
                    <span className="text-[10px] font-mono tabular-nums opacity-75 shrink-0">
                      {folderId === 'sistema/administracao/lgpd' && !isStaff ? (
                        <Lock className="w-3 h-3" />
                      ) : (
                        count
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Sibling shortcut: Extensões */}
            <button
              type="button"
              onClick={() => navigateToPage('Especial:Extensões')}
              className="w-full flex items-center justify-between px-2 py-1.5 rounded text-left cursor-pointer text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
              title="Abrir Sistema > Extensões"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Folder className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="truncate">Extensões</span>
              </span>
              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
            </button>
          </div>
        </aside>

        {/* Center Pane: Subfolders & Documents */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="truncate">{FOLDER_TREE[currentFolder].description}</span>
            <span className="font-mono tabular-nums shrink-0">
              {childFolders.length > 0 ? `${childFolders.length} pasta(s) · ` : ''}
              {filesInCurrentFolder.length} arq.
            </span>
          </div>

          <div className="flex-1 p-2.5 overflow-auto max-h-[540px]">
            {loading ? (
              <div className="py-12 text-center text-slate-500 dark:text-slate-400">
                <Clock className="w-6 h-6 mx-auto mb-2 animate-spin text-blue-600" />
                <span>Sincronizando pastas e documentos...</span>
              </div>
            ) : isLgpdRestricted ? (
              <div className="p-5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 space-y-2.5 text-amber-900 dark:text-amber-200">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Pasta restrita à equipe administrativa / DPO</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Os protocolos desta pasta contêm dados pessoais protegidos (LGPD Art. 18 e isolamento de PII). Entre com conta de Administrador ou Burocrata para visualizar e despachar os documentos.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {currentUser.isAnonymous && (
                    <button
                      type="button"
                      onClick={loginWithGoogle}
                      className="px-2.5 py-1 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-[11px] font-medium cursor-pointer"
                    >
                      Entrar com Conta Administrativa
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigateToPage('Especial:Privacidade')}
                    className="px-2.5 py-1 rounded border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-200 text-[11px] font-medium cursor-pointer"
                  >
                    Abrir Central de Privacidade
                  </button>
                </div>
              </div>
            ) : childFolders.length === 0 && filesInCurrentFolder.length === 0 ? (
              <div className="py-10 px-4 text-center text-slate-500 dark:text-slate-400 space-y-3">
                <FolderOpen className="w-8 h-8 mx-auto text-slate-400" />
                <div className="space-y-1">
                  <p className="font-medium text-slate-700 dark:text-slate-300">
                    Nenhum documento encontrado nesta pasta
                  </p>
                  <p className="text-[11px]">
                    {currentFolder === 'sistema/administracao/emergencia'
                      ? 'Não há ocorrências de emergência (UCoC) ou pautas de plantão registradas para os filtros atuais.'
                      : 'Nenhum pedido corresponde ao filtro ou pesquisa atual.'}
                  </p>
                </div>
                {FOLDER_TREE[currentFolder].targetTab && (
                  <button
                    type="button"
                    onClick={() => {
                      const tab = FOLDER_TREE[currentFolder].targetTab;
                      if (onOpenTab && tab) onOpenTab(tab);
                      else if (FOLDER_TREE[currentFolder].wikiPageSlug) {
                        navigateToPage(FOLDER_TREE[currentFolder].wikiPageSlug!);
                      }
                    }}
                    className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir módulo completo</span>
                  </button>
                )}
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {childFolders.map(folder => {
                  const isFolderSelected = selectedFolderId === folder.id;
                  const count = getFolderItemCount(folder.id);
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setSelectedFolderId(folder.id)}
                      onDoubleClick={() => navigateToFolder(folder.id)}
                      title="Clique duas vezes para abrir a pasta"
                      className={`p-2.5 rounded border text-left cursor-pointer transition-colors flex flex-col justify-between gap-2 ${
                        isFolderSelected
                          ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500'
                          : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <Folder className={`w-6 h-6 ${folder.accentClass}`} />
                        <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {folder.id === 'sistema/extensoes'
                            ? 'Atalho'
                            : folder.id === 'sistema/administracao/lgpd' && !isStaff
                            ? 'Restrita'
                            : count}
                        </span>
                      </div>
                      <div className="w-full min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                          {folder.name}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {folder.fileHint}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {filesInCurrentFolder.map(doc => {
                  const active = selectedDocId === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setSelectedFolderId(null);
                        setSelectedDocId(doc.id);
                      }}
                      onDoubleClick={() => handleOpenDocumentTarget(doc)}
                      title="Clique para inspecionar · Clique duas vezes para abrir no módulo"
                      className={`p-2.5 rounded border text-left cursor-pointer transition-colors flex flex-col justify-between gap-1.5 ${
                        active
                          ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        {renderDocumentIcon(doc, 'w-6 h-6')}
                        <span className="text-[10px] font-mono tabular-nums text-slate-500">
                          {doc.sizeKb} KB
                        </span>
                      </div>
                      <div className="w-full min-w-0">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {doc.fileName}
                        </div>
                        <div className={`text-[10px] truncate ${STATUS_TONE_CLASSES[doc.statusTone]}`}>
                          {doc.statusLabel}
                        </div>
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
                      <th className="py-2 px-2.5 font-semibold">Nome / Documento</th>
                      <th className="py-2 px-2.5 font-semibold">Tipo</th>
                      <th className="py-2 px-2.5 font-semibold">Status</th>
                      <th className="py-2 px-2.5 font-semibold text-right">Tamanho</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {childFolders.map(folder => {
                      const isFolderSelected = selectedFolderId === folder.id;
                      const count = getFolderItemCount(folder.id);
                      return (
                        <tr
                          key={folder.id}
                          onClick={() => setSelectedFolderId(folder.id)}
                          onDoubleClick={() => navigateToFolder(folder.id)}
                          className={`cursor-pointer transition-colors ${
                            isFolderSelected
                              ? 'bg-blue-50 dark:bg-blue-950/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                          }`}
                        >
                          <td className="py-2 px-2.5 font-medium text-slate-900 dark:text-slate-100">
                            <div className="flex items-center gap-2 min-w-0">
                              <Folder className={`w-4 h-4 shrink-0 ${folder.accentClass}`} />
                              <div className="min-w-0">
                                <div className="truncate">{folder.name}</div>
                                <div className="text-[10px] text-slate-500 truncate">
                                  {folder.fileHint}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2 px-2.5 text-slate-500 whitespace-nowrap">
                            Pasta
                          </td>
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                navigateToFolder(folder.id);
                              }}
                              className="text-blue-700 dark:text-blue-400 hover:underline cursor-pointer text-[11px]"
                            >
                              {folder.id === 'sistema/extensoes' ? 'Ir para pasta' : 'Abrir'}
                            </button>
                          </td>
                          <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {folder.id === 'sistema/extensoes'
                              ? '—'
                              : folder.id === 'sistema/administracao/lgpd' && !isStaff
                              ? 'Restrita'
                              : `${count} itens`}
                          </td>
                        </tr>
                      );
                    })}

                    {filesInCurrentFolder.map(doc => {
                      const active = selectedDocId === doc.id;
                      return (
                        <tr
                          key={doc.id}
                          onClick={() => {
                            setSelectedFolderId(null);
                            setSelectedDocId(doc.id);
                          }}
                          onDoubleClick={() => handleOpenDocumentTarget(doc)}
                          className={`cursor-pointer transition-colors ${
                            active
                              ? 'bg-blue-50 dark:bg-blue-950/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                          }`}
                        >
                          <td className="py-2 px-2.5">
                            <div className="flex items-center gap-2 min-w-0">
                              {renderDocumentIcon(doc)}
                              <div className="min-w-0">
                                <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {doc.fileName}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                  {doc.title}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2 px-2.5 text-slate-700 dark:text-slate-300 whitespace-nowrap text-[11px]">
                            {doc.typeLabel}
                          </td>
                          <td className={`py-2 px-2.5 whitespace-nowrap text-[11px] font-medium ${STATUS_TONE_CLASSES[doc.statusTone]}`}>
                            {doc.statusLabel}
                          </td>
                          <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {doc.sizeKb} KB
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

        {/* Right Document / Folder Properties Inspector Pane */}
        <div className="lg:col-span-4 p-3 bg-slate-50/40 dark:bg-slate-900/20 overflow-auto max-h-[540px]">
          {selectedDoc ? (
            <div className="space-y-3">
              <div className="pb-2.5 border-b border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="flex items-start gap-2">
                  {renderDocumentIcon(selectedDoc, 'w-5 h-5 mt-0.5')}
                  <div className="min-w-0 flex-1">
                    <div className="font-mono font-bold text-slate-900 dark:text-slate-100 break-all">
                      {selectedDoc.fileName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {selectedDoc.typeLabel}
                      {selectedDoc.priorityLabel ? ` · ${selectedDoc.priorityLabel}` : ''}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1">
                  <span className={STATUS_TONE_CLASSES[selectedDoc.statusTone]}>
                    {selectedDoc.statusLabel}
                  </span>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {selectedDoc.sizeKb} KB
                  </span>
                  <span className="text-slate-400" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {new Date(selectedDoc.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>

              {/* Metadata */}
              <div className="space-y-1.5 text-[11px] border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedDoc.title}
                </div>
                <div className="text-slate-600 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Origem:</span>{' '}
                  {selectedDoc.requesterOrAuthor}
                </div>
                {selectedDoc.targetOrParty && (
                  <div className="text-slate-600 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Destino / Parte:</span>{' '}
                    {selectedDoc.targetOrParty}
                  </div>
                )}
                {typeof selectedDoc.correlationScore === 'number' && (
                  <div className="font-mono tabular-nums text-indigo-700 dark:text-indigo-300 font-semibold">
                    Correlação automática: {selectedDoc.correlationScore}%
                  </div>
                )}
                {selectedDoc.votesSummary && (
                  <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    Votos: {selectedDoc.votesSummary}
                  </div>
                )}
                <div className="text-[10px] font-mono text-slate-400 break-all">
                  ID: {selectedDoc.rawId}
                </div>
              </div>

              {/* Primary Document Text */}
              <div className="space-y-1">
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  Conteúdo do pedido:
                </div>
                <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed max-h-36 overflow-y-auto">
                  {selectedDoc.summaryText}
                </div>
              </div>

              {/* Secondary Text */}
              {selectedDoc.secondaryText && (
                <div className="space-y-1">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    {selectedDoc.secondaryLabel || 'Anexo / Despacho'}:
                  </div>
                  <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed max-h-32 overflow-y-auto">
                    {selectedDoc.secondaryText}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenDocumentTarget(selectedDoc)}
                  className="flex-1 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir e gerenciar</span>
                </button>
                {selectedDoc.wikiPageSlug && (
                  <button
                    type="button"
                    onClick={() => navigateToPage(selectedDoc.wikiPageSlug!)}
                    className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Ver página
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="pb-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <FolderOpen className={`w-5 h-5 shrink-0 ${FOLDER_TREE[currentFolder].accentClass}`} />
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {FOLDER_TREE[currentFolder].name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {FOLDER_TREE[currentFolder].fileHint}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                {FOLDER_TREE[currentFolder].description}
              </p>

              {currentFolder === 'sistema/administracao/emergencia' && (
                <div className="p-2.5 rounded border border-rose-200 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/20 text-[11px] text-rose-900 dark:text-rose-200 space-y-1.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Canais oficiais de emergência &amp; plantão</span>
                  </div>
                  <p className="leading-relaxed">
                    Ocorrências graves (exposição de dados, assédio ou abuso de poder) são encaminhadas pelo registro UCoC e pela fila de coordenação administrativa.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => (onOpenTab ? onOpenTab('ucoc') : navigateToPage('Especial:Denúncias'))}
                      className="px-2 py-1 rounded bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-medium cursor-pointer"
                    >
                      Denúncias UCoC
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenTab
                          ? onOpenTab('admin_discussion')
                          : navigateToPage('Especial:Discussão_Administrativa')
                      }
                      className="px-2 py-1 rounded border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-800 dark:text-rose-200 text-[10px] font-medium cursor-pointer"
                    >
                      Plantão Administrativo
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToPage('Especial:Privacidade')}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[10px] font-medium cursor-pointer"
                    >
                      Privacidade / Art. 21
                    </button>
                  </div>
                </div>
              )}

              {FOLDER_TREE[currentFolder].targetTab && (
                <button
                  type="button"
                  onClick={() => {
                    const tab = FOLDER_TREE[currentFolder].targetTab;
                    if (onOpenTab && tab) onOpenTab(tab);
                    else if (FOLDER_TREE[currentFolder].wikiPageSlug) {
                      navigateToPage(FOLDER_TREE[currentFolder].wikiPageSlug!);
                    }
                  }}
                  className="w-full px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir painel completo desta pasta</span>
                </button>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                Selecione um documento na lista para visualizar seu resumo, metadados e ações, ou clique duas vezes em uma pasta para abri-la.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
