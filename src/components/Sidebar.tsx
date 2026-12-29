import React from 'react';
import {
  Home,
  Clock,
  Shuffle,
  HelpCircle,
  FileText,
  GitBranch,
  Layers,
  Settings,
  List,
  Info,
  ShieldCheck,
  Blocks,
  Share2,
  Upload,
  Braces,
  Smartphone,
  Compass,
  Tag,
  Scale,
  Flag,
  UserSearch,
  FileCheck2,
  MessageSquare,
  FilePlus2,
  Database,
  DownloadCloud,
  FileSpreadsheet,
  Globe,
  Palette,
  HardDrive,
  Bell,
} from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import { getRandomPageSlug } from '../utils/randomPage';
import { WIKI_SITE_VERSION } from '../core/version';

interface SidebarProps {
  onOpenSettings: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onOpenSettings }) => {
  const {
    currentUser,
    currentSlug,
    navigateToPage,
    sidebarOpen,
    setSidebarOpen,
    settings,
    isBureaucrat,
    isAdmin,
    isExtensionActive,
    openCreateArticleModal,
  } = useWiki();

  const handleRandomPage = async () => {
    const slug = await getRandomPageSlug();
    navigateToPage(slug);
  };

  React.useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && typeof window !== 'undefined' && window.innerWidth < 768) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen, setSidebarOpen]);

  const navLinks = [
    { label: 'Página principal', slug: 'Página_principal', icon: Home },
    ...(!currentUser.isAnonymous
      ? [{ label: 'Novo artigo', action: openCreateArticleModal, icon: FilePlus2 }]
      : []),
    ...(isExtensionActive('lgpd-privacy-suite')
      ? [{ label: 'Dossiê: Wikipédia vs. LGPD', slug: 'Investigação_LGPD_e_Marco_Civil_sobre_a_Wikipédia', icon: ShieldCheck }]
      : []),
    ...(isExtensionActive('recent-changes')
      ? [{ label: 'Mudanças recentes', slug: 'Especial:Mudanças_recentes', icon: Clock }]
      : []),
    ...(isExtensionActive('random-page')
      ? [{ label: 'Página aleatória', action: handleRandomPage, icon: Shuffle }]
      : []),
    { label: 'Ajuda de wikitexto', slug: 'Ajuda:Wikitexto', icon: HelpCircle },
    { label: 'Ajuda do Ecossistema', slug: 'Ajuda_do_Ecossistema', icon: Globe },
    ...(isExtensionActive('templates-transclusion')
      ? [
          { label: 'Predefinições', slug: 'Ajuda:Predefinições', icon: Braces },
          { label: 'Exemplo de Predefinições', slug: 'Exemplo_de_Uso_de_Predefinições', icon: FileText },
        ]
      : []),
    ...(isExtensionActive('scribunto')
      ? [{ label: 'Tutorial: Infobox', slug: 'Ajuda:Infobox', icon: FileText }]
      : []),
    ...(isExtensionActive('all-pages-index')
      ? [{ label: 'Todas as páginas', slug: 'Especial:Todas_as_páginas', icon: List }]
      : []),
    ...(isExtensionActive('dynamic-page-list')
      ? [{ label: 'Categorias', slug: 'Especial:Categorias', icon: Tag }]
      : []),
    { label: 'Navegador de arquivos', slug: 'Especial:Navegador_de_Arquivos', icon: HardDrive },
    ...(!currentUser.isAnonymous
      ? [{ label: 'Minhas notificações', slug: 'Especial:Notificações', icon: Bell }]
      : []),
    ...(isAdmin || isBureaucrat
      ? [{ label: 'Notificações Admin', slug: 'Especial:Notificações_da_Administração', icon: Bell }]
      : []),
    ...(isExtensionActive('arbcom-ucoc-governance')
      ? [
          { label: 'Governança & transparência', slug: 'Especial:Governança', icon: ShieldCheck },
          { label: 'Conselho de arbitragem', slug: 'Especial:Conselho_de_Arbitragem', icon: Scale },
          { label: 'Denúncias', slug: 'Especial:Denúncias', icon: Flag },
        ]
      : []),
    { label: 'Páginas especiais', slug: 'Especial:Páginas_especiais', icon: Compass },
  ];

  const archLinks = [
    { label: 'Página Principal', slug: 'Página_principal', icon: FileText },
    { label: 'Arquitetura do Sistema', slug: 'Arquitetura_WikiWazzimaGiygg', icon: Layers },
    { label: 'Manual: LocalSettings.ts', slug: 'Manual:LocalSettings.ts', icon: Settings },
  ];

  const repoLinks = isExtensionActive('github-sync')
    ? [{ label: 'Updates do GitHub', slug: 'Especial:GitHubSync', icon: GitBranch }]
    : [];

  const toolLinks = [
    ...(isExtensionActive('upload-wizard')
      ? [{ label: 'Carregar arquivo', slug: 'Especial:Carregar_arquivo', icon: Upload }]
      : []),
    ...(isExtensionActive('wazzima-image-editor')
      ? [{ label: 'Editor de imagens (JSON)', slug: 'Especial:Editor_de_Imagens', icon: Palette }]
      : []),
    { label: 'Versão do Software', slug: 'Especial:Versão', icon: Info },
    { label: 'Extensões do Wiki', slug: 'Especial:Extensões', icon: Blocks },
    ...(isExtensionActive('pwa-app')
      ? [{ label: 'Aplicativo (PC / Celular)', slug: 'Especial:Aplicativo', icon: Smartphone }]
      : []),
    ...(isExtensionActive('lgpd-privacy-suite')
      ? [{ label: 'Privacidade e LGPD', slug: 'Especial:Privacidade', icon: ShieldCheck }]
      : []),
    ...(isBureaucrat ? [{ label: 'Configurações ($wg)', action: onOpenSettings, icon: Settings }] : []),
    ...(isExtensionActive('printable-version')
      ? [
          {
            label: 'Versão para impressão',
            action: () => {
              setSidebarOpen(false);
              window.print();
            },
            icon: Share2,
          },
        ]
      : []),
  ];

  return (
    <aside
      id="wiki-sidebar"
      aria-label="Menu lateral de navegação"
      className={`fixed md:sticky top-13 left-0 z-30 h-[calc(100vh-3.25rem)] shrink-0 bg-[#f6f6f6] dark:bg-[#131722] border-r border-[#a2a9b1] dark:border-gray-800 transition-transform duration-150 overflow-y-auto print:hidden ${
        sidebarOpen
          ? 'translate-x-0 w-64 md:w-60'
          : '-translate-x-full w-64 md:hidden'
      }`}
    >
      <div className="p-4 space-y-5 text-xs">
        {/* Brand Logo */}
        <div className="text-center pb-3 border-b border-gray-200 dark:border-gray-800">
          <button
            type="button"
            onClick={() => navigateToPage('Página_principal')}
            aria-label={`Ir para a página principal de ${settings.sitename}`}
            className="inline-flex flex-col items-center cursor-pointer"
          >
            <div className="w-16 h-16 rounded bg-white dark:bg-black p-1 shadow-xs mb-2 border border-gray-300 dark:border-gray-700 flex items-center justify-center">
              <img
                src="/assets/aistudio/image_19fe7a14.png"
                alt={`Logotipo ${settings.sitename}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-serif font-bold text-base text-gray-900 dark:text-gray-100 tracking-tight break-all">
              {settings.sitename}
            </span>
            <span className="text-[11px] text-gray-600 dark:text-gray-300">Motor de Conhecimento Livre</span>
          </button>
        </div>

        {/* Section 1: Navegação */}
        <div>
          <h3 className="font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-[10px] mb-2 px-2">
            Navegação
          </h3>
          <ul className="space-y-0.5">
            {navLinks.map((item, idx) => {
              const Icon = item.icon;
              const isActive =
                item.slug &&
                (currentSlug === item.slug ||
                  (item.slug === 'Especial:Conselho_de_Arbitragem' &&
                    ['Especial:ArbCom', 'Especial:Conselho_de_Arbitragem', 'Special:ArbCom'].includes(currentSlug)) ||
                  (item.slug === 'Especial:Governança' &&
                    [
                      'Especial:Governança',
                      'Especial:Governanca',
                      'Especial:Transparência',
                      'Especial:Transparencia',
                      'Especial:Decisões',
                      'Especial:Decisoes',
                      'Especial:Sanções',
                      'Especial:Sancoes',
                      'Especial:Recursos',
                      'Especial:Pedidos_de_proteção',
                      'Especial:Pedidos_de_protecao',
                      'Especial:Conflito_de_interesse',
                      'Especial:Participação_Administrativa',
                      'Especial:Participacao_Administrativa',
                    ].includes(currentSlug)) ||
                  (item.slug === 'Especial:Denúncias' &&
                    [
                      'Especial:Denúncias',
                      'Especial:Denuncias',
                      'Especial:UCOC',
                      'Especial:UCoC',
                      'Especial:Código_de_Conduta',
                      'Especial:Codigo_de_Conduta',
                      'Special:UCoC',
                      'Special:Reports',
                    ].includes(currentSlug)));
              return (
                <li key={idx}>
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      if (item.action) item.action();
                      else if (item.slug) navigateToPage(item.slug);
                      if (typeof window !== 'undefined' && window.innerWidth < 768) {
                        setSidebarOpen(false);
                      }
                    }}
                    className={`w-full flex items-center gap-2 px-2.5 py-2 md:py-1.5 rounded transition-colors text-left cursor-pointer ${
                      isActive
                        ? 'bg-[#3366cc]/12 text-[#0645ad] dark:text-[#6ba4ff] font-semibold'
                        : 'text-gray-800 dark:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-gray-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 text-gray-600 dark:text-gray-300 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Section 2: Arquitetura & Sistema */}
        <div>
          <h3 className="font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-[10px] mb-2 px-2">
            Estrutura do Wiki
          </h3>
          <ul className="space-y-0.5">
            {archLinks.map((item, idx) => {
              const Icon = item.icon;
              const isActive = currentSlug === item.slug;
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => navigateToPage(item.slug)}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                      isActive
                        ? 'bg-[#3366cc]/12 text-[#0645ad] dark:text-[#6ba4ff] font-semibold'
                        : 'text-gray-800 dark:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-gray-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Section 3: Sincronização */}
        {repoLinks.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-[10px] mb-2 px-2">
              Sincronização
            </h3>
            <ul className="space-y-0.5">
              {repoLinks.map((item, idx) => {
                const Icon = item.icon;
                const isActive = currentSlug === item.slug;
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => navigateToPage(item.slug)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                        isActive
                          ? 'bg-[#3366cc]/10 text-[#0645ad] dark:text-[#6ba4ff] font-semibold border-l-3 border-[#3366cc]'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Section 4: Administração */}
        <div>
          <div className="flex items-center justify-between mb-2 px-2">
            <h3 className="font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-[10px]">
              Administração
            </h3>
            {isBureaucrat ? (
              <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
                Burocrata
              </span>
            ) : isAdmin ? (
              <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                Sysop
              </span>
            ) : null}
          </div>
          <ul className="space-y-0.5">
            <li>
              <button
                type="button"
                onClick={() => navigateToPage('Especial:Administração')}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                  [
                    'Especial:Administração',
                    'Especial:Administracao',
                    'Especial:Permissões_de_usuário',
                    'Especial:Permissoes_de_usuario',
                    'Special:UserRights',
                    'Special:Bureaucrat',
                    'Especial:Desbloqueio',
                    'Especial:Discussão_de_desbloqueio',
                    'Especial:Discussao_de_desbloqueio',
                    'Especial:Discussão_de_bloqueio',
                    'Especial:Discussao_de_bloqueio',
                    'Special:Unblock',
                    'Especial:Páginas_protegidas',
                    'Especial:Paginas_protegidas',
                    'Special:ProtectedPages',
                    'Especial:SEO',
                    'Special:SEO',
                    'Especial:Banco_de_Dados',
                    'Especial:Firebase',
                    'Special:Database',
                  ].includes(currentSlug)
                    ? 'bg-[#3366cc]/10 text-[#0645ad] dark:text-[#6ba4ff] font-semibold border-l-3 border-[#3366cc]'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span>Painel de Administração</span>
                </div>
              </button>
            </li>
            {(isBureaucrat || isAdmin) && (
              <>
                {isExtensionActive('checkuser') && (
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('Especial:Verificação_de_contas')}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                        [
                          'Especial:CheckUser',
                          'Especial:Verificação_de_contas',
                          'Especial:Verificacao_de_contas',
                          'Especial:Fantoches',
                          'Special:CheckUser',
                        ].includes(currentSlug)
                          ? 'bg-[#3366cc]/10 text-[#0645ad] dark:text-[#6ba4ff] font-semibold border-l-3 border-[#3366cc]'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800'
                      }`}
                    >
                      <UserSearch className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                      <span>Verificação de contas</span>
                    </button>
                  </li>
                )}
                {isExtensionActive('lgpd-privacy-suite') && (
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('Especial:Pedidos_LGPD')}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                        ['Especial:Pedidos_LGPD', 'Especial:LGPD_Admin', 'Special:PrivacyRequests'].includes(
                          currentSlug
                        )
                          ? 'bg-[#3366cc]/10 text-[#0645ad] dark:text-[#6ba4ff] font-semibold border-l-3 border-[#3366cc]'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800'
                      }`}
                    >
                      <FileCheck2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Pedidos de LGPD</span>
                    </button>
                  </li>
                )}
                <li>
                  <button
                    type="button"
                    onClick={() => navigateToPage('Especial:Discussão_Administrativa')}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                      [
                        'Especial:Discussão_Administrativa',
                        'Especial:Discussao_Administrativa',
                        'Especial:Esplanada_Admin',
                        'Special:AdminNoticeboard',
                      ].includes(currentSlug)
                        ? 'bg-[#3366cc]/12 text-[#0645ad] dark:text-[#6ba4ff] font-semibold'
                        : 'text-gray-800 dark:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-gray-800'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>Discussão de admins</span>
                  </button>
                </li>
                {isExtensionActive('article-importer') && (
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('Especial:Importar_artigos')}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                        [
                          'Especial:Importar_artigos',
                          'Especial:Importar',
                          'Special:Import',
                          'Special:ImportArticles',
                        ].includes(currentSlug)
                          ? 'bg-[#3366cc]/10 text-[#0645ad] dark:text-[#6ba4ff] font-semibold border-l-3 border-[#3366cc]'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800'
                      }`}
                    >
                      <DownloadCloud className="w-3.5 h-3.5 text-[#3366cc] dark:text-[#6ba4ff] shrink-0" />
                      <span>Importar artigos</span>
                    </button>
                  </li>
                )}
                {isExtensionActive('general-data-importer') && (
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('Especial:Importar_dados')}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                        [
                          'Especial:Importar_dados',
                          'Especial:Importar_dados_gerais',
                          'Special:ImportData',
                          'Special:GeneralImport',
                        ].includes(currentSlug)
                          ? 'bg-[#3366cc]/10 text-[#0645ad] dark:text-[#6ba4ff] font-semibold border-l-3 border-[#3366cc]'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800'
                      }`}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#3366cc] dark:text-[#6ba4ff] shrink-0" />
                      <span>Importar dados gerais</span>
                    </button>
                  </li>
                )}
                {isBureaucrat && (
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('Especial:Banco_de_Dados')}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                        ['Especial:Banco_de_Dados', 'Especial:Firebase', 'Special:Database'].includes(
                          currentSlug
                        )
                          ? 'bg-[#3366cc]/10 text-[#0645ad] dark:text-[#6ba4ff] font-semibold border-l-3 border-[#3366cc]'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-gray-800'
                      }`}
                    >
                      <Database className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Banco de Dados &amp; Backup</span>
                    </button>
                  </li>
                )}
              </>
            )}
          </ul>
        </div>

        {/* Section 5: Ferramentas */}
        <div>
          <h3 className="font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-[10px] mb-2 px-2">
            Ferramentas
          </h3>
          <ul className="space-y-0.5">
            {toolLinks.map((item, idx) => {
              const Icon = item.icon;
              const isActive = item.slug && currentSlug === item.slug;
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.action) item.action();
                      else if (item.slug) navigateToPage(item.slug);
                    }}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded transition-colors text-left cursor-pointer ${
                      isActive
                        ? 'bg-[#3366cc]/12 text-[#0645ad] dark:text-[#6ba4ff] font-semibold'
                        : 'text-gray-800 dark:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-gray-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* System info */}
        <div className="pt-4 border-t border-gray-200 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-300 space-y-1 px-1">
          <div className="flex items-center justify-between gap-1">
            <span>WikiWazzimaGiygg TS</span>
            <button
              type="button"
              onClick={() => navigateToPage('Especial:Versão')}
              title="Ver informações da versão do sistema"
              className="font-mono font-semibold text-[#0645ad] dark:text-[#6ba4ff] hover:underline cursor-pointer"
            >
              {WIKI_SITE_VERSION}
            </button>
          </div>
          <div>GNU GPL v2.0+</div>
        </div>
      </div>
    </aside>
  );
};
