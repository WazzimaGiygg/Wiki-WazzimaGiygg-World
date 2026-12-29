/**
 * Customizable Homepage & Reading Accessibility Preferences stored in localStorage.
 * Zero extra Firestore writes (Firebase Spark friendly).
 */

export type ReadingFontSize = 'normal' | 'large' | 'xlarge';
export type ReadingTextAlign = 'justify' | 'left';
export type HomeSectionId = 'recent_history' | 'pinned_pages' | 'quick_links' | 'shortcuts';

export interface PinnedPageItem {
  slug: string;
  title: string;
}

export interface WikiUiPreferences {
  fontSize: ReadingFontSize;
  textAlign: ReadingTextAlign;
  showHomePortal: boolean;
  homeSections: HomeSectionId[];
  pinnedPages: PinnedPageItem[];
}

export const DEFAULT_HOME_SECTIONS: HomeSectionId[] = [
  'recent_history',
  'pinned_pages',
  'quick_links',
  'shortcuts',
];

export const DEFAULT_UI_PREFERENCES: WikiUiPreferences = {
  fontSize: 'normal',
  textAlign: 'justify',
  showHomePortal: true,
  homeSections: [...DEFAULT_HOME_SECTIONS],
  pinnedPages: [
    { slug: 'Ajuda:Wikitexto', title: 'Ajuda:Wikitexto' },
    { slug: 'Especial:Mudanças_recentes', title: 'Mudanças recentes' },
    { slug: 'Especial:Categorias', title: 'Categorias' },
  ],
};

const STORAGE_KEY = 'wiki_ui_preferences_v1';
type PrefListener = (prefs: WikiUiPreferences) => void;
const listeners = new Set<PrefListener>();

export function getUiPreferences(): WikiUiPreferences {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_UI_PREFERENCES;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_UI_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<WikiUiPreferences>;

    const fontSize: ReadingFontSize =
      parsed.fontSize === 'large' || parsed.fontSize === 'xlarge' ? parsed.fontSize : 'normal';
    const textAlign: ReadingTextAlign = parsed.textAlign === 'left' ? 'left' : 'justify';
    const showHomePortal = parsed.showHomePortal !== false;
    const homeSections = Array.isArray(parsed.homeSections)
      ? parsed.homeSections.filter((s): s is HomeSectionId =>
          DEFAULT_HOME_SECTIONS.includes(s as HomeSectionId)
        )
      : [...DEFAULT_HOME_SECTIONS];
    const pinnedPages = Array.isArray(parsed.pinnedPages)
      ? parsed.pinnedPages
          .filter(
            (p): p is PinnedPageItem =>
              Boolean(p) && typeof p.slug === 'string' && typeof p.title === 'string'
          )
          .slice(0, 12)
      : [...DEFAULT_UI_PREFERENCES.pinnedPages];

    return { fontSize, textAlign, showHomePortal, homeSections, pinnedPages };
  } catch {
    return DEFAULT_UI_PREFERENCES;
  }
}

export function applyReadingPreferencesToDocument(prefs: WikiUiPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.wikiFontsize = prefs.fontSize;
  root.dataset.wikiAlign = prefs.textAlign;
}

export function saveUiPreferences(partial: Partial<WikiUiPreferences>): WikiUiPreferences {
  const current = getUiPreferences();
  const next: WikiUiPreferences = {
    ...current,
    ...partial,
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  applyReadingPreferencesToDocument(next);
  listeners.forEach(fn => {
    try {
      fn(next);
    } catch {
      // Ignore subscriber errors
    }
  });
  return next;
}

export function toggleHomeSection(sectionId: HomeSectionId): WikiUiPreferences {
  const prefs = getUiPreferences();
  const exists = prefs.homeSections.includes(sectionId);
  const nextSections = exists
    ? prefs.homeSections.filter(s => s !== sectionId)
    : [...prefs.homeSections, sectionId];
  return saveUiPreferences({ homeSections: nextSections });
}

export function moveHomeSection(sectionId: HomeSectionId, direction: 'up' | 'down'): WikiUiPreferences {
  const prefs = getUiPreferences();
  const idx = prefs.homeSections.indexOf(sectionId);
  if (idx === -1) return prefs;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= prefs.homeSections.length) return prefs;
  const next = [...prefs.homeSections];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return saveUiPreferences({ homeSections: next });
}

export function togglePinnedPage(slug: string, title?: string): WikiUiPreferences {
  const prefs = getUiPreferences();
  const exists = prefs.pinnedPages.some(p => p.slug === slug);
  const nextPinned = exists
    ? prefs.pinnedPages.filter(p => p.slug !== slug)
    : [{ slug, title: title || slug.replace(/_/g, ' ') }, ...prefs.pinnedPages].slice(0, 12);
  return saveUiPreferences({ pinnedPages: nextPinned });
}

export function resetUiPreferences(): WikiUiPreferences {
  return saveUiPreferences({
    ...DEFAULT_UI_PREFERENCES,
    homeSections: [...DEFAULT_HOME_SECTIONS],
    pinnedPages: [...DEFAULT_UI_PREFERENCES.pinnedPages],
  });
}

export function subscribeToUiPreferences(listener: PrefListener): () => void {
  listeners.add(listener);
  listener(getUiPreferences());
  return () => {
    listeners.delete(listener);
  };
}
