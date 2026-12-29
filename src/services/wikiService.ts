import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  writeBatch,
  runTransaction,
  query,
  orderBy,
  limit,
  where,
  startAfter,
  documentId,
  onSnapshot,
  Unsubscribe,
  QueryDocumentSnapshot,
  QueryConstraint,
  DocumentData,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import {
  publicWikiCache,
  PUBLIC_CACHE_TTL,
  invalidatePublicPageCaches,
} from '../utils/wikiCache';
import {
  trackFirestoreRead,
  trackFirestoreWrite,
  trackCacheHit,
  trackCacheMiss,
  registerFirestoreListener,
  recordFirestoreError,
} from '../utils/firestoreQuotaMonitor';
import { scoreWikiSearchMatch } from '../utils/searchRelevance';
import {
  WikiPage,
  PageRevision,
  RecentChange,
  PageNamespace,
  TalkComment,
  WikiSettings,
  UserGroup,
  UserRightsRecord,
  BureaucratLogEntry,
  WikiUser,
  PageProtectionLevel,
  PageProtectionLogEntry,
  CheckUserCase,
  UnblockRequest,
  UnblockVote,
  UnblockStatus,
  ArbComCase,
  UCoCReport,
  UCoCStatus,
} from '../types/wiki';
import { INITIAL_PAGES } from '../core/defaultPages';
import { slugify } from '../core/parser';
import {
  notifyUserTalkPage,
  notifyArticleCreatorOnAction,
} from './userNotificationService';
import { redactPiiFromPublicText } from '../utils/governance';
import { recordGovernanceAuditBestEffort } from './governanceService';

const WIKI_PAGES_COLLECTION = 'wiki_pages';
const RECENT_CHANGES_COLLECTION = 'recent_changes';
const WIKI_SETTINGS_COLLECTION = 'wiki_settings';
const USER_ROLES_COLLECTION = 'user_roles';
const BUREAUCRAT_LOGS_COLLECTION = 'bureaucrat_logs';
const PAGE_PROTECTION_LOGS_COLLECTION = 'page_protection_logs';
const CHECKUSER_COLLECTION = 'checkuser_cases';
const UNBLOCK_COLLECTION = 'unblock_requests';
const ARBCOM_COLLECTION = 'arbcom_cases';
const UCOC_COLLECTION = 'ucoc_reports';
export const DEFAULT_SUPER_ADMIN_EMAIL = 'pedrohenriquecardonaperes@gmail.com';

let isSeeding = false;

// Ensure initial pages exist in Firestore if database is fresh
export async function seedInitialPagesIfNeeded(): Promise<void> {
  if (isSeeding || !auth.currentUser || auth.currentUser.isAnonymous) return;
  isSeeding = true;
  try {
    const existingSnap = await getDocs(collection(db, WIKI_PAGES_COLLECTION));
    const existingDocs = new Map(existingSnap.docs.map(d => [d.id, d.data()]));

    const INITIAL_REFRESH_IDS: Record<string, string[]> = {
      'Ajuda:Predefinições': [
        'rev_initial_help_templates',
        'rev_initial_help_templates_v2',
        'rev_initial_help_templates_v3',
        'rev_initial_help_templates_v4',
        'rev_initial_help_templates_v5',
      ],
      'Exemplo_de_Uso_de_Predefinições': [
        'rev_initial_template_example_article',
        'rev_initial_template_example_article_v2',
        'rev_initial_template_example_article_v3',
        'rev_initial_template_example_article_v4',
      ],
      'Página_principal': [
        'rev_initial_wazzima_main',
      ],
    };

    const missingEntries = Object.entries(INITIAL_PAGES).filter(([slug, page]) => {
      const existing = existingDocs.get(slug);
      if (!existing) return true;
      const oldRevIds = INITIAL_REFRESH_IDS[slug];
      return Boolean(
        oldRevIds &&
        existing.revisionCount === 1 &&
        oldRevIds.includes(existing.latestRevisionId) &&
        existing.latestRevisionId !== page.latestRevisionId
      );
    });

    const BATCH_SIZE = 12;
    for (let i = 0; i < missingEntries.length; i += BATCH_SIZE) {
      const chunk = missingEntries.slice(i, i + BATCH_SIZE);
      await Promise.all(
        chunk.map(async ([slug, page]) => {
          const isNewPage = !existingDocs.has(slug);
          const pageRef = doc(db, WIKI_PAGES_COLLECTION, slug);
          await setDoc(pageRef, {
            ...page,
            titleLower: page.title.toLowerCase(),
          });

          const revRef = doc(
            db,
            `${WIKI_PAGES_COLLECTION}/${slug}/revisions`,
            page.latestRevisionId
          );
          await setDoc(revRef, {
            revId: page.latestRevisionId,
            pageId: slug,
            pageTitle: page.title,
            content: page.content,
            summary: page.summary,
            timestamp: isNewPage ? page.createdAt : page.updatedAt,
            author: page.author,
            authorId: page.authorId,
            byteSize: new Blob([page.content]).size,
            minorEdit: false,
          });

          if (isNewPage && page.namespace !== 'Template' && page.namespace !== 'Category') {
            await addDoc(collection(db, RECENT_CHANGES_COLLECTION), {
              pageId: slug,
              pageTitle: page.title,
              author: page.author,
              authorId: page.authorId,
              summary: page.summary,
              timestamp: page.updatedAt,
              oldLen: 0,
              newLen: new Blob([page.content]).size,
              revId: page.latestRevisionId,
              minorEdit: false,
            });
          }
        })
      );
    }

    // Governance sample seeding disabled for regular accounts to comply with strict RBAC rules
    // and prevent fabricated UIDs in audit/investigation collections.
  } catch (error) {
    console.warn('Could not seed initial pages to Firestore:', error);
  } finally {
    isSeeding = false;
  }
}

// 1. REAL-TIME PAGE SUBSCRIPTION - WITH PUBLIC CACHE & QUOTA TRACKING
export function subscribeToPage(
  rawSlug: string,
  callback: (page: WikiPage | null) => void
): Unsubscribe {
  const slug = slugify(rawSlug);
  const cacheKey = `page:${slug}`;
  const cached = publicWikiCache.get<WikiPage>(cacheKey);
  if (cached) {
    trackCacheHit();
    callback(cached);
  }

  const pageRef = doc(db, WIKI_PAGES_COLLECTION, slug);
  const releaseListener = registerFirestoreListener();

  const unsub = onSnapshot(
    pageRef,
    snapshot => {
      if (snapshot.exists()) {
        const data = snapshot.data() as WikiPage;
        trackFirestoreRead(1);
        publicWikiCache.set(cacheKey, data, PUBLIC_CACHE_TTL.PAGE_MS);
        callback(data);
      } else if (INITIAL_PAGES[slug]) {
        callback(INITIAL_PAGES[slug]);
      } else {
        callback(null);
      }
    },
    error => {
      console.warn(`Firestore onSnapshot error for page ${slug}:`, error);
      recordFirestoreError(error);
      callback(cached || INITIAL_PAGES[slug] || null);
    }
  );

  return () => {
    releaseListener();
    unsub();
  };
}

export async function getCachedPage(rawSlug: string): Promise<WikiPage | null> {
  const slug = slugify(rawSlug);
  const cacheKey = `page:${slug}`;
  const cached = publicWikiCache.get<WikiPage>(cacheKey);
  if (cached) {
    trackCacheHit();
    return cached;
  }
  trackCacheMiss();
  try {
    const snap = await getDoc(doc(db, WIKI_PAGES_COLLECTION, slug));
    trackFirestoreRead(1);
    if (snap.exists()) {
      const data = snap.data() as WikiPage;
      publicWikiCache.set(cacheKey, data, PUBLIC_CACHE_TTL.PAGE_MS);
      return data;
    }
  } catch (error) {
    console.warn(`Could not fetch page ${slug}:`, error);
    recordFirestoreError(error);
  }
  return INITIAL_PAGES[slug] || null;
}

export interface PaginatedResult<T> {
  items: T[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

// 2. REAL-TIME ALL PAGES SUBSCRIPTION - BOUNDED FOR FIREBASE SPARK
export function subscribeToAllPages(
  callback: (pages: WikiPage[]) => void,
  maxCount = 200
): Unsubscribe {
  const colRef = collection(db, WIKI_PAGES_COLLECTION);
  const safeLimit = Math.max(1, Math.min(maxCount, 500));
  const q = query(colRef, orderBy('title', 'asc'), limit(safeLimit));
  const releaseListener = registerFirestoreListener();

  const unsub = onSnapshot(
    q,
    snapshot => {
      const pages: WikiPage[] = snapshot.docs.map(docSnap => docSnap.data() as WikiPage);
      trackFirestoreRead(Math.max(1, snapshot.docChanges().length));
      pages.sort((a, b) => a.title.localeCompare(b.title));
      callback(pages);
    },
    error => {
      console.warn('Firestore onSnapshot error for all pages:', error);
      recordFirestoreError(error);
      callback([]);
    }
  );

  return () => {
    releaseListener();
    unsub();
  };
}

// 2b. CURSOR-PAGINATED PAGES FETCH (SPARK-FRIENDLY)
export async function fetchPagesPage(options?: {
  namespaceFilter?: PageNamespace;
  limitCount?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
}): Promise<PaginatedResult<WikiPage>> {
  const limitCount = Math.max(1, Math.min(options?.limitCount ?? 24, 100));
  const ns = options?.namespaceFilter;
  const cursor = options?.cursor ?? null;

  const cacheKey = !cursor ? `pages_page:${ns || 'all'}:${limitCount}` : null;
  if (cacheKey) {
    const cached = publicWikiCache.get<{ items: WikiPage[]; hasMore: boolean }>(cacheKey);
    if (cached && !cursor) {
      // Only return cached first page when there is no pagination cursor needed for next page
      // Wait: to keep pagination accurate we skip returning cache without lastDoc if hasMore is true
      if (!cached.hasMore) {
        trackCacheHit();
        return { items: cached.items, lastDoc: null, hasMore: false };
      }
    }
  }

  try {
    const constraints = [];
    if (ns) {
      constraints.push(where('namespace', '==', ns));
    }
    constraints.push(orderBy('title', 'asc'));
    constraints.push(orderBy(documentId(), 'asc'));
    if (cursor) {
      constraints.push(startAfter(cursor));
    }
    constraints.push(limit(limitCount + 1));

    const snap = await getDocs(query(collection(db, WIKI_PAGES_COLLECTION), ...constraints));
    trackFirestoreRead(Math.max(1, snap.size));

    const hasMore = snap.docs.length > limitCount;
    const pageDocs = hasMore ? snap.docs.slice(0, limitCount) : snap.docs;
    const items = pageDocs.map(d => d.data() as WikiPage);
    const lastDoc = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null;

    if (cacheKey && !hasMore) {
      publicWikiCache.set(cacheKey, { items, hasMore }, PUBLIC_CACHE_TTL.LIST_MS);
    }

    return { items, lastDoc, hasMore };
  } catch (error) {
    // Fallback query without composite index (single orderBy on title)
    console.warn('Paginated pages query fallback:', error);
    try {
    const fallbackConstraints: QueryConstraint[] = [orderBy('title', 'asc')];
      if (cursor) fallbackConstraints.push(startAfter(cursor));
      fallbackConstraints.push(limit(limitCount + 1));
      const snap = await getDocs(
        query(collection(db, WIKI_PAGES_COLLECTION), ...fallbackConstraints)
      );
      trackFirestoreRead(Math.max(1, snap.size));
      const hasMore = snap.docs.length > limitCount;
      const pageDocs = hasMore ? snap.docs.slice(0, limitCount) : snap.docs;
      let items = pageDocs.map(d => d.data() as WikiPage);
      if (ns) {
        items = items.filter(p => p.namespace === ns);
      }
      const lastDoc = pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null;
      return { items, lastDoc, hasMore };
    } catch (innerErr) {
      recordFirestoreError(innerErr);
      throw innerErr;
    }
  }
}

// 3. REAL-TIME REVISIONS SUBSCRIPTION - BOUNDED & MONITORED
export function subscribeToPageRevisions(
  rawSlug: string,
  callback: (revisions: PageRevision[]) => void,
  maxCount = 30
): Unsubscribe {
  const slug = slugify(rawSlug);
  const revCol = collection(db, `${WIKI_PAGES_COLLECTION}/${slug}/revisions`);
  const q = query(revCol, orderBy('timestamp', 'desc'), limit(Math.max(1, Math.min(maxCount, 100))));
  const releaseListener = registerFirestoreListener();

  const unsub = onSnapshot(
    q,
    snapshot => {
      trackFirestoreRead(Math.max(1, snapshot.docChanges().length));
      if (!snapshot.empty) {
        callback(snapshot.docs.map(d => d.data() as PageRevision));
      } else {
        callback([]);
      }
    },
    error => {
      console.warn(`Firestore onSnapshot error for revisions of ${slug}:`, error);
      recordFirestoreError(error);
      callback([]);
    }
  );

  return () => {
    releaseListener();
    unsub();
  };
}

// 3b. CURSOR-PAGINATED REVISIONS FETCH
export async function fetchPageRevisionsPage(
  rawSlug: string,
  options?: {
    limitCount?: number;
    cursor?: QueryDocumentSnapshot<DocumentData> | null;
  }
): Promise<PaginatedResult<PageRevision>> {
  const slug = slugify(rawSlug);
  const limitCount = Math.max(1, Math.min(options?.limitCount ?? 25, 100));
  const cursor = options?.cursor ?? null;

  try {
    const revCol = collection(db, `${WIKI_PAGES_COLLECTION}/${slug}/revisions`);
    const constraints: QueryConstraint[] = [orderBy('timestamp', 'desc')];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(limitCount + 1));

    const snap = await getDocs(query(revCol, ...constraints));
    trackFirestoreRead(Math.max(1, snap.size));

    const hasMore = snap.docs.length > limitCount;
    const docs = hasMore ? snap.docs.slice(0, limitCount) : snap.docs;
    const items = docs.map(d => d.data() as PageRevision);
    const lastDoc = docs.length > 0 ? docs[docs.length - 1] : null;
    return { items, lastDoc, hasMore };
  } catch (error) {
    console.warn(`Could not fetch paginated revisions for ${slug}:`, error);
    recordFirestoreError(error);
    throw error;
  }
}

// 4. REAL-TIME RECENT CHANGES SUBSCRIPTION - BOUNDED & MONITORED
export function subscribeToRecentChanges(
  callback: (changes: RecentChange[]) => void,
  maxCount = 30
): Unsubscribe {
  const rcCol = collection(db, RECENT_CHANGES_COLLECTION);
  const q = query(rcCol, orderBy('timestamp', 'desc'), limit(Math.max(1, Math.min(maxCount, 100))));
  const releaseListener = registerFirestoreListener();

  const unsub = onSnapshot(
    q,
    snapshot => {
      trackFirestoreRead(Math.max(1, snapshot.docChanges().length));
      if (!snapshot.empty) {
        const changes = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as RecentChange));
        callback(changes);
      } else {
        callback([]);
      }
    },
    error => {
      console.warn('Firestore onSnapshot error for recent changes:', error);
      recordFirestoreError(error);
      callback([]);
    }
  );

  return () => {
    releaseListener();
    unsub();
  };
}

// 4b. CURSOR-PAGINATED RECENT CHANGES FETCH
export async function fetchRecentChangesPage(options?: {
  limitCount?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
}): Promise<PaginatedResult<RecentChange>> {
  const limitCount = Math.max(1, Math.min(options?.limitCount ?? 30, 100));
  const cursor = options?.cursor ?? null;

  try {
    const rcCol = collection(db, RECENT_CHANGES_COLLECTION);
    const constraints: QueryConstraint[] = [orderBy('timestamp', 'desc')];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(limitCount + 1));

    const snap = await getDocs(query(rcCol, ...constraints));
    trackFirestoreRead(Math.max(1, snap.size));

    const hasMore = snap.docs.length > limitCount;
    const docs = hasMore ? snap.docs.slice(0, limitCount) : snap.docs;
    const items = docs.map(d => ({ id: d.id, ...d.data() } as RecentChange));
    const lastDoc = docs.length > 0 ? docs[docs.length - 1] : null;
    return { items, lastDoc, hasMore };
  } catch (error) {
    console.warn('Could not fetch paginated recent changes:', error);
    recordFirestoreError(error);
    throw error;
  }
}

// 5. REAL-TIME TALK TOPICS SUBSCRIPTION - BOUNDED FOR FIREBASE SPARK
export function subscribeToPageTalks(
  rawSlug: string,
  callback: (talks: TalkComment[]) => void,
  maxCount = 50
): Unsubscribe {
  const slug = slugify(rawSlug);
  const talkCol = collection(db, `${WIKI_PAGES_COLLECTION}/${slug}/talks`);
  const q = query(talkCol, orderBy('timestamp', 'desc'), limit(Math.max(1, Math.min(maxCount, 150))));
  const releaseListener = registerFirestoreListener();

  const unsub = onSnapshot(
    q,
    snapshot => {
      trackFirestoreRead(Math.max(1, snapshot.docChanges().length));
      if (!snapshot.empty) {
        callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as TalkComment)));
      } else {
        callback([]);
      }
    },
    error => {
      console.warn(`Firestore onSnapshot error for talks of ${slug}:`, error);
      recordFirestoreError(error);
      callback([]);
    }
  );

  return () => {
    releaseListener();
    unsub();
  };
}

// 5b. CURSOR-PAGINATED TALKS FETCH
export async function fetchPageTalksPage(
  rawSlug: string,
  options?: {
    limitCount?: number;
    cursor?: QueryDocumentSnapshot<DocumentData> | null;
  }
): Promise<PaginatedResult<TalkComment>> {
  const slug = slugify(rawSlug);
  const limitCount = Math.max(1, Math.min(options?.limitCount ?? 25, 100));
  const cursor = options?.cursor ?? null;

  try {
    const talkCol = collection(db, `${WIKI_PAGES_COLLECTION}/${slug}/talks`);
    const constraints: QueryConstraint[] = [orderBy('timestamp', 'desc')];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(limitCount + 1));

    const snap = await getDocs(query(talkCol, ...constraints));
    trackFirestoreRead(Math.max(1, snap.size));

    const hasMore = snap.docs.length > limitCount;
    const docs = hasMore ? snap.docs.slice(0, limitCount) : snap.docs;
    const items = docs.map(d => ({ id: d.id, ...d.data() } as TalkComment));
    const lastDoc = docs.length > 0 ? docs[docs.length - 1] : null;
    return { items, lastDoc, hasMore };
  } catch (error) {
    console.warn(`Could not fetch paginated talks for ${slug}:`, error);
    recordFirestoreError(error);
    throw error;
  }
}

export async function addTalkComment(params: {
  pageId: string;
  topicTitle: string;
  content: string;
  author: string;
  authorId: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    throw new Error('Acesso negado: é obrigatório estar autenticado para publicar discussões na Wiki.');
  }
  const slug = slugify(params.pageId);
  const path = `${WIKI_PAGES_COLLECTION}/${slug}/talks`;
  const commentData = {
    pageId: slug,
    topicTitle: params.topicTitle,
    content: params.content,
    author: params.author,
    authorId: auth.currentUser.uid,
    timestamp: new Date().toISOString(),
  };

  try {
    await addDoc(collection(db, `${WIKI_PAGES_COLLECTION}/${slug}/talks`), commentData);
    trackFirestoreWrite(1);
    publicWikiCache.invalidatePrefix(`talks:${slug}:`);
  } catch (error) {
    recordFirestoreError(error);
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// 6. REAL-TIME SETTINGS SUBSCRIPTION - STRICTLY FROM FIRESTORE
export function subscribeToWikiSettings(
  callback: (settings: WikiSettings) => void
): Unsubscribe {
  const path = `${WIKI_SETTINGS_COLLECTION}/global`;
  const docRef = doc(db, WIKI_SETTINGS_COLLECTION, 'global');

  return onSnapshot(
    docRef,
    snapshot => {
      if (snapshot.exists()) {
        callback(snapshot.data() as WikiSettings);
      }
    },
    error => {
      console.warn('Firestore onSnapshot error for settings:', error);
    }
  );
}

export async function saveWikiSettingsToFirestore(
  settings: WikiSettings,
  isBureaucrat = false
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous || !isBureaucrat) {
    throw new Error('Acesso negado: apenas Burocratas autenticados podem alterar as configurações globais da Wiki.');
  }
  const path = `${WIKI_SETTINGS_COLLECTION}/global`;
  try {
    await setDoc(doc(db, WIKI_SETTINGS_COLLECTION, 'global'), {
      ...settings,
      allowAnonymousEditing: false,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// One-shot functions strictly querying Firestore
export async function getPage(rawSlug: string): Promise<WikiPage | null> {
  const slug = slugify(rawSlug);
  try {
    const pageRef = doc(db, WIKI_PAGES_COLLECTION, slug);
    const snap = await getDoc(pageRef);

    if (snap.exists()) {
      return snap.data() as WikiPage;
    }
  } catch (error) {
    console.warn(`Firestore getPage error for ${slug}:`, error);
  }

  // Strictly return null if not in Firestore
  return null;
}

export async function savePage(params: {
  slug: string;
  title: string;
  content: string;
  summary: string;
  author: string;
  authorId: string;
  minorEdit?: boolean;
  namespace?: PageNamespace;
  user?: WikiUser;
}): Promise<WikiPage> {
  const slug = slugify(params.slug);
  const path = `${WIKI_PAGES_COLLECTION}/${slug}`;
  const now = new Date().toISOString();
  const byteSize = new Blob([params.content]).size;
  const revId = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const nsCheck = `${params.title} ${slug}`;
  let namespace: PageNamespace = params.namespace || 'Main';
  if (/^(?:Ajuda|Help):/i.test(params.title) || /^(?:Ajuda|Help):/i.test(slug)) namespace = 'Help';
  else if (/^(?:Discussão|Talk|Discussão_Usuário):/i.test(params.title) || /^(?:Discussão|Talk|Discussão_Usuário):/i.test(slug)) namespace = 'Talk';
  else if (/^(?:Especial|Special):/i.test(params.title) || /^(?:Especial|Special):/i.test(slug)) namespace = 'Special';
  else if (/^Manual:/i.test(params.title) || /^Manual:/i.test(slug)) namespace = 'Manual';
  else if (/^(?:Predefinição|Predefinicao|Template):/i.test(params.title) || /^(?:Predefinição|Predefinicao|Template):/i.test(slug)) namespace = 'Template';
  else if (/^(?:Categoria|Category):/i.test(params.title) || /^(?:Categoria|Category):/i.test(slug)) namespace = 'Category';
  else if (/^(?:Usuário|User):/i.test(params.title) || /^(?:Usuário|User):/i.test(slug)) namespace = 'User';
  else if (/^(?:Ficheiro|File|Imagem|Image):/i.test(params.title) || /^(?:Ficheiro|File|Imagem|Image):/i.test(slug)) namespace = 'File';
  else if (/^Wiki:/i.test(params.title) || /^Wiki:/i.test(slug) || nsCheck.includes('Wiki:')) namespace = 'Wiki';

  const strippedForCats = params.content
    .replace(/<nowiki>[\s\S]*?<\/nowiki>/gi, '')
    .replace(/<pre[^>]*>[\s\S]*?<\/pre>/gi, '')
    .replace(/<syntaxhighlight[^>]*>[\s\S]*?<\/syntaxhighlight>/gi, '')
    .replace(/<code[^>]*>[\s\S]*?<\/code>/gi, '')
    .replace(/`[^`\n]+`/g, '');
  const scannableForCats =
    namespace === 'Template'
      ? strippedForCats.replace(/<includeonly>[\s\S]*?<\/includeonly>/gi, '')
      : strippedForCats.replace(/<noinclude>[\s\S]*?<\/noinclude>/gi, '');

  const categoryMatches = scannableForCats.matchAll(
    /\[\[\s*(?:Categoria|Category)\s*:\s*([^\]|]+)(?:\|[^\]]*)?\]\]/gi
  );
  const categoriesSet = new Set<string>();
  for (const match of categoryMatches) {
    const cleanCat = match[1].replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    if (cleanCat && !cleanCat.includes('{{')) {
      categoriesSet.add(cleanCat);
    }
  }
  const categories = Array.from(categoriesSet);

  let existingPage: WikiPage | null = null;
  let oldLen = 0;
  try {
    const existingSnap = await getDoc(doc(db, WIKI_PAGES_COLLECTION, slug));
    if (existingSnap.exists()) {
      existingPage = existingSnap.data() as WikiPage;
      oldLen = new Blob([existingPage.content]).size;
    }
  } catch {
    // If not found in Firestore, existingPage is null
  }

  // ENFORCE AUTHENTICATION, VERIFIED EMAIL & PROTECTION RULES DURING EDIT OPERATIONS
  if (
    !auth.currentUser ||
    auth.currentUser.isAnonymous ||
    !auth.currentUser.emailVerified ||
    params.user?.isAnonymous
  ) {
    throw new Error('Edição bloqueada: é obrigatório fazer login com uma conta verificada para realizar mudanças na Wiki.');
  }
  if (existingPage && params.user) {
    const check = canUserEditPage(existingPage, params.user);
    if (!check.allowed) {
      throw new Error(`Edição bloqueada: ${check.reason}`);
    }
  }

  const verifiedAuthorId = auth.currentUser.uid;

  // Preserve existing protection metadata so regular edits never wipe out protection status
  const protectionLevel = existingPage?.protectionLevel || (existingPage?.isLocked ? 'locked' : 'unprotected');
  const isLocked = existingPage?.isLocked ?? (protectionLevel === 'locked');
  const protectionReason = existingPage?.protectionReason;
  const protectedBy = existingPage?.protectedBy;
  const protectedByUid = existingPage?.protectedByUid;
  const protectedAt = existingPage?.protectedAt;
  const protectionExpiry = existingPage?.protectionExpiry;

  const updatedPage: WikiPage = {
    slug,
    title: params.title,
    titleLower: params.title.toLowerCase(),
    namespace,
    content: params.content,
    summary: params.summary || (existingPage ? 'Edição de conteúdo' : 'Criação de nova página'),
    author: params.author,
    authorId: verifiedAuthorId,
    revisionCount: (existingPage?.revisionCount || 0) + 1,
    latestRevisionId: revId,
    categories,
    createdAt: existingPage?.createdAt || now,
    updatedAt: now,
    isLocked,
    protectionLevel,
    ...(protectionReason ? { protectionReason } : {}),
    ...(protectedBy ? { protectedBy } : {}),
    ...(protectedByUid ? { protectedByUid } : {}),
    ...(protectedAt ? { protectedAt } : {}),
    ...(protectionExpiry ? { protectionExpiry } : {}),
  };

  const newRevision: PageRevision = {
    revId,
    pageId: slug,
    pageTitle: params.title,
    content: params.content,
    summary: updatedPage.summary,
    timestamp: now,
    author: params.author,
    authorId: verifiedAuthorId,
    byteSize,
    minorEdit: !!params.minorEdit,
  };

  const recentChange: RecentChange = {
    pageId: slug,
    pageTitle: params.title,
    author: params.author,
    authorId: verifiedAuthorId,
    summary: updatedPage.summary,
    timestamp: now,
    oldLen,
    newLen: byteSize,
    revId,
    minorEdit: !!params.minorEdit,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, WIKI_PAGES_COLLECTION, slug), updatedPage);
    batch.set(doc(db, `${WIKI_PAGES_COLLECTION}/${slug}/revisions`, revId), newRevision);
    batch.set(doc(collection(db, RECENT_CHANGES_COLLECTION)), recentChange);
    await batch.commit();
    trackFirestoreWrite(3);
    invalidatePublicPageCaches(slug);
    publicWikiCache.set(`page:${slug}`, updatedPage, PUBLIC_CACHE_TTL.PAGE_MS);
  } catch (error) {
    recordFirestoreError(error);
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return updatedPage;
}

export async function getPageRevisions(rawSlug: string, maxCount = 50): Promise<PageRevision[]> {
  const slug = slugify(rawSlug);
  const safeLimit = Math.max(1, Math.min(maxCount, 100));
  const cacheKey = `revs:${slug}:${safeLimit}`;
  const cached = publicWikiCache.get<PageRevision[]>(cacheKey);
  if (cached) {
    trackCacheHit();
    return cached;
  }
  trackCacheMiss();

  try {
    const revCol = collection(db, `${WIKI_PAGES_COLLECTION}/${slug}/revisions`);
    const q = query(revCol, orderBy('timestamp', 'desc'), limit(safeLimit));
    const snap = await getDocs(q);
    trackFirestoreRead(Math.max(1, snap.size));

    if (!snap.empty) {
      const items = snap.docs.map(d => d.data() as PageRevision);
      publicWikiCache.set(cacheKey, items, PUBLIC_CACHE_TTL.REVISIONS_MS);
      return items;
    }
  } catch (error) {
    console.warn(`Could not get revisions from Firestore for ${slug}:`, error);
    recordFirestoreError(error);
  }

  return [];
}

export async function getRecentChangesList(maxCount = 50): Promise<RecentChange[]> {
  const safeLimit = Math.max(1, Math.min(maxCount, 100));
  const cacheKey = `recent_changes:${safeLimit}`;
  const cached = publicWikiCache.get<RecentChange[]>(cacheKey);
  if (cached) {
    trackCacheHit();
    return cached;
  }
  trackCacheMiss();

  try {
    const rcCol = collection(db, RECENT_CHANGES_COLLECTION);
    const q = query(rcCol, orderBy('timestamp', 'desc'), limit(safeLimit));
    const snap = await getDocs(q);
    trackFirestoreRead(Math.max(1, snap.size));

    if (!snap.empty) {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() } as RecentChange));
      publicWikiCache.set(cacheKey, items, PUBLIC_CACHE_TTL.RECENT_CHANGES_MS);
      return items;
    }
  } catch (error) {
    console.warn('Could not fetch recent changes from Firestore:', error);
    recordFirestoreError(error);
  }

  return [];
}

export async function getAllPagesList(
  namespaceFilter?: PageNamespace,
  maxCount = 200
): Promise<WikiPage[]> {
  const safeLimit = Math.max(1, Math.min(maxCount, 500));
  const cacheKey = `all_pages:${namespaceFilter || 'all'}:${safeLimit}`;
  const cached = publicWikiCache.get<WikiPage[]>(cacheKey);
  if (cached) {
    trackCacheHit();
    return cached;
  }
  trackCacheMiss();

  const pages: WikiPage[] = [];

  try {
    const constraints = [];
    if (namespaceFilter) {
      constraints.push(where('namespace', '==', namespaceFilter));
    }
    constraints.push(orderBy('title', 'asc'));
    constraints.push(limit(safeLimit));
    const snap = await getDocs(query(collection(db, WIKI_PAGES_COLLECTION), ...constraints));
    trackFirestoreRead(Math.max(1, snap.size));
    snap.forEach(d => {
      pages.push(d.data() as WikiPage);
    });
    pages.sort((a, b) => a.title.localeCompare(b.title));
    publicWikiCache.set(cacheKey, pages, PUBLIC_CACHE_TTL.LIST_MS);
  } catch (error) {
    console.warn('Could not fetch all pages from Firestore:', error);
    recordFirestoreError(error);
  }

  return pages;
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const SPECIAL_PAGES_CATALOG: WikiPage[] = [
  {
    slug: 'Especial:Páginas_especiais',
    title: 'Especial:Páginas especiais',
    namespace: 'Special',
    content: 'Central unificada de páginas especiais e explorador de categorias do WikiWazzimaGiygg.',
    summary: 'Hub de ferramentas especiais e explorador de categorias',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:Categorias',
    title: 'Especial:Categorias',
    namespace: 'Special',
    content: 'Lista de todas as categorias existentes e artigos associados a cada categoria.',
    summary: 'Explore todas as categorias e artigos associados',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:Mudanças_recentes',
    title: 'Especial:Mudanças recentes',
    namespace: 'Special',
    content: 'Registro cronológico em tempo real de todas as edições recentes da wiki.',
    summary: 'Acompanhe todas as edições e revisões recentes no Firestore',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:Todas_as_páginas',
    title: 'Especial:Todas as páginas',
    namespace: 'Special',
    content: 'Índice alfabético completo de todos os artigos e páginas armazenados no Firestore.',
    summary: 'Catálogo completo de páginas da wiki por namespace',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:Extensões',
    title: 'Especial:Extensões',
    namespace: 'Special',
    content: 'Gerenciamento e simulador Parsoid-TS das extensões do WikiWazzimaGiygg.',
    summary: 'Catálogo de extensões sincronizadas com o Firestore',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:Carregar_arquivo',
    title: 'Especial:Carregar arquivo',
    namespace: 'Special',
    content: 'UploadWizard para envio de imagens e ficheiros para a wiki.',
    summary: 'Enviar imagens e ficheiros multimídia',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:Versão',
    title: 'Especial:Versão',
    namespace: 'Special',
    content: 'Informações técnicas do motor MediaWiki TS, versões e arquitetura.',
    summary: 'Detalhes da versão do software e dependências',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:GitHubSync',
    title: 'Especial:GitHubSync',
    namespace: 'Special',
    content: 'Sincronização e atualizações do repositório oficial no GitHub.',
    summary: 'Commits e sincronização com o repositório',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:Administração',
    title: 'Especial:Administração',
    namespace: 'Special',
    content: 'Painel unificado de administração: permissões de usuário, CheckUser, desbloqueios, ArbCom, UCoC e páginas protegidas.',
    summary: 'Central unificada de administração e governança da wiki',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:Importar_artigos',
    title: 'Especial:Importar artigos',
    namespace: 'Special',
    content: 'Importador de artigos mais lidos da internet e URLs externas em versão Wiki para o Firestore, exceto Wikipédia (Admin / Burocrata).',
    summary: 'Importe artigos populares da internet com fontes em versão Wiki (Admin / Burocrata)',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
  {
    slug: 'Especial:Importar_dados',
    title: 'Especial:Importar dados gerais',
    namespace: 'Special',
    content: 'Conversor e importador de dados gerais (CSV, TSV, JSON, MediaWiki XML, Markdown e texto) para páginas Wiki no Firestore (Admin / Burocrata).',
    summary: 'Importe planilhas CSV, JSON, MediaWiki XML e Markdown em versão Wiki (Admin / Burocrata)',
    author: 'Sistema MediaWiki',
    authorId: 'system',
    revisionCount: 1,
    latestRevisionId: 'special',
    categories: [],
    createdAt: '',
    updatedAt: '',
  },
];

function rankWikiSearchResults(pages: WikiPage[], rawQuery: string, maxResults: number): WikiPage[] {
  return pages
    .map(page => ({ page, score: scoreWikiSearchMatch(page, rawQuery).score }))
    .filter(item => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // Prefer non-special Firestore articles over special routes on tie
      if (a.page.namespace === 'Special' && b.page.namespace !== 'Special') return 1;
      if (a.page.namespace !== 'Special' && b.page.namespace === 'Special') return -1;
      // Slightly prefer more recently updated pages when tied
      if (a.page.updatedAt && b.page.updatedAt && a.page.updatedAt !== b.page.updatedAt) {
        return b.page.updatedAt.localeCompare(a.page.updatedAt);
      }
      return a.page.title.localeCompare(b.page.title);
    })
    .slice(0, maxResults)
    .map(item => item.page);
}

/**
 * REAL-TIME RECENT PAGES SUBSCRIPTION FROM FIRESTORE
 * Used when the header search bar is focused with an empty query for instant navigation.
 */
export function subscribeToRecentPages(
  callback: (pages: WikiPage[]) => void,
  maxResults = 6
): Unsubscribe {
  const qRecent = query(
    collection(db, WIKI_PAGES_COLLECTION),
    orderBy('updatedAt', 'desc'),
    limit(maxResults)
  );

  const releaseListener = registerFirestoreListener();
  const unsub = onSnapshot(
    qRecent,
    snapshot => {
      trackFirestoreRead(Math.max(1, snapshot.docChanges().length));
      const pages = snapshot.docs.map(d => d.data() as WikiPage);
      if (pages.length > 0) {
        publicWikiCache.set(`recent_pages:${maxResults}`, pages, PUBLIC_CACHE_TTL.RECENT_PAGES_MS);
        callback(pages);
      } else {
        callback(Object.values(INITIAL_PAGES).slice(0, maxResults));
      }
    },
    error => {
      console.warn('Firestore recent pages subscription warning:', error);
      recordFirestoreError(error);
      callback(Object.values(INITIAL_PAGES).slice(0, maxResults));
    }
  );
  return () => {
    releaseListener();
    unsub();
  };
}

/**
 * SPARK-OPTIMIZED CACHED RECENT PAGES FETCH (replaces opening onSnapshot per dropdown focus)
 */
export async function getCachedRecentPages(maxResults = 6): Promise<WikiPage[]> {
  const safeLimit = Math.max(1, Math.min(maxResults, 25));
  const cacheKey = `recent_pages:${safeLimit}`;
  const cached = publicWikiCache.get<WikiPage[]>(cacheKey);
  if (cached) {
    trackCacheHit();
    return cached;
  }
  trackCacheMiss();

  try {
    const qRecent = query(
      collection(db, WIKI_PAGES_COLLECTION),
      orderBy('updatedAt', 'desc'),
      limit(safeLimit)
    );
    const snap = await getDocs(qRecent);
    trackFirestoreRead(Math.max(1, snap.size));
    const pages = snap.docs.map(d => d.data() as WikiPage);
    if (pages.length > 0) {
      publicWikiCache.set(cacheKey, pages, PUBLIC_CACHE_TTL.RECENT_PAGES_MS);
      return pages;
    }
  } catch (error) {
    console.warn('Firestore cached recent pages fetch warning:', error);
    recordFirestoreError(error);
  }
  return Object.values(INITIAL_PAGES).slice(0, safeLimit);
}

/**
 * REAL-TIME SITE SEARCH USING FIRESTORE INDEXES + REAL-TIME COLLECTION MATCHING
 * Subscribes to Firestore collection queries with range/prefix indexes on titleLower, title, and slug,
 * combined with a real-time collection listener for accent-insensitive, substring, and content search.
 */
export function subscribeToSearchPageTitles(
  searchQuery: string,
  callback: (results: WikiPage[]) => void,
  maxResults = 8,
  onError?: (error: Error) => void
): Unsubscribe {
  const trimmed = searchQuery.trim();
  if (!trimmed) {
    callback([]);
    return () => {};
  }

  const lower = trimmed.toLowerCase();
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  const slugTerm = slugify(trimmed);

  // 1. Range query using Firestore index on titleLower
  const qLower = query(
    collection(db, WIKI_PAGES_COLLECTION),
    where('titleLower', '>=', lower),
    where('titleLower', '<=', lower + '\uf8ff'),
    orderBy('titleLower', 'asc'),
    limit(maxResults)
  );

  // 2. Range query using Firestore index on title (captures capitalized pages / legacy records)
  const qTitle = query(
    collection(db, WIKI_PAGES_COLLECTION),
    where('title', '>=', capitalized),
    where('title', '<=', capitalized + '\uf8ff'),
    orderBy('title', 'asc'),
    limit(maxResults)
  );

  // 3. Range query using Firestore index on slug
  const qSlug = query(
    collection(db, WIKI_PAGES_COLLECTION),
    where('slug', '>=', slugTerm),
    where('slug', '<=', slugTerm + '\uf8ff'),
    orderBy('slug', 'asc'),
    limit(maxResults)
  );

  // 4. Real-time recent/active Firestore pages listener for substring, accent-insensitive & content matching
  const qCollection = query(
    collection(db, WIKI_PAGES_COLLECTION),
    orderBy('updatedAt', 'desc'),
    limit(100)
  );

  let lowerDocs: WikiPage[] = [];
  let titleDocs: WikiPage[] = [];
  let slugDocs: WikiPage[] = [];
  let collectionDocs: WikiPage[] = [];
  let hasCollectionSnapshot = false;

  const emitRankedResults = () => {
    const map = new Map<string, WikiPage>();
    titleDocs.forEach(p => map.set(p.slug, p));
    lowerDocs.forEach(p => map.set(p.slug, p));
    slugDocs.forEach(p => map.set(p.slug, p));
    collectionDocs.forEach(p => {
      if (!map.has(p.slug)) {
        map.set(p.slug, p);
      }
    });

    // If Firestore wiki_pages is still empty (fresh unseeded DB), include INITIAL_PAGES as baseline
    if (hasCollectionSnapshot && map.size === 0) {
      Object.values(INITIAL_PAGES).forEach(p => map.set(p.slug, p));
    }

    // Include built-in Special pages catalog for fast navigation
    SPECIAL_PAGES_CATALOG.forEach(sp => {
      if (!map.has(sp.slug)) {
        map.set(sp.slug, sp);
      }
    });

    callback(rankWikiSearchResults(Array.from(map.values()), trimmed, maxResults));
  };

  const unsubLower = onSnapshot(
    qLower,
    snap => {
      lowerDocs = snap.docs.map(d => d.data() as WikiPage);
      emitRankedResults();
    },
    err => {
      console.warn('Firestore index search (qLower) error:', err);
      emitRankedResults();
    }
  );

  const unsubTitle = onSnapshot(
    qTitle,
    snap => {
      titleDocs = snap.docs.map(d => d.data() as WikiPage);
      emitRankedResults();
    },
    err => {
      console.warn('Firestore index search (qTitle) error:', err);
      emitRankedResults();
    }
  );

  const unsubSlug = onSnapshot(
    qSlug,
    snap => {
      slugDocs = snap.docs.map(d => d.data() as WikiPage);
      emitRankedResults();
    },
    err => {
      console.warn('Firestore index search (qSlug) error:', err);
      emitRankedResults();
    }
  );

  const unsubCollection = onSnapshot(
    qCollection,
    snap => {
      hasCollectionSnapshot = true;
      collectionDocs = snap.docs.map(d => d.data() as WikiPage);
      emitRankedResults();
    },
    err => {
      console.warn('Firestore search collection listener warning:', err);
      hasCollectionSnapshot = true;
      if (onError) onError(err);
      emitRankedResults();
    }
  );

  return () => {
    unsubLower();
    unsubTitle();
    unsubSlug();
    unsubCollection();
  };
}

export async function searchWikiPages(
  searchQuery: string,
  maxResults = 10
): Promise<WikiPage[]> {
  const trimmed = searchQuery.trim();
  if (!trimmed) return [];

  const safeLimit = Math.max(1, Math.min(maxResults, 25));
  const normalizedKey = normalizeSearchText(trimmed);
  const cacheKey = `search:${normalizedKey}:${safeLimit}`;
  const cached = publicWikiCache.get<WikiPage[]>(cacheKey);
  if (cached) {
    trackCacheHit();
    return cached;
  }
  trackCacheMiss();

  const lower = trimmed.toLowerCase();
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  const slugTerm = slugify(trimmed);
  const map = new Map<string, WikiPage>();

  try {
    // 1. Run lightweight indexed prefix queries first (max 3 * safeLimit reads)
    const [snapLower, snapTitle, snapSlug] = await Promise.all([
      getDocs(
        query(
          collection(db, WIKI_PAGES_COLLECTION),
          where('titleLower', '>=', lower),
          where('titleLower', '<=', lower + '\uf8ff'),
          orderBy('titleLower', 'asc'),
          limit(safeLimit)
        )
      ),
      getDocs(
        query(
          collection(db, WIKI_PAGES_COLLECTION),
          where('title', '>=', capitalized),
          where('title', '<=', capitalized + '\uf8ff'),
          orderBy('title', 'asc'),
          limit(safeLimit)
        )
      ),
      getDocs(
        query(
          collection(db, WIKI_PAGES_COLLECTION),
          where('slug', '>=', slugTerm),
          where('slug', '<=', slugTerm + '\uf8ff'),
          orderBy('slug', 'asc'),
          limit(safeLimit)
        )
      ),
    ]);

    trackFirestoreRead(snapLower.size + snapTitle.size + snapSlug.size);
    snapLower.forEach(d => map.set(d.id, d.data() as WikiPage));
    snapTitle.forEach(d => map.set(d.id, d.data() as WikiPage));
    snapSlug.forEach(d => map.set(d.id, d.data() as WikiPage));

    // 2. Only scan recent 50 pages as substring fallback when prefix queries returned fewer than maxResults
    if (map.size < safeLimit && normalizedKey.length >= 2) {
      const snapRecent = await getDocs(
        query(
          collection(db, WIKI_PAGES_COLLECTION),
          orderBy('updatedAt', 'desc'),
          limit(50)
        )
      );
      trackFirestoreRead(Math.max(1, snapRecent.size));
      snapRecent.forEach(d => {
        if (!map.has(d.id)) {
          map.set(d.id, d.data() as WikiPage);
        }
      });
    }
  } catch (error) {
    console.warn('Firestore index query warning, scanning cached list:', error);
    recordFirestoreError(error);
    const allPages = await getAllPagesList(undefined, 150);
    allPages.forEach(page => map.set(page.slug, page));
  }

  if (map.size === 0) {
    Object.values(INITIAL_PAGES).forEach(p => map.set(p.slug, p));
  }

  SPECIAL_PAGES_CATALOG.forEach(sp => {
    if (!map.has(sp.slug)) {
      map.set(sp.slug, sp);
    }
  });

  const ranked = rankWikiSearchResults(Array.from(map.values()), trimmed, safeLimit);
  publicWikiCache.set(cacheKey, ranked, PUBLIC_CACHE_TTL.SEARCH_MS);
  return ranked;
}

export interface UserPagesResult {
  userPageSlug: string;
  userTalkSlug: string;
  userPageTitle: string;
  userTalkTitle: string;
  isDisambiguated: boolean;
  createdPages: string[];
  welcomeMessageAdded: boolean;
}

const inFlightUserPages = new Map<string, Promise<UserPagesResult>>();

async function ensureWelcomeTalkTopic(
  rawPageSlug: string,
  userName: string,
  uid: string,
  userPageSlug: string,
  userTalkSlug: string
): Promise<boolean> {
  const slug = slugify(rawPageSlug);
  const welcomeDocId = `welcome_${uid}`;
  const path = `${WIKI_PAGES_COLLECTION}/${slug}/talks/${welcomeDocId}`;
  const talkRef = doc(db, `${WIKI_PAGES_COLLECTION}/${slug}/talks`, welcomeDocId);

  try {
    const existing = await getDoc(talkRef);
    if (existing.exists()) {
      return false;
    }

    const now = new Date();
    const formattedDate = now.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    const welcomeWikitext = `{{Info|título=Seja bem-vindo(a) ao WikiWazzimaGiygg, ${userName}!|texto=Sua conta foi autenticada com sucesso em ${formattedDate}. Este é o seu espaço pessoal de comunicação com a comunidade.}}

Olá, '''${userName}'''! É um prazer receber você no '''WikiWazzimaGiygg'''.

Aqui estão alguns atalhos úteis para os seus primeiros passos:
* '''Sua página pessoal:''' [[${userPageSlug}|Usuário:${userName}]] (personalize seu perfil e Infobox).
* '''Sua página de discussão:''' [[${userTalkSlug}|Discussão de Usuário:${userName}]] (acompanhe mensagens e avisos de outros editores).
* '''Como editar:''' Leia o guia [[Ajuda:Wikitexto]] e descubra as caixas reutilizáveis em [[Ajuda:Predefinições]].
* '''Ecossistema:''' Conheça todos os projetos WazzimaGiygg em [[Ajuda_do_Ecossistema|Ajuda do Ecossistema]].
* '''Aplicativo e alertas:''' Instale o app ou ative notificações push de páginas vigiadas em [[Especial:Aplicativo]].
* '''Boas práticas:''' Conheça o [[Wiki:Código_Universal_de_Conduta|Código Universal de Conduta]].

Desejamos ótimas contribuições! — ''Equipe WikiWazzimaGiygg''`;

    await setDoc(talkRef, {
      pageId: slug,
      topicTitle: `Boas-vindas ao WikiWazzimaGiygg, ${userName}!`,
      content: welcomeWikitext,
      author: 'Equipe WikiWazzimaGiygg',
      authorId: uid,
      timestamp: now.toISOString(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Creates initial user page (Usuário:<Nome>) and user talk page (Discussão_Usuário:<Nome>)
 * automatically in Firestore upon first login, including a welcome message on their personal talk page.
 * If another user already exists with the same name, disambiguates by appending Google UID
 * (Usuário:<Nome> (<UID>)) to ensure pages are never shared or overwritten between users.
 */
export function ensureUserPagesExist(user: {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  creationTime?: string | null;
}): Promise<UserPagesResult> {
  const existingPromise = inFlightUserPages.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const runPromise = runEnsureUserPagesExist(user).finally(() => {
    inFlightUserPages.delete(user.uid);
  });
  inFlightUserPages.set(user.uid, runPromise);
  return runPromise;
}

async function runEnsureUserPagesExist(user: {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  creationTime?: string | null;
}): Promise<UserPagesResult> {
  const baseName = (user.displayName || user.email?.split('@')[0] || 'Usuário').trim();
  const createdPages: string[] = [];
  let welcomeMessageAdded = false;

  const disambiguatedTitle = `Usuário:${baseName} (${user.uid})`;
  const disambiguatedTalkTitle = `Discussão_Usuário:${baseName} (${user.uid})`;
  const standardTitle = `Usuário:${baseName}`;
  const standardTalkTitle = `Discussão_Usuário:${baseName}`;

  const userProfileExtra = {
    email: user.email || undefined,
    photoURL: user.photoURL || undefined,
    creationTime: user.creationTime || undefined,
  };

  // 1. Check if user already has an existing disambiguated page they own
  const userDisambiguatedPage = await getPage(disambiguatedTitle);
  if (userDisambiguatedPage && userDisambiguatedPage.authorId === user.uid) {
    const userSlug = slugify(disambiguatedTitle);
    const talkSlug = slugify(disambiguatedTalkTitle);
    const existingTalk = await getPage(disambiguatedTalkTitle);
    if (!existingTalk) {
      await createInitialUserTalkPage(disambiguatedTalkTitle, baseName, user.uid, userSlug);
      createdPages.push(disambiguatedTalkTitle);
      const postedTalk = await ensureWelcomeTalkTopic(talkSlug, baseName, user.uid, userSlug, talkSlug);
      const postedUserTalk = await ensureWelcomeTalkTopic(userSlug, baseName, user.uid, userSlug, talkSlug);
      welcomeMessageAdded = postedTalk || postedUserTalk || true;
    }
    return {
      userPageSlug: userSlug,
      userTalkSlug: talkSlug,
      userPageTitle: disambiguatedTitle,
      userTalkTitle: disambiguatedTalkTitle,
      isDisambiguated: true,
      createdPages,
      welcomeMessageAdded,
    };
  }

  // 2. Check if standard page exists
  const standardPage = await getPage(standardTitle);
  if (standardPage) {
    if (standardPage.authorId === user.uid) {
      // The standard page is already owned by this exact user
      const userSlug = slugify(standardTitle);
      const talkSlug = slugify(standardTalkTitle);
      const existingTalk = await getPage(standardTalkTitle);
      if (!existingTalk) {
        await createInitialUserTalkPage(standardTalkTitle, baseName, user.uid, userSlug);
        createdPages.push(standardTalkTitle);
        const postedTalk = await ensureWelcomeTalkTopic(talkSlug, baseName, user.uid, userSlug, talkSlug);
        const postedUserTalk = await ensureWelcomeTalkTopic(userSlug, baseName, user.uid, userSlug, talkSlug);
        welcomeMessageAdded = postedTalk || postedUserTalk || true;
      }
      return {
        userPageSlug: userSlug,
        userTalkSlug: talkSlug,
        userPageTitle: standardTitle,
        userTalkTitle: standardTalkTitle,
        isDisambiguated: false,
        createdPages,
        welcomeMessageAdded,
      };
    } else {
      // Collision detected! Another user already owns the standard title.
      // Append the Google UID to the created page name:
      const targetTitle = disambiguatedTitle;
      const targetTalkTitle = disambiguatedTalkTitle;
      const userSlug = slugify(targetTitle);
      const talkSlug = slugify(targetTalkTitle);

      const existingTarget = await getPage(targetTitle);
      if (!existingTarget) {
        await createInitialUserPage(targetTitle, baseName, user.uid, true, targetTalkTitle, userProfileExtra);
        createdPages.push(targetTitle);
      }
      const existingTargetTalk = await getPage(targetTalkTitle);
      if (!existingTargetTalk) {
        await createInitialUserTalkPage(targetTalkTitle, baseName, user.uid, userSlug);
        createdPages.push(targetTalkTitle);
      }
      if (!existingTarget || !existingTargetTalk) {
        await ensureWelcomeTalkTopic(talkSlug, baseName, user.uid, userSlug, talkSlug);
        await ensureWelcomeTalkTopic(userSlug, baseName, user.uid, userSlug, talkSlug);
        welcomeMessageAdded = true;
      }
      return {
        userPageSlug: userSlug,
        userTalkSlug: talkSlug,
        userPageTitle: targetTitle,
        userTalkTitle: targetTalkTitle,
        isDisambiguated: true,
        createdPages,
        welcomeMessageAdded,
      };
    }
  }

  // 3. Standard page doesn't exist yet. Check if another user with the same name exists anywhere in the wiki
  const allPages = await getAllPagesList();
  const anotherUserWithSameName = allPages.some(
    p =>
      p.author?.trim().toLowerCase() === baseName.toLowerCase() &&
      p.authorId &&
      p.authorId !== user.uid
  );

  let finalTitle = standardTitle;
  let finalTalkTitle = standardTalkTitle;
  let isDisambiguated = false;

  if (anotherUserWithSameName) {
    // Collision detected with another editor sharing the same name
    finalTitle = disambiguatedTitle;
    finalTalkTitle = disambiguatedTalkTitle;
    isDisambiguated = true;
  }

  const finalUserSlug = slugify(finalTitle);
  const finalTalkSlug = slugify(finalTalkTitle);

  // Create user page if needed
  const existingUserPage = await getPage(finalTitle);
  if (!existingUserPage) {
    await createInitialUserPage(finalTitle, baseName, user.uid, isDisambiguated, finalTalkTitle, userProfileExtra);
    createdPages.push(finalTitle);
  }

  // Create user talk page if needed
  const existingTalkPage = await getPage(finalTalkTitle);
  if (!existingTalkPage) {
    await createInitialUserTalkPage(finalTalkTitle, baseName, user.uid, finalUserSlug);
    createdPages.push(finalTalkTitle);
  }

  // Always add welcome discussion messages for a newly registered user login
  if (!existingUserPage || !existingTalkPage) {
    await ensureWelcomeTalkTopic(finalTalkSlug, baseName, user.uid, finalUserSlug, finalTalkSlug);
    await ensureWelcomeTalkTopic(finalUserSlug, baseName, user.uid, finalUserSlug, finalTalkSlug);
    welcomeMessageAdded = true;
  }

  return {
    userPageSlug: finalUserSlug,
    userTalkSlug: finalTalkSlug,
    userPageTitle: finalTitle,
    userTalkTitle: finalTalkTitle,
    isDisambiguated,
    createdPages,
    welcomeMessageAdded,
  };
}

async function createInitialUserPage(
  title: string,
  userName: string,
  uid: string,
  hasDisambiguation: boolean,
  talkTitle: string,
  extra?: {
    email?: string;
    photoURL?: string;
    creationTime?: string;
  }
): Promise<WikiPage> {
  const registeredDate = extra?.creationTime
    ? new Date(extra.creationTime).toLocaleDateString('pt-BR')
    : new Date().toLocaleDateString('pt-BR');

  const infoboxLines = [
    '{{Infobox usuário',
    `| nome = ${userName}`,
    `| subtítulo = Colaborador(a) do WikiWazzimaGiygg`,
    ...(extra?.photoURL ? [`| foto = ${extra.photoURL}`, `| legenda = Perfil de ${userName}`] : []),
    `| usuário = ${userName}`,
    `| uid = \`${uid}\``,
    `| função = Colaborador Registrado`,
    `| página_de_discussão = [[${slugify(talkTitle)}|Discussão de ${userName}]]`,
    `| registrado_em = ${registeredDate}`,
    `| privacidade = E-mail oculto por padrão (LGPD)`,
    `| status = Ativo`,
    '}}',
  ].join('\n');

  const content = `${infoboxLines}

== Página de Usuário: ${userName} ==

Esta é a página pessoal de identificação de '''${userName}''' no '''WikiWazzimaGiygg'''. A caixa lateral ('''Infobox de Usuário''') apresenta seus dados principais de identificação na comunidade.

${
  hasDisambiguation
    ? `{{Aviso|'''Nota de Desambiguação de Nome:''' Como já existe outro usuário registrado com o nome "${userName}" na wiki, seu Google UID (\`${uid}\`) foi adicionado ao título da página para garantir que sua página seja individual e nunca compartilhada por duas pessoas.}}`
    : ''
}

=== Como Personalizar seu Infobox ===
Você pode editar esta página a qualquer momento clicando na aba '''Editar''' e adicionar novos campos ao seu \`{{Infobox usuário}}\`, como sua especialidade, idiomas, localização ou biografia:

<syntaxhighlight lang="text">
{{Infobox usuário
| nome = ${userName}
| subtítulo = Editor(a) da Comunidade
| especialidade = Tecnologia, Ciência e Documentação
| idiomas = Português, Inglês
| localização = Brasil
| biografia = Contribuidor(a) do WikiWazzimaGiygg.
}}
</syntaxhighlight>

* Consulte o guia completo passo a passo em '''[[Ajuda:Infobox|Tutorial: Como usar o Infobox]]'''.
* Na barra de ferramentas do editor, clique no botão '''Infobox''' para gerar e inserir caixas de usuário ou software automaticamente.

=== Navegação e Recursos ===
* [[Ajuda:Infobox|Tutorial completo de como usar o Infobox]]
* [[Ajuda:Wikitexto|Consultar o guia de sintaxe wikitexto]]
* [[Especial:Mudanças_recentes|Acompanhar mudanças recentes da wiki]]
* [[Especial:Todas_as_páginas|Explorar todas as páginas do WikiWazzimaGiygg]]

[[Categoria:Usuários]]`;

  return savePage({
    slug: slugify(title),
    title,
    content,
    summary: hasDisambiguation
      ? 'Criação automática de página de usuário com Infobox de identificação (desambiguação de UID)'
      : 'Criação automática de página de usuário com Infobox de identificação',
    author: userName,
    authorId: uid,
    namespace: 'User',
  });
}

async function createInitialUserTalkPage(
  title: string,
  userName: string,
  uid: string,
  userPageSlug?: string
): Promise<WikiPage> {
  const nowFormatted = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const profileLink = userPageSlug
    ? `[[${userPageSlug}|sua página de usuário]]`
    : `[[Usuário:${userName}|sua página de usuário]]`;

  const content = `== Discussão de Usuário: ${userName} ==

{{Info|título=Boas-vindas ao WikiWazzimaGiygg, ${userName}!|texto=Sua conta foi criada/autenticada com sucesso em ${nowFormatted}. Esta é a sua página de discussão pessoal para conversar com a comunidade, tirar dúvidas e receber avisos de outros editores.}}

=== Mensagem de Boas-vindas ===
Olá, '''${userName}'''! Seja muito bem-vindo(a) à comunidade '''WikiWazzimaGiygg'''! 🎉

* '''Perfil pessoal:''' Acesse ${profileLink} para personalizar sua apresentação e seu Infobox.
* '''Primeiras edições:''' Consulte [[Ajuda:Wikitexto]] para aprender a formatar textos, links, tabelas e citações, ou utilize o editor formatado lado a lado.
* '''Predefinições:''' Veja modelos prontos de caixas informativas e avisos em [[Ajuda:Predefinições]] e [[Exemplo_de_Uso_de_Predefinições]].
* '''Ecossistema:''' Entenda o funcionamento de todos os produtos da rede em [[Ajuda_do_Ecossistema|Ajuda do Ecossistema]].
* '''Notificações e App:''' Você pode vigiar artigos (ícone de estrela) e configurar alertas push em [[Especial:Aplicativo]].
* '''Convivência:''' Lembre-se sempre de manter uma comunicação respeitosa seguindo o [[Wiki:Código_Universal_de_Conduta|Código Universal de Conduta]].

Para responder ou abrir novos tópicos em tempo real, clique na aba '''Discussão''' no topo desta página ou edite diretamente clicando em '''Editar'''.

''Boas contribuições!'' — '''Equipe WikiWazzimaGiygg''' (${nowFormatted})

[[Categoria:Discussões_de_Usuários]]`;

  return savePage({
    slug: slugify(title),
    title,
    content,
    summary: 'Criação automática de página de discussão pessoal com mensagem de boas-vindas no primeiro login',
    author: userName,
    authorId: uid,
    namespace: 'Talk',
  });
}

// 7. BUREAUCRAT PERMISSIONS & AUDIT LOGS

export function isUserBureaucrat(user?: { email?: string | null; groups?: UserGroup[] } | null): boolean {
  if (!user) return false;
  if (user.email && user.email.toLowerCase() === DEFAULT_SUPER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  return Boolean(user.groups?.includes('burocrata'));
}

export async function getUserRights(uid: string): Promise<UserRightsRecord | null> {
  try {
    const docRef = doc(db, USER_ROLES_COLLECTION, uid);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as UserRightsRecord;
    }
  } catch (error) {
    console.warn(`Firestore getUserRights error for ${uid}:`, error);
  }
  return null;
}

export function subscribeToUserRights(
  uid: string,
  callback: (record: UserRightsRecord | null) => void
): Unsubscribe {
  const docRef = doc(db, USER_ROLES_COLLECTION, uid);
  return onSnapshot(
    docRef,
    snapshot => {
      if (snapshot.exists()) {
        callback(snapshot.data() as UserRightsRecord);
      } else {
        callback(null);
      }
    },
    error => {
      console.warn(`Firestore onSnapshot error for user rights ${uid}:`, error);
      callback(null);
    }
  );
}

export async function getUserRightsOnce(uid: string): Promise<UserRightsRecord | null> {
  try {
    const snap = await getDoc(doc(db, USER_ROLES_COLLECTION, uid));
    trackFirestoreRead(1);
    return snap.exists() ? (snap.data() as UserRightsRecord) : null;
  } catch (error) {
    console.warn(`Could not fetch user rights once for ${uid}:`, error);
    return null;
  }
}

export function subscribeToAllUserRights(
  callback: (records: UserRightsRecord[]) => void
): Unsubscribe {
  const colRef = collection(db, USER_ROLES_COLLECTION);
  return onSnapshot(
    colRef,
    snapshot => {
      const records: UserRightsRecord[] = [];
      snapshot.forEach(docSnap => {
        records.push(docSnap.data() as UserRightsRecord);
      });
      records.sort((a, b) => a.username.localeCompare(b.username));
      callback(records);
    },
    error => {
      console.warn('Firestore onSnapshot error for all user rights:', error);
      callback([]);
    }
  );
}

export function subscribeToBureaucratLogs(
  callback: (logs: BureaucratLogEntry[]) => void,
  maxCount = 50
): Unsubscribe {
  const colRef = collection(db, BUREAUCRAT_LOGS_COLLECTION);
  const q = query(colRef, orderBy('timestamp', 'desc'), limit(maxCount));

  return onSnapshot(
    q,
    snapshot => {
      const logs: BureaucratLogEntry[] = [];
      snapshot.forEach(docSnap => {
        logs.push({ id: docSnap.id, ...docSnap.data() } as BureaucratLogEntry);
      });
      callback(logs);
    },
    error => {
      console.warn('Firestore onSnapshot error for bureaucrat logs:', error);
      callback([]);
    }
  );
}

export async function saveUserRights(params: {
  bureaucrat: { uid: string; username: string };
  targetUid: string;
  targetName: string;
  targetEmail?: string;
  newGroups: UserGroup[];
  previousGroups: UserGroup[];
  reason: string;
  expiry?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const added = params.newGroups.filter(g => !params.previousGroups.includes(g));
  const removed = params.previousGroups.filter(g => !params.newGroups.includes(g));

  if (!auth.currentUser || auth.currentUser.isAnonymous || !auth.currentUser.emailVerified) {
    throw new Error('Autenticação verificada obrigatória para alterar direitos de usuário.');
  }
  const actorUid = auth.currentUser.uid;
  const isFounder =
    auth.currentUser.email?.toLowerCase() === 'pedrohenriquecardonaperes@gmail.com';
  if (!isFounder && actorUid === params.targetUid) {
    throw new Error('Por segurança, burocratas não podem alterar os próprios grupos e permissões.');
  }

  const rightsRecord: UserRightsRecord = {
    uid: params.targetUid,
    username: params.targetName,
    email: params.targetEmail,
    groups: params.newGroups,
    updatedAt: now,
    updatedBy: params.bureaucrat.username,
    updatedByUid: actorUid,
  };

  const logEntry: BureaucratLogEntry = {
    timestamp: now,
    bureaucratUid: actorUid,
    bureaucratName: params.bureaucrat.username,
    targetUid: params.targetUid,
    targetName: params.targetName,
    addedGroups: added,
    removedGroups: removed,
    reason: params.reason.trim() || 'Nenhum motivo fornecido',
    expiry: params.expiry || 'Indefinido',
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, USER_ROLES_COLLECTION, params.targetUid), rightsRecord);
    batch.set(doc(collection(db, BUREAUCRAT_LOGS_COLLECTION)), logEntry);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${USER_ROLES_COLLECTION}/${params.targetUid}`);
  }

  // Automatic User Talk Page notification (WZM1.9.1RP.42)
  const wasBlockedAdded = added.includes('bloqueado');
  const wasBlockedRemoved = removed.includes('bloqueado');
  const category = wasBlockedAdded
    ? 'bloqueio_conta'
    : wasBlockedRemoved
    ? 'desbloqueio_conta'
    : 'direitos_usuario';

  const topicTitle = wasBlockedAdded
    ? 'Notificação de bloqueio de conta'
    : wasBlockedRemoved
    ? 'Notificação de desbloqueio de conta'
    : 'Alteração de grupos e permissões de usuário';

  const details = wasBlockedAdded
    ? `Sua conta (${params.targetName}) foi bloqueada pela administração/burocracia.`
    : wasBlockedRemoved
    ? `O bloqueio da sua conta (${params.targetName}) foi removido pela administração.`
    : `Os privilégios da sua conta (${params.targetName}) foram atualizados pela burocracia.`;

  await notifyUserTalkPage({
    targetUsername: params.targetName,
    targetUid: params.targetUid,
    category,
    topicTitle,
    details,
    reason: logEntry.reason,
    performedBy: params.bureaucrat.username,
    performedByUid: params.bureaucrat.uid,
    performedByRole: 'Burocrata / Administração',
    extraBullets: [
      `'''Grupos adicionados:''' ${added.length > 0 ? added.join(', ') : 'nenhum'}`,
      `'''Grupos removidos:''' ${removed.length > 0 ? removed.join(', ') : 'nenhum'}`,
      `'''Vigência:''' ${logEntry.expiry}`,
    ],
  }).catch(() => {});
}

// 8. PAGE PROTECTION LEVEL SYSTEM (LOCKED, SEMI-PROTECTED, UNPROTECTED)

/**
 * Checks if a protection rule is currently active, validating expiration if set.
 */
export function isPageProtectionActive(page?: WikiPage | null): boolean {
  if (!page) return false;
  const level = page.protectionLevel || (page.isLocked ? 'locked' : 'unprotected');
  if (level === 'unprotected') return false;

  if (page.protectionExpiry && page.protectionExpiry !== 'infinity' && page.protectionExpiry !== 'Indefinido') {
    try {
      const expiryDate = new Date(page.protectionExpiry);
      if (!isNaN(expiryDate.getTime()) && expiryDate.getTime() <= Date.now()) {
        return false; // Protection has expired
      }
    } catch {
      // Ignore parse failure, keep protection active
    }
  }

  return true;
}

/**
 * Returns effective protection level, taking expiry into account.
 */
export function getEffectiveProtectionLevel(page?: WikiPage | null): PageProtectionLevel {
  if (!page) return 'unprotected';
  if (!isPageProtectionActive(page)) return 'unprotected';
  return page.protectionLevel || (page.isLocked ? 'locked' : 'unprotected');
}

/**
 * Evaluates whether a given user has sufficient privileges to edit a page.
 */
export function canUserEditPage(
  page: WikiPage | null,
  user: WikiUser
): { allowed: boolean; reason?: string; isProtected: boolean; level: PageProtectionLevel } {
  // 1. Anonymous users cannot edit any page
  if (user.isAnonymous) {
    return {
      allowed: false,
      reason: 'Contribuições anônimas não são permitidas. Por favor, autentique-se com sua conta Google.',
      isProtected: false,
      level: 'unprotected',
    };
  }

  // 2. Blocked accounts cannot edit
  if (user.isBlocked) {
    return {
      allowed: false,
      reason: 'Sua conta está bloqueada no wiki pela administração comunitária.',
      isProtected: false,
      level: 'unprotected',
    };
  }

  // 3. New page creation
  if (!page) {
    return { allowed: true, isProtected: false, level: 'unprotected' };
  }

  const effectiveLevel = getEffectiveProtectionLevel(page);
  const isProtected = effectiveLevel !== 'unprotected';

  if (!isProtected) {
    return { allowed: true, isProtected: false, level: 'unprotected' };
  }

  // 4. Locked / Fully protected page (only Bureaucrats and Sysops / Admins)
  if (effectiveLevel === 'locked') {
    if (user.isBureaucrat || user.isAdmin) {
      return { allowed: true, isProtected: true, level: 'locked' };
    }
    return {
      allowed: false,
      reason:
        page.protectionReason ||
        'Esta página está bloqueada (totalmente protegida). Apenas administradores e burocratas podem editá-la.',
      isProtected: true,
      level: 'locked',
    };
  }

  // 5. Semi-protected page (Confirmed users, rollbackers, auto-reviewers, admins, bureaucrats)
  if (effectiveLevel === 'semi_protected') {
    const isConfirmedOrPrivileged =
      user.isBureaucrat ||
      user.isAdmin ||
      user.groups?.includes('confirmado') ||
      user.groups?.includes('autorrevisor') ||
      user.groups?.includes('reversor') ||
      user.groups?.includes('eliminador') ||
      (user.editCount && user.editCount >= 3);

    if (isConfirmedOrPrivileged) {
      return { allowed: true, isProtected: true, level: 'semi_protected' };
    }

    return {
      allowed: false,
      reason:
        page.protectionReason ||
        'Esta página está semiprotegida contra edições de contas não confirmadas ou recém-criadas.',
      isProtected: true,
      level: 'semi_protected',
    };
  }

  return { allowed: true, isProtected: false, level: 'unprotected' };
}

/**
 * Persists a new protection level for a wiki page in Firestore, recording audit logs.
 */
export async function setPageProtection(params: {
  pageSlug: string;
  pageTitle?: string;
  level: PageProtectionLevel;
  reason: string;
  expiry?: string;
  bureaucrat: { uid: string; username: string };
}): Promise<void> {
  const slug = slugify(params.pageSlug);
  const now = new Date().toISOString();

  const existingSnap = await getDoc(doc(db, WIKI_PAGES_COLLECTION, slug));
  if (!existingSnap.exists()) {
    throw new Error(`A página "${slug}" não foi localizada no Firestore.`);
  }

  const existingPage = existingSnap.data() as WikiPage;
  const previousLevel: PageProtectionLevel =
    existingPage.protectionLevel || (existingPage.isLocked ? 'locked' : 'unprotected');
  const action: 'protect' | 'unprotect' | 'modify' =
    params.level === 'unprotected'
      ? 'unprotect'
      : previousLevel === 'unprotected'
      ? 'protect'
      : 'modify';

  const isLocked = params.level === 'locked';

  if (!auth.currentUser || auth.currentUser.isAnonymous || !auth.currentUser.emailVerified) {
    throw new Error('Autenticação verificada obrigatória para alterar a proteção de páginas.');
  }
  const actorUid = auth.currentUser.uid;

  // 1. Update page document + audit logs atomically
  const updatePayload: Partial<WikiPage> = {
    protectionLevel: params.level,
    isLocked,
    protectionReason: params.level === 'unprotected' ? '' : params.reason.trim() || 'Sem motivo especificado',
    protectedBy: params.level === 'unprotected' ? '' : params.bureaucrat.username,
    protectedByUid: params.level === 'unprotected' ? '' : actorUid,
    protectedAt: params.level === 'unprotected' ? '' : now,
    protectionExpiry: params.level === 'unprotected' ? '' : (params.expiry || 'infinity'),
    updatedAt: now,
  };

  const logEntry: PageProtectionLogEntry = {
    pageSlug: slug,
    pageTitle: existingPage.title || params.pageTitle || slug,
    action,
    previousLevel,
    newLevel: params.level,
    reason: params.reason.trim() || 'Sem motivo especificado',
    expiry: params.expiry || 'infinity',
    performedBy: params.bureaucrat.username,
    performedByUid: actorUid,
    timestamp: now,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, WIKI_PAGES_COLLECTION, slug), updatePayload, { merge: true });
  batch.set(doc(collection(db, PAGE_PROTECTION_LOGS_COLLECTION)), logEntry);
  batch.set(doc(collection(db, BUREAUCRAT_LOGS_COLLECTION)), {
    timestamp: now,
    bureaucratUid: actorUid,
    bureaucratName: params.bureaucrat.username,
    targetUid: slug,
    targetName: `Página: ${existingPage.title}`,
    addedGroups: [],
    removedGroups: [],
    reason: `Proteção alterada para [${params.level}]. Motivo: ${params.reason.trim() || 'Sem motivo'}`,
    expiry: params.expiry || 'infinity',
  });
  await batch.commit();

  // Record sanitized public decision + staff participation
  await recordGovernanceAuditBestEffort({
    kind: 'protection',
    participationAction: 'protecao_decisao',
    title: `Proteção de página "${existingPage.title || slug}" (${params.level})`,
    summary: `Nível alterado de "${previousLevel}" para "${params.level}". Justificativa: ${redactPiiFromPublicText(params.reason.trim() || 'Revisão administrativa de proteção.')}`,
    basisPolicy: 'Wiki:Política_de_Proteção_de_Páginas',
    relatedCollection: 'wiki_pages',
    relatedId: slug,
    status: params.level === 'unprotected' ? 'cumprida' : 'vigente',
    decidedBy: params.bureaucrat.username,
    decidedByRole: 'Administração / Burocracia',
  });

  // Automatic notification to article creator on their Talk Page (WZM1.9.1RP.42)
  const levelLabel =
    params.level === 'locked'
      ? 'Bloqueada (proteção total)'
      : params.level === 'semi_protected'
      ? 'Semiprotegida'
      : 'Desprotegida';

  await notifyArticleCreatorOnAction({
    page: existingPage,
    category: 'protecao_pagina',
    topicTitle: `Alteração de proteção na página "${existingPage.title || slug}" (${levelLabel})`,
    details: `O nível de proteção da página "${existingPage.title || slug}" criada por você foi alterado de "${previousLevel}" para "${levelLabel}".`,
    reason: params.reason.trim() || 'Medida preventiva administrativa',
    performedBy: params.bureaucrat.username,
    performedByUid: params.bureaucrat.uid,
    performedByRole: 'Administração',
    skipIfSelf: false,
    extraBullets: [
      `'''Novo nível:''' ${levelLabel}`,
      `'''Expiração:''' ${params.expiry || 'infinity'}`,
    ],
  }).catch(() => {});
}

/**
 * Real-time listener for page protection audit log entries.
 */
export function subscribeToPageProtectionLogs(
  callback: (logs: PageProtectionLogEntry[]) => void,
  maxCount = 50
): Unsubscribe {
  const colRef = collection(db, PAGE_PROTECTION_LOGS_COLLECTION);
  const q = query(colRef, orderBy('timestamp', 'desc'), limit(maxCount));

  return onSnapshot(
    q,
    snapshot => {
      const logs: PageProtectionLogEntry[] = [];
      snapshot.forEach(docSnap => {
        logs.push({ id: docSnap.id, ...docSnap.data() } as PageProtectionLogEntry);
      });
      callback(logs);
    },
    error => {
      console.warn('Firestore onSnapshot error for protection logs:', error);
      callback([]);
    }
  );
}

/**
 * Real-time listener for all currently protected pages in the wiki.
 */
export function subscribeToProtectedPages(
  callback: (pages: WikiPage[]) => void
): Unsubscribe {
  const colRef = collection(db, WIKI_PAGES_COLLECTION);

  return onSnapshot(
    colRef,
    snapshot => {
      const protectedPages: WikiPage[] = [];
      snapshot.forEach(docSnap => {
        const page = docSnap.data() as WikiPage;
        if (isPageProtectionActive(page)) {
          protectedPages.push(page);
        }
      });
      protectedPages.sort((a, b) => a.title.localeCompare(b.title));
      callback(protectedPages);
    },
    error => {
      console.warn('Firestore onSnapshot error for protected pages:', error);
      callback([]);
    }
  );
}

// 9. GOVERNANCE SYSTEMS: CHECKUSER, UNBLOCK DISCUSSIONS, ARBCOM, UCOC

// --- 9.1 CHECKUSER (VERIFICAÇÃO DE FANTOCHES) ---

export function subscribeToCheckUserCases(
  callback: (cases: CheckUserCase[]) => void
): Unsubscribe {
  const colRef = collection(db, CHECKUSER_COLLECTION);
  const q = query(colRef, orderBy('timestamp', 'desc'), limit(50));

  return onSnapshot(
    q,
    snapshot => {
      const cases: CheckUserCase[] = [];
      snapshot.forEach(docSnap => {
        cases.push({ id: docSnap.id, ...docSnap.data() } as CheckUserCase);
      });
      callback(cases);
    },
    error => {
      console.warn('Firestore onSnapshot error for checkuser cases:', error);
      callback([]);
    }
  );
}

export async function createCheckUserCase(
  data: Omit<CheckUserCase, 'id' | 'timestamp' | 'updatedAt'>
): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous || !auth.currentUser.emailVerified) {
    throw new Error('Autenticação verificada obrigatória para abrir verificação CheckUser.');
  }
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, CHECKUSER_COLLECTION), {
    ...data,
    requestedByUid: auth.currentUser.uid,
    status: data.status || 'aberto',
    timestamp: now,
    updatedAt: now,
  });
  return docRef.id;
}

export async function updateCheckUserCase(
  id: string,
  updates: Partial<CheckUserCase>
): Promise<void> {
  const docRef = doc(db, CHECKUSER_COLLECTION, id);
  const existingSnap = await getDoc(docRef).catch(() => null);
  const existingCase = existingSnap?.exists() ? (existingSnap.data() as CheckUserCase) : null;

  await setDoc(
    docRef,
    {
      ...updates,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  if (existingCase && updates.status) {
    const actor = updates.verifiedBy || auth.currentUser?.displayName || 'Verificador CheckUser';
    const targets = Array.from(
      new Set([existingCase.suspectedMaster, ...(existingCase.suspectedPuppets || [])])
    ).filter(Boolean);

    await Promise.all(
      targets.map(targetName =>
        notifyUserTalkPage({
          targetUsername: targetName,
          category: 'checkuser',
          topicTitle: `Atualização de Verificação de Contas (CheckUser): ${updates.status}`,
          details: `O caso de verificação de contas envolvendo "${targetName}" recebeu o parecer "${updates.status}".`,
          reason: updates.verdictNotes || existingCase.reason,
          performedBy: actor,
          performedByUid: auth.currentUser?.uid,
          performedByRole: 'Verificador / Administração',
        }).catch(() => {})
      )
    );
  }
}

// --- 9.2 DISCUSSÃO DE DESBLOQUEIO (UNBLOCK REQUESTS) ---

export function subscribeToUnblockRequests(
  callback: (requests: UnblockRequest[]) => void
): Unsubscribe {
  const colRef = collection(db, UNBLOCK_COLLECTION);
  const q = query(colRef, orderBy('createdAt', 'desc'), limit(50));

  return onSnapshot(
    q,
    snapshot => {
      const requests: UnblockRequest[] = [];
      snapshot.forEach(docSnap => {
        requests.push({ id: docSnap.id, ...docSnap.data() } as UnblockRequest);
      });
      callback(requests);
    },
    error => {
      console.warn('Firestore onSnapshot error for unblock requests:', error);
      callback([]);
    }
  );
}

export async function createUnblockRequest(
  data: Omit<UnblockRequest, 'id' | 'votes' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous || !auth.currentUser.emailVerified) {
    throw new Error('Autenticação verificada obrigatória para solicitar desbloqueio.');
  }
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, UNBLOCK_COLLECTION), {
    ...data,
    userUid: data.userUid || auth.currentUser.uid,
    votes: [],
    status: 'pendente',
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

export async function voteOnUnblockRequest(
  requestId: string,
  vote: UnblockVote
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous || !auth.currentUser.emailVerified) {
    throw new Error('Autenticação verificada obrigatória para votar.');
  }
  const voterUid = auth.currentUser.uid;
  const docRef = doc(db, UNBLOCK_COLLECTION, requestId);

  await runTransaction(db, async tx => {
    const snap = await tx.get(docRef);
    if (!snap.exists()) throw new Error('Pedido de desbloqueio não encontrado');

    const current = snap.data() as UnblockRequest;
    if (current.status !== 'pendente' && current.status !== 'em_discussao') {
      throw new Error('Este pedido de desbloqueio já foi encerrado.');
    }
    const existingVotes = current.votes || [];
    const filtered = existingVotes.filter(v =>
      v.userUid ? v.userUid !== voterUid : v.user !== vote.user
    );
    filtered.push({
      ...vote,
      userUid: voterUid,
    });

    tx.set(
      docRef,
      {
        votes: filtered,
        status: current.status === 'pendente' ? 'em_discussao' : current.status,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  });
}

export async function resolveUnblockRequest(
  requestId: string,
  status: UnblockStatus,
  verdictNote: string,
  reviewerName: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.isAnonymous || !auth.currentUser.emailVerified) {
    throw new Error('Autenticação verificada obrigatória para decidir pedidos de desbloqueio.');
  }
  const actorUid = auth.currentUser.uid;
  const now = new Date().toISOString();
  const docRef = doc(db, UNBLOCK_COLLECTION, requestId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) throw new Error('Pedido de desbloqueio não encontrado');
  const reqData = snap.data() as UnblockRequest;

  const batch = writeBatch(db);
  batch.set(
    docRef,
    {
      status,
      verdictNote,
      reviewedBy: reviewerName,
      updatedAt: now,
    },
    { merge: true }
  );

  // If approved (desbloquear), atomically lift 'bloqueado' and record bureaucrat log
  if (status === 'aprovado' && reqData.userUid && /^[a-zA-Z0-9_-]+$/.test(reqData.userUid)) {
    const userDocRef = doc(db, USER_ROLES_COLLECTION, reqData.userUid);
    const userSnap = await getDoc(userDocRef);
    if (userSnap.exists()) {
      const userData = userSnap.data() as UserRightsRecord;
      const previousGroups: UserGroup[] = userData.groups || [];
      const newGroups: UserGroup[] = previousGroups.filter(g => g !== 'bloqueado');
      if (!newGroups.includes('confirmado')) newGroups.push('confirmado');
      const addedGroups = newGroups.filter(g => !previousGroups.includes(g));
      const removedGroups = previousGroups.filter(g => !newGroups.includes(g));

      batch.set(
        userDocRef,
        {
          uid: reqData.userUid,
          username: userData.username || reqData.userName || 'Usuário',
          ...(userData.email ? { email: userData.email } : {}),
          groups: newGroups,
          updatedAt: now,
          updatedBy: reviewerName,
          updatedByUid: actorUid,
        },
        { merge: true }
      );

      batch.set(doc(collection(db, BUREAUCRAT_LOGS_COLLECTION)), {
        timestamp: now,
        bureaucratUid: actorUid,
        bureaucratName: reviewerName,
        targetUid: reqData.userUid,
        targetName: userData.username || reqData.userName || reqData.userUid,
        addedGroups,
        removedGroups,
        reason: `Desbloqueio aprovado via pedido ${requestId}: ${verdictNote}`,
        expiry: 'Indefinido',
      });
    }
  }

  await batch.commit();

  // Notify user on their Talk Page about unblock appeal decision (WZM1.9.1RP.42)
  if (reqData.userName) {
    await notifyUserTalkPage({
      targetUsername: reqData.userName,
      targetUid: reqData.userUid,
      category: status === 'aprovado' ? 'desbloqueio_conta' : 'acao_administrativa',
      topicTitle: `Decisão em Pedido de Desbloqueio (${status})`,
      details:
        status === 'aprovado'
          ? 'Seu pedido de desbloqueio foi APROVADO e a restrição de bloqueio foi removida da conta.'
          : `Seu pedido de desbloqueio recebeu decisão final: ${status}.`,
      reason: redactPiiFromPublicText(verdictNote),
      performedBy: reviewerName,
      performedByUid: auth.currentUser?.uid,
      performedByRole: 'Administração / Burocracia',
    }).catch(() => {});
  }

  await recordGovernanceAuditBestEffort({
    kind: 'unblock',
    participationAction: 'desbloqueio_revisao',
    title: `Revisão de pedido de desbloqueio (${reqData.userName || requestId}): ${status}`,
    summary: redactPiiFromPublicText(verdictNote),
    basisPolicy: reqData.policyCited || 'Wiki:Política_de_Bloqueio',
    relatedCollection: UNBLOCK_COLLECTION,
    relatedId: requestId,
    targetUsername: reqData.userName,
    targetUid: reqData.userUid,
    status: status === 'aprovado' ? 'revogada' : 'cumprida',
    decidedBy: reviewerName,
    decidedByRole: 'Burocracia',
    coiChecked: true,
    recusedStaff: reqData.recusedStaff || [],
  });
}

// --- 9.3 CONSELHO DE ARBITRAGEM (ARBCOM) ---

export function subscribeToArbComCases(
  callback: (cases: ArbComCase[]) => void
): Unsubscribe {
  const colRef = collection(db, ARBCOM_COLLECTION);
  const q = query(colRef, orderBy('createdAt', 'desc'), limit(50));

  return onSnapshot(
    q,
    snapshot => {
      const cases: ArbComCase[] = [];
      snapshot.forEach(docSnap => {
        cases.push({ id: docSnap.id, ...docSnap.data() } as ArbComCase);
      });
      callback(cases);
    },
    error => {
      console.warn('Firestore onSnapshot error for ArbCom cases:', error);
      callback([]);
    }
  );
}

export async function createArbComCase(
  data: Omit<ArbComCase, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous || !auth.currentUser.emailVerified) {
    throw new Error('Autenticação verificada obrigatória para protocolar caso no ArbCom.');
  }
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, ARBCOM_COLLECTION), {
    ...data,
    plaintiffUid: auth.currentUser.uid,
    status: data.status || 'aberto',
    createdAt: now,
    updatedAt: now,
  });

  if (data.respondent) {
    await notifyUserTalkPage({
      targetUsername: data.respondent,
      category: 'arbcom',
      topicTitle: `Abertura de Caso no Conselho de Arbitragem (ArbCom): ${data.title}`,
      details: `Você foi citado(a) como parte requerida em um processo do Conselho de Arbitragem aberto por "${data.plaintiff}".`,
      reason: data.summary,
      performedBy: data.plaintiff || 'Administração',
      performedByUid: data.plaintiffUid,
      performedByRole: 'ArbCom / Comunidade',
    }).catch(() => {});
  }

  return docRef.id;
}

export async function updateArbComCase(
  id: string,
  updates: Partial<ArbComCase>
): Promise<void> {
  const docRef = doc(db, ARBCOM_COLLECTION, id);
  const existingSnap = await getDoc(docRef).catch(() => null);
  const existingCase = existingSnap?.exists() ? (existingSnap.data() as ArbComCase) : null;

  await setDoc(
    docRef,
    {
      ...updates,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  if (existingCase?.respondent && (updates.status || updates.decision)) {
    await notifyUserTalkPage({
      targetUsername: existingCase.respondent,
      category: 'arbcom',
      topicTitle: `Deliberação do Conselho de Arbitragem (ArbCom): ${existingCase.title}`,
      details: `O processo "${existingCase.title}" foi atualizado para o status "${updates.status || existingCase.status}".`,
      reason: redactPiiFromPublicText(updates.decision || existingCase.summary || ''),
      performedBy: auth.currentUser?.displayName || 'Conselho de Arbitragem',
      performedByUid: auth.currentUser?.uid,
      performedByRole: 'Conselho de Arbitragem (ArbCom)',
      extraBullets: updates.remedies?.length
        ? [`'''Determinações / Medidas:''' ${updates.remedies.join('; ')}`]
        : undefined,
    }).catch(() => {});
  }

  if (existingCase && (updates.status || updates.decision)) {
    await recordGovernanceAuditBestEffort({
      kind: 'arbcom',
      participationAction: updates.decision ? 'arbcom_decisao' : 'arbcom_voto',
      title: `ArbCom: ${existingCase.title} (${updates.status || existingCase.status})`,
      summary: redactPiiFromPublicText(
        updates.publicSummary || updates.decision || existingCase.summary || `Status atualizado para ${updates.status}.`
      ),
      basisPolicy: updates.policyCited || existingCase.policyCited || 'Wiki:Conselho_de_Arbitragem',
      relatedCollection: ARBCOM_COLLECTION,
      relatedId: id,
      targetUsername: existingCase.respondent,
      status: updates.status === 'rejeitado' || updates.status === 'arquivado' ? 'arquivada' : 'vigente',
      decidedBy: updates.decidedBy || auth.currentUser?.displayName || 'Conselho de Arbitragem',
      decidedByRole: 'Conselho de Arbitragem (ArbCom)',
      coiChecked: updates.coiChecked ?? true,
      recusedStaff: updates.recusedArbitrators || existingCase.recusedArbitrators || [],
    });
  }
}

// --- 9.4 CÓDIGO UNIVERSAL DE CONDUTA (UCOC) ---

export function subscribeToUCoCReports(
  callback: (reports: UCoCReport[]) => void
): Unsubscribe {
  const colRef = collection(db, UCOC_COLLECTION);
  const q = query(colRef, orderBy('createdAt', 'desc'), limit(50));

  return onSnapshot(
    q,
    snapshot => {
      const reports: UCoCReport[] = [];
      snapshot.forEach(docSnap => {
        reports.push({ id: docSnap.id, ...docSnap.data() } as UCoCReport);
      });
      callback(reports);
    },
    error => {
      console.warn('Firestore onSnapshot error for UCoC reports:', error);
      callback([]);
    }
  );
}

export async function createUCoCReport(
  data: Omit<UCoCReport, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  if (!auth.currentUser || auth.currentUser.isAnonymous || !auth.currentUser.emailVerified) {
    throw new Error('Autenticação verificada obrigatória para registrar denúncia UCoC.');
  }
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, UCOC_COLLECTION), {
    ...data,
    reporterUid: auth.currentUser.uid,
    status: 'pendente',
    createdAt: now,
    updatedAt: now,
  });

  // Privacidade e sigilo: denúncias UCoC NÃO são publicadas na página de discussão pública
  // enquanto em triagem, evitando exposição do denunciante e de informações confidenciais.
  return docRef.id;
}

export async function resolveUCoCReport(
  id: string,
  status: UCoCStatus,
  resolution: string,
  handledBy: string
): Promise<void> {
  const docRef = doc(db, UCOC_COLLECTION, id);
  const existingSnap = await getDoc(docRef).catch(() => null);
  const existingReport = existingSnap?.exists() ? (existingSnap.data() as UCoCReport) : null;
  const sanitizedResolution = redactPiiFromPublicText(resolution);

  await setDoc(
    docRef,
    {
      status,
      resolution,
      sanitizedSummary: sanitizedResolution,
      handledBy,
      handledByUid: auth.currentUser?.uid,
      humanReviewedBy: handledBy,
      humanReviewedByUid: auth.currentUser?.uid,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  // Notificação sanitizada ao usuário envolvido — sem expor denunciante nem evidências confidenciais
  if (existingReport?.reportedUser) {
    await notifyUserTalkPage({
      targetUsername: existingReport.reportedUser,
      category: 'ucoc',
      topicTitle: `Conclusão de Análise UCoC (${status})`,
      details: `Uma ocorrência sob o Código Universal de Conduta foi revisada por humano e encerrada com status "${status}". A identidade de terceiros e evidências sigilosas permanecem protegidas.`,
      reason: sanitizedResolution,
      performedBy: handledBy,
      performedByUid: auth.currentUser?.uid,
      performedByRole: 'Administração / Burocracia',
    }).catch(() => {});
  }

  // Registro público estritamente sanitizado (sem nome do denunciante e sem descrição confidencial)
  await recordGovernanceAuditBestEffort({
    kind: 'ucoc_public',
    participationAction: 'ucoc_triagem',
    title: `Deliberação UCoC (${existingReport?.category || 'conduta'}): ${status}`,
    summary: sanitizedResolution,
    basisPolicy: existingReport?.policyCited || 'Wiki:Código_Universal_de_Conduta',
    relatedCollection: UCOC_COLLECTION,
    relatedId: id,
    targetUsername: existingReport?.reportedUser,
    status: status === 'improcedente' || status === 'arquivado' ? 'arquivada' : 'cumprida',
    decidedBy: handledBy,
    decidedByRole: 'Administração / Burocracia',
    coiChecked: true,
  });
}



