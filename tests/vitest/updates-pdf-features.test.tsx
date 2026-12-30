import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import {
  __resetBackgroundLoggerForTests,
  downloadBackgroundLogsTxt,
  formatBackgroundLogsAsTxt,
  getBackgroundLogs,
  getBackgroundLogStats,
  logBackgroundEvent,
  redactSensitiveText,
} from '../../src/utils/backgroundLogger';
import {
  BACKGROUND_LOG_DOWNLOAD_UPDATE_ID,
  BACKGROUND_LOG_UPDATE_ID,
  RESOURCE_UPDATE_ID_DISPLAY_UPDATE_ID,
  UPDATE_FEATURE_SPECS,
  UPDATE_PDF_2026_12_30,
  UPDATE_PDF_SOURCES,
  WZW_1E_C_UPDATES,
  getUpdateIdsForExtension,
  getUpdatePdfForId,
} from '../../src/core/version';
import { UpdateIdBadge } from '../../src/components/UpdateIdBadge';
import { UpdatePdfViewerModal } from '../../src/components/UpdatePdfViewerModal';
import { SpecialBackgroundLog } from '../../src/components/SpecialBackgroundLog';
import { SpecialPagesHub } from '../../src/components/SpecialPagesHub';

vi.mock('../../src/context/WikiContext', () => ({
  useWiki: () => ({
    navigateToPage: vi.fn(),
    isExtensionActive: () => true,
  }),
}));

vi.mock('../../src/components/CategoryExplorer', () => ({
  CategoryExplorer: () => <div data-testid="category-explorer-mock" />,
}));

describe('PDF Updates (30/12/2026 — Série WZW.1E.C)', () => {
  beforeEach(() => {
    __resetBackgroundLoggerForTests();
    sessionStorage.clear();
  });

  it('registers all four WZW.1E.C update IDs with PDF origin mapping', () => {
    const expectedIds = [
      UPDATE_PDF_VIEWER_ID_CHECK(),
      RESOURCE_UPDATE_ID_DISPLAY_UPDATE_ID,
      BACKGROUND_LOG_DOWNLOAD_UPDATE_ID,
      BACKGROUND_LOG_UPDATE_ID,
    ];

    expect(WZW_1E_C_UPDATES.map(u => u.code)).toEqual(expectedIds);
    for (const id of expectedIds) {
      expect(UPDATE_PDF_SOURCES[id]?.url).toBe(UPDATE_PDF_2026_12_30);
      expect(getUpdatePdfForId(id)?.url).toBe(UPDATE_PDF_2026_12_30);
      const spec = UPDATE_FEATURE_SPECS.find(s => s.updateId === id);
      expect(spec).toBeDefined();
      expect(spec?.pdfUrl).toBe(UPDATE_PDF_2026_12_30);
    }

    expect(getUpdateIdsForExtension('upload-wizard')).toContain('WZW.18.C.1237.7EA');
  });

  it('records background log entries, redacts secrets, caps ring buffer, and formats TXT', () => {
    const entry = logBackgroundEvent(
      'auth',
      'Tentativa Bearer super-secret-token-123 e AIzaSyABCDEF12345678901234567890',
      { password: 'myPassword!', nested: { secret: 'xyz', ok: 'visivel' } },
      'warn'
    );

    expect(entry.message).not.toContain('super-secret-token-123');
    expect(entry.message).toContain('[REDIGIDO]');
    expect(entry.message).toContain('[CHAVE_API_REDIGIDA]');
    expect(entry.details).not.toContain('myPassword!');
    expect(entry.details).not.toContain('"xyz"');
    expect(entry.details).toContain('visivel');

    expect(redactSensitiveText('apiKey=abc12345')).toBe('apiKey=[REDIGIDO]');

    for (let i = 0; i < 650; i++) {
      logBackgroundEvent('ui', `evento-${i}`, undefined, 'debug');
    }
    const all = getBackgroundLogs();
    expect(all.length).toBeLessThanOrEqual(600);

    const stats = getBackgroundLogStats(all);
    expect(stats.total).toBe(all.length);
    expect(stats.debug).toBe(all.length);

    const txt = formatBackgroundLogsAsTxt(all.slice(0, 3), { filterSummary: 'teste unitário' });
    expect(txt).toContain('WIKIWAZZIMAGIYGG — LOG DE FUNDO DA SESSÃO');
    expect(txt).toContain('WZW.1E.C.1314.7EA');
    expect(txt).toContain('WZW.1E.C.131437.7EA');
    expect(txt).toContain('teste unitário');
  });

  it('downloads TXT report via Blob anchor without window.open', () => {
    logBackgroundEvent('navegacao', 'Abriu Página_principal', { slug: 'Página_principal' }, 'info');

    const createObjectURL = vi.fn(() => 'blob:mock-log-url');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const filename = downloadBackgroundLogsTxt(getBackgroundLogs(), {
      filenamePrefix: 'teste-log',
    });

    expect(filename.startsWith('teste-log-')).toBe(true);
    expect(filename.endsWith('.txt')).toBe(true);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    clickSpy.mockRestore();
  });

  it('renders SpecialBackgroundLog entries, expands full details, and triggers TXT download', () => {
    logBackgroundEvent('sistema', 'Registro detalhado de teste', { detalheCompleto: 'valor-unico-987' }, 'info');
    logBackgroundEvent('erro', 'Falha simulada de rede', { code: 'unavailable' }, 'error');

    const createObjectURL = vi.fn(() => 'blob:mock-ui-log');
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(<SpecialBackgroundLog />);

    expect(screen.getByText('Log de Fundo da Sessão')).toBeTruthy();
    expect(screen.getByText('Registro detalhado de teste')).toBeTruthy();
    expect(screen.getByText('Falha simulada de rede')).toBeTruthy();

    fireEvent.click(screen.getByText('Registro detalhado de teste'));
    expect(screen.getByText(/valor-unico-987/)).toBeTruthy();

    const downloadBtn = screen.getByRole('button', { name: /Baixar log completo \(\.txt\)/i });
    fireEvent.click(downloadBtn);
    expect(createObjectURL).toHaveBeenCalled();

    clickSpy.mockRestore();
  });

  it('opens inline UpdatePdfViewerModal from UpdateIdBadge and closes on Escape', () => {
    render(<UpdateIdBadge id="WZW.1E.C.131452.7EA" />);

    const pdfLink = screen.getByRole('link', { name: /Ver PDF do update WZW\.1E\.C\.131452\.7EA/i });
    expect(pdfLink.getAttribute('href')).toBe(UPDATE_PDF_2026_12_30);

    fireEvent.click(pdfLink);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeTruthy();
    const iframe = dialog.querySelector('iframe');
    expect(iframe?.getAttribute('src')).toBe(UPDATE_PDF_2026_12_30);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders UpdatePdfViewerModal download link pointing directly to source PDF', () => {
    const onClose = vi.fn();
    render(
      <UpdatePdfViewerModal
        isOpen
        onClose={onClose}
        pdfUrl={UPDATE_PDF_2026_12_30}
        title="Relatório de Updates"
        updateId="WZW.1E.C.131452.7EA"
      />
    );

    const downloadLink = screen.getByRole('link', { name: /Baixar PDF/i });
    expect(downloadLink.getAttribute('href')).toBe(UPDATE_PDF_2026_12_30);
    expect(downloadLink.hasAttribute('download')).toBe(true);
  });

  it('lists Especial:Log_de_Fundo in SpecialPagesHub with ID Update and PDF link and no nested buttons', () => {
    const { container } = render(<SpecialPagesHub initialView="pages" />);

    expect(screen.getByText('Log de fundo (Sessão & TXT)')).toBeTruthy();
    expect(screen.getByText(BACKGROUND_LOG_UPDATE_ID)).toBeTruthy();

    const nestedButtons = container.querySelectorAll('button button');
    expect(nestedButtons.length).toBe(0);
  });
});

function UPDATE_PDF_VIEWER_ID_CHECK(): string {
  return 'WZW.1E.C.131452.7EA';
}
