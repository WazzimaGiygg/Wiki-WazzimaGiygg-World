import React, { useState } from 'react';
import { Check, Copy, FileText } from 'lucide-react';
import { getUpdatePdfForId } from '../core/version';
import { UpdatePdfViewerModal } from './UpdatePdfViewerModal';

interface UpdateIdBadgeProps {
  id: string;
  tone?: 'teal' | 'blue' | 'amber' | 'red';
  pdfUrl?: string;
  pdfTitle?: string;
  hidePdfLink?: boolean;
}

const TONE_CLASSES: Record<NonNullable<UpdateIdBadgeProps['tone']>, string> = {
  teal: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800',
  blue: 'bg-blue-50 dark:bg-blue-950/50 text-[#0645ad] dark:text-[#6ba4ff] border-blue-200 dark:border-blue-800',
  amber: 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-800',
  red: 'bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200 border-red-300 dark:border-red-800',
};

export const UpdateIdBadge: React.FC<UpdateIdBadgeProps> = ({
  id,
  tone = 'teal',
  pdfUrl,
  pdfTitle,
  hidePdfLink = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);

  const resolvedPdf = pdfUrl
    ? { url: pdfUrl, label: pdfTitle || `PDF do Update ${id}` }
    : getUpdatePdfForId(id);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(id).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      });
    }
  };

  return (
    <>
      <span
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono text-[10px] font-semibold whitespace-nowrap ${TONE_CLASSES[tone]}`}
        title={`ID Update: ${id}`}
      >
        <span>{id}</span>
        {resolvedPdf && !hidePdfLink && (
          <a
            href={resolvedPdf.url}
            onClick={e => {
              e.preventDefault();
              e.stopPropagation();
              setPdfOpen(true);
            }}
            aria-label={`Ver PDF do update ${id}`}
            title={`Abrir PDF que deu origem ao update ${id}`}
            className="hover:opacity-75 cursor-pointer inline-flex items-center text-current"
          >
            <FileText className="w-2.5 h-2.5" />
          </a>
        )}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copiar ID ${id}`}
          className="hover:opacity-75 cursor-pointer"
        >
          {copied ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5" />}
        </button>
      </span>
      {resolvedPdf && pdfOpen && (
        <UpdatePdfViewerModal
          isOpen={pdfOpen}
          onClose={() => setPdfOpen(false)}
          pdfUrl={resolvedPdf.url}
          title={pdfTitle || resolvedPdf.label}
          updateId={id}
        />
      )}
    </>
  );
};
