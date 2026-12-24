import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  Unsubscribe,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import {
  AdminDossierAttachment,
  AdminDossierCategory,
  AdminDossierEntry,
  AdminDossierRecord,
  AdminDossierStatus,
  AdminInternalNote,
  AdminInternalPolicyRecord,
  AdminInternalPolicyRevision,
  AdminInternalPolicyScope,
  AdminInternalPolicyStatus,
  AdminSystemSnapshotRecord,
} from '../types/wiki';
import { WIKI_SITE_VERSION } from '../core/version';
import { getFirestoreCollectionStats, recordAdminAuditLog } from './firebaseAdminService';

export const ADMIN_DOSSIERS_COLLECTION = 'admin_dossiers';
export const ADMIN_POLICIES_COLLECTION = 'admin_policies_internal';
export const ADMIN_SNAPSHOTS_COLLECTION = 'admin_system_snapshots';

// ============================================================================
// DOSSIÊS ADMINISTRATIVOS (admin_dossiers + /entries + /attachments)
// ============================================================================

export function subscribeToAdminDossiers(
  callback: (items: AdminDossierRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, ADMIN_DOSSIERS_COLLECTION), orderBy('updatedAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    snap => {
      callback(
        snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<AdminDossierRecord, 'id'>) }))
      );
    },
    err => {
      console.warn('Erro ao assinar admin_dossiers:', err);
      callback([]);
    }
  );
}

export async function createAdminDossier(params: {
  title: string;
  category: AdminDossierCategory;
  status: AdminDossierStatus;
  summary: string;
  author: string;
}): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação administrativa obrigatória.');
  }
  const now = new Date().toISOString();
  const code = `DOS-${now.slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
  const payload: Omit<AdminDossierRecord, 'id'> = {
    code,
    title: params.title.trim().slice(0, 250),
    category: params.category,
    status: params.status,
    summary: params.summary.trim().slice(0, 5000),
    createdBy: params.author.trim().slice(0, 100),
    createdByUid: auth.currentUser.uid,
    createdAt: now,
    updatedAt: now,
  };
  try {
    const ref = await addDoc(collection(db, ADMIN_DOSSIERS_COLLECTION), payload);
    await recordAdminAuditLog({
      action: 'admin_dossier',
      target: code,
      details: `Dossiê administrativo criado: "${payload.title}" (${payload.category}).`,
      performedBy: params.author,
      performedByUid: auth.currentUser.uid,
    }).catch(() => {});
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, ADMIN_DOSSIERS_COLLECTION);
    throw err;
  }
}

export async function updateAdminDossierStatus(
  dossierId: string,
  status: AdminDossierStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, ADMIN_DOSSIERS_COLLECTION, dossierId), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${ADMIN_DOSSIERS_COLLECTION}/${dossierId}`);
    throw err;
  }
}

export function subscribeToDossierEntries(
  dossierId: string,
  callback: (items: AdminDossierEntry[]) => void
): Unsubscribe {
  const q = query(
    collection(db, ADMIN_DOSSIERS_COLLECTION, dossierId, 'entries'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    snap => {
      callback(snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<AdminDossierEntry, 'id'>) })));
    },
    err => {
      console.warn('Erro ao assinar entries do dossiê:', err);
      callback([]);
    }
  );
}

export async function addDossierEntry(params: {
  dossierId: string;
  entryType: AdminDossierEntry['entryType'];
  content: string;
  author: string;
  authorRole: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação administrativa obrigatória.');
  }
  const now = new Date().toISOString();
  const path = `${ADMIN_DOSSIERS_COLLECTION}/${params.dossierId}/entries`;
  try {
    await addDoc(collection(db, path), {
      entryType: params.entryType,
      content: params.content.trim().slice(0, 8000),
      author: params.author.trim().slice(0, 100),
      authorUid: auth.currentUser.uid,
      authorRole: params.authorRole.trim().slice(0, 50),
      createdAt: now,
    });
    await updateDoc(doc(db, ADMIN_DOSSIERS_COLLECTION, params.dossierId), { updatedAt: now }).catch(() => {});
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    throw err;
  }
}

export function subscribeToDossierAttachments(
  dossierId: string,
  callback: (items: AdminDossierAttachment[]) => void
): Unsubscribe {
  const q = query(
    collection(db, ADMIN_DOSSIERS_COLLECTION, dossierId, 'attachments'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    snap => {
      callback(
        snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<AdminDossierAttachment, 'id'>) }))
      );
    },
    err => {
      console.warn('Erro ao assinar attachments do dossiê:', err);
      callback([]);
    }
  );
}

export async function addDossierAttachment(params: {
  dossierId: string;
  label: string;
  referenceType: AdminDossierAttachment['referenceType'];
  referenceValue: string;
  notes?: string;
  addedBy: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação administrativa obrigatória.');
  }
  const refVal = params.referenceValue.trim().slice(0, 500);
  if (params.referenceType === 'link_externo' && !/^https?:\/\//i.test(refVal)) {
    throw new Error('Links externos em anexos devem começar com http:// ou https://.');
  }
  const path = `${ADMIN_DOSSIERS_COLLECTION}/${params.dossierId}/attachments`;
  try {
    await addDoc(collection(db, path), {
      label: params.label.trim().slice(0, 200),
      referenceType: params.referenceType,
      referenceValue: refVal,
      ...(params.notes?.trim() ? { notes: params.notes.trim().slice(0, 1000) } : {}),
      addedBy: params.addedBy.trim().slice(0, 100),
      addedByUid: auth.currentUser.uid,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    throw err;
  }
}

// ============================================================================
// POLÍTICAS INTERNAS (admin_policies_internal + /revisions)
// ============================================================================

export function subscribeToInternalPolicies(
  callback: (items: AdminInternalPolicyRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, ADMIN_POLICIES_COLLECTION), orderBy('updatedAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    snap => {
      callback(
        snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<AdminInternalPolicyRecord, 'id'>) }))
      );
    },
    err => {
      console.warn('Erro ao assinar admin_policies_internal:', err);
      callback([]);
    }
  );
}

export async function createInternalPolicy(params: {
  title: string;
  scope: AdminInternalPolicyScope;
  status: AdminInternalPolicyStatus;
  content: string;
  author: string;
}): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Apenas burocratas podem criar políticas internas.');
  }
  const now = new Date().toISOString();
  const code = `POL-${params.scope.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
  const payload: Omit<AdminInternalPolicyRecord, 'id'> = {
    code,
    title: params.title.trim().slice(0, 250),
    scope: params.scope,
    status: params.status,
    content: params.content.trim().slice(0, 20000),
    version: 1,
    updatedBy: params.author.trim().slice(0, 100),
    updatedByUid: auth.currentUser.uid,
    createdAt: now,
    updatedAt: now,
  };
  try {
    const ref = await addDoc(collection(db, ADMIN_POLICIES_COLLECTION), payload);
    await addDoc(collection(db, ADMIN_POLICIES_COLLECTION, ref.id, 'revisions'), {
      version: 1,
      content: payload.content,
      changeSummary: 'Criação inicial da política interna.',
      author: payload.updatedBy,
      authorUid: auth.currentUser.uid,
      createdAt: now,
    });
    await recordAdminAuditLog({
      action: 'admin_policy',
      target: code,
      details: `Política interna criada: "${payload.title}" (v1).`,
      performedBy: params.author,
      performedByUid: auth.currentUser.uid,
    }).catch(() => {});
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, ADMIN_POLICIES_COLLECTION);
    throw err;
  }
}

export async function updateInternalPolicyWithRevision(params: {
  policy: AdminInternalPolicyRecord;
  content: string;
  status: AdminInternalPolicyStatus;
  changeSummary: string;
  author: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Apenas burocratas podem atualizar políticas internas.');
  }
  const now = new Date().toISOString();
  const nextVersion = (params.policy.version || 1) + 1;
  try {
    await updateDoc(doc(db, ADMIN_POLICIES_COLLECTION, params.policy.id), {
      content: params.content.trim().slice(0, 20000),
      status: params.status,
      version: nextVersion,
      updatedBy: params.author.trim().slice(0, 100),
      updatedByUid: auth.currentUser.uid,
      updatedAt: now,
    });
    await addDoc(collection(db, ADMIN_POLICIES_COLLECTION, params.policy.id, 'revisions'), {
      version: nextVersion,
      content: params.content.trim().slice(0, 20000),
      changeSummary: params.changeSummary.trim().slice(0, 500) || `Atualização v${nextVersion}`,
      author: params.author.trim().slice(0, 100),
      authorUid: auth.currentUser.uid,
      createdAt: now,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${ADMIN_POLICIES_COLLECTION}/${params.policy.id}`);
    throw err;
  }
}

export function subscribeToPolicyRevisions(
  policyId: string,
  callback: (items: AdminInternalPolicyRevision[]) => void
): Unsubscribe {
  const q = query(
    collection(db, ADMIN_POLICIES_COLLECTION, policyId, 'revisions'),
    orderBy('version', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    snap => {
      callback(
        snap.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<AdminInternalPolicyRevision, 'id'>),
        }))
      );
    },
    err => {
      console.warn('Erro ao assinar revisions da política:', err);
      callback([]);
    }
  );
}

// ============================================================================
// ANOTAÇÕES INTERNAS EM DISCUSSÕES (admin_discussions/{topicId}/notes)
// ============================================================================

export function subscribeToDiscussionNotes(
  topicId: string,
  callback: (items: AdminInternalNote[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'admin_discussions', topicId, 'notes'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    snap => {
      callback(snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<AdminInternalNote, 'id'>) })));
    },
    err => {
      console.warn('Erro ao assinar notes de admin_discussions:', err);
      callback([]);
    }
  );
}

export async function addDiscussionNote(params: {
  topicId: string;
  content: string;
  author: string;
  authorRole: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação administrativa obrigatória.');
  }
  const path = `admin_discussions/${params.topicId}/notes`;
  try {
    await addDoc(collection(db, path), {
      content: params.content.trim().slice(0, 4000),
      author: params.author.trim().slice(0, 100),
      authorUid: auth.currentUser.uid,
      authorRole: params.authorRole.trim().slice(0, 50),
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    throw err;
  }
}

// ============================================================================
// SNAPSHOTS DO SISTEMA (admin_system_snapshots — exclusivo Burocrata)
// ============================================================================

export function subscribeToSystemSnapshots(
  callback: (items: AdminSystemSnapshotRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, ADMIN_SNAPSHOTS_COLLECTION), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    snap => {
      callback(
        snap.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<AdminSystemSnapshotRecord, 'id'>),
        }))
      );
    },
    err => {
      console.warn('Erro ao assinar admin_system_snapshots:', err);
      callback([]);
    }
  );
}

export async function captureSystemSnapshot(params: {
  label: string;
  summary: string;
  author: string;
}): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Apenas burocratas podem gerar snapshots estruturais.');
  }
  const stats = await getFirestoreCollectionStats();
  const countsMap: Record<string, number> = {};
  let totalDocuments = 0;
  for (const s of stats) {
    countsMap[s.id] = s.count;
    if (s.count > 0) totalDocuments += s.count;
  }
  const now = new Date().toISOString();
  const payload: Omit<AdminSystemSnapshotRecord, 'id'> = {
    label: params.label.trim().slice(0, 200),
    summary: params.summary.trim().slice(0, 2000),
    wikiVersion: WIKI_SITE_VERSION,
    totalCollections: stats.length,
    totalDocuments,
    countsJson: JSON.stringify(countsMap).slice(0, 8000),
    createdBy: params.author.trim().slice(0, 100),
    createdByUid: auth.currentUser.uid,
    createdAt: now,
  };
  try {
    const ref = await addDoc(collection(db, ADMIN_SNAPSHOTS_COLLECTION), payload);
    await recordAdminAuditLog({
      action: 'admin_snapshot',
      target: payload.label,
      details: `Snapshot estrutural gravado (${totalDocuments} documentos em ${stats.length} coleções).`,
      performedBy: params.author,
      performedByUid: auth.currentUser.uid,
    }).catch(() => {});
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, ADMIN_SNAPSHOTS_COLLECTION);
    throw err;
  }
}

export async function deleteSystemSnapshot(snapshotId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, ADMIN_SNAPSHOTS_COLLECTION, snapshotId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${ADMIN_SNAPSHOTS_COLLECTION}/${snapshotId}`);
    throw err;
  }
}
