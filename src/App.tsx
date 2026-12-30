/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { WikiProvider, useWiki } from './context/WikiContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { ArticleView } from './components/ArticleView';
import { ConsentBanner } from './components/ConsentBanner';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Footer } from './components/Footer';
import { ChunkErrorBoundary } from './components/ChunkErrorBoundary';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { subscribeToPage } from './services/wikiService';
import { recordVisitedPage } from './utils/browsingHistory';
import {
  getUiPreferences,
  applyReadingPreferencesToDocument,
} from './utils/uiPreferences';
import { getRandomPageSlug } from './utils/randomPage';
import { WikiPage } from './types/wiki';
import {
  Blocks,
  Lock,
  BellRing,
  X,
  MessageSquare,
  AlertTriangle,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { updateDocumentSEO } from './utils/seo';
import firebaseConfig from '../firebase-applet-config.json';

// Lazy-loaded UX portals & modals
const HomePortalPanel = lazy(() => import('./components/HomePortalPanel').then(m => ({ default: m.HomePortalPanel })));
const BrowsingHistoryModal = lazy(() => import('./components/BrowsingHistoryModal').then(m => ({ default: m.BrowsingHistoryModal })));
const KeyboardShortcutsModal = lazy(() => import('./components/KeyboardShortcutsModal').then(m => ({ default: m.KeyboardShortcutsModal })));

// Lazy-loaded heavy views & admin consoles (cuts initial bundle dramatically on Spark/Vercel)
const EditView = lazy(() => import('./components/EditView').then(m => ({ default: m.EditView })));
const HistoryView = lazy(() => import('./components/HistoryView').then(m => ({ default: m.HistoryView })));
const TalkView = lazy(() => import('./components/TalkView').then(m => ({ default: m.TalkView })));
const SpecialRecentChanges = lazy(() => import('./components/SpecialRecentChanges').then(m => ({ default: m.SpecialRecentChanges })));
const SpecialAllPages = lazy(() => import('./components/SpecialAllPages').then(m => ({ default: m.SpecialAllPages })));
const SpecialVersion = lazy(() => import('./components/SpecialVersion').then(m => ({ default: m.SpecialVersion })));
const SpecialGitHubSync = lazy(() => import('./components/SpecialGitHubSync').then(m => ({ default: m.SpecialGitHubSync })));
const SpecialBureaucratAdmin = lazy(() => import('./components/SpecialBureaucratAdmin').then(m => ({ default: m.SpecialBureaucratAdmin })));
const SpecialExtensions = lazy(() => import('./components/SpecialExtensions').then(m => ({ default: m.SpecialExtensions })));
const SpecialUpload = lazy(() => import('./components/SpecialUpload').then(m => ({ default: m.SpecialUpload })));
const SpecialImageEditor = lazy(() => import('./components/SpecialImageEditor').then(m => ({ default: m.SpecialImageEditor })));
const SpecialPrivacy = lazy(() => import('./components/SpecialPrivacy').then(m => ({ default: m.SpecialPrivacy })));
const SpecialApp = lazy(() => import('./components/SpecialApp').then(m => ({ default: m.SpecialApp })));
const SpecialPagesHub = lazy(() => import('./components/SpecialPagesHub').then(m => ({ default: m.SpecialPagesHub })));
const SpecialArbCom = lazy(() => import('./components/SpecialArbCom').then(m => ({ default: m.SpecialArbCom })));
const SpecialReports = lazy(() => import('./components/SpecialReports').then(m => ({ default: m.SpecialReports })));
const SpecialGovernance = lazy(() => import('./components/SpecialGovernance').then(m => ({ default: m.SpecialGovernance })));
const SpecialImportArticles = lazy(() => import('./components/SpecialImportArticles').then(m => ({ default: m.SpecialImportArticles })));
const SpecialImportGeneralData = lazy(() => import('./components/SpecialImportGeneralData').then(m => ({ default: m.SpecialImportGeneralData })));
const CategoryExplorer = lazy(() => import('./components/CategoryExplorer').then(m => ({ default: m.CategoryExplorer })));
const WikiFileBrowser = lazy(() => import('./components/WikiFileBrowser').then(m => ({ default: m.WikiFileBrowser })));
const SpecialUserNotifications = lazy(() => import('./components/SpecialUserNotifications').then(m => ({ default: m.SpecialUserNotifications })));
const TemplateDirectory = lazy(() => import('./components/TemplateDirectory').then(m => ({ default: m.TemplateDirectory })));
const SpecialBackgroundLog = lazy(() => import('./components/SpecialBackgroundLog').then(m => ({ default: m.SpecialBackgroundLog })));
const BackgroundLogModal = lazy(() => import('./components/SpecialBackgroundLog').then(m => ({ default: m.BackgroundLogModal })));

// Lazy-loaded modals
const LocalSettingsModal = lazy(() => import('./components/LocalSettingsModal').then(m => ({ default: m.LocalSettingsModal })));
const CreateArticleModal = lazy(() => import('./components/CreateArticleModal').then(m => ({ default: m.CreateArticleModal })));
const TwoFactorAuthModal = lazy(() => import('./components/TwoFactorAuthModal').then(m => ({ default: m.TwoFactorAuthModal })));
const TwoFactorSettingsModal = lazy(() => import('./components/TwoFactorSettingsModal').then(m => ({ default: m.TwoFactorSettingsModal })));

function WikiMain() {
  const {
    currentSlug,
    activeTab,
    setActiveTab,
    skin,
    setSkin,
    sidebarOpen,
    setSidebarOpen,
    settings,
    isExtensionActive,
    navigateToPage,
    navigateToDiff,
    latestToastAlert,
    dismissToastAlert,
    welcomeBanner,
    dismissWelcomeBanner,
    isCreateArticleModalOpen,
    closeCreateArticleModal,
    authError,
    clearAuthError,
    currentUser,
    loginWithGoogle,
  } = useWiki();

  const [currentPage, setCurrentPage] = useState<WikiPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [bgLogOpen, setBgLogOpen] = useState(false);
  const [a11yAnnouncement, setA11yAnnouncement] = useState<string>('');
  const [editSection, setEditSection] = useState<number | undefined>(undefined);
  const [copiedAuthDomain, setCopiedAuthDomain] = useState(false);

  const announce = React.useCallback((message: string) => {
    setA11yAnnouncement('');
    requestAnimationFrame(() => {
      setA11yAnnouncement(message);
    });
  }, []);

  // Apply saved reading accessibility preferences immediately on mount
  useEffect(() => {
    applyReadingPreferencesToDocument(getUiPreferences());
  }, []);

  // Auto-dismiss transient accessible announcement after 4s
  useEffect(() => {
    if (!a11yAnnouncement) return;
    const t = setTimeout(() => setA11yAnnouncement(''), 4000);
    return () => clearTimeout(t);
  }, [a11yAnnouncement]);

  // Global keyboard shortcuts (non-conflicting with text inputs)
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape') {
        if (historyOpen) setHistoryOpen(false);
        if (shortcutsOpen) setShortcutsOpen(false);
        if (bgLogOpen) setBgLogOpen(false);
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === 'h') {
          e.preventDefault();
          setHistoryOpen(prev => !prev);
          return;
        }
        if (k === 'd') {
          e.preventDefault();
          const next = skin === 'dark-mode' ? 'vector-modern' : 'dark-mode';
          setSkin(next);
          announce(next === 'dark-mode' ? 'Modo escuro ativado.' : 'Modo claro ativado.');
          return;
        }
        if (k === 'm') {
          e.preventDefault();
          setSidebarOpen(prev => !prev);
          return;
        }
        if (k === 'p') {
          e.preventDefault();
          navigateToPage('Página_principal');
          return;
        }
        if (k === 'e' && !currentSlug.startsWith('Especial:') && !currentSlug.startsWith('Special:')) {
          e.preventDefault();
          setActiveTab('edit');
          return;
        }
      }

      if (!isEditable && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [skin, setSkin, setSidebarOpen, navigateToPage, setActiveTab, currentSlug, historyOpen, shortcutsOpen, bgLogOpen, announce]);

  // REAL-TIME: Subscribe to current page changes via onSnapshot
  useEffect(() => {
    setLoading(true);

    const isSpecial = currentSlug.startsWith('Especial:') || currentSlug.startsWith('Special:');
    if (isSpecial) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToPage(currentSlug, page => {
      setCurrentPage(page);
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [currentSlug]);

  // Record visited pages locally in browsing history (zero extra Firestore writes)
  useEffect(() => {
    if (!currentSlug) return;
    const isSpecial = currentSlug.startsWith('Especial:') || currentSlug.startsWith('Special:');
    recordVisitedPage({
      slug: currentSlug,
      title: isSpecial ? currentSlug.replace(/_/g, ' ') : currentPage?.title || currentSlug.replace(/_/g, ' '),
      namespace: isSpecial ? 'Special' : currentPage?.namespace,
    });
  }, [currentSlug, currentPage?.title, currentPage?.namespace]);

  // Dynamically update canonical URL, meta tags, and Schema.org JSON-LD for core.wazzimagiygg.com
  useEffect(() => {
    if (!isExtensionActive('seo-manager')) return;
    const isSpecial = currentSlug.startsWith('Especial:') || currentSlug.startsWith('Special:');
    updateDocumentSEO(currentSlug, isSpecial ? null : currentPage);
  }, [currentSlug, currentPage, isExtensionActive]);

  const isSpecialPage = currentSlug.startsWith('Especial:') || currentSlug.startsWith('Special:');

  const renderDisabledExtensionNotice = (featureLabel: string, extensionId: string) => (
    <div className="my-6 p-5 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded text-sm text-amber-950 dark:text-amber-200 space-y-3">
      <div className="flex items-start gap-3">
        <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
        <div className="space-y-1.5">
          <h2 className="font-serif font-bold text-base text-gray-900 dark:text-gray-100">
            Recurso desativado pela gestão de extensões
          </h2>
          <p className="text-xs leading-relaxed">
            O recurso <strong>{featureLabel}</strong> está vinculado à extensão{' '}
            <code className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-gray-900 border border-amber-200 dark:border-amber-800 font-mono text-[11px]">
              {extensionId}
            </code>
            , que foi desativada por um Burocrata em{' '}
            <button
              type="button"
              onClick={() => navigateToPage('Especial:Extensões')}
              className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-semibold cursor-pointer"
            >
              Especial:Extensões
            </button>
            .
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => navigateToPage('Especial:Extensões')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3366cc] hover:bg-[#254b99] text-white rounded text-xs font-medium cursor-pointer"
        >
          <Blocks className="w-3.5 h-3.5" />
          <span>Gerenciar em Especial:Extensões</span>
        </button>
        <button
          type="button"
          onClick={() => navigateToPage('Página_principal')}
          className="px-3 py-1.5 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
        >
          Voltar à Página Principal
        </button>
      </div>
    </div>
  );

  const renderContent = () => {
    if (loading && !isSpecialPage) {
      return (
        <LoadingSkeleton label={`Carregando ${currentSlug.replace(/_/g, ' ')}...`} />
      );
    }

    // Special pages routing
    if (currentSlug === 'Especial:Mudanças_recentes' || currentSlug === 'Special:RecentChanges') {
      return isExtensionActive('recent-changes')
        ? <SpecialRecentChanges />
        : renderDisabledExtensionNotice('Mudanças Recentes', 'recent-changes');
    }
    if (
      currentSlug === 'Especial:Páginas_especiais' ||
      currentSlug === 'Especial:Paginas_especiais' ||
      currentSlug === 'Special:SpecialPages'
    ) {
      return <SpecialPagesHub />;
    }
    if (
      currentSlug === 'Especial:Categorias' ||
      currentSlug === 'Special:Categories'
    ) {
      return isExtensionActive('dynamic-page-list')
        ? <CategoryExplorer />
        : renderDisabledExtensionNotice('Explorador de Categorias (DPL)', 'dynamic-page-list');
    }
    if (currentSlug === 'Especial:Todas_as_páginas' || currentSlug === 'Special:AllPages') {
      return isExtensionActive('all-pages-index')
        ? <SpecialAllPages />
        : renderDisabledExtensionNotice('Índice de Todas as Páginas', 'all-pages-index');
    }
    if (
      currentSlug === 'Especial:Navegador_de_Arquivos' ||
      currentSlug === 'Especial:Navegador_de_arquivos' ||
      currentSlug === 'Especial:Explorador_Wiki' ||
      currentSlug === 'Especial:Arquivos_Wiki' ||
      currentSlug === 'Special:FileExplorer'
    ) {
      return (
        <WikiFileBrowser
          onNavigate={(slug, opts) =>
            navigateToPage(slug, opts?.view === 'read' ? 'view' : opts?.view)
          }
          onCreateNewPage={title => {
            if (title) navigateToPage(title, 'edit');
          }}
        />
      );
    }
    if (
      currentSlug === 'Especial:Notificações' ||
      currentSlug === 'Especial:Notificacoes' ||
      currentSlug === 'Special:Notifications'
    ) {
      return (
        <SpecialUserNotifications
          currentUser={currentUser}
          onRequireLogin={loginWithGoogle}
          onNavigate={(slug, opts) =>
            navigateToPage(slug, opts?.view === 'read' ? 'view' : opts?.view)
          }
        />
      );
    }
    if (
      currentSlug === 'Especial:Predefinições' ||
      currentSlug === 'Especial:Predefinicoes' ||
      currentSlug === 'Special:Templates'
    ) {
      return isExtensionActive('templates-transclusion')
        ? (
          <div className="py-2 space-y-4">
            <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-2">
              <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100">
                Especial:Predefinições
              </h1>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                Lista completa de modelos reutilizáveis da Wikipédia e do sistema disponíveis para transclusão.
              </p>
            </div>
            <TemplateDirectory />
          </div>
        )
        : renderDisabledExtensionNotice('Predefinições e Transclusão', 'templates-transclusion');
    }
    if (currentSlug === 'Especial:Versão' || currentSlug === 'Special:Version') {
      return <SpecialVersion />;
    }
    if (
      currentSlug === 'Especial:Log_de_Fundo' ||
      currentSlug === 'Especial:Log_de_fundo' ||
      currentSlug === 'Especial:Log' ||
      currentSlug === 'Special:BackgroundLog'
    ) {
      return <SpecialBackgroundLog />;
    }
    if (
      currentSlug === 'Especial:GitHubSync' ||
      currentSlug === 'Special:GitHubSync' ||
      currentSlug === 'Especial:Atualizações' ||
      currentSlug === 'Especial:Atualizacoes' ||
      currentSlug === 'Especial:Updates' ||
      currentSlug === 'Special:Updates'
    ) {
      return isExtensionActive('github-sync')
        ? <SpecialGitHubSync />
        : renderDisabledExtensionNotice('Sincronização com GitHub', 'github-sync');
    }
    if (
      currentSlug === 'Especial:Administração' ||
      currentSlug === 'Especial:Administracao' ||
      currentSlug === 'Special:Bureaucrat'
    ) {
      return <SpecialBureaucratAdmin initialTab="sistema_arquivos" />;
    }
    if (
      currentSlug === 'Especial:Permissões_de_usuário' ||
      currentSlug === 'Especial:Permissoes_de_usuario' ||
      currentSlug === 'Special:UserRights'
    ) {
      return <SpecialBureaucratAdmin initialTab="manage" />;
    }
    if (
      currentSlug === 'Especial:CheckUser' ||
      currentSlug === 'Especial:Verificação_de_contas' ||
      currentSlug === 'Especial:Verificacao_de_contas' ||
      currentSlug === 'Especial:Fantoches' ||
      currentSlug === 'Special:CheckUser'
    ) {
      return isExtensionActive('checkuser')
        ? <SpecialBureaucratAdmin initialTab="checkuser" />
        : renderDisabledExtensionNotice('CheckUser & Auditoria de IPs', 'checkuser');
    }
    if (
      currentSlug === 'Especial:Pedidos_LGPD' ||
      currentSlug === 'Especial:LGPD_Admin' ||
      currentSlug === 'Special:PrivacyRequests'
    ) {
      return isExtensionActive('lgpd-privacy-suite')
        ? <SpecialBureaucratAdmin initialTab="lgpd" />
        : renderDisabledExtensionNotice('Pedidos de LGPD (DPO / Admin)', 'lgpd-privacy-suite');
    }
    if (
      currentSlug === 'Especial:Discussão_Administrativa' ||
      currentSlug === 'Especial:Discussao_Administrativa' ||
      currentSlug === 'Especial:Esplanada_Admin' ||
      currentSlug === 'Special:AdminNoticeboard'
    ) {
      return <SpecialBureaucratAdmin initialTab="admin_discussion" />;
    }
    if (
      currentSlug === 'Especial:Desbloqueio' ||
      currentSlug === 'Especial:Discussão_de_desbloqueio' ||
      currentSlug === 'Especial:Discussao_de_desbloqueio' ||
      currentSlug === 'Especial:Discussão_de_bloqueio' ||
      currentSlug === 'Especial:Discussao_de_bloqueio' ||
      currentSlug === 'Special:Unblock'
    ) {
      return isExtensionActive('arbcom-ucoc-governance')
        ? <SpecialBureaucratAdmin initialTab="unblock" />
        : renderDisabledExtensionNotice('Pedidos de Desbloqueio (ArbCom & UCoC)', 'arbcom-ucoc-governance');
    }
    if (
      currentSlug === 'Especial:ArbCom' ||
      currentSlug === 'Especial:Conselho_de_Arbitragem' ||
      currentSlug === 'Special:ArbCom'
    ) {
      return isExtensionActive('arbcom-ucoc-governance')
        ? <SpecialArbCom />
        : renderDisabledExtensionNotice('Conselho de Arbitragem (ArbCom)', 'arbcom-ucoc-governance');
    }
    if (
      currentSlug === 'Especial:Denúncias' ||
      currentSlug === 'Especial:Denuncias' ||
      currentSlug === 'Especial:UCOC' ||
      currentSlug === 'Especial:UCoC' ||
      currentSlug === 'Especial:Código_de_Conduta' ||
      currentSlug === 'Especial:Codigo_de_Conduta' ||
      currentSlug === 'Special:UCoC' ||
      currentSlug === 'Special:Reports'
    ) {
      return isExtensionActive('arbcom-ucoc-governance')
        ? <SpecialReports />
        : renderDisabledExtensionNotice('Central de Denúncias & Código Universal de Conduta (UCoC)', 'arbcom-ucoc-governance');
    }
    if (
      currentSlug === 'Especial:Governança' ||
      currentSlug === 'Especial:Governanca' ||
      currentSlug === 'Especial:Transparência' ||
      currentSlug === 'Especial:Transparencia' ||
      currentSlug === 'Especial:Decisões' ||
      currentSlug === 'Especial:Decisoes' ||
      currentSlug === 'Special:Governance'
    ) {
      return isExtensionActive('arbcom-ucoc-governance')
        ? <SpecialGovernance initialTab="decisions" />
        : renderDisabledExtensionNotice('Central de Governança e Transparência', 'arbcom-ucoc-governance');
    }
    if (currentSlug === 'Especial:Sanções' || currentSlug === 'Especial:Sancoes' || currentSlug === 'Special:Sanctions') {
      return isExtensionActive('arbcom-ucoc-governance')
        ? <SpecialGovernance initialTab="sanctions" />
        : renderDisabledExtensionNotice('Registro de Sanções', 'arbcom-ucoc-governance');
    }
    if (currentSlug === 'Especial:Recursos' || currentSlug === 'Special:Appeals') {
      return isExtensionActive('arbcom-ucoc-governance')
        ? <SpecialGovernance initialTab="appeals" />
        : renderDisabledExtensionNotice('Sistema de Recursos', 'arbcom-ucoc-governance');
    }
    if (
      currentSlug === 'Especial:Pedidos_de_proteção' ||
      currentSlug === 'Especial:Pedidos_de_protecao' ||
      currentSlug === 'Special:ProtectionRequests'
    ) {
      return isExtensionActive('arbcom-ucoc-governance')
        ? <SpecialGovernance initialTab="protection" />
        : renderDisabledExtensionNotice('Pedidos de Proteção de Páginas', 'arbcom-ucoc-governance');
    }
    if (currentSlug === 'Especial:Conflito_de_interesse' || currentSlug === 'Special:COI') {
      return isExtensionActive('arbcom-ucoc-governance')
        ? <SpecialGovernance initialTab="coi" />
        : renderDisabledExtensionNotice('Declarações de Conflito de Interesse', 'arbcom-ucoc-governance');
    }
    if (
      currentSlug === 'Especial:Participação_Administrativa' ||
      currentSlug === 'Especial:Participacao_Administrativa' ||
      currentSlug === 'Special:AdminParticipation'
    ) {
      return isExtensionActive('arbcom-ucoc-governance')
        ? <SpecialGovernance initialTab="participation" />
        : renderDisabledExtensionNotice('Registro de Participação dos Administradores', 'arbcom-ucoc-governance');
    }
    if (
      currentSlug === 'Especial:Páginas_protegidas' ||
      currentSlug === 'Especial:Paginas_protegidas' ||
      currentSlug === 'Special:ProtectedPages'
    ) {
      return isExtensionActive('page-protection')
        ? <SpecialBureaucratAdmin initialTab="protected_pages" />
        : renderDisabledExtensionNotice('Páginas Protegidas', 'page-protection');
    }
    if (currentSlug === 'Especial:SEO' || currentSlug === 'Special:SEO') {
      return isExtensionActive('seo-manager')
        ? <SpecialBureaucratAdmin initialTab="seo" />
        : renderDisabledExtensionNotice('Gerenciador de SEO & Schema.org', 'seo-manager');
    }
    if (
      currentSlug === 'Especial:Banco_de_Dados' ||
      currentSlug === 'Especial:Firebase' ||
      currentSlug === 'Special:Database'
    ) {
      return <SpecialBureaucratAdmin initialTab="database" />;
    }
    if (
      currentSlug === 'Especial:Notificações_da_Administração' ||
      currentSlug === 'Especial:Notificacoes_da_Administracao' ||
      currentSlug === 'Especial:Notificações_Admin' ||
      currentSlug === 'Special:AdminNotifications'
    ) {
      return <SpecialBureaucratAdmin initialTab="notifications" />;
    }
    if (
      currentSlug === 'Especial:Coleções_Administrativas' ||
      currentSlug === 'Especial:Colecoes_Administrativas' ||
      currentSlug === 'Special:AdminCollections'
    ) {
      return <SpecialBureaucratAdmin initialTab="vault" />;
    }
    if (
      currentSlug === 'Especial:Extensões' ||
      currentSlug === 'Especial:Extensoes' ||
      currentSlug === 'Special:Extensions'
    ) {
      return <SpecialExtensions />;
    }
    if (
      currentSlug === 'Especial:Carregar_arquivo' ||
      currentSlug === 'Especial:Carregar_ficheiro' ||
      currentSlug === 'Especial:Upload' ||
      currentSlug === 'Special:Upload'
    ) {
      return isExtensionActive('upload-wizard')
        ? <SpecialUpload />
        : renderDisabledExtensionNotice('Assistente de Carregamento (UploadWizard)', 'upload-wizard');
    }
    if (
      currentSlug === 'Especial:Editor_de_Imagens' ||
      currentSlug === 'Especial:Editor_de_imagens' ||
      currentSlug === 'Especial:Editor_de_imagem' ||
      currentSlug === 'Especial:Paint' ||
      currentSlug === 'Special:ImageEditor' ||
      currentSlug === 'Special:Paint'
    ) {
      return isExtensionActive('wazzima-image-editor')
        ? <SpecialImageEditor />
        : renderDisabledExtensionNotice('Editor de Imagens WazzimaGiygg (Paint JSON)', 'wazzima-image-editor');
    }
    if (
      currentSlug === 'Especial:Importar_artigos' ||
      currentSlug === 'Especial:Importar' ||
      currentSlug === 'Special:Import' ||
      currentSlug === 'Special:ImportArticles'
    ) {
      return isExtensionActive('article-importer')
        ? <SpecialImportArticles />
        : renderDisabledExtensionNotice('Importador de Artigos da Web', 'article-importer');
    }
    if (
      currentSlug === 'Especial:Importar_dados' ||
      currentSlug === 'Especial:Importar_dados_gerais' ||
      currentSlug === 'Special:ImportData' ||
      currentSlug === 'Special:GeneralImport'
    ) {
      return isExtensionActive('general-data-importer')
        ? <SpecialImportGeneralData />
        : renderDisabledExtensionNotice('Importador de Dados Gerais', 'general-data-importer');
    }
    if (
      currentSlug === 'Especial:Privacidade' ||
      currentSlug === 'Especial:LGPD' ||
      currentSlug === 'Especial:Marco_Civil' ||
      currentSlug === 'Special:Privacy'
    ) {
      return isExtensionActive('lgpd-privacy-suite')
        ? <SpecialPrivacy />
        : renderDisabledExtensionNotice('Central de Privacidade (LGPD & Marco Civil)', 'lgpd-privacy-suite');
    }
    if (
      currentSlug === 'Especial:Aplicativo' ||
      currentSlug === 'Especial:App' ||
      currentSlug === 'Especial:PWA' ||
      currentSlug === 'Special:App'
    ) {
      return isExtensionActive('pwa-app')
        ? <SpecialApp />
        : renderDisabledExtensionNotice('Aplicativo Desktop & Smartphone (PWA)', 'pwa-app');
    }

    // Standard wiki page tabs
    if (activeTab === 'edit') {
      return (
        <EditView
          page={currentPage}
          slug={currentSlug}
          initialSection={editSection}
          onSaved={saved => {
            setCurrentPage(saved);
            setActiveTab('view');
          }}
          onCancel={() => setActiveTab('view')}
        />
      );
    }

    if (activeTab === 'history') {
      if (!isExtensionActive('revision-history')) {
        return renderDisabledExtensionNotice('Histórico de Revisões e Diff', 'revision-history');
      }
      return (
        <HistoryView
          page={currentPage}
          slug={currentSlug}
          onBackToArticle={() => setActiveTab('view')}
        />
      );
    }

    if (activeTab === 'talk') {
      if (!isExtensionActive('talk-pages')) {
        return renderDisabledExtensionNotice('Páginas de Discussão', 'talk-pages');
      }
      return (
        <TalkView
          page={currentPage}
          slug={currentSlug}
          onBackToArticle={() => setActiveTab('view')}
        />
      );
    }

    // Default: View mode (with customizable personal hub on Página_principal)
    return (
      <>
        <ArticleView
          page={currentPage}
          slug={currentSlug}
          onEdit={(section?: number) => {
            setEditSection(section);
            setActiveTab('edit');
          }}
          onViewHistory={() => setActiveTab('history')}
          onViewTalk={() => setActiveTab('talk')}
        />
        {currentSlug === 'Página_principal' && (
          <Suspense fallback={null}>
            <HomePortalPanel
              onNavigate={slug => navigateToPage(slug)}
              onOpenHistory={() => setHistoryOpen(true)}
              onOpenShortcuts={() => setShortcutsOpen(true)}
              onRandomPage={async () => {
                const slug = await getRandomPageSlug();
                navigateToPage(slug);
              }}
              onAnnounce={announce}
            />
          </Suspense>
        )}
      </>
    );
  };

  // Determine container styling based on selected skin
  const skinContainerClass =
    skin === 'vector-legacy'
      ? 'bg-[#f6f6f6] dark:bg-[#11141c]'
      : 'bg-white dark:bg-[#1a1f2c]';

  const contentBoxClass =
    skin === 'vector-legacy'
      ? 'bg-white dark:bg-[#1a1f2c] border-x border-b border-[#a2a9b1] dark:border-gray-800 px-6 py-4 shadow-xs min-h-[calc(100vh-8rem)]'
      : 'px-4 sm:px-8 py-4 max-w-5xl min-h-[calc(100vh-8rem)]';

  return (
    <div className={`wiki-app-shell min-h-screen text-gray-900 dark:text-gray-100 flex flex-col overflow-x-clip ${skinContainerClass}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded focus:bg-[#0645ad] focus:text-white focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        Pular para o conteúdo principal
      </a>

      <div role="status" aria-live="polite" className="sr-only">
        {a11yAnnouncement}
      </div>

      <Header
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenBackgroundLog={() => setBgLogOpen(true)}
      />

      <div className="wiki-layout-body flex-1 flex max-w-7xl w-full mx-auto relative">
        {/* Responsive backdrop for mobile sidebar */}
        {sidebarOpen && (
          <div
            aria-hidden="true"
            className="print:hidden fixed inset-0 bg-black/40 z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <Sidebar onOpenSettings={() => setSettingsOpen(true)} />

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 pb-16 outline-hidden">
          {(settings.maintenanceMode || settings.siteNotice || welcomeBanner) && (
            <div className="print:hidden px-4 sm:px-8 pt-3 max-w-5xl space-y-2">
              {welcomeBanner && (
                <div className="px-4 py-3 rounded border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <MessageSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        Boas-vindas ao {settings.sitename}, {welcomeBanner.userName}!
                      </div>
                      <p className="text-emerald-800 dark:text-emerald-200/90 leading-snug">
                        Adicionamos automaticamente uma mensagem de boas-vindas com atalhos e instruções na sua página de discussão pessoal.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => {
                        navigateToPage(welcomeBanner.userTalkSlug);
                        dismissWelcomeBanner();
                      }}
                      className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-medium cursor-pointer transition-colors"
                    >
                      Abrir Página de Discussão
                    </button>
                    <button
                      type="button"
                      onClick={dismissWelcomeBanner}
                      className="p-1 rounded text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200/60 dark:hover:bg-emerald-900/60 cursor-pointer"
                      aria-label="Fechar aviso de boas-vindas"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
              {settings.maintenanceMode && (
                <div className="px-3.5 py-2 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs">
                  <strong>Modo de Manutenção (Somente Leitura):</strong>{' '}
                  {settings.maintenanceMessage ||
                    'O sistema está temporariamente em manutenção. Edições permanecem restritas a Burocratas.'}
                </div>
              )}
              {settings.siteNotice && (
                <div
                  className={`px-3.5 py-2 rounded border text-xs ${
                    settings.siteNoticeLevel === 'alert'
                      ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                      : settings.siteNoticeLevel === 'warning'
                      ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                  }`}
                >
                  {settings.siteNotice}
                </div>
              )}
            </div>
          )}
          <div className={`wiki-content-box ${contentBoxClass}`}>
            <ChunkErrorBoundary key={`${currentSlug}:${activeTab}`}>
              <Suspense fallback={<LoadingSkeleton label="Carregando módulo..." compact />}>
                {renderContent()}
              </Suspense>
            </ChunkErrorBoundary>
          </div>
        </main>
      </div>

      <Footer
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenBackgroundLog={() => setBgLogOpen(true)}
      />
      <Suspense fallback={null}>
        {settingsOpen && (
          <LocalSettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
        )}
        {isCreateArticleModalOpen && (
          <CreateArticleModal
            isOpen={isCreateArticleModalOpen}
            onClose={closeCreateArticleModal}
          />
        )}
        {historyOpen && (
          <BrowsingHistoryModal
            isOpen={historyOpen}
            onClose={() => setHistoryOpen(false)}
            onNavigate={slug => navigateToPage(slug)}
            onAnnounce={announce}
          />
        )}
        {shortcutsOpen && (
          <KeyboardShortcutsModal
            isOpen={shortcutsOpen}
            onClose={() => setShortcutsOpen(false)}
          />
        )}
        {bgLogOpen && (
          <BackgroundLogModal
            isOpen={bgLogOpen}
            onClose={() => setBgLogOpen(false)}
          />
        )}
        <TwoFactorAuthModal />
        <TwoFactorSettingsModal />
      </Suspense>
      {authError && (
        <div
          className="print:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-error-modal-title"
        >
          <div className="w-full max-w-lg bg-white dark:bg-[#1a1f2c] border border-red-300 dark:border-red-800 rounded-md shadow-2xl overflow-hidden text-xs">
            <div className="px-4 py-3 bg-red-50 dark:bg-red-950/50 border-b border-red-200 dark:border-red-900 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-red-900 dark:text-red-200 text-sm">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <h2 id="auth-error-modal-title" className="font-serif">
                  {authError.code === 'auth/unauthorized-domain'
                    ? 'Domínio ainda não autorizado no Firebase Authentication'
                    : 'Falha ao iniciar sessão com Google'}
                </h2>
              </div>
              <button
                type="button"
                onClick={clearAuthError}
                className="p-1 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 rounded cursor-pointer"
                aria-label="Fechar aviso de erro de login"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-gray-800 dark:text-gray-200 leading-relaxed">
              <p>{authError.message}</p>
              {authError.code === 'auth/unauthorized-domain' && authError.hostname && (
                <div className="p-3 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 space-y-2">
                  <div className="text-[11px] font-semibold text-gray-700 dark:text-gray-300">
                    Adicione este domínio em Firebase Console → Authentication → Settings → Authorized domains:
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 px-2.5 py-1.5 rounded bg-white dark:bg-gray-950 border border-gray-300 dark:border-gray-700 font-mono text-[11px] break-all select-all">
                      {authError.hostname}
                    </code>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(authError.hostname || '');
                          setCopiedAuthDomain(true);
                          setTimeout(() => setCopiedAuthDomain(false), 2000);
                        } catch {
                          // ignore clipboard error
                        }
                      }}
                      className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedAuthDomain ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                  {firebaseConfig.projectId && (
                    <a
                      href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-medium pt-0.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir configurações de Authentication ({firebaseConfig.projectId})</span>
                    </a>
                  )}
                </div>
              )}
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="px-4 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white font-medium cursor-pointer"
                >
                  Entendi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {isExtensionActive('lgpd-privacy-suite') && <ConsentBanner />}
      {isExtensionActive('pwa-app') && <OfflineIndicator />}

      {latestToastAlert && isExtensionActive('push-notifications') && (
        <div
          role="status"
          aria-live="polite"
          className="print:hidden fixed bottom-4 right-4 z-50 max-w-sm w-[calc(100%-2rem)] bg-white dark:bg-gray-900 border border-[#3366cc] dark:border-blue-700 rounded-lg shadow-xl p-3.5 text-xs space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-gray-100">
              <BellRing className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff] shrink-0" />
              <span className="truncate">
                {latestToastAlert.isTest
                  ? `Teste Push • ${latestToastAlert.pageTitle}`
                  : `Nova edição em ${latestToastAlert.pageTitle}`}
              </span>
            </div>
            <button
              type="button"
              onClick={dismissToastAlert}
              className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer"
              aria-label="Fechar notificação"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-gray-600 dark:text-gray-300 leading-snug">
            <strong className="text-gray-800 dark:text-gray-200">{latestToastAlert.author}:</strong>{' '}
            {latestToastAlert.summary}
          </p>
          <div className="flex items-center justify-end gap-2 pt-1">
            {latestToastAlert.revId && (
              <button
                type="button"
                onClick={() => {
                  navigateToDiff(latestToastAlert.pageSlug, latestToastAlert.revId!);
                  dismissToastAlert();
                }}
                className="px-2.5 py-1 rounded border border-[#3366cc] text-[#0645ad] dark:text-[#6ba4ff] hover:bg-blue-50 dark:hover:bg-blue-950/40 font-medium cursor-pointer"
              >
                Ver diff
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                navigateToPage(latestToastAlert.pageSlug);
                dismissToastAlert();
              }}
              className="px-2.5 py-1 rounded bg-[#3366cc] hover:bg-[#254b99] text-white font-medium cursor-pointer"
            >
              Abrir página
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function isAllowedIframeOrigin(originOrUrl: string): boolean {
  if (!originOrUrl) return false;
  try {
    const parsed = new URL(originOrUrl, window.location.origin);
    if (parsed.origin === window.location.origin) return true;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'aistudio.google.com' ||
      host.endsWith('.aistudio.google.com') ||
      host === 'makersuite.google.com' ||
      host.endsWith('.googleusercontent.com') ||
      host.endsWith('.usercontent.goog') ||
      host.endsWith('.run.app') ||
      host.endsWith('.web.app') ||
      host.endsWith('.firebaseapp.com') ||
      host === 'localhost' ||
      host === '127.0.0.1'
    );
  } catch {
    return false;
  }
}

function isBlockedIframeContext(): boolean {
  try {
    if (window.self === window.top) return false;

    const hostname = window.location.hostname.toLowerCase();
    if (
      hostname.startsWith('ais-dev-') ||
      hostname.startsWith('ais-pre-') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1'
    ) {
      return false;
    }

    const ancestorOrigins = (window.location as Location & { ancestorOrigins?: DOMStringList }).ancestorOrigins;
    if (ancestorOrigins && ancestorOrigins.length > 0) {
      return !Array.from(ancestorOrigins).every(origin => isAllowedIframeOrigin(origin));
    }

    if (document.referrer && isAllowedIframeOrigin(document.referrer)) {
      return false;
    }

    return true;
  } catch {
    return true;
  }
}

export default function App() {
  const [blockedInIframe] = useState<boolean>(() => isBlockedIframeContext());

  useEffect(() => {
    if (!blockedInIframe) return;
    try {
      window.top?.location.replace(window.location.href);
    } catch {
      // Cross-origin top frame blocks programmatic redirect; UI lock screen remains enforced
    }
  }, [blockedInIframe]);

  if (blockedInIframe) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] text-gray-900 flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white border border-red-300 rounded-lg p-6 shadow-sm text-center space-y-3">
          <h1 className="text-lg font-serif font-bold text-red-700">
            Exibição em iframe bloqueada por segurança
          </h1>
          <p className="text-xs text-gray-600 leading-relaxed">
            O <strong>WikiWazzimaGiygg</strong> não permite carregamento incorporado em{' '}
            <code>&lt;iframe&gt;</code> para proteger os usuários contra ataques de{' '}
            <em>clickjacking</em> e captura indevida de sessão.
          </p>
          <a
            href="https://wikiwazzimagiygg.wazzimagiygg.com/"
            target="_top"
            rel="noopener noreferrer"
            className="inline-block px-4 py-2 bg-[#3366cc] hover:bg-[#254b99] text-white text-xs font-medium rounded no-underline"
          >
            Abrir WikiWazzimaGiygg diretamente
          </a>
        </div>
      </div>
    );
  }

  return (
    <WikiProvider>
      <WikiMain />
    </WikiProvider>
  );
}
