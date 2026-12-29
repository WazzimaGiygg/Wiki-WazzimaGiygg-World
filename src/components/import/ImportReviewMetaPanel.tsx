import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileDiff,
  Image as ImageIcon,
  Plus,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import type { WikiPage } from '../../types/wiki';
import type { WikiImportDraft } from '../../services/articleImportService';
import type { ExtractedImageAsset } from '../../utils/importCompliance';
import { findLocalDuplicateCandidates } from '../../utils/aiAssistantUtils';
import { computeRevisionDiff } from '../../core/diff';
import { DiffViewer } from '../editor/DiffViewer';

interface ImportReviewMetaPanelProps {
  draft: WikiImportDraft;
  draftTitle: string;
  draftSlug: string;
  draftWikitext: string;
  existingPageSlugs: Set<string>;
  existingExactPage: WikiPage | null;
  loadingExistingPage: boolean;
  similarPageToCompare: WikiPage | null;
  onSelectCompareSlug: (slug: string) => void;
  humanReviewed: boolean;
  onChangeHumanReviewed: (val: boolean) => void;
  attributionConfirmed: boolean;
  onChangeAttributionConfirmed: (val: boolean) => void;
  manualLicenseDeclaration: string;
  onChangeManualLicenseDeclaration: (val: string) => void;
  authorizationNote: string;
  onChangeAuthorizationNote: (val: string) => void;
  onInsertImageIntoDraft: (img: ExtractedImageAsset) => void;
  onNavigateToPage: (slug: string) => void;
}

export const ImportReviewMetaPanel: React.FC<ImportReviewMetaPanelProps> = ({
  draft,
  draftTitle,
  draftSlug,
  draftWikitext,
  existingPageSlugs,
  existingExactPage,
  loadingExistingPage,
  similarPageToCompare,
  onSelectCompareSlug,
  humanReviewed,
  onChangeHumanReviewed,
  attributionConfirmed,
  onChangeAttributionConfirmed,
  manualLicenseDeclaration,
  onChangeManualLicenseDeclaration,
  authorizationNote,
  onChangeAuthorizationNote,
  onInsertImageIntoDraft,
  onNavigateToPage,
}) => {
  const similarMatches = useMemo(
    () =>
      findLocalDuplicateCandidates({
        currentSlug: draftSlug,
        currentTitle: draftTitle || draft.title,
        existingSlugs: Array.from(existingPageSlugs),
      }),
    [draftSlug, draftTitle, draft.title, existingPageSlugs]
  );

  const comparisonTarget = existingExactPage || similarPageToCompare;
  const diffRows = useMemo(() => {
    if (!comparisonTarget) return [];
    return computeRevisionDiff(comparisonTarget.content, draftWikitext);
  }, [comparisonTarget, draftWikitext]);

  const lic = draft.license;
  const licenseBadgeClass =
    lic.compatibility === 'compatible'
      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
      : lic.compatibility === 'incompatible'
      ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
      : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200';

  return (
    <div className="space-y-3 text-xs">
      {/* Structured Provenance & License Card */}
      <div className={`p-3 rounded border space-y-2 ${licenseBadgeClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold flex items-center gap-1.5">
            {lic.compatibility === 'compatible' ? (
              <ShieldCheck className="w-4 h-4 shrink-0" />
            ) : lic.compatibility === 'incompatible' ? (
              <ShieldBan className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            )}
            <span>Licença identificada: {lic.label}</span>
          </div>
          <span className="px-2 py-0.5 rounded bg-white/70 dark:bg-gray-900/70 border border-current/20 font-mono text-[10px]">
            {lic.code}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] bg-white/60 dark:bg-gray-950/40 p-2 rounded border border-current/15">
          <div>
            <span className="font-semibold block opacity-75">Origem do conteúdo</span>
            <span className="break-words">{draft.originLabel}</span>
          </div>
          <div>
            <span className="font-semibold block opacity-75">Autoria original</span>
            <span className="break-words">{draft.originalAuthor}</span>
          </div>
          <div>
            <span className="font-semibold block opacity-75">Publicação original</span>
            <span>
              {draft.originalPublishedAt && !Number.isNaN(Date.parse(draft.originalPublishedAt))
                ? new Date(draft.originalPublishedAt).toLocaleDateString('pt-BR')
                : draft.originalPublishedAt || 'Não informada'}
            </span>
          </div>
          <div>
            <span className="font-semibold block opacity-75">Data da importação</span>
            <span>{new Date(draft.importedAt).toLocaleString('pt-BR')}</span>
          </div>
        </div>

        <div className="text-[11px] flex flex-wrap items-center justify-between gap-2">
          <span className="break-words">
            <strong>Evidência ({lic.detectedFrom}):</strong> {lic.evidence}
          </span>
          {lic.url && /^https?:\/\//i.test(lic.url) && (
            <a
              href={lic.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline font-medium shrink-0"
            >
              Ver texto da licença
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Extracted Images Selector */}
      {draft.images.length > 0 && (
        <div className="p-3 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#3366cc]" />
              <span>Imagens extraídas da origem ({draft.images.length})</span>
            </span>
            <span className="text-[10px] text-gray-500">
              Verifique também os direitos de uso de cada imagem antes de mantê-la no artigo.
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {draft.images.slice(0, 6).map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                className="flex items-start gap-2 p-2 rounded border border-gray-200 dark:border-gray-800 bg-[#f8f9fa] dark:bg-gray-900"
              >
                <img
                  src={img.url}
                  alt={img.alt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-16 h-12 object-cover rounded border border-gray-300 dark:border-gray-700 shrink-0 bg-gray-200 dark:bg-gray-800"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[11px] text-gray-800 dark:text-gray-200 line-clamp-2">
                    {img.caption || img.alt}
                  </p>
                  <button
                    type="button"
                    onClick={() => onInsertImageIntoDraft(img)}
                    className="px-2 py-0.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Inserir no Wikitexto
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Duplicate Detection & Existing Article Comparison */}
      {(existingExactPage || loadingExistingPage || similarMatches.length > 0) && (
        <div className="p-3 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-semibold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {existingExactPage
                  ? `Artigo existente detectado (${existingExactPage.slug}) — sobrescrita automática bloqueada`
                  : `Possíveis duplicados encontrados (${similarMatches.length})`}
              </span>
            </div>
            {existingExactPage && (
              <button
                type="button"
                onClick={() => onNavigateToPage(existingExactPage.slug)}
                className="px-2.5 py-1 rounded bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                Abrir artigo existente
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>

          {existingExactPage && (
            <p className="text-[11px] text-amber-900 dark:text-amber-200">
              Por segurança editorial, importações <strong>nunca substituem</strong> páginas já
              existentes. Renomeie o título acima para criar uma nova página distinta ou compare o
              conteúdo abaixo para mesclar manualmente no editor.
            </p>
          )}

          {!existingExactPage && similarMatches.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-amber-900 dark:text-amber-200">
                Comparar com:
              </span>
              {similarMatches.slice(0, 5).map(m => (
                <button
                  key={m.slug}
                  type="button"
                  onClick={() => onSelectCompareSlug(m.slug)}
                  className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                    similarPageToCompare?.slug === m.slug
                      ? 'bg-amber-700 text-white border-amber-800'
                      : 'bg-white dark:bg-gray-900 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-950/50'
                  }`}
                >
                  {m.title} ({m.overlapPercent}%)
                </button>
              ))}
            </div>
          )}

          {comparisonTarget && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                <FileDiff className="w-3.5 h-3.5 text-[#3366cc]" />
                <span>
                  Comparação visual: <strong>{comparisonTarget.title}</strong> (atual) vs rascunho
                  importado
                </span>
              </div>
              <div className="max-h-72 overflow-auto rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 p-2">
                <DiffViewer
                  oldText={comparisonTarget.content}
                  newText={draftWikitext}
                  oldLabel={`Artigo existente (${comparisonTarget.slug})`}
                  newLabel="Rascunho importado"
                  rows={diffRows}
                  existingPageSlugs={existingPageSlugs}
                  pageTitle={draftTitle || draft.title}
                  pageSlug={draftSlug}
                  defaultMode="unified"
                  compact
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mandatory Human Review & Copyright Compliance Checklist */}
      <div className="p-3 rounded border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-2.5">
        <div className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>Revisão humana obrigatória antes de gravar no banco</span>
        </div>

        {lic.compatibility === 'review_required' && (
          <div>
            <label className="block text-[11px] font-medium text-gray-700 dark:text-gray-300 mb-1">
              Confirme a licença compatível verificada manualmente (ex.: CC BY 4.0, CC BY-SA 4.0,
              Domínio Público):
            </label>
            <input
              type="text"
              value={manualLicenseDeclaration}
              onChange={e => onChangeManualLicenseDeclaration(e.target.value)}
              maxLength={80}
              placeholder="Ex.: CC BY 4.0"
              className="w-full p-2 rounded border border-amber-400 dark:border-amber-700 bg-white dark:bg-gray-950 text-xs"
            />
          </div>
        )}

        {lic.compatibility === 'incompatible' && (
          <div>
            <label className="block text-[11px] font-medium text-red-800 dark:text-red-200 mb-1">
              Licença restritiva detectada. A importação só é permitida com registro de autorização
              expressa do titular dos direitos (mín. 20 caracteres):
            </label>
            <textarea
              value={authorizationNote}
              onChange={e => onChangeAuthorizationNote(e.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="Descreva a autorização escrita, protocolo, e-mail ou documento que comprova permissão de republicação..."
              className="w-full p-2 rounded border border-red-400 dark:border-red-700 bg-white dark:bg-gray-950 text-xs"
            />
          </div>
        )}

        <label className="flex items-start gap-2 cursor-pointer text-[11px] text-gray-800 dark:text-gray-200">
          <input
            type="checkbox"
            checked={humanReviewed}
            onChange={e => onChangeHumanReviewed(e.target.checked)}
            className="mt-0.5 rounded border-gray-300 text-indigo-600 cursor-pointer"
          />
          <span>
            Revisei integralmente o texto, o título, as imagens e a formatação deste rascunho antes
            da publicação.
          </span>
        </label>

        <label className="flex items-start gap-2 cursor-pointer text-[11px] text-gray-800 dark:text-gray-200">
          <input
            type="checkbox"
            checked={attributionConfirmed}
            onChange={e => onChangeAttributionConfirmed(e.target.checked)}
            className="mt-0.5 rounded border-gray-300 text-indigo-600 cursor-pointer"
          />
          <span>
            Confirmo que a atribuição de autoria original ({draft.originalAuthor}), fonte (
            {draft.sourceName}) e licença está preservada conforme as regras aplicáveis.
          </span>
        </label>
      </div>
    </div>
  );
};
