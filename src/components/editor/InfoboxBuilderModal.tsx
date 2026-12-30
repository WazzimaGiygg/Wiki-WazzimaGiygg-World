import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Code2,
  Compass,
  ExternalLink,
  Eye,
  Info,
  PanelRight,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  buildInfoboxWikitext,
  CustomInfoboxField,
  getInfoboxTypeById,
  INFOBOX_CATEGORIES,
  INFOBOX_TYPES,
  InfoboxCategoryId,
  InfoboxTypeDef,
} from '../../core/infoboxTypes';
import { parseWikitext } from '../../core/parser';

type ModalMode = 'user' | 'software' | 'catalog' | 'tutorial';

interface InfoboxBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (wikitext: string) => void;
  onNavigateToHelp: () => void;
  isUserNamespacePage: boolean;
  pageTitle: string;
  currentUser: {
    isAnonymous: boolean;
    username: string;
    email?: string | null;
    uid: string;
    avatarUrl?: string | null;
    isBureaucrat?: boolean;
    isAdmin?: boolean;
    userTalkSlug?: string | null;
  };
  existingPages?: Set<string>;
}

function buildInitialUserValues(
  currentUser: InfoboxBuilderModalProps['currentUser']
): Record<string, string> {
  return {
    nome: currentUser.isAnonymous ? '' : currentUser.username,
    subtitulo: 'Colaborador(a) do WikiWazzimaGiygg',
    foto: currentUser.avatarUrl || '',
    legenda: '',
    usuario: currentUser.isAnonymous ? '' : currentUser.username,
    email: currentUser.email || '',
    uid: currentUser.isAnonymous ? '' : `\`${currentUser.uid}\``,
    funcao: currentUser.isBureaucrat
      ? 'Burocrata'
      : currentUser.isAdmin
      ? 'Administrador'
      : 'Colaborador Registrado',
    especialidade: '',
    idiomas: 'Português',
    localizacao: '',
    discussao: currentUser.userTalkSlug ? `[[${currentUser.userTalkSlug}|Discussão]]` : '',
    site: '',
    status: 'Ativo',
    biografia: '',
  };
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const InfoboxBuilderModal: React.FC<InfoboxBuilderModalProps> = ({
  isOpen,
  onClose,
  onInsert,
  onNavigateToHelp,
  isUserNamespacePage,
  pageTitle,
  currentUser,
  existingPages,
}) => {
  const [mode, setMode] = useState<ModalMode>(() => (isUserNamespacePage ? 'user' : 'software'));
  const [selectedTypeId, setSelectedTypeId] = useState<string>(() =>
    isUserNamespacePage ? 'user' : 'software'
  );
  const [selectedCategory, setSelectedCategory] = useState<InfoboxCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [includeEmpty, setIncludeEmpty] = useState(false);
  const [syntaxStyle, setSyntaxStyle] = useState<'infobox' | 'info'>('infobox');
  const [previewTab, setPreviewTab] = useState<'visual' | 'code'>('visual');
  const [customFieldsByType, setCustomFieldsByType] = useState<
    Record<string, CustomInfoboxField[]>
  >({});

  const [valuesByType, setValuesByType] = useState<Record<string, Record<string, string>>>(() => ({
    user: buildInitialUserValues(currentUser),
    software: { nome: pageTitle },
  }));

  // Reset mode nicely when opened on a different namespace
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const activeTypeDef: InfoboxTypeDef = useMemo(() => {
    return getInfoboxTypeById(selectedTypeId) || INFOBOX_TYPES[0];
  }, [selectedTypeId]);

  const currentValues = useMemo(() => {
    return valuesByType[activeTypeDef.id] ?? (activeTypeDef.id !== 'user' ? { nome: pageTitle } : {});
  }, [valuesByType, activeTypeDef.id, pageTitle]);

  const currentCustomFields = customFieldsByType[activeTypeDef.id] || [];

  const filteredCatalogTypes = useMemo(() => {
    const q = normalizeSearch(searchQuery);
    return INFOBOX_TYPES.filter(t => {
      if (selectedCategory !== 'all' && t.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = normalizeSearch(
        [t.label, t.shortLabel, t.infoboxName, t.infoTemplateName || '', ...t.keywords, ...t.aliases].join(
          ' '
        )
      );
      return haystack.includes(q);
    });
  }, [selectedCategory, searchQuery]);

  const generatedWikitext = useMemo(() => {
    return buildInfoboxWikitext(activeTypeDef, currentValues, {
      includeEmpty,
      syntax: syntaxStyle,
      fallbackTitle: pageTitle || activeTypeDef.defaultTitle,
      customFields: currentCustomFields,
    });
  }, [activeTypeDef, currentValues, includeEmpty, syntaxStyle, pageTitle, currentCustomFields]);

  const visualPreviewHtml = useMemo(() => {
    if (previewTab !== 'visual' || mode === 'tutorial') return '';
    return parseWikitext(generatedWikitext, existingPages || new Set(), {
      pageTitle: pageTitle || activeTypeDef.defaultTitle,
    }).html;
  }, [previewTab, mode, generatedWikitext, existingPages, pageTitle, activeTypeDef.defaultTitle]);

  const groupedFields = useMemo(() => {
    const map = new Map<string, typeof activeTypeDef.fields>();
    for (const f of activeTypeDef.fields) {
      const list = map.get(f.section) || [];
      list.push(f);
      map.set(f.section, list);
    }
    return Array.from(map.entries());
  }, [activeTypeDef]);

  if (!isOpen) return null;

  const selectType = (typeId: string) => {
    setSelectedTypeId(typeId);
    setValuesByType(prev => {
      if (prev[typeId]) return prev;
      if (typeId === 'user') return { ...prev, user: buildInitialUserValues(currentUser) };
      return { ...prev, [typeId]: { nome: pageTitle } };
    });
    if (typeId === 'user') setMode('user');
    else if (typeId === 'software') setMode('software');
    else setMode('catalog');
  };

  const handleFieldChange = (key: string, value: string) => {
    setValuesByType(prev => ({
      ...prev,
      [activeTypeDef.id]: {
        ...(prev[activeTypeDef.id] ?? (activeTypeDef.id !== 'user' ? { nome: pageTitle } : {})),
        [key]: value,
      },
    }));
  };

  const handleFillExample = () => {
    if (activeTypeDef.id === 'user') {
      const exampleUser = {
        ...activeTypeDef.exampleValues,
        nome: currentUser.isAnonymous ? 'Maria Silva' : currentUser.username,
        foto: currentUser.avatarUrl || '/assets/aistudio/image_19fe7a14.png',
        usuario: currentUser.isAnonymous ? 'Maria Silva' : currentUser.username,
        email: currentUser.email || 'contato@exemplo.com',
        uid: currentUser.isAnonymous ? '`uid_exemplo_123`' : `\`${currentUser.uid}\``,
        funcao: currentUser.isBureaucrat
          ? 'Burocrata'
          : currentUser.isAdmin
          ? 'Administrador'
          : 'Colaborador Registrado',
        discussao: currentUser.userTalkSlug
          ? `[[${currentUser.userTalkSlug}|Discussão]]`
          : '[[Discussão_Usuário:Maria_Silva|Enviar mensagem]]',
      };
      setValuesByType(prev => ({ ...prev, user: exampleUser }));
      return;
    }

    setValuesByType(prev => ({
      ...prev,
      [activeTypeDef.id]: {
        ...activeTypeDef.exampleValues,
        nome: activeTypeDef.exampleValues.nome || pageTitle,
      },
    }));
  };

  const handleClearFields = () => {
    const emptyValues: Record<string, string> =
      activeTypeDef.id === 'user' ? {} : { nome: pageTitle };
    setValuesByType(prev => ({
      ...prev,
      [activeTypeDef.id]: emptyValues,
    }));
    setCustomFieldsByType(prev => ({
      ...prev,
      [activeTypeDef.id]: [],
    }));
  };

  const handleAddCustomField = () => {
    setCustomFieldsByType(prev => ({
      ...prev,
      [activeTypeDef.id]: [...(prev[activeTypeDef.id] || []), { param: '', value: '' }],
    }));
  };

  const handleUpdateCustomField = (
    idx: number,
    patch: Partial<CustomInfoboxField>
  ) => {
    setCustomFieldsByType(prev => {
      const list = [...(prev[activeTypeDef.id] || [])];
      list[idx] = { ...list[idx], ...patch };
      return { ...prev, [activeTypeDef.id]: list };
    });
  };

  const handleRemoveCustomField = (idx: number) => {
    setCustomFieldsByType(prev => {
      const list = [...(prev[activeTypeDef.id] || [])];
      list.splice(idx, 1);
      return { ...prev, [activeTypeDef.id]: list };
    });
  };

  const handleInsert = () => {
    onInsert(generatedWikitext);
    onClose();
  };

  const showingCatalogPicker = mode === 'catalog';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="infobox-builder-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#1a1f2c] border border-gray-300 dark:border-gray-700 rounded-lg shadow-2xl max-w-5xl w-full my-4 sm:my-6 overflow-hidden text-gray-900 dark:text-gray-100 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-3.5 sm:p-4 bg-[#f8f9fa] dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/50 rounded text-purple-700 dark:text-purple-300 shrink-0">
              <PanelRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="infobox-builder-title" className="font-serif font-bold text-base truncate">
                Assistente de Infobox ({INFOBOX_TYPES.length} tipos)
              </h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                Crie fichas laterais para usuários, software, pessoas, países, obras culturais, ciência e mais.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar assistente de Infobox"
            className="p-1.5 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 px-3 sm:px-4 pt-1.5 text-xs shrink-0 gap-1">
          <button
            type="button"
            onClick={() => selectType('user')}
            className={`px-3 py-2 font-medium border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 ${
              mode === 'user'
                ? 'border-purple-600 text-purple-700 dark:text-purple-300'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>Usuário</span>
          </button>

          <button
            type="button"
            onClick={() => selectType('software')}
            className={`px-3 py-2 font-medium border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 ${
              mode === 'software'
                ? 'border-purple-600 text-purple-700 dark:text-purple-300'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span>Software</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('catalog')}
            className={`px-3 py-2 font-medium border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 ${
              mode === 'catalog'
                ? 'border-purple-600 text-purple-700 dark:text-purple-300'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Mais Tipos ({INFOBOX_TYPES.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('tutorial')}
            className={`px-3 py-2 font-medium border-b-2 cursor-pointer transition-colors flex items-center gap-1.5 ${
              mode === 'tutorial'
                ? 'border-purple-600 text-purple-700 dark:text-purple-300'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Tutorial</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-4 overflow-y-auto flex-1 text-xs space-y-4">
          {mode === 'tutorial' ? (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded space-y-1.5">
                <h4 className="font-bold text-sm text-gray-900 dark:text-gray-100">
                  Como usar o Infobox em 4 passos simples
                </h4>
                <ol className="list-decimal pl-5 space-y-1 text-gray-700 dark:text-gray-300 leading-relaxed">
                  <li>
                    Escolha <strong>Usuário</strong>, <strong>Software</strong> ou explore os{' '}
                    <strong>{INFOBOX_TYPES.length} tipos</strong> em <em>Mais Tipos</em> (Biografia, País, Município, Livro, Filme, Jogo, Espécie, Planeta, Empresa, Transporte e mais).
                  </li>
                  <li>
                    Preencha os campos desejados ou clique em <strong>Preencher exemplo</strong>. Campos em branco são ocultados automaticamente na leitura.
                  </li>
                  <li>
                    Alterne entre <strong>{`{{Infobox ...}}`}</strong> e <strong>{`{{Info/...}}`}</strong> conforme a convenção do artigo. Ambos são suportados pelo parser.
                  </li>
                  <li>
                    Confira a pré-visualização visual em tempo real e clique em <strong>Inserir Infobox no Artigo</strong>.
                  </li>
                </ol>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 border border-gray-200 dark:border-gray-700 rounded bg-gray-50 dark:bg-gray-900 space-y-1.5">
                  <div className="font-semibold text-gray-900 dark:text-gray-100">
                    Exemplo: Infobox de País (sintaxe em linha ou multilinha)
                  </div>
                  <pre className="text-[11px] font-mono text-[#0645ad] dark:text-[#6ba4ff] whitespace-pre-wrap">{`{{Info/País
| nome = Brasil
| lema = Ordem e Progresso
| capital = Brasília
| idioma_oficial = Português
| população = 203 milhões hab.
| moeda = Real (BRL)
}}`}</pre>
                </div>

                <div className="p-3 border border-gray-200 dark:border-gray-700 rounded bg-gray-50 dark:bg-gray-900 space-y-1.5">
                  <div className="font-semibold text-gray-900 dark:text-gray-100">
                    Seções, imagens e formatação automática
                  </div>
                  <pre className="text-[11px] font-mono text-[#0645ad] dark:text-[#6ba4ff] whitespace-pre-wrap">{`{{Infobox livro
| nome = Dom Casmurro
| capa = Ficheiro:Capa.jpg
| seção = Publicação
| autor = [[Machado de Assis]]
| lançamento = 1899
| gênero = ''Romance realista''
}}`}</pre>
                </div>
              </div>

              <div className="p-3 border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 rounded text-[11px] text-amber-900 dark:text-amber-200 space-y-1">
                <div className="font-semibold">Recursos avançados suportados pelo parser:</div>
                <ul className="list-disc pl-5 space-y-0.5">
                  <li>E-mails viram links <code>mailto:</code> e URLs <code>https://</code> viram links externos automaticamente.</li>
                  <li>Suporte a <code>[[Ligação_Interna|Rótulo]]</code>, <code>'''negrito'''</code>, <code>''itálico''</code>, <code>&lt;br/&gt;</code> e código <code>`inline`</code>.</li>
                  <li>Suporte a imagens secundárias (<code>brasão</code>, <code>mapa</code>) e divisórias de seção (<code>| seção = Título</code>).</li>
                  <li>Predefinições aninhadas dentro de campos e chamadas em uma única linha agora são analisadas corretamente.</li>
                </ul>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateToHelp();
                  }}
                  className="text-xs text-[#0645ad] dark:text-[#6ba4ff] hover:underline flex items-center gap-1 cursor-pointer font-medium"
                >
                  <span>Abrir página completa: Ajuda:Infobox</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Catalog Type Picker when in "Mais Tipos" mode */}
              {showingCatalogPicker && (
                <div className="p-3 border border-gray-200 dark:border-gray-700 rounded bg-gray-50/80 dark:bg-gray-900/50 space-y-2.5">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Buscar tipo de infobox (ex: país, filme, jogo, espécie, IA, metrô)..."
                        aria-label="Buscar tipo de infobox"
                        className="w-full pl-8 pr-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <select
                      value={selectedCategory}
                      onChange={e => setSelectedCategory(e.target.value as InfoboxCategoryId | 'all')}
                      aria-label="Filtrar categoria de infobox"
                      className="px-2.5 py-1.5 border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-xs"
                    >
                      <option value="all">Todas as categorias ({INFOBOX_TYPES.length})</option>
                      {INFOBOX_CATEGORIES.map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label} ({INFOBOX_TYPES.filter(t => t.category === cat.id).length})
                        </option>
                      ))}
                    </select>
                  </div>

                  {filteredCatalogTypes.length === 0 ? (
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 py-2 text-center">
                      Nenhum tipo encontrado para "{searchQuery}".
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-40 overflow-y-auto pr-1">
                      {filteredCatalogTypes.map(typeDef => {
                        const isSelected = typeDef.id === activeTypeDef.id;
                        return (
                          <button
                            key={typeDef.id}
                            type="button"
                            onClick={() => {
                              setSelectedTypeId(typeDef.id);
                              setValuesByType(prev =>
                                prev[typeDef.id]
                                  ? prev
                                  : {
                                      ...prev,
                                      [typeDef.id]:
                                        typeDef.id === 'user'
                                          ? buildInitialUserValues(currentUser)
                                          : { nome: pageTitle },
                                    }
                              );
                            }}
                            className={`text-left px-2.5 py-1.5 rounded border text-[11px] transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-500 text-purple-900 dark:text-purple-100 font-semibold'
                                : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:border-purple-400 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <div className="truncate">{typeDef.shortLabel}</div>
                            <div className="text-[9.5px] opacity-65 truncate">
                              {typeDef.badgeLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Active type toolbar */}
              <div className="p-2.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2 text-[11px] text-blue-900 dark:text-blue-200 min-w-0">
                  <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="font-semibold">
                      {activeTypeDef.label}{' '}
                      <span className="font-normal opacity-80">
                        ({activeTypeDef.fields.length} campos padrão)
                      </span>
                    </div>
                    <div className="opacity-85">
                      URLs e e-mails viram links clicáveis automaticamente. Suporta{' '}
                      <code>[[Página|Texto]]</code>, negrito e itálico.
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleClearFields}
                    className="px-2 py-1 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded font-medium text-[11px] flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Limpar</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFillExample}
                    className="px-2.5 py-1 bg-white dark:bg-gray-900 border border-blue-300 dark:border-blue-700 text-[#0645ad] dark:text-[#6ba4ff] rounded font-medium text-[11px] flex items-center gap-1 hover:bg-blue-50 dark:hover:bg-blue-950 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {activeTypeDef.id === 'user' ? 'Preencher com meus dados' : 'Preencher exemplo'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Split Layout: Form + Live Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Left: Form */}
                <div className="lg:col-span-7 space-y-4">
                  {groupedFields.map(([sectionTitle, sectionFields]) => (
                    <div key={sectionTitle} className="space-y-2">
                      <h4 className="font-semibold text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800 pb-1">
                        {sectionTitle}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {sectionFields.map(field => {
                          const inputId = `infobox-field-${activeTypeDef.id}-${field.key}`;
                          const value = currentValues[field.key] ?? '';
                          return (
                            <div
                              key={field.key}
                              className={field.fullWidth ? 'sm:col-span-2' : undefined}
                            >
                              <label
                                htmlFor={inputId}
                                className="block text-[11px] font-semibold mb-1 text-gray-700 dark:text-gray-300"
                              >
                                {field.label}{' '}
                                <code className="font-mono font-normal text-[10px] opacity-70">
                                  ({field.param})
                                </code>
                              </label>
                              {field.inputType === 'textarea' ? (
                                <textarea
                                  id={inputId}
                                  rows={2}
                                  value={value}
                                  onChange={e => handleFieldChange(field.key, e.target.value)}
                                  placeholder={field.placeholder}
                                  className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                                />
                              ) : (
                                <input
                                  id={inputId}
                                  type={field.inputType || 'text'}
                                  value={value}
                                  onChange={e => handleFieldChange(field.key, e.target.value)}
                                  placeholder={field.placeholder}
                                  className={`w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-xs focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                                    field.inputType === 'url' ||
                                    ['logo', 'foto', 'imagem', 'uid', 'discussao', 'brasao'].includes(
                                      field.key
                                    )
                                      ? 'font-mono'
                                      : ''
                                  }`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {/* Custom Extra Fields */}
                  <div className="space-y-2 pt-1 border-t border-gray-200 dark:border-gray-800">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[11px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Campos personalizados (Opcional)
                      </span>
                      <button
                        type="button"
                        onClick={handleAddCustomField}
                        className="px-2 py-1 text-[11px] border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Adicionar campo</span>
                      </button>
                    </div>
                    {currentCustomFields.map((cf, idx) => (
                      <div key={idx} className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={cf.param}
                          onChange={e => handleUpdateCustomField(idx, { param: e.target.value })}
                          placeholder="nome_do_campo"
                          aria-label={`Nome do campo personalizado ${idx + 1}`}
                          className="w-2/5 px-2 py-1.5 border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-900 font-mono text-xs"
                        />
                        <input
                          type="text"
                          value={cf.value}
                          onChange={e => handleUpdateCustomField(idx, { value: e.target.value })}
                          placeholder="Valor do campo"
                          aria-label={`Valor do campo personalizado ${idx + 1}`}
                          className="flex-1 px-2 py-1.5 border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomField(idx)}
                          aria-label={`Remover campo personalizado ${idx + 1}`}
                          className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Options & Live Preview */}
                <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-0">
                  <div className="p-2.5 border border-gray-200 dark:border-gray-700 rounded bg-gray-50 dark:bg-gray-900/50 space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer text-[11px] text-gray-700 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={includeEmpty}
                        onChange={e => setIncludeEmpty(e.target.checked)}
                        className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                      />
                      <span>Incluir campos em branco como modelo</span>
                    </label>

                    {activeTypeDef.infoTemplateName && (
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-gray-600 dark:text-gray-400">Sintaxe:</span>
                        <button
                          type="button"
                          onClick={() => setSyntaxStyle('infobox')}
                          className={`px-2 py-0.5 rounded border cursor-pointer font-mono text-[10.5px] ${
                            syntaxStyle === 'infobox'
                              ? 'bg-purple-100 dark:bg-purple-900/50 border-purple-500 text-purple-900 dark:text-purple-100'
                              : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                          }`}
                        >
                          {`{{Infobox ${activeTypeDef.infoboxName}}}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSyntaxStyle('info')}
                          className={`px-2 py-0.5 rounded border cursor-pointer font-mono text-[10.5px] ${
                            syntaxStyle === 'info'
                              ? 'bg-purple-100 dark:bg-purple-900/50 border-purple-500 text-purple-900 dark:text-purple-100'
                              : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                          }`}
                        >
                          {`{{${activeTypeDef.infoTemplateName}}}`}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Preview Toggle */}
                  <div className="border border-gray-200 dark:border-gray-700 rounded overflow-hidden bg-white dark:bg-gray-900">
                    <div className="flex border-b border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPreviewTab('visual')}
                        className={`flex-1 py-1.5 px-2 font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          previewTab === 'visual'
                            ? 'bg-white dark:bg-gray-900 text-purple-700 dark:text-purple-300'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Prévia visual</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTab('code')}
                        className={`flex-1 py-1.5 px-2 font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          previewTab === 'code'
                            ? 'bg-white dark:bg-gray-900 text-purple-700 dark:text-purple-300'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
                        }`}
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>Código wikitexto</span>
                      </button>
                    </div>

                    <div className="p-3 max-h-[380px] overflow-y-auto">
                      {previewTab === 'visual' ? (
                        <div
                          className="flex justify-center [&_.infobox]:float-none! [&_.infobox]:ml-0! [&_.infobox]:mb-0!"
                          dangerouslySetInnerHTML={{ __html: visualPreviewHtml }}
                        />
                      ) : (
                        <pre className="text-[11px] text-[#0645ad] dark:text-[#6ba4ff] font-mono whitespace-pre-wrap break-all">
                          {generatedWikitext}
                        </pre>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-4 bg-gray-50 dark:bg-gray-900/60 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer text-xs"
          >
            {mode === 'tutorial' ? 'Fechar' : 'Cancelar'}
          </button>
          {mode !== 'tutorial' && (
            <button
              type="button"
              onClick={handleInsert}
              className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded font-medium shadow-xs flex items-center gap-1.5 cursor-pointer text-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Inserir Infobox no Artigo</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
