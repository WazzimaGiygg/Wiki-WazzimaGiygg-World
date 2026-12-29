import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string[]; description: string }> = [
  { keys: ['/'], description: 'Focar busca global' },
  { keys: ['Ctrl', 'K'], description: 'Abrir busca global de qualquer página' },
  { keys: ['Alt', 'H'], description: 'Abrir histórico de navegação' },
  { keys: ['Alt', 'D'], description: 'Alternar modo claro e escuro' },
  { keys: ['Alt', 'M'], description: 'Mostrar ou ocultar menu lateral' },
  { keys: ['Alt', 'P'], description: 'Ir para a página principal' },
  { keys: ['Alt', 'E'], description: 'Editar o artigo atual' },
  { keys: ['?'], description: 'Exibir este guia de atalhos' },
  { keys: ['Esc'], description: 'Fechar menus, busca ou janelas abertas' },
];

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="print:hidden fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#1a1f2c] border border-[#a2a9b1] dark:border-gray-700 rounded-md shadow-xl overflow-hidden text-xs"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-[#f8f9fa] dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
          <h2
            id="shortcuts-modal-title"
            className="font-serif font-bold text-base text-gray-900 dark:text-gray-100 flex items-center gap-2"
          >
            <Keyboard className="w-4 h-4 text-[#0645ad] dark:text-[#6ba4ff]" />
            <span>Atalhos de teclado</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia de atalhos"
            className="p-1.5 rounded text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4">
          <ul className="divide-y divide-gray-200 dark:divide-gray-800">
            {SHORTCUTS.map(item => (
              <li
                key={item.description}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <span className="text-gray-800 dark:text-gray-200">{item.description}</span>
                <span className="flex items-center gap-1 shrink-0">
                  {item.keys.map((key, idx) => (
                    <React.Fragment key={key}>
                      {idx > 0 && <span className="text-gray-500 text-[10px]">+</span>}
                      <kbd className="px-2 py-0.5 font-mono text-[11px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 border border-gray-300 dark:border-gray-600 rounded">
                        {key}
                      </kbd>
                    </React.Fragment>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-gray-600 dark:text-gray-400">
            Os atalhos de uma tecla ficam desativados automaticamente enquanto você digita em campos de texto ou no editor.
          </p>
        </div>
      </div>
    </div>
  );
};
