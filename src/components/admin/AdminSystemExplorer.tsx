import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  ChevronRight,
  Clock,
  Cpu,
  Database,
  DownloadCloud,
  ExternalLink,
  FileCheck2,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  Globe,
  HardDrive,
  History,
  LayoutGrid,
  List,
  Lock,
  MessageSquare,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Unlock,
  UserCheck,
  UserSearch,
  Users,
} from 'lucide-react';
import { useWiki } from '../../context/WikiContext';
import {
  ADMIN_DISCUSSION_CATEGORY_LABELS,
  subscribeToAdminDiscussions,
} from '../../services/adminDiscussionService';
import {
  hasReevaluationTemplate,
  hasWikimediaAlertTemplate,
  WIKIMEDIA_BOT_UPDATE_ID,
} from '../../services/botVerificationService';
import {
  BACKUP_COLLECTION_CATALOG,
  getFirebaseProjectMeta,
  subscribeToAdminAuditLogs,
} from '../../services/firebaseAdminService';
import {
  PRIVACY_REQUEST_LABELS,
  subscribeToAllPrivacyRequests,
} from '../../services/privacyService';
import {
  subscribeToAllPages,
  subscribeToAllUserRights,
  subscribeToArbComCases,
  subscribeToBureaucratLogs,
  subscribeToCheckUserCases,
  subscribeToPageProtectionLogs,
  subscribeToProtectedPages,
  subscribeToUCoCReports,
  subscribeToUnblockRequests,
} from '../../services/wikiService';
import {
  AdminAuditLogEntry,
  AdminDiscussionTopic,
  ArbComCase,
  BureaucratLogEntry,
  CheckUserCase,
  PageProtectionLogEntry,
  PrivacyRequestRecord,
  UCoCCategory,
  UCoCReport,
  UnblockRequest,
  UserRightsRecord,
  WikiPage,
} from '../../types/wiki';
import { SITE_SEO_METADATA } from '../../utils/seo';
import {
  ADMIN_FOLDER_TREE,
  AdminExplorerTabTarget,
  AdminFolderMeta,
  ALL_ADMIN_SUBFOLDER_IDS,
  AVAILABLE_ADMIN_GROUPS,
  CONFIG_FOLDER_IDS,
  REQUEST_FOLDER_IDS,
  SystemAdminFolderId,
} from './adminSystemTree';

export type { AdminExplorerTabTarget, SystemAdminFolderId };

type DocumentKind =
  | 'arbcom'
  | 'checkuser'
  | 'desbloqueio'
  | 'lgpd'
  | 'emergencia_ucoc'
  | 'emergencia_plantao'
  | 'direito_grupo'
  | 'usuario_direito'
  | 'bot_exec'
  | 'bot_relatorio'
  | 'discussao_admin'
  | 'pagina_protegida'
  | 'log_protecao'
  | 'log_burocrata'
  | 'seo_config'
  | 'db_config'
  | 'db_collection'
  | 'db_audit'
  | 'tool_import_web'
  | 'tool_import_data';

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
  directNavigateOnly?: boolean;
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
  return Math.max(2, Math.round(totalChars / 110) + 2);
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

function safeFormatDate(dateInput?: string): string {
  if (!dateInput) return 'Sistema';
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return 'Sistema';
  return parsed.toLocaleDateString('pt-BR');
}

export interface AdminSystemExplorerProps {
  initialFolder?: SystemAdminFolderId;
  onOpenTab?: (tab: AdminExplorerTabTarget) => void;
  title?: string;
}

export const AdminSystemExplorer: React.FC<AdminSystemExplorerProps> = ({
  initialFolder = 'sistema/administracao',
  onOpenTab,
  title = 'Explorador do Sistema — Administração',
}) => {
  const { isBureaucrat, isAdmin, currentUser, settings, loginWithGoogle, navigateToPage } =
    useWiki();
  const isStaff = isBureaucrat || isAdmin;
  const projectMeta = useMemo(() => getFirebaseProjectMeta(), []);

  const [currentFolder, setCurrentFolder] = useState<SystemAdminFolderId>(initialFolder);
  const [history, setHistory] = useState<SystemAdminFolderId[]>([initialFolder]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'details' | 'grid'>('details');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'abertos' | 'concluidos'>('todos');
  const [selectedFolderId, setSelectedFolderId] = useState<SystemAdminFolderId | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  // Real Firestore data — requests & governance
  const [arbComCases, setArbComCases] = useState<ArbComCase[]>([]);
  const [checkUserCases, setCheckUserCases] = useState<CheckUserCase[]>([]);
  const [unblockRequests, setUnblockRequests] = useState<UnblockRequest[]>([]);
  const [privacyRequests, setPrivacyRequests] = useState<PrivacyRequestRecord[]>([]);
  const [ucocReports, setUcocReports] = useState<UCoCReport[]>([]);
  const [adminDiscussions, setAdminDiscussions] = useState<AdminDiscussionTopic[]>([]);

  // Real Firestore data — remaining admin categories & settings
  const [allRights, setAllRights] = useState<UserRightsRecord[]>([]);
  const [bureaucratLogs, setBureaucratLogs] = useState<BureaucratLogEntry[]>([]);
  const [protectedPages, setProtectedPages] = useState<WikiPage[]>([]);
  const [protectionLogs, setProtectionLogs] = useState<PageProtectionLogEntry[]>([]);
  const [allPages, setAllPages] = useState<WikiPage[]>([]);
  const [adminAuditLogs, setAdminAuditLogs] = useState<AdminAuditLogEntry[]>([]);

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
    const unsubRights = subscribeToAllUserRights(items => {
      setAllRights(items);
      markReady();
    });
    const unsubLogs = subscribeToBureaucratLogs(items => {
      setBureaucratLogs(items);
      markReady();
    });
    const unsubProtected = subscribeToProtectedPages(items => {
      setProtectedPages(items);
      markReady();
    });
    const unsubProtLogs = subscribeToPageProtectionLogs(items => {
      setProtectionLogs(items);
      markReady();
    });
    const unsubPages = subscribeToAllPages(items => {
      setAllPages(items);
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

    const unsubAdminAudit = isStaff
      ? subscribeToAdminAuditLogs(items => {
          setAdminAuditLogs(items);
          markReady();
        }, 25)
      : (() => {
          setAdminAuditLogs([]);
          return () => {};
        })();

    const timer = setTimeout(markReady, 2000);

    return () => {
      clearTimeout(timer);
      unsubArbCom();
      unsubCheckUser();
      unsubUnblock();
      unsubUcoc();
      unsubRights();
      unsubLogs();
      unsubProtected();
      unsubProtLogs();
      unsubPages();
      unsubLgpd();
      unsubDiscussions();
      unsubAdminAudit();
    };
  }, [isStaff]);

  // Convert real Firestore records & active configurations into OS file entries per folder
  const allDocuments = useMemo<AdminDocumentItem[]>(() => {
    const docs: AdminDocumentItem[] = [];
    const nowIso = new Date().toISOString();

    // 1. Conselho de Arbitragem (ArbCom)
    for (const c of arbComCases) {
      const hasRuling = Boolean(c.decision || c.finalDecision) && c.status === 'decidido';
      const ext = hasRuling ? '.acordao' : '.arb';
      const info = getArbComStatusInfo(c.status);
      const summary = c.summary || c.description || 'Sem resumo registrado.';
      const decision = c.decision || c.finalDecision;
      const remediesText =
        c.remedies && c.remedies.length > 0 ? `\n\nRemédios:\n- ${c.remedies.join('\n- ')}` : '';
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
        secondaryText: decision
          ? `${decision}${remediesText}`
          : c.evidence || 'Nenhuma evidência anexada.',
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
        summaryText:
          c.reason || 'Verificação de possíveis contas múltiplas / correlação comportamental.',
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

    // 4. Central de Solicitações de Exclusão (LGPD / Oversight) — staff only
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
        typeLabel:
          isUrgentCat && isOpen ? 'Emergência Prioritária (UCoC)' : 'Ocorrência de Conduta (UCoC)',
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

    // 6. Atribuir Direitos & Permissões (.grp)
    for (const grp of AVAILABLE_ADMIN_GROUPS) {
      const membersCount = allRights.filter(r => r.groups.includes(grp.id)).length;
      docs.push({
        id: `grupo:${grp.id}`,
        folderId: 'sistema/administracao/direitos',
        kind: 'direito_grupo',
        fileName: `GRP_${sanitizeFileSegment(grp.id)}.grp`,
        extension: '.grp',
        title: grp.name,
        typeLabel: 'Definição de Grupo',
        statusKey: grp.id === 'bloqueado' ? 'restrito' : 'ativo',
        statusLabel: `${membersCount} conta(s)`,
        statusTone: grp.id === 'bloqueado' ? 'rose' : grp.id === 'burocrata' ? 'purple' : 'blue',
        requesterOrAuthor: 'Sistema de Privilégios',
        targetOrParty: `Identificador: ${grp.id}`,
        createdAt: nowIso,
        sizeKb: estimateSizeKb([grp.name, grp.description, grp.powers.join(', ')]),
        summaryText: grp.description,
        secondaryLabel: 'Permissões e Capacidades',
        secondaryText: grp.powers.map(p => `• ${p}`).join('\n'),
        metaLine: `${membersCount} conta(s) neste grupo`,
        targetTab: 'manage',
        rawId: grp.id,
      });
    }

    // 7. Grupos & Diretório de Usuários (.usr)
    for (const rec of allRights) {
      const isBlocked = rec.groups.includes('bloqueado');
      const isHighPriv = rec.groups.includes('burocrata') || rec.groups.includes('administrador');
      docs.push({
        id: `usuario:${rec.uid}`,
        folderId: 'sistema/administracao/usuarios',
        kind: 'usuario_direito',
        fileName: `USR_${sanitizeFileSegment(rec.username)}.usr`,
        extension: '.usr',
        title: rec.username,
        typeLabel: 'Perfil de Direitos',
        statusKey: isBlocked ? 'bloqueado' : 'ativo',
        statusLabel: rec.groups.join(', ') || 'confirmado',
        statusTone: isBlocked ? 'rose' : isHighPriv ? 'purple' : 'emerald',
        requesterOrAuthor: rec.updatedBy || 'Burocrata',
        targetOrParty: rec.email || `UID: ${rec.uid}`,
        createdAt: rec.updatedAt || nowIso,
        sizeKb: estimateSizeKb([rec.username, rec.email, rec.groups.join(', ')]),
        summaryText: `Grupos atribuídos no Firestore: ${rec.groups.join(', ') || 'nenhum grupo especial'}.`,
        secondaryLabel: 'Gestão de Conta e Segurança',
        secondaryText:
          'Abra o painel completo para alterar privilégios ou redefinir o vínculo do Google Autenticador (2FA) deste utilizador.',
        metaLine: `Atualizado por ${rec.updatedBy || 'Burocrata'}`,
        targetTab: 'users',
        wikiPageSlug: `Usuário:${rec.username}`,
        rawId: rec.uid,
      });
    }

    // 8. Patrulha de Bots (.bot executáveis + .rpt artigos sinalizados)
    const botExecutables = [
      {
        id: 'recentes',
        fileName: 'PatrulhaRecentes.bot',
        title: 'Scanner de Mudanças Recentes',
        desc: 'Analisa as edições recentes da wiki em busca de artigos duplicados, vandalismo ou falta de critério enciclopédico.',
      },
      {
        id: 'completa',
        fileName: 'PatrulhaCompleta.bot',
        title: 'Scanner Completo da Wiki',
        desc: 'Executa verificação integral sobre todos os artigos do domínio principal e insere {{Reavaliar_conteúdo}} quando necessário.',
      },
      {
        id: 'duplicados',
        fileName: 'BotAntiDuplicados.bot',
        title: 'Bot Anti-Duplicados',
        desc: 'Detecta similaridade de títulos e textos entre páginas do domínio principal para sinalização preventiva.',
      },
      {
        id: 'vandalismo',
        fileName: 'BotAntiVandalismo.bot',
        title: 'Bot Anti-Vandalismo',
        desc: 'Identifica ofensas, spam promocional e trechos HTML/script potencialmente maliciosos em revisões.',
      },
      {
        id: 'criterios',
        fileName: 'BotVerificadorCriterios.bot',
        title: 'Bot Verificador de Critérios',
        desc: 'Avalia estrutura enciclopédica mínima, tamanho e qualidade de artigos recém-publicados.',
      },
      {
        id: 'wikimedia',
        fileName: 'BotVerificadorWikimedia.bot',
        title: `Bot Verificador Wikimedia (${WIKIMEDIA_BOT_UPDATE_ID})`,
        desc: `Detecta possível uso não permitido de dados ou links da Wikimedia Foundation e insere {{Alerta_Wikimedia}} no topo do artigo (${WIKIMEDIA_BOT_UPDATE_ID}).`,
      },
    ];

    for (const bot of botExecutables) {
      docs.push({
        id: `bot_exec:${bot.id}`,
        folderId: 'sistema/administracao/bots',
        kind: 'bot_exec',
        fileName: bot.fileName,
        extension: '.bot',
        title: bot.title,
        typeLabel: 'Executável de Bot',
        statusKey: 'pronto',
        statusLabel: 'Pronto para executar',
        statusTone: bot.id === 'wikimedia' ? 'amber' : 'blue',
        requesterOrAuthor:
          bot.id === 'wikimedia' ? `Update ${WIKIMEDIA_BOT_UPDATE_ID}` : 'Sistema de Patrulha',
        targetOrParty: `${allPages.length} página(s) indexadas`,
        createdAt: nowIso,
        sizeKb: estimateSizeKb([bot.fileName, bot.title, bot.desc]) + 18,
        summaryText: bot.desc,
        secondaryLabel: 'Execução',
        secondaryText: 'Abra o painel completo de Patrulha de Bots para iniciar a varredura.',
        metaLine:
          bot.id === 'wikimedia' ? `Update ${WIKIMEDIA_BOT_UPDATE_ID}` : 'Aplicativo executável',
        targetTab: 'bots',
        rawId: bot.id,
      });
    }

    const flaggedPages = allPages.filter(p => hasReevaluationTemplate(p.content));
    for (const page of flaggedPages) {
      docs.push({
        id: `bot_rpt:${page.slug}`,
        folderId: 'sistema/administracao/bots',
        kind: 'bot_relatorio',
        fileName: `RPT_${sanitizeFileSegment(page.slug)}.rpt`,
        extension: '.rpt',
        title: `Sinalizado: ${page.title}`,
        typeLabel: 'Relatório de Reavaliação',
        statusKey: 'aberto',
        statusLabel: 'Aguardando revisão',
        statusTone: 'amber',
        requesterOrAuthor: page.author || 'Colaborador',
        targetOrParty: page.slug,
        createdAt: page.updatedAt || nowIso,
        sizeKb: estimateSizeKb([page.title, page.content.slice(0, 800)]),
        summaryText: `Artigo marcado com a predefinição superior {{Reavaliar_conteúdo}}.`,
        secondaryLabel: 'Prévia do conteúdo',
        secondaryText: page.content.slice(0, 320),
        metaLine: `Slug: ${page.slug}`,
        targetTab: 'bots',
        wikiPageSlug: page.slug,
        rawId: page.slug,
      });
    }

    const wikimediaAlertPages = allPages.filter(p => hasWikimediaAlertTemplate(p.content));
    for (const page of wikimediaAlertPages) {
      docs.push({
        id: `bot_wma:${page.slug}`,
        folderId: 'sistema/administracao/bots',
        kind: 'bot_relatorio',
        fileName: `WMA_${sanitizeFileSegment(page.slug)}.wma`,
        extension: '.wma',
        title: `Alerta Wikimedia: ${page.title}`,
        typeLabel: `Conformidade (${WIKIMEDIA_BOT_UPDATE_ID})`,
        statusKey: 'aberto',
        statusLabel: 'Revisão Wikimedia',
        statusTone: 'rose',
        requesterOrAuthor: `BotVerificadorWikimedia (${WIKIMEDIA_BOT_UPDATE_ID})`,
        targetOrParty: page.slug,
        createdAt: page.updatedAt || nowIso,
        sizeKb: estimateSizeKb([page.title, page.content.slice(0, 800)]),
        summaryText: `Artigo com alerta {{Alerta_Wikimedia}} inserido por possível uso não permitido de dados da Wikimedia Foundation (${WIKIMEDIA_BOT_UPDATE_ID}).`,
        secondaryLabel: 'Prévia do conteúdo',
        secondaryText: page.content.slice(0, 320),
        metaLine: `Update ${WIKIMEDIA_BOT_UPDATE_ID} · ${page.slug}`,
        targetTab: 'bots',
        wikiPageSlug: page.slug,
        rawId: `${WIKIMEDIA_BOT_UPDATE_ID}:${page.slug}`,
      });
    }

    // 9. Discussão de Administradores (.ata / .vot) — staff only
    if (isStaff) {
      for (const topic of adminDiscussions) {
        const isVote = topic.status === 'em_votacao';
        const ext = isVote ? '.vot' : '.ata';
        const statusTone: AdminDocumentItem['statusTone'] =
          topic.status === 'aberto'
            ? 'blue'
            : topic.status === 'em_votacao'
            ? 'purple'
            : topic.status === 'resolvido'
            ? 'emerald'
            : 'slate';
        const statusLabel =
          topic.status === 'aberto'
            ? 'Aberto'
            : topic.status === 'em_votacao'
            ? 'Em votação'
            : topic.status === 'resolvido'
            ? 'Resolvido'
            : 'Arquivado';
        docs.push({
          id: `disc_admin:${topic.id}`,
          folderId: 'sistema/administracao/discussoes',
          kind: 'discussao_admin',
          fileName: `${isVote ? 'VOT' : 'ATA'}_${getShortId(topic.id)}_${sanitizeFileSegment(topic.title)}${ext}`,
          extension: ext,
          title: topic.title,
          typeLabel: isVote ? 'Pauta de Votação' : 'Ata Administrativa',
          statusKey: topic.status,
          statusLabel,
          statusTone,
          requesterOrAuthor: `${topic.author} (${topic.authorRole})`,
          targetOrParty: `${(topic.replies || []).length} resposta(s)`,
          createdAt: topic.createdAt,
          updatedAt: topic.updatedAt,
          sizeKb: estimateSizeKb([topic.title, topic.content, JSON.stringify(topic.replies || [])]),
          summaryText: topic.content,
          secondaryLabel: 'Últimas respostas',
          secondaryText:
            topic.replies && topic.replies.length > 0
              ? topic.replies
                  .slice(-2)
                  .map(rep => `${rep.author}: ${rep.content}`)
                  .join('\n\n')
              : 'Nenhuma resposta registrada.',
          metaLine: ADMIN_DISCUSSION_CATEGORY_LABELS[topic.category] || topic.category,
          targetTab: 'admin_discussion',
          wikiPageSlug: 'Especial:Discussão_Administrativa',
          rawId: topic.id,
        });
      }
    }

    // 10. Páginas Protegidas (.lock + .plog)
    for (const page of protectedPages) {
      const level = page.protectionLevel || (page.isLocked ? 'locked' : 'unprotected');
      docs.push({
        id: `lock:${page.slug}`,
        folderId: 'sistema/administracao/protegidas',
        kind: 'pagina_protegida',
        fileName: `LOCK_${sanitizeFileSegment(page.slug)}.lock`,
        extension: '.lock',
        title: page.title,
        typeLabel: level === 'locked' ? 'Bloqueio Total' : 'Semiproteção',
        statusKey: level,
        statusLabel: level === 'locked' ? 'Bloqueada' : 'Semiprotegida',
        statusTone: level === 'locked' ? 'rose' : 'amber',
        requesterOrAuthor: page.protectedBy || 'Administrador',
        targetOrParty:
          page.protectionExpiry && page.protectionExpiry !== 'infinity'
            ? `Expira em ${safeFormatDate(page.protectionExpiry)}`
            : 'Permanente',
        createdAt: page.updatedAt || nowIso,
        sizeKb: estimateSizeKb([page.title, page.slug, page.protectionReason]),
        summaryText: page.protectionReason || 'Sem motivo registrado.',
        secondaryLabel: 'Endereço da página',
        secondaryText: `Slug: ${page.slug}\nNível: ${level}`,
        metaLine: `Por ${page.protectedBy || 'Administrador'}`,
        targetTab: 'protected_pages',
        wikiPageSlug: page.slug,
        rawId: page.slug,
      });
    }

    for (const plog of protectionLogs.slice(0, 40)) {
      docs.push({
        id: `plog:${plog.id || plog.timestamp}`,
        folderId: 'sistema/administracao/protegidas',
        kind: 'log_protecao',
        fileName: `PLOG_${sanitizeFileSegment(plog.pageSlug)}_${getShortId(String(plog.timestamp))}.plog`,
        extension: '.plog',
        title: `${plog.action}: ${plog.pageTitle}`,
        typeLabel: 'Log de Proteção',
        statusKey: 'concluido',
        statusLabel: `${plog.previousLevel} → ${plog.newLevel}`,
        statusTone:
          plog.action === 'protect' ? 'rose' : plog.action === 'unprotect' ? 'emerald' : 'blue',
        requesterOrAuthor: plog.performedBy,
        targetOrParty: plog.pageSlug,
        createdAt: new Date(plog.timestamp).toISOString(),
        sizeKb: estimateSizeKb([plog.pageTitle, plog.reason, plog.newLevel]),
        summaryText: plog.reason || 'Alteração de nível de proteção registrada.',
        metaLine: `${plog.previousLevel} → ${plog.newLevel}`,
        targetTab: 'protected_pages',
        wikiPageSlug: plog.pageSlug,
        rawId: String(plog.id || plog.timestamp),
      });
    }

    // 11. Registo de Auditoria (Bureaucrat Log) (.log)
    for (const entry of bureaucratLogs) {
      const added = (entry.addedGroups || []).map(g => `+${g}`);
      const removed = (entry.removedGroups || []).map(g => `-${g}`);
      const diff = [...added, ...removed].join(' ') || 'Sem alteração';
      docs.push({
        id: `blog:${entry.id || entry.timestamp}`,
        folderId: 'sistema/administracao/registros',
        kind: 'log_burocrata',
        fileName: `LOG_${sanitizeFileSegment(entry.targetName)}_${getShortId(String(entry.timestamp))}.log`,
        extension: '.log',
        title: `Privilégios: ${entry.targetName}`,
        typeLabel: 'Auditoria Burocrática',
        statusKey: 'concluido',
        statusLabel: diff,
        statusTone: added.length > 0 ? 'emerald' : removed.length > 0 ? 'rose' : 'slate',
        requesterOrAuthor: entry.bureaucratName,
        targetOrParty: entry.targetName,
        createdAt: new Date(entry.timestamp).toISOString(),
        sizeKb: estimateSizeKb([entry.reason, diff, entry.expiry]),
        summaryText: entry.reason || 'Sem motivo registrado.',
        secondaryLabel: 'Detalhes da alteração',
        secondaryText: `Executor: ${entry.bureaucratName}\nAlvo: ${entry.targetName}\nMudanças: ${diff}\nValidade: ${entry.expiry}`,
        metaLine: `${entry.bureaucratName} → ${entry.targetName}`,
        targetTab: 'logs',
        wikiPageSlug: `Usuário:${entry.targetName}`,
        rawId: String(entry.id || entry.timestamp),
      });
    }

    // 12. SEO & Buscadores (.cfg / .txt / .xml / .jsonld)
    const seoFiles = [
      {
        id: 'canonico',
        fileName: 'url_canonica.cfg',
        ext: '.cfg',
        title: 'Domínio e URL Canônica Oficial',
        typeLabel: 'Configuração SEO',
        summary: `URL canônica base: ${SITE_SEO_METADATA.canonicalBase}/`,
        secondary: `Domínio prioritário: ${SITE_SEO_METADATA.domain}\nEmitido automaticamente em todas as páginas da wiki.`,
      },
      {
        id: 'robots',
        fileName: 'robots.txt',
        ext: '.txt',
        title: 'Diretivas para Rastreadores (Robots.txt)',
        typeLabel: 'Arquivo de Indexação',
        summary: 'Define as permissões de rastreamento de buscadores no domínio oficial.',
        secondary: `Caminho público: /robots.txt\nMeta robots: index, follow, max-snippet:-1, max-image-preview:large`,
      },
      {
        id: 'sitemap',
        fileName: 'sitemap.xml',
        ext: '.xml',
        title: 'Mapa do Site XML (Sitemap)',
        typeLabel: 'Mapa XML',
        summary: 'Lista estruturada de URLs canônicas para descoberta acelerada pelos buscadores.',
        secondary: `Caminho público: /sitemap.xml\nBase: ${SITE_SEO_METADATA.canonicalBase}`,
      },
      {
        id: 'search_console',
        fileName: 'search_console.cfg',
        ext: '.cfg',
        title: 'Verificação Google Search Console',
        typeLabel: 'Verificação de Domínio',
        summary: `Arquivo de verificação ativo: ${SITE_SEO_METADATA.verificationFile}`,
        secondary: 'Permite comprovar propriedade oficial do domínio no Google Search Console.',
      },
      {
        id: 'schema_org',
        fileName: 'schema_org.jsonld',
        ext: '.jsonld',
        title: 'Dados Estruturados (Schema.org JSON-LD)',
        typeLabel: 'Schema JSON-LD',
        summary: 'Organization, WebSite (SearchAction), WebApplication, Article e BreadcrumbList.',
        secondary: 'Atualização dinâmica por artigo em tempo real para resultados enriquecidos.',
      },
      {
        id: 'auditoria_google',
        fileName: 'AuditoriaGoogleSearch.app',
        ext: '.app',
        title: 'Auditoria de Presença no Google Search',
        typeLabel: 'Ferramenta de Auditoria',
        summary: 'Consulta resultados reais na web para validar referências ao domínio oficial.',
        secondary: 'Abra o painel completo de SEO & Buscadores para executar consultas.',
      },
    ];

    for (const f of seoFiles) {
      docs.push({
        id: `seo:${f.id}`,
        folderId: 'sistema/administracao/seo',
        kind: 'seo_config',
        fileName: f.fileName,
        extension: f.ext,
        title: f.title,
        typeLabel: f.typeLabel,
        statusKey: 'ativo',
        statusLabel: 'Ativo',
        statusTone: 'emerald',
        requesterOrAuthor: SITE_SEO_METADATA.domain,
        targetOrParty: SITE_SEO_METADATA.canonicalBase,
        createdAt: nowIso,
        sizeKb: estimateSizeKb([f.title, f.summary, f.secondary]),
        summaryText: f.summary,
        secondaryLabel: 'Detalhes Técnicos',
        secondaryText: f.secondary,
        metaLine: SITE_SEO_METADATA.domain,
        targetTab: 'seo',
        rawId: f.id,
      });
    }

    // 13. Banco de Dados (Firebase) & Ferramentas (.conf / .db / .json / .app / .aud)
    docs.push(
      {
        id: 'db:projeto',
        folderId: 'sistema/administracao/banco',
        kind: 'db_config',
        fileName: 'projeto_firebase.conf',
        extension: '.conf',
        title: 'Configuração do Projeto Firebase',
        typeLabel: 'Configuração de Banco',
        statusKey: 'ativo',
        statusLabel: 'Conectado',
        statusTone: 'emerald',
        requesterOrAuthor: 'Firebase Firestore',
        targetOrParty: projectMeta.projectId,
        createdAt: nowIso,
        sizeKb: 4,
        summaryText: `Projeto: ${projectMeta.projectId}\nBanco de dados: ${projectMeta.databaseId}`,
        secondaryLabel: 'Domínio de Autenticação',
        secondaryText: projectMeta.authDomain || 'Padrão Firebase',
        metaLine: projectMeta.projectId,
        targetTab: 'database',
        rawId: 'projeto_firebase',
      },
      {
        id: 'db:aviso',
        folderId: 'sistema/administracao/banco',
        kind: 'db_config',
        fileName: 'aviso_global.conf',
        extension: '.conf',
        title: 'Aviso Global (SiteNotice)',
        typeLabel: 'Configuração Global',
        statusKey: settings.siteNotice?.trim() ? 'ativo' : 'inativo',
        statusLabel: settings.siteNotice?.trim() ? `Ativo (${settings.siteNoticeLevel || 'info'})` : 'Vazio',
        statusTone: settings.siteNotice?.trim() ? 'blue' : 'slate',
        requesterOrAuthor: 'LocalSettings / Firestore',
        createdAt: nowIso,
        sizeKb: estimateSizeKb([settings.siteNotice]),
        summaryText: settings.siteNotice?.trim() || 'Nenhum aviso global exibido no momento.',
        metaLine: `Nível: ${settings.siteNoticeLevel || 'info'}`,
        targetTab: 'database',
        rawId: 'aviso_global',
      },
      {
        id: 'db:manutencao',
        folderId: 'sistema/administracao/banco',
        kind: 'db_config',
        fileName: 'modo_manutencao.conf',
        extension: '.conf',
        title: 'Modo de Manutenção (Somente Leitura)',
        typeLabel: 'Configuração Global',
        statusKey: settings.maintenanceMode ? 'ativo' : 'inativo',
        statusLabel: settings.maintenanceMode ? 'Ativo' : 'Desativado',
        statusTone: settings.maintenanceMode ? 'amber' : 'emerald',
        requesterOrAuthor: 'LocalSettings / Firestore',
        createdAt: nowIso,
        sizeKb: estimateSizeKb([settings.maintenanceMessage]),
        summaryText:
          settings.maintenanceMessage ||
          'Modo de manutenção desativado. Edições e gravações operando normalmente.',
        metaLine: settings.maintenanceMode ? 'Wiki em somente leitura' : 'Operação normal',
        targetTab: 'database',
        rawId: 'modo_manutencao',
      },
      {
        id: 'db:backup',
        folderId: 'sistema/administracao/banco',
        kind: 'db_config',
        fileName: 'backup_firestore.json',
        extension: '.json',
        title: 'Backup e Restauração JSON',
        typeLabel: 'Utilitário de Backup',
        statusKey: 'pronto',
        statusLabel: `${BACKUP_COLLECTION_CATALOG.length} coleções`,
        statusTone: 'blue',
        requesterOrAuthor: 'Firebase Admin Service',
        createdAt: nowIso,
        sizeKb: 16,
        summaryText:
          'Exportação e restauração seletiva das coleções do Firestore (modo mesclar ou substituir).',
        metaLine: `${BACKUP_COLLECTION_CATALOG.length} coleções catalogadas`,
        targetTab: 'database',
        rawId: 'backup_firestore',
      },
      {
        id: 'tool:import_web',
        folderId: 'sistema/administracao/banco',
        kind: 'tool_import_web',
        fileName: 'ImportarArtigosWeb.app',
        extension: '.app',
        title: 'Importar artigos da web',
        typeLabel: 'Ferramenta de Importação',
        statusKey: 'pronto',
        statusLabel: 'Disponível',
        statusTone: 'blue',
        requesterOrAuthor: 'Especial:Importar_artigos',
        createdAt: nowIso,
        sizeKb: 12,
        summaryText:
          'Abre o assistente para importar artigos científicos e páginas externas adaptadas ao wikitexto.',
        metaLine: 'Atalho executável',
        targetTab: 'database',
        wikiPageSlug: 'Especial:Importar_artigos',
        directNavigateOnly: true,
        rawId: 'import_web',
      },
      {
        id: 'tool:import_data',
        folderId: 'sistema/administracao/banco',
        kind: 'tool_import_data',
        fileName: 'ImportarDadosGerais.app',
        extension: '.app',
        title: 'Importar dados gerais (CSV / JSON / XML / MD)',
        typeLabel: 'Ferramenta de Importação',
        statusKey: 'pronto',
        statusLabel: 'Disponível',
        statusTone: 'blue',
        requesterOrAuthor: 'Especial:Importar_dados',
        createdAt: nowIso,
        sizeKb: 14,
        summaryText:
          'Abre o importador em lote para arquivos estruturados CSV, JSON, XML e Markdown.',
        metaLine: 'Atalho executável',
        targetTab: 'database',
        wikiPageSlug: 'Especial:Importar_dados',
        directNavigateOnly: true,
        rawId: 'import_data',
      }
    );

    for (const col of BACKUP_COLLECTION_CATALOG) {
      docs.push({
        id: `col:${col.key}`,
        folderId: 'sistema/administracao/banco',
        kind: 'db_collection',
        fileName: `${col.key}.db`,
        extension: '.db',
        title: col.label,
        typeLabel: col.isAppendOnly ? 'Coleção Imutável' : 'Coleção Firestore',
        statusKey: 'ativo',
        statusLabel: col.isAppendOnly ? 'Somente inclusão' : 'Leitura / Escrita',
        statusTone: col.isAppendOnly ? 'purple' : 'slate',
        requesterOrAuthor: 'Cloud Firestore',
        targetOrParty: col.deletableOnReplace ? 'Substituível em restore' : 'Protegida em restore',
        createdAt: nowIso,
        sizeKb: estimateSizeKb([col.key, col.label, col.description]),
        summaryText: col.description,
        metaLine: col.key,
        targetTab: 'database',
        rawId: col.key,
      });
    }

    if (isStaff) {
      for (const aud of adminAuditLogs.slice(0, 15)) {
        const audId = String(aud.id || aud.timestamp || 'AUD');
        docs.push({
          id: `aud:${audId}`,
          folderId: 'sistema/administracao/banco',
          kind: 'db_audit',
          fileName: `AUD_${sanitizeFileSegment(aud.action)}_${getShortId(audId)}.aud`,
          extension: '.aud',
          title: `${aud.action}${aud.target ? `: ${aud.target}` : ''}`,
          typeLabel: 'Auditoria Administrativa',
          statusKey: 'concluido',
          statusLabel: 'Registrado',
          statusTone: 'slate',
          requesterOrAuthor: aud.performedBy || 'Administrador',
          targetOrParty: aud.target || 'Sistema',
          createdAt: aud.timestamp ? new Date(aud.timestamp).toISOString() : nowIso,
          sizeKb: estimateSizeKb([aud.action, aud.target, aud.details]),
          summaryText: aud.details || 'Operação administrativa registrada no Firestore.',
          metaLine: `Por ${aud.performedBy || 'Administrador'}`,
          targetTab: 'database',
          rawId: audId,
        });
      }
    }

    return docs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [
    arbComCases,
    checkUserCases,
    unblockRequests,
    privacyRequests,
    ucocReports,
    adminDiscussions,
    allRights,
    allPages,
    protectedPages,
    protectionLogs,
    bureaucratLogs,
    adminAuditLogs,
    settings.siteNotice,
    settings.siteNoticeLevel,
    settings.maintenanceMode,
    settings.maintenanceMessage,
    projectMeta,
    isStaff,
  ]);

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
  const parentFolder = ADMIN_FOLDER_TREE[currentFolder].parentId;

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
    const chain: AdminFolderMeta[] = [];
    let cursor: SystemAdminFolderId | null = currentFolder;
    while (cursor) {
      chain.unshift(ADMIN_FOLDER_TREE[cursor]);
      cursor = ADMIN_FOLDER_TREE[cursor].parentId;
    }
    return chain;
  }, [currentFolder]);

  const childFolders = useMemo(() => {
    return (Object.values(ADMIN_FOLDER_TREE) as AdminFolderMeta[]).filter(
      f => f.parentId === currentFolder
    );
  }, [currentFolder]);

  const getFolderItemCount = (folderId: SystemAdminFolderId): number => {
    if (folderId === 'sistema') return 2;
    if (folderId === 'sistema/administracao') return ALL_ADMIN_SUBFOLDER_IDS.length;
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
      'concluido',
    ].includes(doc.statusKey);

  const filesInCurrentFolder = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list: AdminDocumentItem[] = [];

    if (ALL_ADMIN_SUBFOLDER_IDS.includes(currentFolder)) {
      list = allDocuments.filter(d => d.folderId === currentFolder);
    } else if (q || statusFilter !== 'todos') {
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
    if (doc.directNavigateOnly && doc.wikiPageSlug) {
      navigateToPage(doc.wikiPageSlug);
      return;
    }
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
      case 'discussao_admin':
        return <MessageSquare className={`${sizeClass} text-indigo-600 dark:text-indigo-400 shrink-0`} />;
      case 'direito_grupo':
        return <UserCheck className={`${sizeClass} text-purple-700 dark:text-purple-300 shrink-0`} />;
      case 'usuario_direito':
        return <Users className={`${sizeClass} text-violet-600 dark:text-violet-400 shrink-0`} />;
      case 'bot_exec':
        return <Cpu className={`${sizeClass} text-rose-600 dark:text-rose-400 shrink-0`} />;
      case 'bot_relatorio':
        return <Bot className={`${sizeClass} text-amber-600 dark:text-amber-400 shrink-0`} />;
      case 'pagina_protegida':
        return <Lock className={`${sizeClass} text-amber-600 dark:text-amber-400 shrink-0`} />;
      case 'log_protecao':
        return <ShieldCheck className={`${sizeClass} text-blue-600 dark:text-blue-400 shrink-0`} />;
      case 'log_burocrata':
      case 'db_audit':
        return <History className={`${sizeClass} text-slate-600 dark:text-slate-400 shrink-0`} />;
      case 'seo_config':
        return doc.extension === '.jsonld' || doc.extension === '.xml' ? (
          <FileCode2 className={`${sizeClass} text-sky-600 dark:text-sky-400 shrink-0`} />
        ) : (
          <Globe className={`${sizeClass} text-sky-600 dark:text-sky-400 shrink-0`} />
        );
      case 'db_config':
        return doc.extension === '.json' ? (
          <FileJson className={`${sizeClass} text-teal-600 dark:text-teal-400 shrink-0`} />
        ) : (
          <Settings className={`${sizeClass} text-teal-600 dark:text-teal-400 shrink-0`} />
        );
      case 'db_collection':
        return <Database className={`${sizeClass} text-teal-600 dark:text-teal-400 shrink-0`} />;
      case 'tool_import_web':
        return <DownloadCloud className={`${sizeClass} text-blue-600 dark:text-blue-400 shrink-0`} />;
      case 'tool_import_data':
        return <FileSpreadsheet className={`${sizeClass} text-blue-600 dark:text-blue-400 shrink-0`} />;
      default:
        return <FileText className={`${sizeClass} text-slate-500 shrink-0`} />;
    }
  };

  const currentFolderMeta = ADMIN_FOLDER_TREE[currentFolder];
  const isRestrictedFolder = Boolean(currentFolderMeta.staffOnly && !isStaff);

  const renderTreeFolderButton = (folderId: SystemAdminFolderId) => {
    const meta = ADMIN_FOLDER_TREE[folderId];
    const active = currentFolder === folderId;
    const count = getFolderItemCount(folderId);
    return (
      <button
        key={folderId}
        type="button"
        onClick={() => navigateToFolder(folderId)}
        title={meta.name}
        className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded text-[11px] text-left cursor-pointer transition-colors ${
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
          {meta.staffOnly && !isStaff ? <Lock className="w-3 h-3" /> : count}
        </span>
      </button>
    );
  };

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
            {allDocuments.length} arquivo(s) · {ALL_ADMIN_SUBFOLDER_IDS.length} pastas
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
              placeholder="Pesquisar arquivos..."
              className="w-full pl-8 pr-2.5 py-1 text-[11px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded focus:outline-hidden focus:border-blue-600 text-slate-900 dark:text-slate-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'todos' | 'abertos' | 'concluidos')}
            className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100"
          >
            <option value="todos">Todos os status</option>
            <option value="abertos">Ativos / Abertos</option>
            <option value="concluidos">Concluídos / Logs</option>
          </select>
        </div>
      </div>

      {/* Main 3-Pane OS Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
        {/* Left Directory Tree Sidebar */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-2.5 space-y-1 overflow-y-auto max-h-[600px]">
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
                {ALL_ADMIN_SUBFOLDER_IDS.length}
              </span>
            </button>

            {/* Level 2A: Pedidos & Governança (5) */}
            <div className="pl-3 space-y-0.5 pt-0.5">
              <div className="px-2 pt-1 pb-0.5 text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                Pedidos &amp; Governança
              </div>
              {REQUEST_FOLDER_IDS.map(renderTreeFolderButton)}
            </div>

            {/* Level 2B: Configurações & Sistema (8) */}
            <div className="pl-3 space-y-0.5 pt-1.5">
              <div className="px-2 pt-1 pb-0.5 text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                Configurações &amp; Sistema
              </div>
              {CONFIG_FOLDER_IDS.map(renderTreeFolderButton)}
            </div>

            {/* Sibling shortcut: Extensões */}
            <button
              type="button"
              onClick={() => navigateToPage('Especial:Extensões')}
              className="w-full flex items-center justify-between px-2 py-1.5 mt-1 rounded text-left cursor-pointer text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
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

        {/* Center Pane: Subfolders & Files */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="truncate">{currentFolderMeta.description}</span>
            <span className="font-mono tabular-nums shrink-0">
              {childFolders.length > 0 ? `${childFolders.length} pasta(s) · ` : ''}
              {filesInCurrentFolder.length} arq.
            </span>
          </div>

          <div className="flex-1 p-2.5 overflow-auto max-h-[560px]">
            {loading ? (
              <div className="py-12 text-center text-slate-500 dark:text-slate-400">
                <Clock className="w-6 h-6 mx-auto mb-2 animate-spin text-blue-600" />
                <span>Sincronizando pastas e arquivos...</span>
              </div>
            ) : isRestrictedFolder ? (
              <div className="p-5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 space-y-2.5 text-amber-900 dark:text-amber-200">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Pasta restrita à equipe administrativa</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  {currentFolder === 'sistema/administracao/lgpd'
                    ? 'Os protocolos desta pasta contêm dados pessoais protegidos (LGPD Art. 18 e isolamento de PII). Entre com conta de Administrador ou Burocrata para visualizar e despachar os documentos.'
                    : 'As atas e deliberações desta pasta são reservadas a Administradores e Burocratas.'}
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
                  {currentFolderMeta.wikiPageSlug && (
                    <button
                      type="button"
                      onClick={() => navigateToPage(currentFolderMeta.wikiPageSlug!)}
                      className="px-2.5 py-1 rounded border border-amber-400 dark:border-amber-700 bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-200 text-[11px] font-medium cursor-pointer"
                    >
                      Abrir página dedicada
                    </button>
                  )}
                </div>
              </div>
            ) : childFolders.length === 0 && filesInCurrentFolder.length === 0 ? (
              <div className="py-10 px-4 text-center text-slate-500 dark:text-slate-400 space-y-3">
                <FolderOpen className="w-8 h-8 mx-auto text-slate-400" />
                <div className="space-y-1">
                  <p className="font-medium text-slate-700 dark:text-slate-300">
                    Nenhum arquivo encontrado nesta pasta
                  </p>
                  <p className="text-[11px]">
                    Nenhum item corresponde ao filtro ou pesquisa atual.
                  </p>
                </div>
                {currentFolderMeta.targetTab && (
                  <button
                    type="button"
                    onClick={() => {
                      const tab = currentFolderMeta.targetTab;
                      if (onOpenTab && tab) onOpenTab(tab);
                      else if (currentFolderMeta.wikiPageSlug) {
                        navigateToPage(currentFolderMeta.wikiPageSlug);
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
                            : folder.staffOnly && !isStaff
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
                      <th className="py-2 px-2.5 font-semibold">Nome / Arquivo</th>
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
                          <td className="py-2 px-2.5 text-slate-500 whitespace-nowrap text-[11px]">
                            {folder.section === 'pedidos'
                              ? 'Pasta (Pedidos)'
                              : folder.section === 'configuracoes'
                              ? 'Pasta (Config.)'
                              : 'Pasta'}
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
                              : folder.staffOnly && !isStaff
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
                          <td
                            className={`py-2 px-2.5 whitespace-nowrap text-[11px] font-medium max-w-[140px] truncate ${STATUS_TONE_CLASSES[doc.statusTone]}`}
                            title={doc.statusLabel}
                          >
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

        {/* Right File / Folder Properties Inspector Pane */}
        <div className="lg:col-span-4 p-3 bg-slate-50/40 dark:bg-slate-900/20 overflow-auto max-h-[560px]">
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
                    {safeFormatDate(selectedDoc.createdAt)}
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
                  <div className="text-slate-600 dark:text-slate-400 break-all">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Destino / Alvo:
                    </span>{' '}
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
                  Conteúdo / Descrição:
                </div>
                <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed max-h-36 overflow-y-auto">
                  {selectedDoc.summaryText}
                </div>
              </div>

              {/* Secondary Text */}
              {selectedDoc.secondaryText && (
                <div className="space-y-1">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    {selectedDoc.secondaryLabel || 'Detalhes / Anexo'}:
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
                  <span>
                    {selectedDoc.directNavigateOnly ? 'Abrir ferramenta' : 'Abrir e gerenciar'}
                  </span>
                </button>
                {selectedDoc.wikiPageSlug && !selectedDoc.directNavigateOnly && (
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
                <FolderOpen className={`w-5 h-5 shrink-0 ${currentFolderMeta.accentClass}`} />
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {currentFolderMeta.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {currentFolderMeta.fileHint}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                {currentFolderMeta.description}
              </p>

              {selectedFolderId && ADMIN_FOLDER_TREE[selectedFolderId] && (
                <div className="p-2.5 rounded border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/20 space-y-2 text-[11px]">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Folder className={`w-4 h-4 shrink-0 ${ADMIN_FOLDER_TREE[selectedFolderId].accentClass}`} />
                    <span>{ADMIN_FOLDER_TREE[selectedFolderId].name}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                    {ADMIN_FOLDER_TREE[selectedFolderId].description}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateToFolder(selectedFolderId)}
                    className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium cursor-pointer"
                  >
                    Abrir pasta
                  </button>
                </div>
              )}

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
                      onClick={() =>
                        onOpenTab ? onOpenTab('ucoc') : navigateToPage('Especial:Denúncias')
                      }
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

              {currentFolderMeta.targetTab && (
                <button
                  type="button"
                  onClick={() => {
                    const tab = currentFolderMeta.targetTab;
                    if (onOpenTab && tab) onOpenTab(tab);
                    else if (currentFolderMeta.wikiPageSlug) {
                      navigateToPage(currentFolderMeta.wikiPageSlug);
                    }
                  }}
                  className="w-full px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir painel completo desta pasta</span>
                </button>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                Selecione um arquivo para visualizar propriedades e ações, ou clique duas vezes em uma pasta para abri-la.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
