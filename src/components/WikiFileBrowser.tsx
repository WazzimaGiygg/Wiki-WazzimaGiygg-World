import React, { useEffect, useMemo, useState } from 'react';
import {
  Folder,
  FolderOpen,
  FileText,
  Image as ImageIcon,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  ArrowUp,
  RefreshCw,
  Search,
  LayoutGrid,
  List,
  Plus,
  ExternalLink,
  Pencil,
  History,
  Tag,
  HardDrive,
  Home,
  Lock,
} from 'lucide-react';
import { PageNamespace, WikiPage } from '../types/wiki';
import { useWiki } from '../context/WikiContext';
import { subscribeToUploadedFiles } from '../services/extensionService';
import { WikiFileDoc } from '../extensions/types';
import { getAllPagesList } from '../services/wikiService';
import { WIKI_FILE_BROWSER_UPDATE_ID, JSON_IMAGE_CATEGORIES_UPDATE_ID } from '../utils/spamAlert';
import { JSON_IMAGE_CATEGORY_PRESETS } from '../utils/paintProject';
import {
  ADMIN_RESTRICTED_CATEGORY_ROOT,
  DEFAULT_CATEGORY_DEFINITIONS,
  isAdminOnlyCategory,
} from '../core/defaultCategories';
import { UpdateIdBadge } from './UpdateIdBadge';

interface WikiFileBrowserProps {
  onNavigate: (slug: string, options?: { view?: 'read' | 'edit' | 'history' | 'talk' }) => void;
  onCreateNewPage?: (initialTitle?: string) => void;
  initialFolderKey?: string;
  embedded?: boolean;
}

type FolderNode = {
  key: string;
  label: string;
  parentKey: string | null;
  icon: 'root' | 'folder' | 'image' | 'namespace';
  description?: string;
  count?: number;
};

type BrowserItem = {
  id: string;
  kind: 'folder' | 'page' | 'file';
  title: string;
  slug: string;
  namespace?: PageNamespace;
  categories?: string[];
  updatedAt?: string;
  sizeLabel?: string;
  sizeBytes: number;
  author?: string;
  isJsonImage?: boolean;
  previewUrl?: string;
  summary?: string;
};

const NAMESPACE_FOLDERS: Array<{ ns: PageNamespace; label: string; desc: string }> = [
  { ns: 'Main', label: 'Artigos (Principal)', desc: 'Verbetes e artigos enciclopédicos da Wiki' },
  { ns: 'Category', label: 'Categorias Wiki', desc: 'Definições e índices de categorias' },
  { ns: 'File', label: 'Ficheiros e Imagens JSON', desc: 'Mídias e imagens gravadas em JSON (< 1 MB)' },
  { ns: 'Template', label: 'Predefinições', desc: 'Infoboxes, avisos e modelos reutilizáveis' },
  { ns: 'Wiki', label: 'Projeto Wiki', desc: 'Páginas institucionais e políticas' },
  { ns: 'Help', label: 'Ajuda', desc: 'Guias e documentação de uso' },
  { ns: 'Manual', label: 'Manuais', desc: 'Manuais técnicos da plataforma' },
  { ns: 'User', label: 'Usuários', desc: 'Páginas de perfil de editores' },
  { ns: 'Talk', label: 'Discussões', desc: 'Páginas de debate e notificações' },
];

export const WikiFileBrowser: React.FC<WikiFileBrowserProps> = ({
  onNavigate,
  onCreateNewPage,
  initialFolderKey = 'root',
  embedded = false,
}) => {
  const [pages, setPages] = useState<WikiPage[]>([]);
  const [files, setFiles] = useState<WikiFileDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentFolder, setCurrentFolder] = useState<string>(initialFolderKey);
  const { isAdmin, isBureaucrat } = useWiki();
  const isStaff = isAdmin || isBureaucrat;
  const [historyStack, setHistoryStack] = useState<string[]>([initialFolderKey]);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(
    new Set(['root', 'categorias', 'espacos', 'imagens_json'])
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'size'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedItem, setSelectedItem] = useState<BrowserItem | null>(null);

  const loadPages = async () => {
    setLoading(true);
    try {
      const list = await getAllPagesList();
      setPages(list);
    } catch {
      setPages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPages();
    const unsub = subscribeToUploadedFiles(list => setFiles(list), 120);
    return () => unsub();
  }, []);

  const fileMapById = useMemo(() => {
    const map = new Map<string, WikiFileDoc>();
    for (const f of files) {
      map.set(f.id, f);
    }
    return map;
  }, [files]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pages) {
      for (const c of p.categories || []) {
        const clean = c.trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) || 0) + 1);
      }
    }
    for (const f of files) {
      for (const c of f.categories || []) {
        const clean = c.trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) || 0) + 1);
      }
    }
    return counts;
  }, [pages, files]);

  const { categoryParentsMap, categoryChildrenMap, knownCategoryNames } = useMemo(() => {
    const parents = new Map<string, string[]>();
    const children = new Map<string, string[]>();
    const names = new Set<string>();
    for (const def of DEFAULT_CATEGORY_DEFINITIONS) {
      if (def.adminOnly && !isStaff) continue;
      names.add(def.name);
      const pList = (def.parentCategories || []).filter(p => isStaff || !isAdminOnlyCategory(p));
      parents.set(def.name, pList);
      for (const p of pList) {
        const list = children.get(p) || [];
        if (!list.includes(def.name)) list.push(def.name);
        children.set(p, list);
      }
    }
    return { categoryParentsMap: parents, categoryChildrenMap: children, knownCategoryNames: names };
  }, [isStaff]);

  const sortedCategories = useMemo(() => {
    const all = new Set<string>([
      ...JSON_IMAGE_CATEGORY_PRESETS,
      ...Array.from(knownCategoryNames),
      ...Array.from(categoryCounts.keys()).filter(c => isStaff || !isAdminOnlyCategory(c)),
    ]);
    return Array.from(all).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [categoryCounts, knownCategoryNames, isStaff]);

  const jsonImagePresetSet = useMemo<Set<string>>(
    () => new Set<string>(JSON_IMAGE_CATEGORY_PRESETS),
    []
  );

  const navigateToFolder = (key: string) => {
    setCurrentFolder(key);
    setSelectedItem(null);
    setHistoryStack(prev => (prev[prev.length - 1] === key ? prev : [...prev.slice(-20), key]));
  };

  const goBack = () => {
    if (historyStack.length <= 1) return;
    const nextStack = historyStack.slice(0, -1);
    setHistoryStack(nextStack);
    setCurrentFolder(nextStack[nextStack.length - 1]);
    setSelectedItem(null);
  };

  const getParentFolder = (key: string): string => {
    if (key === 'root') return 'root';
    if (key.startsWith('cat:')) {
      const name = key.slice(4);
      if (jsonImagePresetSet.has(name) && name !== 'Imagens JSON do Editor') {
        return 'imagens_json';
      }
      const parents = categoryParentsMap.get(name) || [];
      const firstParent = parents.find(p => p && p !== name);
      if (firstParent) {
        return `cat:${firstParent}`;
      }
      return jsonImagePresetSet.has(name) ? 'imagens_json' : 'categorias';
    }
    if (key.startsWith('ns:')) return 'espacos';
    return 'root';
  };

  const toggleNode = (key: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const breadcrumb = useMemo<Array<{ key: string; label: string }>>(() => {
    if (currentFolder === 'root') return [{ key: 'root', label: 'WikiWazzimaGiygg' }];
    if (currentFolder === 'categorias') {
      return [
        { key: 'root', label: 'WikiWazzimaGiygg' },
        { key: 'categorias', label: 'Categorias Wiki' },
      ];
    }
    if (currentFolder === 'espacos') {
      return [
        { key: 'root', label: 'WikiWazzimaGiygg' },
        { key: 'espacos', label: 'Espaços Nominais' },
      ];
    }
    if (currentFolder === 'imagens_json') {
      return [
        { key: 'root', label: 'WikiWazzimaGiygg' },
        { key: 'imagens_json', label: 'Imagens em JSON' },
      ];
    }
    if (currentFolder.startsWith('ns:')) {
      const ns = currentFolder.slice(3) as PageNamespace;
      const meta = NAMESPACE_FOLDERS.find(n => n.ns === ns);
      return [
        { key: 'root', label: 'WikiWazzimaGiygg' },
        { key: 'espacos', label: 'Espaços Nominais' },
        { key: currentFolder, label: meta?.label || ns },
      ];
    }
    if (currentFolder.startsWith('cat:')) {
      const name = currentFolder.slice(4);
      const isJsonCat = jsonImagePresetSet.has(name);
      const trail: Array<{ key: string; label: string }> = [];
      const visited = new Set<string>();
      let cursor: string | undefined = name;
      while (cursor && !visited.has(cursor) && trail.length < 6) {
        visited.add(cursor);
        trail.unshift({ key: `cat:${cursor}`, label: cursor });
        const parents: string[] = categoryParentsMap.get(cursor) || [];
        cursor = parents.find((p: string) => p && !visited.has(p));
      }
      return [
        { key: 'root', label: 'WikiWazzimaGiygg' },
        {
          key: isJsonCat ? 'imagens_json' : 'categorias',
          label: isJsonCat ? 'Imagens em JSON' : 'Categorias Wiki',
        },
        ...trail,
      ];
    }
    return [{ key: 'root', label: 'WikiWazzimaGiygg' }];
  }, [currentFolder, jsonImagePresetSet, categoryParentsMap]);

  const itemsInFolder = useMemo<BrowserItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    let list: BrowserItem[] = [];

    if (q) {
      // Global search across all pages and files (respecting staff-only categories)
      const matchingPages = pages
        .filter(p => {
          if (!isStaff && p.namespace === 'Category' && isAdminOnlyCategory(p.title || p.slug)) {
            return false;
          }
          return (
            p.title.toLowerCase().includes(q) ||
            p.slug.toLowerCase().includes(q) ||
            (p.categories || []).some(c => c.toLowerCase().includes(q))
          );
        })
        .map(p => {
          const fDoc = fileMapById.get(p.slug);
          const bytes = fDoc ? fDoc.size : (p.content || '').length;
          return {
            id: `page:${p.slug}`,
            kind: fDoc ? ('file' as const) : ('page' as const),
            title: p.title,
            slug: p.slug,
            namespace: p.namespace,
            categories: Array.from(new Set([...(p.categories || []), ...(fDoc?.categories || [])])),
            updatedAt: p.updatedAt,
            sizeBytes: bytes,
            sizeLabel: bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`,
            author: p.author,
            isJsonImage: Boolean(fDoc?.isPaintProject || fDoc?.paintProjectJson),
            previewUrl: fDoc?.url,
            summary: p.summary,
          };
        });
      list = matchingPages;
    } else if (currentFolder === 'root') {
      list = [
        {
          id: 'folder:categorias',
          kind: 'folder',
          title: 'Categorias Wiki',
          slug: 'categorias',
          sizeBytes: 0,
          sizeLabel: `${sortedCategories.length} pastas`,
          summary: 'Navegação por todas as categorias de artigos, manutenção e páginas',
        },
        {
          id: 'folder:espacos',
          kind: 'folder',
          title: 'Espaços Nominais',
          slug: 'espacos',
          sizeBytes: 0,
          sizeLabel: `${NAMESPACE_FOLDERS.length} pastas`,
          summary: 'Artigos, Predefinições, Ajuda, Manuais, Usuários e Discussões',
        },
        {
          id: 'folder:imagens_json',
          kind: 'folder',
          title: 'Imagens em JSON (< 1 MB)',
          slug: 'imagens_json',
          sizeBytes: 0,
          sizeLabel: `${files.filter(f => f.isPaintProject || f.paintProjectJson).length} ficheiros`,
          summary: 'Categorias e imagens anexadas no formato wazzima-paint-json/v1',
          isJsonImage: true,
        },
        ...(isStaff
          ? [
              {
                id: `folder:cat:${ADMIN_RESTRICTED_CATEGORY_ROOT}`,
                kind: 'folder' as const,
                title: `${ADMIN_RESTRICTED_CATEGORY_ROOT} (Admin/Burocrata)`,
                slug: `cat:${ADMIN_RESTRICTED_CATEGORY_ROOT}`,
                sizeBytes: 0,
                sizeLabel: `${(categoryChildrenMap.get(ADMIN_RESTRICTED_CATEGORY_ROOT) || []).length} subpastas`,
                summary:
                  'Categorias exclusivas de Administradores e Burocratas (CheckUser, Desbloqueio, ArbCom, LGPD, UCoC e Gestão)',
              },
            ]
          : []),
      ];
    } else if (currentFolder === 'categorias') {
      list = sortedCategories
        .filter(c => {
          if (jsonImagePresetSet.has(c)) return false;
          const parents = categoryParentsMap.get(c) || [];
          return parents.length === 0;
        })
        .map(name => {
          const subCount = (categoryChildrenMap.get(name) || []).length;
          const itemCount = categoryCounts.get(name) || 0;
          return {
            id: `folder:cat:${name}`,
            kind: 'folder' as const,
            title: name,
            slug: `cat:${name}`,
            sizeBytes: 0,
            sizeLabel:
              subCount > 0
                ? `${subCount} subpasta${subCount === 1 ? '' : 's'} · ${itemCount} itens`
                : `${itemCount} itens`,
            summary: `Categoria raiz [[Categoria:${name}]]`,
          };
        });
    } else if (currentFolder === 'imagens_json') {
      const catFolders: BrowserItem[] = JSON_IMAGE_CATEGORY_PRESETS.map(name => ({
        id: `folder:cat:${name}`,
        kind: 'folder',
        title: name,
        slug: `cat:${name}`,
        sizeBytes: 0,
        sizeLabel: `${categoryCounts.get(name) || 0} imagens`,
        isJsonImage: true,
        summary: `Categoria de imagens JSON: ${name}`,
      }));
      const jsonFiles: BrowserItem[] = files
        .filter(f => f.isPaintProject || f.paintProjectJson)
        .map(f => ({
          id: `file:${f.id}`,
          kind: 'file',
          title: f.title,
          slug: f.id,
          namespace: 'File',
          categories: f.categories || ['Imagens JSON do Editor'],
          updatedAt: f.timestamp,
          sizeBytes: f.paintProjectJson ? f.paintProjectJson.length : f.size,
          sizeLabel: `${((f.paintProjectJson ? f.paintProjectJson.length : f.size) / 1024).toFixed(1)} KB JSON`,
          author: f.uploadedBy,
          isJsonImage: true,
          previewUrl: f.url,
          summary: f.description,
        }));
      list = [...catFolders, ...jsonFiles];
    } else if (currentFolder === 'espacos') {
      list = NAMESPACE_FOLDERS.map(n => ({
        id: `folder:ns:${n.ns}`,
        kind: 'folder',
        title: n.label,
        slug: `ns:${n.ns}`,
        sizeBytes: 0,
        sizeLabel: `${pages.filter(p => p.namespace === n.ns).length} páginas`,
        summary: n.desc,
      }));
    } else if (currentFolder.startsWith('ns:')) {
      const ns = currentFolder.slice(3) as PageNamespace;
      list = pages
        .filter(p => p.namespace === ns)
        .map(p => {
          const fDoc = fileMapById.get(p.slug);
          const bytes = fDoc ? fDoc.size : (p.content || '').length;
          return {
            id: `page:${p.slug}`,
            kind: fDoc ? 'file' : 'page',
            title: p.title,
            slug: p.slug,
            namespace: p.namespace,
            categories: Array.from(new Set([...(p.categories || []), ...(fDoc?.categories || [])])),
            updatedAt: p.updatedAt,
            sizeBytes: bytes,
            sizeLabel: bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`,
            author: p.author,
            isJsonImage: Boolean(fDoc?.isPaintProject || fDoc?.paintProjectJson),
            previewUrl: fDoc?.url,
            summary: p.summary,
          };
        });
    } else if (currentFolder.startsWith('cat:')) {
      const catName = currentFolder.slice(4);
      if (!isStaff && isAdminOnlyCategory(catName)) {
        return [];
      }
      const matchedPages = pages
        .filter(p => (p.categories || []).some(c => c.trim().toLowerCase() === catName.toLowerCase()))
        .map(p => {
          const fDoc = fileMapById.get(p.slug);
          const bytes = fDoc ? fDoc.size : (p.content || '').length;
          return {
            id: `page:${p.slug}`,
            kind: fDoc ? ('file' as const) : ('page' as const),
            title: p.title,
            slug: p.slug,
            namespace: p.namespace,
            categories: Array.from(new Set([...(p.categories || []), ...(fDoc?.categories || [])])),
            updatedAt: p.updatedAt,
            sizeBytes: bytes,
            sizeLabel: bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`,
            author: p.author,
            isJsonImage: Boolean(fDoc?.isPaintProject || fDoc?.paintProjectJson),
            previewUrl: fDoc?.url,
            summary: p.summary,
          };
        });
      const existingSlugs = new Set(matchedPages.map(i => i.slug));
      const extraFiles = files
        .filter(
          f =>
            !existingSlugs.has(f.id) &&
            (f.categories || []).some(c => c.trim().toLowerCase() === catName.toLowerCase())
        )
        .map(f => ({
          id: `file:${f.id}`,
          kind: 'file' as const,
          title: f.title,
          slug: f.id,
          namespace: 'File' as PageNamespace,
          categories: f.categories || [],
          updatedAt: f.timestamp,
          sizeBytes: f.paintProjectJson ? f.paintProjectJson.length : f.size,
          sizeLabel: `${((f.paintProjectJson ? f.paintProjectJson.length : f.size) / 1024).toFixed(1)} KB`,
          author: f.uploadedBy,
          isJsonImage: Boolean(f.isPaintProject || f.paintProjectJson),
          previewUrl: f.url,
          summary: f.description,
        }));
      const subFolders: BrowserItem[] = (categoryChildrenMap.get(catName) || [])
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map(subName => {
          const subSubCount = (categoryChildrenMap.get(subName) || []).length;
          const subItems = categoryCounts.get(subName) || 0;
          return {
            id: `folder:cat:${subName}`,
            kind: 'folder' as const,
            title: subName,
            slug: `cat:${subName}`,
            sizeBytes: 0,
            sizeLabel:
              subSubCount > 0
                ? `${subSubCount} subpasta${subSubCount === 1 ? '' : 's'} · ${subItems} itens`
                : `${subItems} itens`,
            isJsonImage: jsonImagePresetSet.has(subName),
            summary: `Subcategoria de ${catName}`,
          };
        });
      list = [...subFolders, ...matchedPages, ...extraFiles];
    }

    // Sort: folders first, then files/pages
    const sorted = [...list].sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1;
      if (a.kind !== 'folder' && b.kind === 'folder') return 1;
      let cmp = 0;
      if (sortBy === 'name') cmp = a.title.localeCompare(b.title, 'pt-BR');
      else if (sortBy === 'size') cmp = a.sizeBytes - b.sizeBytes;
      else cmp = (a.updatedAt || '').localeCompare(b.updatedAt || '');
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [
    currentFolder,
    searchQuery,
    pages,
    files,
    fileMapById,
    sortedCategories,
    categoryCounts,
    categoryParentsMap,
    categoryChildrenMap,
    jsonImagePresetSet,
    isStaff,
    sortBy,
    sortDir,
  ]);

  const handleItemOpen = (item: BrowserItem) => {
    if (item.kind === 'folder') {
      navigateToFolder(item.slug);
    } else {
      onNavigate(item.slug, { view: 'read' });
    }
  };

  const toggleSort = (col: 'name' | 'date' | 'size') => {
    if (sortBy === col) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const treeSections: FolderNode[] = [
    { key: 'root', label: 'WikiWazzimaGiygg', parentKey: null, icon: 'root' },
  ];

  return (
    <div className="space-y-3">
      {!embedded && (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-200 dark:border-gray-700 pb-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-serif font-normal text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-[#0645ad] dark:text-[#6ba4ff]" />
              Navegador de Arquivos Wiki
            </h1>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Explore todas as páginas, artigos, categorias Wiki e imagens JSON em uma estrutura de pastas igual à de um sistema operacional.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <UpdateIdBadge id={WIKI_FILE_BROWSER_UPDATE_ID} />
            <UpdateIdBadge id={JSON_IMAGE_CATEGORIES_UPDATE_ID} />
          </div>
        </div>
      )}

      {/* Window Shell */}
      <div className="border border-gray-300 dark:border-gray-700 rounded-md overflow-hidden bg-white dark:bg-gray-900 shadow-xs">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 px-2.5 py-2 bg-[#f1f3f6] dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goBack}
              disabled={historyStack.length <= 1}
              className="p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 cursor-pointer"
              title="Voltar"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigateToFolder(getParentFolder(currentFolder))}
              disabled={currentFolder === 'root'}
              className="p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 cursor-pointer"
              title="Pasta acima"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void loadPages()}
              className="p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
              title="Atualizar"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Breadcrumb Address Bar */}
          <div className="flex-1 min-w-[200px] flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950 text-xs overflow-x-auto">
            <Home className="w-3.5 h-3.5 text-gray-500 shrink-0" />
            {breadcrumb.map((b, idx) => (
              <React.Fragment key={b.key}>
                {idx > 0 && <ChevronRight className="w-3 h-3 text-gray-400 shrink-0" />}
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    navigateToFolder(b.key);
                  }}
                  className={`whitespace-nowrap hover:underline cursor-pointer ${
                    idx === breadcrumb.length - 1
                      ? 'font-semibold text-gray-900 dark:text-gray-100'
                      : 'text-[#0645ad] dark:text-[#6ba4ff]'
                  }`}
                >
                  {b.label}
                </button>
              </React.Fragment>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Pesquisar páginas/categorias..."
              className="w-full pl-7 pr-2 py-1 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-950 focus:outline-none focus:ring-1 focus:ring-[#3366cc]"
            />
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center border border-gray-300 dark:border-gray-600 rounded overflow-hidden bg-white dark:bg-gray-900">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#eaf3ff] dark:bg-blue-950 text-[#0645ad] dark:text-[#6ba4ff]'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
              title="Exibir em lista detalhada"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#eaf3ff] dark:bg-blue-950 text-[#0645ad] dark:text-[#6ba4ff]'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
              title="Exibir em grade de ícones"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          {onCreateNewPage && (
            <button
              type="button"
              onClick={() => onCreateNewPage('')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded bg-[#0645ad] hover:bg-[#053586] text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nova página
            </button>
          )}
        </div>

        {/* Main Split Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[460px]">
          {/* Left Tree Pane */}
          <aside className="md:col-span-3 border-b md:border-b-0 md:border-r border-gray-200 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900/70 p-2 overflow-y-auto max-h-[540px] text-xs">
            {treeSections.map(() => (
              <div key="root-tree" className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    navigateToFolder('root');
                  }}
                  className={`w-full flex items-center gap-1.5 px-2 py-1 rounded text-left cursor-pointer ${
                    currentFolder === 'root' && !searchQuery
                      ? 'bg-[#dbeafe] dark:bg-blue-900/50 text-[#0645ad] dark:text-blue-200 font-semibold'
                      : 'hover:bg-gray-200/70 dark:hover:bg-gray-800'
                  }`}
                >
                  <HardDrive className="w-3.5 h-3.5 text-gray-600 dark:text-gray-400 shrink-0" />
                  <span className="truncate">WikiWazzimaGiygg</span>
                </button>

                {/* Categorias Wiki */}
                <div className="pl-2 space-y-0.5">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => toggleNode('categorias')}
                      className="p-0.5 text-gray-500 hover:text-gray-800 cursor-pointer"
                    >
                      {expandedNodes.has('categorias') ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        navigateToFolder('categorias');
                      }}
                      className={`flex-1 flex items-center gap-1.5 px-1.5 py-1 rounded text-left cursor-pointer truncate ${
                        currentFolder === 'categorias'
                          ? 'bg-[#dbeafe] dark:bg-blue-900/50 text-[#0645ad] dark:text-blue-200 font-semibold'
                          : 'hover:bg-gray-200/70 dark:hover:bg-gray-800'
                      }`}
                    >
                      {expandedNodes.has('categorias') ? (
                        <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      ) : (
                        <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                      <span className="truncate">Categorias Wiki</span>
                    </button>
                  </div>
                  {expandedNodes.has('categorias') && (
                    <div className="pl-5 space-y-0.5 max-h-48 overflow-y-auto">
                      {sortedCategories
                        .filter(c => !jsonImagePresetSet.has(c))
                        .map(cat => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              navigateToFolder(`cat:${cat}`);
                            }}
                            className={`w-full flex items-center justify-between gap-1 px-1.5 py-0.5 rounded text-left cursor-pointer ${
                              currentFolder === `cat:${cat}`
                                ? 'bg-[#dbeafe] dark:bg-blue-900/50 text-[#0645ad] dark:text-blue-200 font-semibold'
                                : 'hover:bg-gray-200/70 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <span className="flex items-center gap-1 min-w-0 truncate">
                              {isAdminOnlyCategory(cat) ? (
                                <Lock className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                              ) : (
                                <Tag className="w-3 h-3 text-gray-400 shrink-0" />
                              )}
                              <span className="truncate">{cat}</span>
                            </span>
                            <span className="text-[10px] text-gray-400 shrink-0">
                              {categoryCounts.get(cat) || 0}
                            </span>
                          </button>
                        ))}
                    </div>
                  )}

                  {/* Imagens JSON */}
                  <div className="flex items-center gap-0.5 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleNode('imagens_json')}
                      className="p-0.5 text-gray-500 hover:text-gray-800 cursor-pointer"
                    >
                      {expandedNodes.has('imagens_json') ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        navigateToFolder('imagens_json');
                      }}
                      className={`flex-1 flex items-center gap-1.5 px-1.5 py-1 rounded text-left cursor-pointer truncate ${
                        currentFolder === 'imagens_json'
                          ? 'bg-[#dbeafe] dark:bg-blue-900/50 text-[#0645ad] dark:text-blue-200 font-semibold'
                          : 'hover:bg-gray-200/70 dark:hover:bg-gray-800'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">Imagens em JSON</span>
                    </button>
                  </div>
                  {expandedNodes.has('imagens_json') && (
                    <div className="pl-5 space-y-0.5">
                      {JSON_IMAGE_CATEGORY_PRESETS.map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            navigateToFolder(`cat:${cat}`);
                          }}
                          className={`w-full flex items-center justify-between gap-1 px-1.5 py-0.5 rounded text-left cursor-pointer ${
                            currentFolder === `cat:${cat}`
                              ? 'bg-[#dbeafe] dark:bg-blue-900/50 text-[#0645ad] dark:text-blue-200 font-semibold'
                              : 'hover:bg-gray-200/70 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          <span className="truncate">{cat}</span>
                          <span className="text-[10px] text-gray-400 shrink-0">
                            {categoryCounts.get(cat) || 0}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Espaços Nominais */}
                  <div className="flex items-center gap-0.5 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleNode('espacos')}
                      className="p-0.5 text-gray-500 hover:text-gray-800 cursor-pointer"
                    >
                      {expandedNodes.has('espacos') ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        navigateToFolder('espacos');
                      }}
                      className={`flex-1 flex items-center gap-1.5 px-1.5 py-1 rounded text-left cursor-pointer truncate ${
                        currentFolder === 'espacos'
                          ? 'bg-[#dbeafe] dark:bg-blue-900/50 text-[#0645ad] dark:text-blue-200 font-semibold'
                          : 'hover:bg-gray-200/70 dark:hover:bg-gray-800'
                      }`}
                    >
                      <Folder className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="truncate">Espaços Nominais</span>
                    </button>
                  </div>
                  {expandedNodes.has('espacos') && (
                    <div className="pl-5 space-y-0.5">
                      {NAMESPACE_FOLDERS.map(ns => (
                        <button
                          key={ns.ns}
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            navigateToFolder(`ns:${ns.ns}`);
                          }}
                          className={`w-full flex items-center justify-between gap-1 px-1.5 py-0.5 rounded text-left cursor-pointer ${
                            currentFolder === `ns:${ns.ns}`
                              ? 'bg-[#dbeafe] dark:bg-blue-900/50 text-[#0645ad] dark:text-blue-200 font-semibold'
                              : 'hover:bg-gray-200/70 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          <span className="truncate">{ns.label}</span>
                          <span className="text-[10px] text-gray-400 shrink-0">
                            {pages.filter(p => p.namespace === ns.ns).length}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </aside>

          {/* Center File Pane */}
          <main className={`${selectedItem ? 'md:col-span-6' : 'md:col-span-9'} p-2 overflow-y-auto max-h-[540px]`}>
            {itemsInFolder.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center text-xs text-gray-500 dark:text-gray-400">
                <Folder className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-2" />
                <div>Esta pasta está vazia ou nenhum item corresponde à busca.</div>
              </div>
            ) : viewMode === 'list' ? (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="text-left text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                    <th className="py-1.5 px-2 font-medium">
                      <button type="button" onClick={() => toggleSort('name')} className="hover:underline cursor-pointer">
                        Nome {sortBy === 'name' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                      </button>
                    </th>
                    <th className="py-1.5 px-2 font-medium hidden sm:table-cell">Tipo</th>
                    <th className="py-1.5 px-2 font-medium">
                      <button type="button" onClick={() => toggleSort('size')} className="hover:underline cursor-pointer">
                        Tamanho {sortBy === 'size' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                      </button>
                    </th>
                    <th className="py-1.5 px-2 font-medium hidden lg:table-cell">
                      <button type="button" onClick={() => toggleSort('date')} className="hover:underline cursor-pointer">
                        Modificado {sortBy === 'date' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {itemsInFolder.map(item => {
                    const isSel = selectedItem?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedItem(item)}
                        onDoubleClick={() => handleItemOpen(item)}
                        className={`border-b border-gray-100 dark:border-gray-800 cursor-pointer select-none ${
                          isSel
                            ? 'bg-[#dbeafe] dark:bg-blue-900/40'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        <td className="py-1.5 px-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {item.kind === 'folder' ? (
                              <Folder className={`w-4 h-4 shrink-0 ${item.isJsonImage ? 'text-emerald-600' : 'text-amber-500'}`} />
                            ) : item.kind === 'file' ? (
                              <ImageIcon className="w-4 h-4 shrink-0 text-emerald-600" />
                            ) : (
                              <FileText className="w-4 h-4 shrink-0 text-[#0645ad] dark:text-[#6ba4ff]" />
                            )}
                            <span className="truncate font-medium text-gray-900 dark:text-gray-100">
                              {item.title}
                            </span>
                            {item.isJsonImage && item.kind !== 'folder' && (
                              <span className="font-mono text-[9px] px-1 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 shrink-0">
                                JSON
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-gray-500 dark:text-gray-400 hidden sm:table-cell">
                          {item.kind === 'folder' ? 'Pasta' : item.kind === 'file' ? 'Imagem/Ficheiro' : item.namespace || 'Artigo'}
                        </td>
                        <td className="py-1.5 px-2 text-gray-600 dark:text-gray-300 whitespace-nowrap font-mono text-[11px]">
                          {item.sizeLabel}
                        </td>
                        <td className="py-1.5 px-2 text-gray-500 dark:text-gray-400 hidden lg:table-cell whitespace-nowrap">
                          {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('pt-BR') : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {itemsInFolder.map(item => {
                  const isSel = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      onDoubleClick={() => handleItemOpen(item)}
                      className={`p-2.5 rounded border text-center flex flex-col items-center gap-1.5 cursor-pointer select-none transition-colors ${
                        isSel
                          ? 'border-[#3366cc] bg-[#dbeafe] dark:bg-blue-900/40'
                          : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {item.previewUrl ? (
                        <img
                          src={item.previewUrl}
                          alt={item.title}
                          className="w-14 h-14 object-cover rounded border border-gray-200 dark:border-gray-700"
                        />
                      ) : item.kind === 'folder' ? (
                        <Folder className={`w-10 h-10 ${item.isJsonImage ? 'text-emerald-600' : 'text-amber-500'}`} />
                      ) : (
                        <FileText className="w-10 h-10 text-[#0645ad] dark:text-[#6ba4ff]" />
                      )}
                      <span className="text-[11px] font-medium text-gray-900 dark:text-gray-100 line-clamp-2 break-words">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-gray-500 dark:text-gray-400">{item.sizeLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </main>

          {/* Right Inspector Pane */}
          {selectedItem && (
            <aside className="md:col-span-3 border-t md:border-t-0 md:border-l border-gray-200 dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900/60 p-3 text-xs space-y-3">
              <div className="flex flex-col items-center text-center gap-2 border-b border-gray-200 dark:border-gray-700 pb-3">
                {selectedItem.previewUrl ? (
                  <img
                    src={selectedItem.previewUrl}
                    alt={selectedItem.title}
                    className="max-h-32 rounded border border-gray-300 dark:border-gray-600 bg-white"
                  />
                ) : selectedItem.kind === 'folder' ? (
                  <Folder className={`w-12 h-12 ${selectedItem.isJsonImage ? 'text-emerald-600' : 'text-amber-500'}`} />
                ) : (
                  <FileText className="w-12 h-12 text-[#0645ad] dark:text-[#6ba4ff]" />
                )}
                <div className="font-semibold text-gray-900 dark:text-gray-100 break-words">
                  {selectedItem.title}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {selectedItem.sizeLabel}
                </div>
              </div>

              {selectedItem.summary && (
                <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
                  {selectedItem.summary}
                </p>
              )}

              {selectedItem.categories && selectedItem.categories.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Categorias
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selectedItem.categories.slice(0, 8).map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => navigateToFolder(`cat:${c}`)}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-[#0645ad] dark:text-blue-200 hover:underline cursor-pointer"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5 pt-2 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => handleItemOpen(selectedItem)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0645ad] hover:bg-[#053586] text-white font-medium cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {selectedItem.kind === 'folder' ? 'Abrir pasta' : 'Abrir página'}
                </button>
                {selectedItem.kind !== 'folder' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigate(selectedItem.slug, { view: 'edit' })}
                      className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(selectedItem.slug, { view: 'history' })}
                      className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                    >
                      <History className="w-3 h-3" />
                      Histórico
                    </button>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>

        {/* Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#f1f3f6] dark:bg-gray-800 border-t border-gray-300 dark:border-gray-700 text-[11px] text-gray-600 dark:text-gray-400">
          <span>
            {itemsInFolder.length} item(ns) neste local · {pages.length} páginas e {files.length} ficheiros no total
          </span>
          <span className="font-mono text-[10px]">Dê duplo clique para abrir</span>
        </div>
      </div>
    </div>
  );
};
