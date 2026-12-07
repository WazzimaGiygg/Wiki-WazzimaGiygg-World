import React, { useState, useEffect, useRef } from 'react';
import { FilePlus2, X, AlertCircle, Edit3, Eye, ArrowRight, DownloadCloud, FileSpreadsheet } from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import { slugify } from '../core/parser';

interface CreateArticleModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const NAMESPACE_OPTIONS = [
  { prefix: '', label: 'Artigo (Domínio Principal)' },
  { prefix: 'Ajuda:', label: 'Ajuda:' },
  { prefix: 'Predefinição:', label: 'Predefinição:' },
  { prefix: 'Categoria:', label: 'Categoria:' },
  { prefix: 'Wiki:', label: 'Wiki:' },
  { prefix: 'Manual:', label: 'Manual:' },
];

export const CreateArticleModal: React.FC<CreateArticleModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, isAdmin, isBureaucrat, existingPageSlugs, navigateToPage } = useWiki();
  const canImport = !currentUser.isAnonymous && !currentUser.isBlocked && (isAdmin || isBureaucrat);
  const [title, setTitle] = useState('');
  const [namespacePrefix, setNamespacePrefix] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setNamespacePrefix('');
      setError(null);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || currentUser.isAnonymous) return null;

  const trimmed = title.trim();
  const hasExplicitPrefix = /^(?:Ajuda|Predefinição|Predefinicao|Template|Categoria|Category|Wiki|Manual|Usuário|User|Discussão|Talk):/i.test(
    trimmed
  );
  const fullTargetTitle = trimmed
    ? hasExplicitPrefix || !namespacePrefix
      ? trimmed
      : `${namespacePrefix}${trimmed}`
    : '';
  const candidateSlug = fullTargetTitle ? slugify(fullTargetTitle) : '';
  const alreadyExists = Boolean(candidateSlug && existingPageSlugs.has(candidateSlug));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) {
      setError('Informe o título do novo artigo.');
      return;
    }
    if (/[#<>[\]|{}]/.test(trimmed)) {
      setError('O título contém caracteres inválidos do MediaWiki (#, <, >, [, ], |, {, }).');
      return;
    }
    if (candidateSlug.length > 200) {
      setError('O título excede o limite de 200 caracteres.');
      return;
    }

    onClose();
    navigateToPage(candidateSlug, 'edit');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-article-modal-title"
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded shadow-xl overflow-hidden text-xs"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#f8f9fa] dark:bg-gray-900 border-b border-[#a2a9b1] dark:border-gray-700 flex items-center justify-between">
          <h2
            id="create-article-modal-title"
            className="text-base font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2"
          >
            <FilePlus2 className="w-4 h-4 text-[#3366cc] dark:text-[#6ba4ff]" />
            <span>Inserir novo artigo</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-200/70 dark:hover:bg-gray-800 cursor-pointer"
            aria-label="Fechar janela"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
            Logado como <strong>{currentUser.username}</strong>. Digite o título da nova página para abrir o editor wikitexto diretamente.
          </p>

          <div className="space-y-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Espaço nominal
              </label>
              <select
                value={namespacePrefix}
                onChange={e => {
                  setNamespacePrefix(e.target.value);
                  setError(null);
                }}
                className="w-full p-2 bg-white dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-xs text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc]"
              >
                {NAMESPACE_OPTIONS.map(opt => (
                  <option key={opt.label} value={opt.prefix}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-article-title-input"
                className="block font-semibold text-gray-700 dark:text-gray-300 mb-1"
              >
                Título do artigo
              </label>
              <input
                ref={inputRef}
                id="new-article-title-input"
                type="text"
                value={title}
                onChange={e => {
                  setTitle(e.target.value);
                  setError(null);
                }}
                placeholder="Ex: Estrada de Ferro Sorocabana"
                className="w-full p-2 bg-white dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-sm text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-[#3366cc] focus:ring-1 focus:ring-[#3366cc]"
              />
            </div>

            {candidateSlug && (
              <div className="px-2.5 py-1.5 rounded bg-[#f8f9fa] dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-400 flex items-center justify-between gap-2">
                <span>Endereço no wiki:</span>
                <code className="font-mono text-[#0645ad] dark:text-[#6ba4ff] truncate">
                  #/wiki/{candidateSlug}
                </code>
              </div>
            )}

            {alreadyExists && (
              <div className="p-3 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-950 dark:text-amber-200 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Já existe uma página registrada com o identificador{' '}
                    <strong className="font-mono">{candidateSlug}</strong>. Você pode visualizá-la ou editá-la diretamente.
                  </span>
                </div>
                <div className="flex items-center gap-2 pl-6">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigateToPage(candidateSlug, 'view');
                    }}
                    className="px-2.5 py-1 rounded bg-white dark:bg-gray-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Ler existente</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigateToPage(candidateSlug, 'edit');
                    }}
                    className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Editar existente</span>
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="p-2.5 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/35 text-red-800 dark:text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
            {canImport && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigateToPage('Especial:Importar_artigos');
                  }}
                  className="text-[11px] text-[#0645ad] dark:text-[#6ba4ff] hover:underline inline-flex items-center gap-1 cursor-pointer font-medium"
                >
                  <DownloadCloud className="w-3.5 h-3.5 shrink-0" />
                  <span>Importar artigo da web</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigateToPage('Especial:Importar_dados');
                  }}
                  className="text-[11px] text-[#0645ad] dark:text-[#6ba4ff] hover:underline inline-flex items-center gap-1 cursor-pointer font-medium"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                  <span>Importar dados gerais</span>
                </button>
              </div>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!trimmed || alreadyExists}
                className="px-3.5 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <span>Criar e editar artigo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
