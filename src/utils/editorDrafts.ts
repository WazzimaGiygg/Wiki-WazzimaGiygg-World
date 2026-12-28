export interface EditorDraft {
  slug: string;
  userUid: string;
  content: string;
  summary: string;
  isMinor: boolean;
  savedAt: string; // ISO string
  baseRevisionId?: string;
  byteSize: number;
}

const DRAFT_PREFIX = 'wzw_editor_draft_v1:';
const MAX_STORED_DRAFTS = 15;
export const FIRESTORE_MAX_PAGE_BYTES = 500_000;

export function getUtf8ByteSize(text: string): number {
  if (!text) return 0;
  try {
    return new TextEncoder().encode(text).length;
  } catch {
    return new Blob([text]).size;
  }
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildDraftKey(userUid: string, slug: string): string {
  const safeUid = (userUid || 'anon').trim();
  const safeSlug = (slug || 'untitled').trim();
  return `${DRAFT_PREFIX}${safeUid}:${safeSlug}`;
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or blocked storage
  }
  return null;
}

function listAllDraftKeys(storage: Storage): Array<{ key: string; savedAt: string }> {
  const found: Array<{ key: string; savedAt: string }> = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key || !key.startsWith(DRAFT_PREFIX)) continue;
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<EditorDraft>;
      found.push({ key, savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '' });
    } catch {
      found.push({ key, savedAt: '' });
    }
  }
  return found.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

function pruneOldDrafts(storage: Storage, keepCount: number): void {
  const keys = listAllDraftKeys(storage);
  if (keys.length <= keepCount) return;
  for (const item of keys.slice(keepCount)) {
    try {
      storage.removeItem(item.key);
    } catch {
      // Ignore removal errors
    }
  }
}

export function loadEditorDraft(userUid: string, slug: string): EditorDraft | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(buildDraftKey(userUid, slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EditorDraft>;
    if (typeof parsed.content !== 'string' || typeof parsed.savedAt !== 'string') {
      return null;
    }
    return {
      slug,
      userUid,
      content: parsed.content,
      summary: typeof parsed.summary === 'string' ? parsed.summary : '',
      isMinor: Boolean(parsed.isMinor),
      savedAt: parsed.savedAt,
      baseRevisionId: typeof parsed.baseRevisionId === 'string' ? parsed.baseRevisionId : undefined,
      byteSize:
        typeof parsed.byteSize === 'number' ? parsed.byteSize : getUtf8ByteSize(parsed.content),
    };
  } catch {
    return null;
  }
}

export function saveEditorDraft(draft: Omit<EditorDraft, 'savedAt' | 'byteSize'>): {
  ok: boolean;
  savedAt?: string;
  byteSize?: number;
  error?: string;
} {
  const storage = getStorage();
  if (!storage) return { ok: false, error: 'Armazenamento local indisponível.' };

  const savedAt = new Date().toISOString();
  const byteSize = getUtf8ByteSize(draft.content);
  const payload: EditorDraft = {
    ...draft,
    savedAt,
    byteSize,
  };
  const key = buildDraftKey(draft.userUid, draft.slug);
  const serialized = JSON.stringify(payload);

  try {
    storage.setItem(key, serialized);
    pruneOldDrafts(storage, MAX_STORED_DRAFTS);
    return { ok: true, savedAt, byteSize };
  } catch {
    // Quota exceeded: aggressively prune old drafts and retry once
    try {
      pruneOldDrafts(storage, 3);
      storage.setItem(key, serialized);
      return { ok: true, savedAt, byteSize };
    } catch {
      return {
        ok: false,
        error: 'Espaço de rascunhos locais cheio. Publique ou descarte rascunhos antigos.',
      };
    }
  }
}

export function deleteEditorDraft(userUid: string, slug: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(buildDraftKey(userUid, slug));
  } catch {
    // Ignore
  }
}

/**
 * Pure helper for unit testing draft metadata or checking if a draft actually diverges from the live page.
 */
export function isDraftMeaningfullyDifferent(
  draftContent: string,
  liveContent: string | undefined
): boolean {
  const normalizedDraft = draftContent.replace(/\r\n/g, '\n').trim();
  const normalizedLive = (liveContent || '').replace(/\r\n/g, '\n').trim();
  if (!normalizedDraft) return false;
  return normalizedDraft !== normalizedLive;
}

export interface EditorDraftStats {
  bytes: number;
  limitBytes: number;
  percentOfLimit: number;
  words: number;
  chars: number;
  lines: number;
  sections: number;
  referencesCount: number;
  footnotesCount: number;
  categoriesCount: number;
  imagesCount: number;
  isNearLimit: boolean;
  isOverLimit: boolean;
}

export function computeEditorStats(wikitext: string): EditorDraftStats {
  const bytes = getUtf8ByteSize(wikitext);
  const chars = wikitext.length;
  const lines = wikitext ? wikitext.split('\n').length : 0;
  const plainText = wikitext
    .replace(/\{\{[\s\S]*?\}\}/g, ' ')
    .replace(/\[\[(?:Categoria|Category):[^\]]+\]\]/gi, ' ')
    .replace(/\[\[(?:Ficheiro|File|Imagem|Image):[^\]]+\]\]/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[=#*'|[\]{}]/g, ' ')
    .trim();
  const words = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;

  const sections = (wikitext.match(/^={2,4}\s*[^=\n]+\s*={2,4}$/gm) || []).length;
  const footnotesCount =
    (wikitext.match(/<ref[^>]*\bgroup\s*=\s*["']?(?:nota|notas|note|efn)["']?[^>]*>/gi) || [])
      .length + (wikitext.match(/\{\{\s*(?:Efn|Nota_de_rodapé|Nota_de_rodape)\s*\|/gi) || []).length;
  const allRefTags = (wikitext.match(/<ref(?:\s+[^>]*)?(?:\/>|>[\s\S]*?<\/ref>)/gi) || []).length;
  const refNotesTags = (
    wikitext.match(/<ref[^>]*\bgroup\s*=\s*["']?(?:nota|notas|note|efn)["']?[^>]*>/gi) || []
  ).length;
  const referencesCount = Math.max(0, allRefTags - refNotesTags);
  const categoriesCount = (
    wikitext.match(/\[\[\s*(?:Categoria|Category)\s*:[^\]|]+(?:\|[^\]]*)?\]\]/gi) || []
  ).length;
  const imagesCount = (
    wikitext.match(/\[\[\s*(?:Ficheiro|File|Imagem|Image)\s*:[^\]]+\]\]/gi) || []
  ).length;

  const percentOfLimit = Math.min(100, Math.round((bytes / FIRESTORE_MAX_PAGE_BYTES) * 100));
  return {
    bytes,
    limitBytes: FIRESTORE_MAX_PAGE_BYTES,
    percentOfLimit,
    words,
    chars,
    lines,
    sections,
    referencesCount,
    footnotesCount,
    categoriesCount,
    imagesCount,
    isNearLimit: bytes >= FIRESTORE_MAX_PAGE_BYTES * 0.8,
    isOverLimit: bytes > FIRESTORE_MAX_PAGE_BYTES,
  };
}
