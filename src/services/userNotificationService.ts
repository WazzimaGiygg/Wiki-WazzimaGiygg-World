import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  writeBatch,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { PageRevision, RecentChange, WikiPage } from '../types/wiki';
import { slugify } from '../core/parser';

const WIKI_PAGES_COLLECTION = 'wiki_pages';
const RECENT_CHANGES_COLLECTION = 'recent_changes';

const SYSTEM_PSEUDO_AUTHOR_IDS = new Set([
  'system',
  'system_admin',
  'anonymous',
  'wiki_bot',
]);

const SYSTEM_PSEUDO_AUTHORS = new Set([
  'sistema mediawiki',
  'sistema mediawiki ts',
  'comunidade wikiwazzimagiygg',
  'equipe de engenharia',
  'equipe wikiwazzimagiygg',
]);

export interface PageCreatorInfo {
  author: string;
  authorId: string;
  isSystemAuthor: boolean;
}

export type UserTalkNotificationCategory =
  | 'eliminacao_rapida'
  | 'bot_reavaliacao'
  | 'protecao_pagina'
  | 'edicao_artigo'
  | 'reversao_artigo'
  | 'bloqueio_conta'
  | 'desbloqueio_conta'
  | 'direitos_usuario'
  | 'checkuser'
  | 'arbcom'
  | 'ucoc'
  | 'acao_administrativa';

export interface NotifyUserTalkParams {
  targetUsername: string;
  targetUid?: string;
  category: UserTalkNotificationCategory;
  topicTitle: string;
  details: string;
  performedBy: string;
  performedByUid?: string;
  performedByRole?: string;
  relatedPageSlug?: string;
  relatedPageTitle?: string;
  reason?: string;
  extraBullets?: string[];
}

function isSystemCreator(author: string, authorId?: string): boolean {
  if (authorId && SYSTEM_PSEUDO_AUTHOR_IDS.has(authorId.trim().toLowerCase())) {
    return true;
  }
  const cleanName = author.trim().toLowerCase();
  return !cleanName || SYSTEM_PSEUDO_AUTHORS.has(cleanName);
}

function sanitizeParamValue(raw: string): string {
  return String(raw || '')
    .replace(/[|{}[\]\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Resolves the original creator of a wiki page by checking its earliest revision
 * in `wiki_pages/{slug}/revisions`, falling back to the current page document.
 */
export async function resolveOriginalPageCreator(
  pageOrSlug: WikiPage | string
): Promise<PageCreatorInfo | null> {
  const slug = typeof pageOrSlug === 'string' ? slugify(pageOrSlug) : pageOrSlug.slug;
  const fallbackPage = typeof pageOrSlug === 'string' ? null : pageOrSlug;

  try {
    const revCol = collection(db, `${WIKI_PAGES_COLLECTION}/${slug}/revisions`);
    const q = query(revCol, orderBy('timestamp', 'asc'), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const firstRev = snap.docs[0].data() as PageRevision;
      const author = (firstRev.author || fallbackPage?.author || '').trim();
      const authorId = (firstRev.authorId || fallbackPage?.authorId || '').trim();
      if (author) {
        return {
          author,
          authorId,
          isSystemAuthor: isSystemCreator(author, authorId),
        };
      }
    }
  } catch (err) {
    console.warn(`Aviso ao consultar criador original de "${slug}":`, err);
  }

  let page = fallbackPage;
  if (!page) {
    try {
      const pageSnap = await getDoc(doc(db, WIKI_PAGES_COLLECTION, slug));
      if (pageSnap.exists()) {
        page = pageSnap.data() as WikiPage;
      }
    } catch {
      // ignore
    }
  }

  if (!page?.author) return null;
  return {
    author: page.author.trim(),
    authorId: (page.authorId || '').trim(),
    isSystemAuthor: isSystemCreator(page.author, page.authorId),
  };
}

/**
 * Resolves the canonical Talk page title & slug for a user (`Discussão_Usuário:<Nome>` or
 * disambiguated `Discussão_Usuário:<Nome> (<UID>)` if it exists).
 */
export async function resolveUserTalkTarget(
  targetUsername: string,
  targetUid?: string
): Promise<{ talkTitle: string; talkSlug: string; userPageSlug: string; existingPage: WikiPage | null }> {
  const cleanName = targetUsername
    .trim()
    .replace(/^(?:Usuário|User|Discussão_Usuário|Discussão Usuário):/i, '')
    .trim() || 'Usuário';
  const cleanUid = targetUid?.trim();

  if (cleanUid) {
    const disambigTalkTitle = `Discussão_Usuário:${cleanName} (${cleanUid})`;
    const disambigTalkSlug = slugify(disambigTalkTitle).slice(0, 195);
    const disambigUserSlug = slugify(`Usuário:${cleanName} (${cleanUid})`).slice(0, 195);
    try {
      const disambigSnap = await getDoc(doc(db, WIKI_PAGES_COLLECTION, disambigTalkSlug));
      if (disambigSnap.exists()) {
        return {
          talkTitle: disambigTalkTitle,
          talkSlug: disambigTalkSlug,
          userPageSlug: disambigUserSlug,
          existingPage: disambigSnap.data() as WikiPage,
        };
      }
      const disambigUserSnap = await getDoc(doc(db, WIKI_PAGES_COLLECTION, disambigUserSlug));
      if (disambigUserSnap.exists()) {
        const pageData = disambigUserSnap.data() as WikiPage;
        if (!cleanUid || pageData.authorId === cleanUid) {
          return {
            talkTitle: disambigTalkTitle,
            talkSlug: disambigTalkSlug,
            userPageSlug: disambigUserSlug,
            existingPage: null,
          };
        }
      }
    } catch {
      // Fallback to standard talk slug
    }
  }

  const standardTalkTitle = `Discussão_Usuário:${cleanName}`;
  const standardTalkSlug = slugify(standardTalkTitle).slice(0, 195);
  const standardUserSlug = slugify(`Usuário:${cleanName}`).slice(0, 195);

  let existingPage: WikiPage | null = null;
  try {
    const stdSnap = await getDoc(doc(db, WIKI_PAGES_COLLECTION, standardTalkSlug));
    if (stdSnap.exists()) {
      existingPage = stdSnap.data() as WikiPage;
    }
  } catch {
    // ignore
  }

  return {
    talkTitle: existingPage?.title || standardTalkTitle,
    talkSlug: standardTalkSlug,
    userPageSlug: standardUserSlug,
    existingPage,
  };
}

/**
 * Appends an automatic notification both to the `Discussão_Usuário:<Nome>` wikitext page
 * (creating it if necessary) AND to `wiki_pages/{talkSlug}/talks` so it renders in
 * both the Wiki article body and the live TalkView tab (WZM1.9.1RP.42).
 */
export async function notifyUserTalkPage(
  params: NotifyUserTalkParams
): Promise<{ sent: boolean; talkSlug?: string; reason?: string }> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    return { sent: false, reason: 'Usuário autenticado obrigatório para registrar notificação.' };
  }

  const targetName = params.targetUsername.trim();
  if (!targetName || isSystemCreator(targetName, params.targetUid)) {
    return { sent: false, reason: 'Autor de sistema ou alvo vazio ignorado.' };
  }

  const now = new Date();
  const isoNow = now.toISOString();
  const formattedDate = now.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const { talkTitle, talkSlug, userPageSlug, existingPage } = await resolveUserTalkTarget(
    targetName,
    params.targetUid
  );

  const actorName = (params.performedBy || auth.currentUser.displayName || 'Administração').slice(0, 95);
  const actorUid = (params.performedByUid || auth.currentUser.uid).slice(0, 120);
  const roleLabel = params.performedByRole ? ` (${params.performedByRole})` : '';
  const cleanTopicTitle = params.topicTitle.trim().slice(0, 240);
  const cleanSummary = `Notificação automática (WZM1.9): ${cleanTopicTitle}`.slice(0, 480);

  const pageLinkText = params.relatedPageSlug
    ? `[[${params.relatedPageSlug}|${params.relatedPageTitle || params.relatedPageSlug.replace(/_/g, ' ')}]]`
    : '';

  const templateCall = [
    '{{Notificação_administrativa',
    `| assunto = ${sanitizeParamValue(cleanTopicTitle)}`,
    ...(params.relatedPageSlug
      ? [`| página = ${sanitizeParamValue(params.relatedPageSlug)}`]
      : []),
    `| motivo = ${sanitizeParamValue(params.reason || params.details)}`,
    `| responsável = ${sanitizeParamValue(`${actorName}${roleLabel}`)}`,
    `| data = ${formattedDate}`,
    '}}',
  ].join('\n');

  const bulletLines: string[] = [
    `* '''Resumo:''' ${params.details.trim()}`,
    ...(pageLinkText ? [`* '''Página relacionada:''' ${pageLinkText}`] : []),
    ...(params.reason?.trim() ? [`* '''Motivo / Justificativa:''' ${params.reason.trim()}`] : []),
    ...(params.extraBullets || []).map(b => `* ${b}`),
    `* '''Responsável pela ação:''' [[Usuário:${actorName}|${actorName}]]${roleLabel}`,
    `* '''Data e hora:''' ${formattedDate}`,
  ];

  const sectionWikitext = `== ${cleanTopicTitle} ==\n${templateCall}\n\n${bulletLines.join('\n')}\n\n''Mensagem inserida automaticamente pelo sistema de registro WZM1.9.1RP.42.''`;

  try {
    // 1. Write to talks subcollection (visible in Discussão tab / TalkView)
    await addDoc(collection(db, `${WIKI_PAGES_COLLECTION}/${talkSlug}/talks`), {
      pageId: talkSlug,
      topicTitle: cleanTopicTitle,
      content: `${templateCall}\n\n${bulletLines.join('\n')}`.slice(0, 49000),
      author: actorName,
      authorId: auth.currentUser.uid,
      timestamp: isoNow,
    });

    // 2. Create or append to the Discussão_Usuário:<Nome> WikiPage document
    const headerBase = existingPage
      ? existingPage.content.trim()
      : `== Discussão de Usuário: ${targetName} ==\n\nEspaço de mensagens e notificações automáticas referentes à conta [[${userPageSlug}|Usuário:${targetName}]].\n\n[[Categoria:Discussões_de_Usuários]]`;

    const nextContent = `${headerBase}\n\n${sectionWikitext}`.slice(0, 495000);
    const oldLen = existingPage ? new Blob([existingPage.content]).size : 0;
    const byteSize = new Blob([nextContent]).size;
    const revId = `rev_notify_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const updatedTalkPage: WikiPage = {
      slug: talkSlug,
      title: talkTitle,
      titleLower: talkTitle.toLowerCase(),
      namespace: 'Talk',
      content: nextContent,
      summary: cleanSummary,
      author: actorName,
      authorId: actorUid,
      revisionCount: (existingPage?.revisionCount || 0) + 1,
      latestRevisionId: revId,
      categories: existingPage?.categories?.length
        ? existingPage.categories
        : ['Discussões de Usuários'],
      createdAt: existingPage?.createdAt || isoNow,
      updatedAt: isoNow,
      isLocked: existingPage?.isLocked ?? false,
      protectionLevel: existingPage?.protectionLevel || 'unprotected',
      ...(existingPage?.protectionReason ? { protectionReason: existingPage.protectionReason } : {}),
      ...(existingPage?.protectedBy ? { protectedBy: existingPage.protectedBy } : {}),
      ...(existingPage?.protectedByUid ? { protectedByUid: existingPage.protectedByUid } : {}),
      ...(existingPage?.protectedAt ? { protectedAt: existingPage.protectedAt } : {}),
      ...(existingPage?.protectionExpiry ? { protectionExpiry: existingPage.protectionExpiry } : {}),
    };

    const newRevision: PageRevision = {
      revId,
      pageId: talkSlug,
      pageTitle: talkTitle,
      content: nextContent,
      summary: cleanSummary,
      timestamp: isoNow,
      author: actorName,
      authorId: actorUid,
      byteSize,
      minorEdit: false,
    };

    const recentChange: RecentChange = {
      pageId: talkSlug,
      pageTitle: talkTitle,
      author: actorName,
      authorId: actorUid,
      summary: cleanSummary,
      timestamp: isoNow,
      oldLen,
      newLen: byteSize,
      revId,
      minorEdit: false,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, WIKI_PAGES_COLLECTION, talkSlug), updatedTalkPage);
    batch.set(doc(db, `${WIKI_PAGES_COLLECTION}/${talkSlug}/revisions`, revId), newRevision);
    batch.set(doc(collection(db, RECENT_CHANGES_COLLECTION)), recentChange);
    await batch.commit();

    return { sent: true, talkSlug };
  } catch (err) {
    console.warn(`Não foi possível gravar notificação na discussão de ${targetName}:`, err);
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Erro ao registrar na discussão do usuário.',
    };
  }
}

/**
 * Helper for actions performed on a wiki article: resolves the original article creator
 * and notifies their User Talk Page if the article was created by a real user (and avoids
 * notifying Talk/Template/Special maintenance loops).
 */
export async function notifyArticleCreatorOnAction(params: {
  page: WikiPage;
  category: UserTalkNotificationCategory;
  topicTitle: string;
  details: string;
  reason?: string;
  performedBy: string;
  performedByUid?: string;
  performedByRole?: string;
  /** If true, skips notification when acting user IS the creator (e.g., creator editing their own article normally). */
  skipIfSelf?: boolean;
  /** Optional pre-resolved creator to use after page deletion */
  preResolvedCreator?: PageCreatorInfo | null;
  extraBullets?: string[];
}): Promise<{ sent: boolean; creatorName?: string; talkSlug?: string }> {
  const { page } = params;
  // Never recurse on Talk/Special/Template/Category maintenance pages unless explicitly targeted
  if (page.namespace === 'Talk' || page.namespace === 'Special') {
    return { sent: false };
  }

  const creator =
    params.preResolvedCreator !== undefined
      ? params.preResolvedCreator
      : await resolveOriginalPageCreator(page);

  if (!creator || creator.isSystemAuthor) {
    return { sent: false };
  }

  if (params.skipIfSelf) {
    const sameUid =
      Boolean(params.performedByUid && creator.authorId && params.performedByUid === creator.authorId);
    const sameName =
      params.performedBy.trim().toLowerCase() === creator.author.trim().toLowerCase();
    if (sameUid || sameName) {
      return { sent: false };
    }
  }

  const res = await notifyUserTalkPage({
    targetUsername: creator.author,
    targetUid: creator.authorId || undefined,
    category: params.category,
    topicTitle: params.topicTitle,
    details: params.details,
    reason: params.reason,
    performedBy: params.performedBy,
    performedByUid: params.performedByUid,
    performedByRole: params.performedByRole,
    relatedPageSlug: page.slug,
    relatedPageTitle: page.title,
    extraBullets: params.extraBullets,
  });

  return {
    sent: res.sent,
    creatorName: creator.author,
    talkSlug: res.talkSlug,
  };
}
