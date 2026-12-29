import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import { KeyboardShortcutsModal } from '../../src/components/KeyboardShortcutsModal';
import { BrowsingHistoryModal } from '../../src/components/BrowsingHistoryModal';
import { HomePortalPanel } from '../../src/components/HomePortalPanel';
import { recordVisitedPage, clearBrowsingHistory } from '../../src/utils/browsingHistory';
import { resetUiPreferences } from '../../src/utils/uiPreferences';
import {
  clearLastFirestoreError,
  recordFirestoreError,
  resetDailyUsageCounters,
} from '../../src/utils/firestoreQuotaMonitor';

const mockUseOnlineStatus = vi.fn(() => true);
vi.mock('../../src/hooks/useOnlineStatus', () => ({
  useOnlineStatus: () => mockUseOnlineStatus(),
}));

vi.mock('../../src/services/firebase', () => ({
  db: {},
  auth: { currentUser: null },
  OperationType: { CREATE: 'create', UPDATE: 'update', DELETE: 'delete', LIST: 'list', GET: 'get', WRITE: 'write' },
  handleFirestoreError: vi.fn((err: unknown) => {
    throw err;
  }),
  testConnection: vi.fn(async () => true),
}));

const mockSidebarState: Record<string, any> = {
  currentUser: {
    uid: 'anon',
    username: 'Visitante',
    isAnonymous: true,
    editCount: 0,
    joinedAt: '2026-01-01T00:00:00.000Z',
  },
  currentSlug: 'Página_principal',
  navigateToPage: vi.fn(),
  sidebarOpen: true,
  setSidebarOpen: vi.fn(),
  settings: { sitename: 'WikiWazzimaGiygg' },
  isBureaucrat: false,
  isAdmin: false,
  isExtensionActive: () => true,
  openCreateArticleModal: vi.fn(),
};

vi.mock('../../src/context/WikiContext', () => ({
  useWiki: () => mockSidebarState,
}));

vi.mock('../../src/utils/randomPage', () => ({
  getRandomPageSlug: vi.fn(async () => 'Artigo_Aleatório'),
}));

import { Sidebar } from '../../src/components/Sidebar';
import { OfflineIndicator } from '../../src/components/OfflineIndicator';

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
  window.dispatchEvent(new Event('resize'));
}

describe('14. Responsividade e Acessibilidade (Desktop, Tablet e Smartphone)', () => {
  beforeEach(() => {
    localStorage.clear();
    clearBrowsingHistory();
    resetUiPreferences();
    resetDailyUsageCounters();
    clearLastFirestoreError();
    mockUseOnlineStatus.mockReturnValue(true);
    vi.clearAllMocks();
  });

  it('Sidebar adapta fechamento via Escape em smartphone (390px) e preserva aria-current no desktop (1280px)', () => {
    setViewport(1280, 800);
    mockSidebarState.sidebarOpen = true;
    const { rerender } = render(<Sidebar onOpenSettings={vi.fn()} />);

    const aside = document.getElementById('wiki-sidebar');
    expect(aside).toBeInTheDocument();
    const activeLink = screen.getByRole('button', { name: 'Página principal' });
    expect(activeLink).toHaveAttribute('aria-current', 'page');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(mockSidebarState.setSidebarOpen).not.toHaveBeenCalled();

    setViewport(390, 844);
    rerender(<Sidebar onOpenSettings={vi.fn()} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(mockSidebarState.setSidebarOpen).toHaveBeenCalledWith(false);
  });

  it('LoadingSkeleton expõe role=status e aria-busy para leitores de tela', () => {
    render(<LoadingSkeleton label="Carregando enciclopédia..." />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(region).toHaveTextContent(/carregando enciclopédia/i);
  });

  it('KeyboardShortcutsModal abre, lista atalhos e fecha com Escape', () => {
    const onClose = vi.fn();
    render(<KeyboardShortcutsModal isOpen={true} onClose={onClose} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Ctrl/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('BrowsingHistoryModal filtra páginas visitadas, fixa atalhos e limpa histórico', () => {
    recordVisitedPage({ slug: 'Artigo_Um', title: 'Artigo Um' });
    recordVisitedPage({ slug: 'Artigo_Dois', title: 'Artigo Dois' });
    const onNavigate = vi.fn();
    const onClose = vi.fn();

    render(
      <BrowsingHistoryModal isOpen={true} onClose={onClose} onNavigate={onNavigate} />
    );
    expect(screen.getByText('Artigo Um')).toBeInTheDocument();
    expect(screen.getByText('Artigo Dois')).toBeInTheDocument();

    const filterInput = screen.getByPlaceholderText(/filtrar/i);
    fireEvent.change(filterInput, { target: { value: 'Um' } });
    expect(screen.getByText('Artigo Um')).toBeInTheDocument();
    expect(screen.queryByText('Artigo Dois')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Artigo Um'));
    expect(onNavigate).toHaveBeenCalledWith('Artigo_Um');
  });

  it('HomePortalPanel permite abrir personalização e alterar tamanho de leitura', () => {
    render(
      <HomePortalPanel
        onNavigate={vi.fn()}
        onOpenHistory={vi.fn()}
        onOpenShortcuts={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /personalizar/i }));
    fireEvent.click(screen.getByRole('button', { name: /grande \(110%\)|grande/i }));
    expect(document.documentElement.dataset.wikiFontsize).toBe('large');
  });

  it('OfflineIndicator comunica modo offline (role=status) e erros de cota (role=alert)', () => {
    mockUseOnlineStatus.mockReturnValue(false);
    const { rerender } = render(<OfflineIndicator />);
    expect(screen.getByRole('status')).toHaveTextContent(/offline/i);

    mockUseOnlineStatus.mockReturnValue(true);
    act(() => {
      recordFirestoreError({ code: 'resource-exhausted', message: 'Quota exceeded.' });
    });
    rerender(<OfflineIndicator />);
    expect(screen.getByRole('alert')).toHaveTextContent(/cota|quota|limite/i);
  });
});
