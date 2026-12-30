import React, { useEffect, useState } from 'react';
import { FileText, X, Download, ExternalLink } from 'lucide-react';

export interface UpdatePdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  pdfUrl: string;
  title?: string;
  updateId?: string;
}

export const UpdatePdfViewerModal: React.FC<UpdatePdfViewerModalProps> = ({
  isOpen,
  onClose,
  pdfUrl,
  title = 'Relatório PDF do Update',
  updateId,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-pdf-modal-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl h-[88vh] bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded-md shadow-2xl flex flex-col overflow-hidden">
        <div className="px-3 sm:px-4 py-2.5 bg-[#f8f9fa] dark:bg-gray-900 border-b border-[#a2a9b1] dark:border-gray-700 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h2
                id="update-pdf-modal-title"
                className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 truncate"
              >
                {title}
              </h2>
              {updateId && (
                <div className="text-[10px] font-mono text-emerald-800 dark:text-emerald-300">
                  ID Update origem: {updateId}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={pdfUrl}
              download
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-[11px] font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar PDF</span>
            </a>
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 text-[11px] font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Abrir arquivo</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar visualizador de PDF"
              className="p-1.5 rounded text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-gray-100 dark:bg-gray-950 relative">
          <iframe
            src={pdfUrl}
            title={title}
            className="w-full h-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
};

interface UpdatePdfLinkButtonProps {
  pdfUrl: string;
  label?: string;
  title?: string;
  updateId?: string;
  compact?: boolean;
}

export const UpdatePdfLinkButton: React.FC<UpdatePdfLinkButtonProps> = ({
  pdfUrl,
  label = 'Ver PDF do Update',
  title = 'Relatório PDF do Update',
  updateId,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <a
        href={pdfUrl}
        onClick={e => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        title={`Abrir PDF que deu origem ao update${updateId ? ` (${updateId})` : ''}`}
        className={`inline-flex items-center gap-1 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 font-medium transition-colors whitespace-nowrap no-underline cursor-pointer ${
          compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
        }`}
      >
        <FileText className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} />
        <span>{label}</span>
      </a>
      {open && (
        <UpdatePdfViewerModal
          isOpen={open}
          onClose={() => setOpen(false)}
          pdfUrl={pdfUrl}
          title={title}
          updateId={updateId}
        />
      )}
    </>
  );
};
