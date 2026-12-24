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
  AdminInternalNote,
  AdminModerationPriority,
  AdminModerationQueueItem,
  AdminModerationQueueStatus,
  AdminNotificationRecord,
  AdminNotificationSeverity,
  AdminNotificationStatus,
  AdminNotificationType,
} from '../types/wiki';
import { SPAM_BOTS_UPDATE_ID } from '../utils/spamAlert';

export const ADMIN_NOTIFICATIONS_COLLECTION = 'admin_notifications';
export const ADMIN_MODERATION_QUEUE_COLLECTION = 'admin_moderation_queue';

export function subscribeToAdminNotifications(
  callback: (items: AdminNotificationRecord[]) => void,
  maxCount = 80
): Unsubscribe {
  const q = query(
    collection(db, ADMIN_NOTIFICATIONS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxCount)
  );
  return onSnapshot(
    q,
    snap => {
      callback(
        snap.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<AdminNotificationRecord, 'id'>),
        }))
      );
    },
    err => {
      console.warn('Erro ao assinar admin_notifications:', err);
      callback([]);
    }
  );
}

export async function createAdminNotification(params: {
  type: AdminNotificationType;
  severity: AdminNotificationSeverity;
  title: string;
  message: string;
  pageSlug?: string;
  pageTitle?: string;
  targetUser?: string;
  botNames?: string[];
  updateId?: string;
  createdBy: string;
}): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação obrigatória para enviar notificação administrativa.');
  }
  const now = new Date().toISOString();
  const payload: Omit<AdminNotificationRecord, 'id'> = {
    type: params.type,
    severity: params.severity,
    status: 'pendente',
    title: params.title.trim().slice(0, 250),
    message: params.message.trim().slice(0, 4000),
    ...(params.pageSlug ? { pageSlug: params.pageSlug.trim().slice(0, 200) } : {}),
    ...(params.pageTitle ? { pageTitle: params.pageTitle.trim().slice(0, 250) } : {}),
    ...(params.targetUser ? { targetUser: params.targetUser.trim().slice(0, 100) } : {}),
    ...(params.botNames && params.botNames.length > 0
      ? { botNames: params.botNames.slice(0, 16) }
      : {}),
    updateId: (params.updateId || SPAM_BOTS_UPDATE_ID).slice(0, 64),
    createdBy: params.createdBy.trim().slice(0, 100),
    createdByUid: auth.currentUser.uid,
    createdAt: now,
    updatedAt: now,
  };
  try {
    const ref = await addDoc(collection(db, ADMIN_NOTIFICATIONS_COLLECTION), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, ADMIN_NOTIFICATIONS_COLLECTION);
    throw err;
  }
}

export async function updateAdminNotificationStatus(params: {
  notifId: string;
  status: AdminNotificationStatus;
  handledBy: string;
  resolutionNote?: string;
}): Promise<void> {
  const ref = doc(db, ADMIN_NOTIFICATIONS_COLLECTION, params.notifId);
  try {
    await updateDoc(ref, {
      status: params.status,
      handledBy: params.handledBy.trim().slice(0, 100),
      ...(params.resolutionNote !== undefined
        ? { resolutionNote: params.resolutionNote.trim().slice(0, 2000) }
        : {}),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${ADMIN_NOTIFICATIONS_COLLECTION}/${params.notifId}`);
    throw err;
  }
}

export async function deleteAdminNotification(notifId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, ADMIN_NOTIFICATIONS_COLLECTION, notifId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${ADMIN_NOTIFICATIONS_COLLECTION}/${notifId}`);
    throw err;
  }
}

export function subscribeToNotificationNotes(
  notifId: string,
  callback: (notes: AdminInternalNote[]) => void
): Unsubscribe {
  const q = query(
    collection(db, ADMIN_NOTIFICATIONS_COLLECTION, notifId, 'notes'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    snap => {
      callback(
        snap.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<AdminInternalNote, 'id'>),
        }))
      );
    },
    err => {
      console.warn('Erro ao assinar notes da notificação:', err);
      callback([]);
    }
  );
}

export async function addNotificationNote(params: {
  notifId: string;
  content: string;
  author: string;
  authorRole: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação obrigatória.');
  }
  const path = `${ADMIN_NOTIFICATIONS_COLLECTION}/${params.notifId}/notes`;
  const payload: Omit<AdminInternalNote, 'id'> = {
    content: params.content.trim().slice(0, 4000),
    author: params.author.trim().slice(0, 100),
    authorUid: auth.currentUser.uid,
    authorRole: params.authorRole.trim().slice(0, 50),
    createdAt: new Date().toISOString(),
  };
  try {
    await addDoc(collection(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    throw err;
  }
}

export function subscribeToModerationQueue(
  callback: (items: AdminModerationQueueItem[]) => void,
  maxCount = 80
): Unsubscribe {
  const q = query(
    collection(db, ADMIN_MODERATION_QUEUE_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(maxCount)
  );
  return onSnapshot(
    q,
    snap => {
      callback(
        snap.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<AdminModerationQueueItem, 'id'>),
        }))
      );
    },
    err => {
      console.warn('Erro ao assinar admin_moderation_queue:', err);
      callback([]);
    }
  );
}

export async function createModerationQueueItem(params: {
  kind: AdminModerationQueueItem['kind'];
  priority: AdminModerationPriority;
  title: string;
  reason: string;
  pageSlug?: string;
  pageTitle?: string;
  submittedBy: string;
}): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Autenticação obrigatória.');
  }
  const now = new Date().toISOString();
  const payload: Omit<AdminModerationQueueItem, 'id'> = {
    kind: params.kind,
    priority: params.priority,
    status: 'aberto',
    title: params.title.trim().slice(0, 250),
    reason: params.reason.trim().slice(0, 4000),
    ...(params.pageSlug ? { pageSlug: params.pageSlug.trim().slice(0, 200) } : {}),
    ...(params.pageTitle ? { pageTitle: params.pageTitle.trim().slice(0, 250) } : {}),
    submittedBy: params.submittedBy.trim().slice(0, 100),
    submittedByUid: auth.currentUser.uid,
    createdAt: now,
    updatedAt: now,
  };
  try {
    const ref = await addDoc(collection(db, ADMIN_MODERATION_QUEUE_COLLECTION), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, ADMIN_MODERATION_QUEUE_COLLECTION);
    throw err;
  }
}

export async function updateModerationQueueItem(params: {
  itemId: string;
  status: AdminModerationQueueStatus;
  assignedTo?: string;
  decisionNote?: string;
}): Promise<void> {
  const ref = doc(db, ADMIN_MODERATION_QUEUE_COLLECTION, params.itemId);
  try {
    await updateDoc(ref, {
      status: params.status,
      ...(params.assignedTo !== undefined ? { assignedTo: params.assignedTo.trim().slice(0, 100) } : {}),
      ...(params.decisionNote !== undefined ? { decisionNote: params.decisionNote.trim().slice(0, 2000) } : {}),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${ADMIN_MODERATION_QUEUE_COLLECTION}/${params.itemId}`);
    throw err;
  }
}
