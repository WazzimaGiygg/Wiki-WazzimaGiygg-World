import {
  collection,
  collectionGroup,
  doc,
  addDoc,
  setDoc,
  getDoc,
  deleteDoc,
  getDocs,
  getCountFromServer,
  writeBatch,
  query,
  orderBy,
  limit,
  onSnapshot,
  Unsubscribe,
  DocumentReference,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { AdminAuditAction, AdminAuditLogEntry, WikiPage } from '../types/wiki';
import { seedInitialPagesIfNeeded } from './wikiService';
import { syncCodebaseExtensionsToFirestore } from './extensionService';
import { WIKI_SITE_VERSION } from '../core/version';
import {
  resolveOriginalPageCreator,
  notifyArticleCreatorOnAction,
} from './userNotificationService';
import firebaseConfig from '../../firebase-applet-config.json';

const ADMIN_AUDIT_LOGS_COLLECTION = 'admin_audit_logs';

export const BACKUP_SCHEMA_V2 = 'WikiWazzimaGiygg-Firestore-Backup-v2';
export const BACKUP_SCHEMA_V1 = 'WikiWazzimaGiygg-Firestore-Backup-v1';

export type BackupCollectionKey =
  | 'wiki_pages'
  | 'wiki_page_revisions'
  | 'wiki_page_talks'
  | 'recent_changes'
  | 'wiki_settings'
  | 'user_roles'
  | 'wiki_extensions'
  | 'wiki_files'
  | 'privacy_requests'
  | 'bureaucrat_logs'
  | 'page_protection_logs'
  | 'checkuser_cases'
  | 'unblock_requests'
  | 'arbcom_cases'
  | 'ucoc_reports'
  | 'admin_discussions'
  | 'user_watchlists'
  | 'admin_audit_logs'
  | 'governance_decisions'
  | 'sanction_records'
  | 'governance_appeals'
  | 'protection_requests'
  | 'conflict_of_interest_declarations'
  | 'admin_participation_logs';

export interface BackupCollectionMeta {
  key: BackupCollectionKey;
  label: string;
  description: string;
  isAppendOnly: boolean;
  deletableOnReplace: boolean;
}

export const BACKUP_COLLECTION_CATALOG: BackupCollectionMeta[] = [
  { key: 'user_roles', label: 'Grupos e Permissões (user_roles)', description: 'Cargos de usuários, sysops e burocratas', isAppendOnly: false, deletableOnReplace: true },
  { key: 'wiki_settings', label: 'Configurações Globais (wiki_settings)', description: 'LocalSettings, avisos globais e manutenção', isAppendOnly: false, deletableOnReplace: false },
  { key: 'wiki_extensions', label: 'Extensões (wiki_extensions)', description: 'Módulos e configurações instaladas', isAppendOnly: false, deletableOnReplace: true },
  { key: 'wiki_pages', label: 'Páginas e Artigos (wiki_pages)', description: 'Artigos, políticas, predefinições e páginas de usuário', isAppendOnly: false, deletableOnReplace: true },
  { key: 'wiki_page_revisions', label: 'Histórico de Revisões (revisions)', description: 'Subcoleção de snapshots históricos das páginas', isAppendOnly: false, deletableOnReplace: true },
  { key: 'wiki_page_talks', label: 'Páginas de Discussão (talks)', description: 'Subcoleção de tópicos de discussão por página', isAppendOnly: false, deletableOnReplace: true },
  { key: 'recent_changes', label: 'Mudanças Recentes (recent_changes)', description: 'Fluxo cronológico de edições da wiki', isAppendOnly: false, deletableOnReplace: true },
  { key: 'wiki_files', label: 'Arquivos e Mídia (wiki_files)', description: 'Imagens e ficheiros carregados no wiki', isAppendOnly: false, deletableOnReplace: true },
  { key: 'checkuser_cases', label: 'Casos CheckUser (checkuser_cases)', description: 'Investigações de contas fantoches', isAppendOnly: false, deletableOnReplace: true },
  { key: 'unblock_requests', label: 'Pedidos de Desbloqueio (unblock_requests)', description: 'Recursos e deliberações comunitárias', isAppendOnly: false, deletableOnReplace: false },
  { key: 'arbcom_cases', label: 'Conselho de Arbitragem (arbcom_cases)', description: 'Processos arbitrais e decisões do ArbCom', isAppendOnly: false, deletableOnReplace: false },
  { key: 'ucoc_reports', label: 'Denúncias UCoC (ucoc_reports)', description: 'Relatos ao Código Universal de Conduta', isAppendOnly: false, deletableOnReplace: false },
  { key: 'governance_decisions', label: 'Decisões de Governança (governance_decisions)', description: 'Registro público imutável de decisões administrativas', isAppendOnly: true, deletableOnReplace: false },
  { key: 'sanction_records', label: 'Registro de Sanções (sanction_records)', description: 'Sanções formais revisadas por humanos', isAppendOnly: false, deletableOnReplace: false },
  { key: 'governance_appeals', label: 'Recursos Formais (governance_appeals)', description: 'Contestações com revisão independente', isAppendOnly: false, deletableOnReplace: false },
  { key: 'protection_requests', label: 'Pedidos de Proteção (protection_requests)', description: 'Solicitações comunitárias de proteção de páginas', isAppendOnly: false, deletableOnReplace: false },
  { key: 'conflict_of_interest_declarations', label: 'Declarações de COI (conflict_of_interest_declarations)', description: 'Impedimentos e conflitos de interesse declarados', isAppendOnly: true, deletableOnReplace: false },
  { key: 'admin_participation_logs', label: 'Participação Admin (admin_participation_logs)', description: 'Histórico imutável de atuação da equipe administrativa', isAppendOnly: true, deletableOnReplace: false },
  { key: 'privacy_requests', label: 'Solicitações LGPD/MCI (privacy_requests)', description: 'Requerimentos de titulares e DPO', isAppendOnly: false, deletableOnReplace: false },
  { key: 'admin_discussions', label: 'Discussão de Admins (admin_discussions)', description: 'Tópicos internos da administração', isAppendOnly: false, deletableOnReplace: true },
  { key: 'user_watchlists', label: 'Páginas Vigiadas (user_watchlists)', description: 'Preferências de monitoramento por usuário', isAppendOnly: false, deletableOnReplace: true },
  { key: 'bureaucrat_logs', label: 'Logs de Burocrata (bureaucrat_logs)', description: 'Registro imutável de alterações de privilégios', isAppendOnly: true, deletableOnReplace: false },
  { key: 'page_protection_logs', label: 'Logs de Proteção (page_protection_logs)', description: 'Registro imutável de proteção de páginas', isAppendOnly: true, deletableOnReplace: false },
  { key: 'admin_audit_logs', label: 'Auditoria Admin (admin_audit_logs)', description: 'Trilha de auditoria administrativa do banco', isAppendOnly: true, deletableOnReplace: false },
];

const V1_KEEP_ID_IN_DATA = new Set<BackupCollectionKey>([
  'wiki_extensions',
  'wiki_files',
  'checkuser_cases',
  'unblock_requests',
  'arbcom_cases',
  'ucoc_reports',
  'admin_discussions',
  'wiki_page_talks',
]);

export interface NormalizedBackupRecord {
  id: string;
  parentPageId?: string;
  data: Record<string, unknown>;
}

export interface ParsedFirestoreBackup {
  schema: string;
  wikiSiteVersion: string;
  projectId: string;
  databaseId: string;
  exportedAt: string;
  exportedBy: string;
  totalDocuments: number;
  collections: Partial<Record<BackupCollectionKey, NormalizedBackupRecord[]>>;
  collectionSummaries: Array<{
    key: BackupCollectionKey;
    label: string;
    description: string;
    count: number;
    isAppendOnly: boolean;
    deletableOnReplace: boolean;
  }>;
  unknownKeys: string[];
}

export interface BackupOperationProgress {
  phase: 'reading' | 'clearing' | 'writing' | 'auditing';
  currentCollection: string;
  completed: number;
  total: number;
}

export interface BackupExportSummary {
  totalDocuments: number;
  pagesCount: number;
  revisionsCount: number;
  talksCount: number;
  rolesCount: number;
  extensionsCount: number;
  collectionsCount: number;
  fileName: string;
  warnings: string[];
}

export interface BackupImportResult {
  importedCount: number;
  skippedExistingCount: number;
  deletedCount: number;
  errorCount: number;
  errors: string[];
  collectionsProcessed: number;
}

export interface FirestoreCollectionStat {
  id: string;
  label: string;
  description: string;
  count: number;
}

const MONITORED_COLLECTIONS: Array<{ id: string; label: string; description: string }> = [
  { id: 'wiki_pages', label: 'Páginas (wiki_pages)', description: 'Artigos, políticas e páginas de usuário' },
  { id: 'recent_changes', label: 'Mudanças Recentes', description: 'Histórico cronológico de edições' },
  { id: 'wiki_settings', label: 'Configurações Globais', description: 'LocalSettings e aviso global' },
  { id: 'user_roles', label: 'Grupos e Permissões', description: 'Cargos de usuários e burocratas' },
  { id: 'wiki_extensions', label: 'Extensões', description: 'Módulos registrados no Firestore' },
  { id: 'wiki_files', label: 'Arquivos / Mídia', description: 'Imagens e ficheiros carregados' },
  { id: 'privacy_requests', label: 'Solicitações LGPD/MCI', description: 'Requerimentos de titulares e DPO' },
  { id: 'bureaucrat_logs', label: 'Logs de Burocrata', description: 'Alterações de privilégios' },
  { id: 'page_protection_logs', label: 'Logs de Proteção', description: 'Histórico de bloqueio de páginas' },
  { id: 'checkuser_cases', label: 'Casos CheckUser', description: 'Investigações de fantoches' },
  { id: 'unblock_requests', label: 'Pedidos de Desbloqueio', description: 'Recursos comunitários' },
  { id: 'arbcom_cases', label: 'Casos ArbCom', description: 'Conselho de Arbitragem' },
  { id: 'ucoc_reports', label: 'Denúncias UCoC', description: 'Código Universal de Conduta' },
  { id: 'admin_discussions', label: 'Discussão de Admins', description: 'Debates internos da equipe (+ subcoleção notes)' },
  { id: 'admin_notifications', label: 'Notificações Admin', description: 'Alertas de spam e triagem (+ subcoleção notes)' },
  { id: 'admin_moderation_queue', label: 'Fila de Moderação', description: 'Itens aguardando análise exclusiva da equipe' },
  { id: 'admin_dossiers', label: 'Dossiês Admin', description: 'Dossiês confidenciais (+ entries / attachments)' },
  { id: 'admin_policies_internal', label: 'Políticas Internas', description: 'Normas administrativas (+ subcoleção revisions)' },
  { id: 'admin_system_snapshots', label: 'Snapshots do Sistema', description: 'Registros estruturais exclusivos de burocratas' },
  { id: 'user_watchlists', label: 'Páginas Vigiadas', description: 'Listas de monitoramento de usuários' },
  { id: 'admin_audit_logs', label: 'Auditoria Admin', description: 'Registro central de ações do banco' },
];

export function getFirebaseProjectMeta() {
  return {
    projectId: firebaseConfig.projectId,
    databaseId: firebaseConfig.firestoreDatabaseId,
    authDomain: firebaseConfig.authDomain,
  };
}

export async function getFirestoreCollectionStats(): Promise<FirestoreCollectionStat[]> {
  const results = await Promise.all(
    MONITORED_COLLECTIONS.map(async col => {
      try {
        const snap = await getCountFromServer(collection(db, col.id));
        return {
          ...col,
          count: snap.data().count,
        };
      } catch {
        return {
          ...col,
          count: -1,
        };
      }
    })
  );
  return results;
}

export async function recordAdminAuditLog(params: {
  action: AdminAuditAction;
  target: string;
  details: string;
  performedBy: string;
  performedByUid: string;
}): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação administrativa obrigatória.');
  }

  const payload: Omit<AdminAuditLogEntry, 'id'> = {
    action: params.action,
    target: params.target.trim().slice(0, 200),
    details: params.details.trim().slice(0, 2000),
    performedBy: params.performedBy.trim().slice(0, 100),
    performedByUid: auth.currentUser.uid,
    timestamp: new Date().toISOString(),
  };

  try {
    const ref = await addDoc(collection(db, ADMIN_AUDIT_LOGS_COLLECTION), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, ADMIN_AUDIT_LOGS_COLLECTION);
    throw error;
  }
}

export function subscribeToAdminAuditLogs(
  callback: (logs: AdminAuditLogEntry[]) => void,
  maxCount = 60
): Unsubscribe {
  const q = query(
    collection(db, ADMIN_AUDIT_LOGS_COLLECTION),
    orderBy('timestamp', 'desc'),
    limit(maxCount)
  );

  return onSnapshot(
    q,
    snapshot => {
      const list = snapshot.docs.map(d => ({
        id: d.id,
        ...(d.data() as Omit<AdminAuditLogEntry, 'id'>),
      }));
      callback(list);
    },
    error => {
      console.warn('Erro ao assinar admin_audit_logs:', error);
      callback([]);
    }
  );
}

export async function deleteWikiPageWithAudit(params: {
  page: WikiPage;
  reason: string;
  performedBy: string;
  performedByUid: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação administrativa obrigatória para eliminar páginas.');
  }

  // Resolve original creator BEFORE deleting the page from Firestore
  const preResolvedCreator = await resolveOriginalPageCreator(params.page).catch(() => null);

  const pagePath = `wiki_pages/${params.page.slug}`;
  try {
    await deleteDoc(doc(db, 'wiki_pages', params.page.slug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, pagePath);
    throw error;
  }

  await recordAdminAuditLog({
    action: 'page_delete',
    target: params.page.title || params.page.slug,
    details: `Página "${params.page.slug}" eliminada do Firestore. Motivo: ${params.reason.trim()}`,
    performedBy: params.performedBy,
    performedByUid: params.performedByUid,
  });

  // Automatically record rapid deletion notice on creator's User Talk page (WZM1.9.1RP.42)
  await notifyArticleCreatorOnAction({
    page: params.page,
    category: 'eliminacao_rapida',
    topicTitle: `Eliminação rápida da página "${params.page.title || params.page.slug}"`,
    details: `A página "${params.page.title || params.page.slug}" criada por você foi eliminada do banco de dados da Wiki (eliminação rápida).`,
    reason: params.reason.trim(),
    performedBy: params.performedBy,
    performedByUid: params.performedByUid,
    performedByRole: 'Administração',
    skipIfSelf: false,
    preResolvedCreator,
  }).catch(() => {});
}

export async function resyncCoreSystemData(params: {
  performedBy: string;
  performedByUid: string;
}): Promise<void> {
  await seedInitialPagesIfNeeded();
  await syncCodebaseExtensionsToFirestore();
  await recordAdminAuditLog({
    action: 'system_resync',
    target: 'wiki_pages + wiki_extensions',
    details: 'Verificação e ressincronização de páginas institucionais padrão e extensões no Firestore.',
    performedBy: params.performedBy,
    performedByUid: params.performedByUid,
  });
}

function sanitizeDocId(rawId: string): string {
  return String(rawId || '').trim().replace(/\//g, '_');
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

/**
 * Exports ALL Firestore collections and wiki_pages subcollections (revisions & talks)
 * into a downloadable JSON backup file (Schema v2).
 */
export async function exportFirestoreBackupJson(params: {
  performedBy: string;
  performedByUid: string;
  onProgress?: (progress: BackupOperationProgress) => void;
}): Promise<BackupExportSummary> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação de Burocrata obrigatória para exportar backup do banco de dados.');
  }

  const warnings: string[] = [];
  const totalSteps = 18;
  let completedSteps = 0;

  const tick = (collectionName: string) => {
    completedSteps += 1;
    params.onProgress?.({
      phase: 'reading',
      currentCollection: collectionName,
      completed: Math.min(completedSteps, totalSteps),
      total: totalSteps,
    });
  };

  const fetchCollectionV2 = async (colName: string, optional = false) => {
    try {
      const snap = await getDocs(collection(db, colName));
      tick(colName);
      return snap.docs.map(d => ({
        id: d.id,
        data: d.data() as Record<string, unknown>,
      }));
    } catch (err) {
      tick(colName);
      if (!optional) {
        handleFirestoreError(err, OperationType.LIST, colName);
      }
      warnings.push(
        `Aviso em "${colName}": ${err instanceof Error ? err.message : 'leitura parcial/restrita'}`
      );
      return [];
    }
  };

  const pages = await fetchCollectionV2('wiki_pages', false);

  // Fetch revisions via collectionGroup with batched per-page fallback
  let revisions: Array<{ id: string; parentPageId: string; data: Record<string, unknown> }> = [];
  try {
    const revSnap = await getDocs(collectionGroup(db, 'revisions'));
    revisions = revSnap.docs.map(d => {
      const data = d.data() as Record<string, unknown>;
      const parentPageId = d.ref.parent.parent?.id || String(data.pageId || '');
      return {
        id: d.id,
        parentPageId,
        data,
      };
    });
    tick('wiki_page_revisions');
  } catch {
    // Fallback: iterate pages in batches
    const BATCH = 20;
    for (let i = 0; i < pages.length; i += BATCH) {
      const chunk = pages.slice(i, i + BATCH);
      const chunkRevs = await Promise.all(
        chunk.map(async p => {
          try {
            const snap = await getDocs(collection(db, `wiki_pages/${p.id}/revisions`));
            return snap.docs.map(d => ({
              id: d.id,
              parentPageId: p.id,
              data: d.data() as Record<string, unknown>,
            }));
          } catch {
            return [];
          }
        })
      );
      revisions.push(...chunkRevs.flat());
    }
    tick('wiki_page_revisions');
  }

  // Fetch talks via collectionGroup with batched per-page fallback
  let talks: Array<{ id: string; parentPageId: string; data: Record<string, unknown> }> = [];
  try {
    const talkSnap = await getDocs(collectionGroup(db, 'talks'));
    talks = talkSnap.docs.map(d => {
      const data = d.data() as Record<string, unknown>;
      const parentPageId = d.ref.parent.parent?.id || String(data.pageId || '');
      return {
        id: d.id,
        parentPageId,
        data,
      };
    });
    tick('wiki_page_talks');
  } catch {
    const BATCH = 20;
    for (let i = 0; i < pages.length; i += BATCH) {
      const chunk = pages.slice(i, i + BATCH);
      const chunkTalks = await Promise.all(
        chunk.map(async p => {
          try {
            const snap = await getDocs(collection(db, `wiki_pages/${p.id}/talks`));
            return snap.docs.map(d => ({
              id: d.id,
              parentPageId: p.id,
              data: d.data() as Record<string, unknown>,
            }));
          } catch {
            return [];
          }
        })
      );
      talks.push(...chunkTalks.flat());
    }
    tick('wiki_page_talks');
  }

  // Export all remaining collections
  const [
    recent_changes,
    wiki_settings,
    user_roles,
    bureaucrat_logs,
    page_protection_logs,
    wiki_extensions,
    checkuser_cases,
    unblock_requests,
    arbcom_cases,
    ucoc_reports,
    wiki_files,
    privacy_requests,
    admin_audit_logs,
    admin_discussions,
  ] = await Promise.all([
    fetchCollectionV2('recent_changes', false),
    fetchCollectionV2('wiki_settings', false),
    fetchCollectionV2('user_roles', false),
    fetchCollectionV2('bureaucrat_logs', false),
    fetchCollectionV2('page_protection_logs', false),
    fetchCollectionV2('wiki_extensions', false),
    fetchCollectionV2('checkuser_cases', true),
    fetchCollectionV2('unblock_requests', true),
    fetchCollectionV2('arbcom_cases', true),
    fetchCollectionV2('ucoc_reports', true),
    fetchCollectionV2('wiki_files', true),
    fetchCollectionV2('privacy_requests', true),
    fetchCollectionV2('admin_audit_logs', true),
    fetchCollectionV2('admin_discussions', true),
  ]);

  // Export user_watchlists (founder bureaucrat can list all; fallback to own watchlist for other bureaucrats)
  let user_watchlists: Array<{ id: string; data: Record<string, unknown> }> = [];
  try {
    const wlSnap = await getDocs(collection(db, 'user_watchlists'));
    user_watchlists = wlSnap.docs.map(d => ({
      id: d.id,
      data: d.data() as Record<string, unknown>,
    }));
    tick('user_watchlists');
  } catch {
    try {
      const ownSnap = await getDoc(doc(db, 'user_watchlists', auth.currentUser.uid));
      if (ownSnap.exists()) {
        user_watchlists = [{ id: ownSnap.id, data: ownSnap.data() as Record<string, unknown> }];
      }
      warnings.push(
        'user_watchlists: exportado apenas o monitoramento da conta atual (listagem global restrita ao burocrata fundador).'
      );
    } catch {
      warnings.push('user_watchlists: acesso restrito para esta conta.');
    }
    tick('user_watchlists');
  }

  const collectionsPayload = {
    wiki_pages: pages,
    wiki_page_revisions: revisions,
    wiki_page_talks: talks,
    recent_changes,
    wiki_settings,
    user_roles,
    bureaucrat_logs,
    page_protection_logs,
    wiki_extensions,
    checkuser_cases,
    unblock_requests,
    arbcom_cases,
    ucoc_reports,
    wiki_files,
    privacy_requests,
    admin_audit_logs,
    admin_discussions,
    user_watchlists,
  };

  const counts: Record<string, number> = {};
  let totalDocuments = 0;
  for (const [k, arr] of Object.entries(collectionsPayload)) {
    counts[k] = arr.length;
    totalDocuments += arr.length;
  }

  const backup = {
    schema: BACKUP_SCHEMA_V2,
    wikiSiteVersion: WIKI_SITE_VERSION,
    projectId: firebaseConfig.projectId,
    databaseId: firebaseConfig.firestoreDatabaseId,
    exportedAt: new Date().toISOString(),
    exportedBy: params.performedBy,
    exportedByUid: params.performedByUid,
    totalDocuments,
    counts,
    collections: collectionsPayload,
  };

  let serialized: string;
  try {
    serialized = JSON.stringify(backup, null, 2);
  } catch {
    serialized = JSON.stringify(backup);
  }

  const blob = new Blob([serialized], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const dateStamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const fileName = `backup-completo-firestore-wiki-${dateStamp}.json`;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  params.onProgress?.({
    phase: 'auditing',
    currentCollection: 'admin_audit_logs',
    completed: totalSteps,
    total: totalSteps,
  });

  await recordAdminAuditLog({
    action: 'backup_export',
    target: firebaseConfig.firestoreDatabaseId,
    details: `Backup completo JSON v2 exportado (${totalDocuments} documentos em 18 coleções/subcoleções: ${pages.length} páginas, ${revisions.length} revisões, ${talks.length} discussões, ${user_roles.length} perfis, ${wiki_extensions.length} extensões).`,
    performedBy: params.performedBy,
    performedByUid: params.performedByUid,
  });

  return {
    totalDocuments,
    pagesCount: pages.length,
    revisionsCount: revisions.length,
    talksCount: talks.length,
    rolesCount: user_roles.length,
    extensionsCount: wiki_extensions.length,
    collectionsCount: Object.keys(collectionsPayload).length,
    fileName,
    warnings,
  };
}

/**
 * Parses and inspects a backup JSON string (supports Schema v1 and v2) before importing.
 */
export function inspectBackupJsonText(rawText: string): ParsedFirestoreBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('O arquivo selecionado não contém um JSON válido.');
  }

  if (!isPlainRecord(parsed) || !isPlainRecord(parsed.collections)) {
    throw new Error(
      'Estrutura de backup inválida: o arquivo JSON precisa conter o objeto "collections".'
    );
  }

  const schema = typeof parsed.schema === 'string' ? parsed.schema : BACKUP_SCHEMA_V1;
  const rawCollections = parsed.collections;
  const knownKeys = new Set<string>(BACKUP_COLLECTION_CATALOG.map(c => c.key));
  const unknownKeys = Object.keys(rawCollections).filter(k => !knownKeys.has(k));

  const collections: Partial<Record<BackupCollectionKey, NormalizedBackupRecord[]>> = {};
  const collectionSummaries: ParsedFirestoreBackup['collectionSummaries'] = [];
  let totalDocuments = 0;

  for (const meta of BACKUP_COLLECTION_CATALOG) {
    const rawArr = rawCollections[meta.key];
    if (!Array.isArray(rawArr)) continue;

    const normalized: NormalizedBackupRecord[] = [];
    for (const item of rawArr) {
      if (!isPlainRecord(item)) continue;

      // Schema v2 format: { id, parentPageId?, data: { ... } }
      if (isPlainRecord(item.data)) {
        const docId = typeof item.id === 'string' ? item.id : String(item.id || '');
        if (!docId) continue;
        const parentPageId =
          typeof item.parentPageId === 'string'
            ? item.parentPageId
            : typeof item._parentPageId === 'string'
            ? item._parentPageId
            : undefined;
        normalized.push({
          id: docId,
          parentPageId,
          data: { ...item.data },
        });
      } else {
        // Schema v1 legacy format: { id, ...fields }
        const { id, _parentPageId, parentPageId, ...rest } = item;
        const fallbackId =
          typeof id === 'string'
            ? id
            : typeof rest.slug === 'string'
            ? rest.slug
            : typeof rest.uid === 'string'
            ? rest.uid
            : '';
        if (!fallbackId) continue;

        const dataObj: Record<string, unknown> = { ...rest };
        if (V1_KEEP_ID_IN_DATA.has(meta.key) && typeof id === 'string') {
          dataObj.id = id;
        }

        normalized.push({
          id: fallbackId,
          parentPageId:
            typeof parentPageId === 'string'
              ? parentPageId
              : typeof _parentPageId === 'string'
              ? _parentPageId
              : typeof rest.pageId === 'string'
              ? rest.pageId
              : undefined,
          data: dataObj,
        });
      }
    }

    collections[meta.key] = normalized;
    totalDocuments += normalized.length;
    collectionSummaries.push({
      key: meta.key,
      label: meta.label,
      description: meta.description,
      count: normalized.length,
      isAppendOnly: meta.isAppendOnly,
      deletableOnReplace: meta.deletableOnReplace,
    });
  }

  if (collectionSummaries.length === 0) {
    throw new Error('Nenhuma coleção reconhecida do WikiWazzimaGiygg foi encontrada neste arquivo JSON.');
  }

  return {
    schema,
    wikiSiteVersion: typeof parsed.wikiSiteVersion === 'string' ? parsed.wikiSiteVersion : 'desconhecida',
    projectId: typeof parsed.projectId === 'string' ? parsed.projectId : 'não informado',
    databaseId: typeof parsed.databaseId === 'string' ? parsed.databaseId : 'não informado',
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
    exportedBy: typeof parsed.exportedBy === 'string' ? parsed.exportedBy : 'desconhecido',
    totalDocuments,
    collections,
    collectionSummaries,
    unknownKeys,
  };
}

async function deleteRefsInBatches(
  refs: DocumentReference[],
  onDeletedChunk: (count: number) => void,
  errors: string[],
  label: string
): Promise<number> {
  let deletedCount = 0;
  const CHUNK_SIZE = 100;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const slice = refs.slice(i, i + CHUNK_SIZE);
    try {
      const batch = writeBatch(db);
      slice.forEach(r => batch.delete(r));
      await batch.commit();
      deletedCount += slice.length;
      onDeletedChunk(slice.length);
    } catch {
      for (const r of slice) {
        try {
          await deleteDoc(r);
          deletedCount += 1;
          onDeletedChunk(1);
        } catch (err) {
          errors.push(
            `Erro ao remover ${label} (${r.path}): ${err instanceof Error ? err.message : String(err)}`
          );
        }
      }
    }
  }
  return deletedCount;
}

function prepareDocumentPayload(
  key: BackupCollectionKey,
  record: NormalizedBackupRecord
): { docId: string; ref: DocumentReference | null; payload: Record<string, unknown> } {
  const safeId = sanitizeDocId(record.id);
  const payload: Record<string, unknown> = { ...record.data };

  if (key === 'wiki_pages') {
    const slug = sanitizeDocId(typeof payload.slug === 'string' ? payload.slug : safeId).slice(0, 200);
    const title = String(payload.title || slug).slice(0, 250);
    payload.slug = slug;
    payload.title = title;
    payload.titleLower = title.toLowerCase().slice(0, 250);
    payload.content = String(payload.content ?? '').slice(0, 500000);
    payload.author = String(payload.author || 'Sistema').slice(0, 100);
    return {
      docId: slug,
      ref: slug ? doc(db, 'wiki_pages', slug) : null,
      payload,
    };
  }

  if (key === 'wiki_page_revisions') {
    const parentId = sanitizeDocId(record.parentPageId || String(payload.pageId || ''));
    if (!parentId || !safeId) return { docId: safeId, ref: null, payload };
    payload.revId = String(payload.revId || safeId).slice(0, 128);
    payload.pageId = parentId.slice(0, 200);
    payload.pageTitle = String(payload.pageTitle || parentId).slice(0, 250);
    payload.content = String(payload.content ?? '').slice(0, 500000);
    payload.author = String(payload.author || 'Sistema').slice(0, 100);
    return {
      docId: safeId,
      ref: doc(db, `wiki_pages/${parentId}/revisions`, safeId),
      payload,
    };
  }

  if (key === 'wiki_page_talks') {
    const parentId = sanitizeDocId(record.parentPageId || String(payload.pageId || ''));
    if (!parentId || !safeId) return { docId: safeId, ref: null, payload };
    payload.pageId = parentId.slice(0, 200);
    payload.topicTitle = String(payload.topicTitle || 'Discussão').slice(0, 250);
    payload.content = String(payload.content ?? '').slice(0, 50000);
    payload.author = String(payload.author || 'Usuário').slice(0, 100);
    return {
      docId: safeId,
      ref: doc(db, `wiki_pages/${parentId}/talks`, safeId),
      payload,
    };
  }

  if (key === 'wiki_settings') {
    // Enforce security invariant: anonymous editing must remain disabled
    payload.allowAnonymousEditing = false;
  }

  return {
    docId: safeId,
    ref: safeId ? doc(db, key, safeId) : null,
    payload,
  };
}

/**
 * Restores/imports selected collections from a parsed JSON backup into Firestore.
 * Supports 'merge' (upsert) and 'replace' (clear deletable collections first) modes.
 */
export async function importFirestoreBackupJson(params: {
  parsed: ParsedFirestoreBackup;
  selectedCollectionKeys: BackupCollectionKey[];
  mode: 'merge' | 'replace';
  performedBy: string;
  performedByUid: string;
  onProgress?: (progress: BackupOperationProgress) => void;
}): Promise<BackupImportResult> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação de Burocrata obrigatória para restaurar backup do Firestore.');
  }

  const selectedSet = new Set(params.selectedCollectionKeys);
  const orderedMeta = BACKUP_COLLECTION_CATALOG.filter(
    m => selectedSet.has(m.key) && Array.isArray(params.parsed.collections[m.key])
  );

  const totalToWrite = orderedMeta.reduce(
    (sum, m) => sum + (params.parsed.collections[m.key]?.length || 0),
    0
  );

  let importedCount = 0;
  let skippedExistingCount = 0;
  let deletedCount = 0;
  const errors: string[] = [];

  // Phase 1: Optional clean-slate removal for deletable collections in 'replace' mode
  if (params.mode === 'replace') {
    for (const meta of [...orderedMeta].reverse()) {
      if (!meta.deletableOnReplace) continue;

      params.onProgress?.({
        phase: 'clearing',
        currentCollection: meta.label,
        completed: 0,
        total: totalToWrite || 1,
      });

      try {
        if (meta.key === 'wiki_page_revisions') {
          const snap = await getDocs(collectionGroup(db, 'revisions'));
          deletedCount += await deleteRefsInBatches(
            snap.docs.map(d => d.ref),
            () => {},
            errors,
            meta.key
          );
        } else if (meta.key === 'wiki_page_talks') {
          const snap = await getDocs(collectionGroup(db, 'talks'));
          deletedCount += await deleteRefsInBatches(
            snap.docs.map(d => d.ref),
            () => {},
            errors,
            meta.key
          );
        } else if (meta.key === 'user_roles') {
          // Keep current acting user's role doc safe if not founder until re-written
          const snap = await getDocs(collection(db, 'user_roles'));
          const refsToDelete = snap.docs
            .filter(d => d.id !== auth.currentUser?.uid)
            .map(d => d.ref);
          deletedCount += await deleteRefsInBatches(refsToDelete, () => {}, errors, meta.key);
        } else {
          const snap = await getDocs(collection(db, meta.key));
          deletedCount += await deleteRefsInBatches(
            snap.docs.map(d => d.ref),
            () => {},
            errors,
            meta.key
          );
        }
      } catch (err) {
        errors.push(
          `Aviso ao limpar "${meta.key}" antes da restauração: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }

  // Phase 2: Write backup documents in batches (with per-doc fallback on batch rejection)
  let processedSoFar = 0;

  for (const meta of orderedMeta) {
    const records = params.parsed.collections[meta.key] || [];
    if (records.length === 0) continue;

    // For append-only immutable logs, check existing IDs so we only create missing entries
    let existingIds: Set<string> | null = null;
    if (meta.isAppendOnly) {
      try {
        const existingSnap = await getDocs(collection(db, meta.key));
        existingIds = new Set(existingSnap.docs.map(d => d.id));
      } catch {
        existingIds = new Set();
      }
    }

    const writeOps: Array<{ ref: DocumentReference; payload: Record<string, unknown>; id: string }> = [];
    for (const rec of records) {
      const prepared = prepareDocumentPayload(meta.key, rec);
      if (!prepared.ref) {
        processedSoFar += 1;
        errors.push(`Documento ignorado em "${meta.key}": ID ou referência pai inválida (${rec.id}).`);
        continue;
      }
      if (existingIds && existingIds.has(prepared.docId)) {
        skippedExistingCount += 1;
        processedSoFar += 1;
        continue;
      }
      writeOps.push({ ref: prepared.ref, payload: prepared.payload, id: prepared.docId });
    }

    const CHUNK_SIZE = 80;
    for (let i = 0; i < writeOps.length; i += CHUNK_SIZE) {
      const slice = writeOps.slice(i, i + CHUNK_SIZE);
      params.onProgress?.({
        phase: 'writing',
        currentCollection: meta.label,
        completed: processedSoFar,
        total: totalToWrite || 1,
      });

      try {
        const batch = writeBatch(db);
        for (const op of slice) {
          batch.set(op.ref, op.payload);
        }
        await batch.commit();
        importedCount += slice.length;
        processedSoFar += slice.length;
      } catch {
        // Fallback: commit individually so one invalid document does not block the batch
        for (const op of slice) {
          try {
            await setDoc(op.ref, op.payload);
            importedCount += 1;
          } catch (docErr) {
            errors.push(
              `Falha em ${meta.key}/${op.id}: ${docErr instanceof Error ? docErr.message : String(docErr)}`
            );
          } finally {
            processedSoFar += 1;
          }
        }
      }
    }

    params.onProgress?.({
      phase: 'writing',
      currentCollection: meta.label,
      completed: processedSoFar,
      total: totalToWrite || 1,
    });
  }

  params.onProgress?.({
    phase: 'auditing',
    currentCollection: 'admin_audit_logs',
    completed: totalToWrite || 1,
    total: totalToWrite || 1,
  });

  await recordAdminAuditLog({
    action: 'backup_import',
    target: firebaseConfig.firestoreDatabaseId,
    details: `Restauração de backup JSON (${params.mode === 'replace' ? 'substituição' : 'mesclagem'}): ${importedCount} gravados, ${skippedExistingCount} logs preservados, ${deletedCount} removidos, ${errors.length} erros em ${orderedMeta.length} coleções.`,
    performedBy: params.performedBy,
    performedByUid: params.performedByUid,
  });

  return {
    importedCount,
    skippedExistingCount,
    deletedCount,
    errorCount: errors.length,
    errors,
    collectionsProcessed: orderedMeta.length,
  };
}
