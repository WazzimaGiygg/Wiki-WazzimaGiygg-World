import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Database,
  ExternalLink,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FileUp,
  Layers,
  Loader2,
  Lock,
  LogIn,
  Play,
  ShieldAlert,
  Sparkles,
  Table2,
  Trash2,
} from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import { parseWikitext } from '../core/parser';
import { PageNamespace } from '../types/wiki';
import {
  BatchImportResultItem,
  convertGeneralDataToDrafts,
  GeneralDataDraftPage,
  GeneralDataFormat,
  GeneralImportMode,
  importGeneralDataPagesBatch,
  inspectGeneralData,
} from '../services/generalDataImportService';

const FORMAT_LABELS: Record<GeneralDataFormat, string> = {
  auto: 'Detecção automática',
  csv: 'Planilha CSV / TSV',
  json: 'JSON estruturado / Lote',
  mediawiki_xml: 'MediaWiki XML (<page>)',
  markdown: 'Markdown (.md)',
  text: 'Texto estruturado (.txt)',
};

const NAMESPACE_OPTIONS: Array<{ value: PageNamespace; label: string }> = [
  { value: 'Main', label: 'Artigos (Principal)' },
  { value: 'Wiki', label: 'Wiki:' },
  { value: 'Help', label: 'Ajuda:' },
  { value: 'Template', label: 'Predefinição:' },
  { value: 'Category', label: 'Categoria:' },
];

const SAMPLE_CSV = `Título,Região,Ano,Categoria,Resumo
Estrada de Ferro Sorocabana,São Paulo,1875,Infraestrutura,"Ferrovia histórica paulista fundamental para o transporte cafeeiro e industrial."
Observatório Nacional,Rio de Janeiro,1827,Ciência e Tecnologia,"Instituição científica dedicada à astronomia, geofísica e metrologia do tempo."
Reserva Mamirauá,Amazonas,1990,Meio Ambiente,"Unidade de conservação de várzea reconhecida internacionalmente pela pesquisa de biodiversidade."`;

const SAMPLE_JSON = `[
  {
    "title": "Projeto Amazônia Conectada",
    "organização": "Consórcio Científico Norte",
    "ano": 2024,
    "categoria": "Ciência e Tecnologia",
    "content": "Iniciativa voltada à implantação de cabos subfluviais de fibra óptica na Bacia Amazônica para integração de centros de pesquisa e ensino."
  },
  {
    "title": "Arquivo Digital de Cartografia Histórica",
    "organização": "Instituto Geográfico",
    "ano": 2023,
    "categoria": "História e Cultura",
    "content": "Acervo digital aberto contendo mapas topográficos, cartas náuticas e plantas urbanas dos séculos XVIII ao XX."
  }
]`;

const SAMPLE_MARKDOWN = `# Relatório Técnico de Dados Abertos

Este documento apresenta os indicadores consolidados de catalogação e preservação digital.

## Principais Métricas

| Indicador | Valor Atual | Meta |
| --- | --- | --- |
| Acervos indexados | 1.420 | 2.000 |
| Taxa de verificação | 98,4% | 99% |

## Próximas Etapas

1. Validar metadados bibliográficos.
2. Publicar lote de coleções temáticas.

\`\`\`json
{
  "versao": "2.1",
  "status": "publicado"
}
\`\`\``;

export const SpecialImportGeneralData: React.FC = () => {
  const {
    currentUser,
    isAdmin,
    isBureaucrat,
    existingPageSlugs,
    loginWithGoogle,
    navigateToPage,
  } = useWiki();

  const canImport = !currentUser.isAnonymous && !currentUser.isBlocked && (isAdmin || isBureaucrat);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Input data & format
  const [rawInput, setRawInput] = useState('');
  const [fileName, setFileName] = useState('');
  const [selectedFormat, setSelectedFormat] = useState<GeneralDataFormat>('auto');
  const [importMode, setImportMode] = useState<GeneralImportMode>('single_article');

  // Target metadata & column mapping
  const [baseTitle, setBaseTitle] = useState('Conjunto de Dados Importados');
  const [targetNamespace, setTargetNamespace] = useState<PageNamespace>('Main');
  const [categoriesInput, setCategoriesInput] = useState('Dados Importados');
  const [editSummary, setEditSummary] = useState('');
  const [includeJsonAppendix, setIncludeJsonAppendix] = useState(true);
  const [overwriteDuplicates, setOverwriteDuplicates] = useState(false);

  const [titleColumn, setTitleColumn] = useState('');
  const [contentColumn, setContentColumn] = useState('');
  const [categoryColumn, setCategoryColumn] = useState('');
  const [summaryColumn, setSummaryColumn] = useState('');

  // Preview & generated drafts
  const [drafts, setDrafts] = useState<GeneralDataDraftPage[]>([]);
  const [selectedDraftIndex, setSelectedDraftIndex] = useState(0);
  const [previewMode, setPreviewMode] = useState<'rendered' | 'wikitext'>('rendered');
  const [parseError, setParseError] = useState<string | null>(null);

  // Execution state
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; currentTitle: string } | null>(null);
  const [results, setResults] = useState<BatchImportResultItem[]>([]);
  const [importError, setImportError] = useState<string | null>(null);

  const inspection = useMemo(() => {
    if (!rawInput.trim()) return null;
    try {
      return inspectGeneralData(rawInput, selectedFormat, fileName || undefined);
    } catch {
      return null;
    }
  }, [rawInput, selectedFormat, fileName]);

  const inspectionError = useMemo(() => {
    if (!rawInput.trim()) return null;
    try {
      inspectGeneralData(rawInput, selectedFormat, fileName || undefined);
      return null;
    } catch (err: unknown) {
      return err instanceof Error ? err.message : 'Formato inválido para o conteúdo informado.';
    }
  }, [rawInput, selectedFormat, fileName]);

  const activeDraft = drafts[selectedDraftIndex] || null;

  const renderedPreview = useMemo(() => {
    if (!activeDraft || previewMode !== 'rendered') return null;
    return parseWikitext(activeDraft.wikitext);
  }, [activeDraft, previewMode]);

  const handleFileSelected = async (file: File) => {
    if (file.size > 4 * 1024 * 1024) {
      setParseError('O arquivo excede o limite de 4 MB para importação direta no navegador.');
      return;
    }
    try {
      const text = await file.text();
      setFileName(file.name);
      setRawInput(text);
      setParseError(null);
      setImportError(null);
      setResults([]);
      setDrafts([]);

      const cleanBase = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (cleanBase) {
        setBaseTitle(cleanBase.charAt(0).toUpperCase() + cleanBase.slice(1));
      }

      try {
        const info = inspectGeneralData(text, selectedFormat, file.name);
        if (info.suggestedTitleColumn) setTitleColumn(info.suggestedTitleColumn);
        if (info.suggestedContentColumn) setContentColumn(info.suggestedContentColumn);
        if (info.suggestedCategoryColumn) setCategoryColumn(info.suggestedCategoryColumn);
        if (info.suggestedSummaryColumn) setSummaryColumn(info.suggestedSummaryColumn);
        if (info.detectedFormat === 'mediawiki_xml') {
          setImportMode('batch_pages');
        }
      } catch {
        // Inspection error displayed automatically
      }
    } catch {
      setParseError('Não foi possível ler o arquivo selecionado.');
    }
  };

  const handleLoadSample = (kind: 'csv' | 'json' | 'md') => {
    setResults([]);
    setDrafts([]);
    setParseError(null);
    setImportError(null);
    if (kind === 'csv') {
      setFileName('acervo_historico.csv');
      setSelectedFormat('csv');
      setRawInput(SAMPLE_CSV);
      setBaseTitle('Registro Histórico Nacional');
      setTitleColumn('Título');
      setContentColumn('Resumo');
      setCategoryColumn('Categoria');
      setSummaryColumn('');
      setImportMode('batch_pages');
    } else if (kind === 'json') {
      setFileName('projetos_digitais.json');
      setSelectedFormat('json');
      setRawInput(SAMPLE_JSON);
      setBaseTitle('Projetos Digitais Catalogados');
      setTitleColumn('title');
      setContentColumn('content');
      setCategoryColumn('categoria');
      setSummaryColumn('');
      setImportMode('batch_pages');
    } else {
      setFileName('relatorio_dados_abertos.md');
      setSelectedFormat('markdown');
      setRawInput(SAMPLE_MARKDOWN);
      setBaseTitle('Relatório Técnico de Dados Abertos');
      setImportMode('single_article');
    }
  };

  const handleGenerateDrafts = () => {
    setParseError(null);
    setImportError(null);
    setResults([]);
    try {
      const categories = categoriesInput
        .split(/[,;|]/)
        .map(c => c.trim())
        .filter(Boolean);

      const generated = convertGeneralDataToDrafts(rawInput, {
        format: selectedFormat,
        mode: importMode,
        baseTitle,
        namespace: targetNamespace,
        categories,
        summary: editSummary,
        sourceLabel: fileName || 'Entrada direta',
        titleColumn: titleColumn || inspection?.suggestedTitleColumn,
        contentColumn: contentColumn || inspection?.suggestedContentColumn,
        categoryColumn: categoryColumn || inspection?.suggestedCategoryColumn,
        summaryColumn: summaryColumn || inspection?.suggestedSummaryColumn,
        includeJsonAppendix,
      });

      setDrafts(generated);
      setSelectedDraftIndex(0);
    } catch (err: unknown) {
      setParseError(
        err instanceof Error ? err.message : 'Erro ao converter os dados para Wikitexto.'
      );
      setDrafts([]);
    }
  };

  const handleUpdateDraftField = (field: 'title' | 'wikitext' | 'summary', value: string) => {
    setDrafts(prev =>
      prev.map((d, idx) => (idx === selectedDraftIndex ? { ...d, [field]: value } : d))
    );
  };

  const handleCommitToDatabase = async () => {
    if (!canImport || drafts.length === 0) return;
    setImporting(true);
    setImportError(null);
    setResults([]);
    setProgress({ done: 0, total: drafts.length, currentTitle: drafts[0]?.title || '' });

    try {
      const formatLabel = FORMAT_LABELS[inspection?.detectedFormat || selectedFormat];
      const batchRes = await importGeneralDataPagesBatch({
        drafts,
        user: currentUser,
        overwriteIfExists: overwriteDuplicates,
        formatLabel,
        sourceLabel: fileName || undefined,
        onProgress: (done, total, currentTitle) => {
          setProgress({ done, total, currentTitle });
        },
      });
      setResults(batchRes);
    } catch (err: unknown) {
      setImportError(
        err instanceof Error ? err.message : 'Falha ao gravar páginas importadas no Firestore.'
      );
    } finally {
      setImporting(false);
    }
  };

  // Strict Admin / Bureaucrat Access Gate
  if (!canImport) {
    return (
      <div className="py-4 max-w-3xl">
        <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-3 mb-5">
          <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Lock className="w-6 h-6 text-amber-600" />
            <span>Acesso Restrito — Importação de Dados Gerais</span>
          </h1>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Especial:Importar_dados
          </p>
        </div>

        <div className="p-5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <div className="font-bold text-sm">
                Somente Administradores (Sysops) e Burocratas podem importar dados gerais
              </div>
              <p className="leading-relaxed">
                Por segurança editorial e integridade do banco de dados, a conversão em lote e importação de planilhas CSV/TSV, conjuntos JSON, arquivos MediaWiki XML e documentos estruturados é restrita a contas pertencentes aos grupos{' '}
                <strong>Administradores</strong> ou <strong>Burocratas</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-200 dark:border-amber-900/60">
            {currentUser.isAnonymous ? (
              <button
                type="button"
                onClick={loginWithGoogle}
                className="px-3.5 py-2 bg-[#3366cc] hover:bg-[#254b99] text-white rounded font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar com Conta Google autorizada</span>
              </button>
            ) : (
              <span className="text-[11px] text-amber-900 dark:text-amber-300">
                Sessão atual: <strong>{currentUser.username}</strong>{' '}
                {currentUser.isBlocked
                  ? '(conta bloqueada)'
                  : '(sem permissão de Administrador ou Burocrata)'}
              </span>
            )}
            <button
              type="button"
              onClick={() => navigateToPage('Página_principal')}
              className="px-3 py-2 rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-900 text-amber-950 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 font-medium cursor-pointer"
            >
              Voltar à Página Principal
            </button>
          </div>
        </div>
      </div>
    );
  }

  const importedSuccessCount = results.filter(r => r.status === 'imported' || r.status === 'updated').length;
  const tabularHeaders = inspection?.tabular?.headers || [];

  return (
    <div className="py-2 space-y-5">
      {/* Header */}
      <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-[#3366cc] dark:text-[#6ba4ff]" />
            <span>Importar Dados Gerais</span>
          </h1>
          <span className="px-2.5 py-1 rounded text-[11px] font-semibold bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 border border-purple-300 dark:border-purple-800">
            {isBureaucrat ? 'Burocrata autorizado' : 'Administrador (Sysop) autorizado'}
          </span>
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">
          Converta arquivos e coleções de dados gerais — planilhas <strong>CSV/TSV</strong>, conjuntos{' '}
          <strong>JSON</strong>, exportações <strong>MediaWiki XML</strong>, documentos{' '}
          <strong>Markdown (.md)</strong> e <strong>texto estruturado (.txt)</strong> — em artigos Wiki formatados com{' '}
          <code className="font-mono">{'{{Infobox}}'}</code>, tabelas <code className="font-mono">wikitable</code> e categorias, salvando diretamente no banco de dados Firestore.
        </p>
      </div>

      {/* Step 1: Upload or Paste */}
      <section className="p-4 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#1a1f2c] space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <FileUp className="w-4 h-4 text-[#3366cc] dark:text-[#6ba4ff]" />
            <span>1. Origem dos Dados (Arquivo ou Entrada Direta)</span>
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-gray-500 dark:text-gray-400">Exemplos rápidos:</span>
            <button
              type="button"
              onClick={() => handleLoadSample('csv')}
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 cursor-pointer"
            >
              Exemplo CSV
            </button>
            <button
              type="button"
              onClick={() => handleLoadSample('json')}
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 cursor-pointer"
            >
              Exemplo JSON
            </button>
            <button
              type="button"
              onClick={() => handleLoadSample('md')}
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 cursor-pointer"
            >
              Exemplo Markdown
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.json,.xml,.md,.markdown,.txt"
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) handleFileSelected(f);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded bg-[#3366cc] hover:bg-[#254b99] text-white font-medium inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <FileUp className="w-3.5 h-3.5" />
            <span>Selecionar arquivo (.csv, .tsv, .json, .xml, .md, .txt)</span>
          </button>

          {fileName && (
            <span className="px-2.5 py-1.5 rounded bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 font-mono text-[11px]">
              {fileName}
            </span>
          )}

          {rawInput && (
            <button
              type="button"
              onClick={() => {
                setRawInput('');
                setFileName('');
                setDrafts([]);
                setResults([]);
                setParseError(null);
                setImportError(null);
              }}
              className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 inline-flex items-center gap-1 cursor-pointer ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpar</span>
            </button>
          )}
        </div>

        <textarea
          value={rawInput}
          onChange={e => {
            setRawInput(e.target.value);
            setParseError(null);
          }}
          rows={8}
          placeholder="Cole aqui o conteúdo de uma planilha CSV/TSV, array/objeto JSON, exportação MediaWiki XML (<mediawiki><page>...</page></mediawiki>), documento Markdown ou texto estruturado..."
          className="w-full p-3 font-mono text-[11px] leading-relaxed bg-[#f8f9fa] dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-gray-900 dark:text-gray-100 focus:outline-none focus:border-[#3366cc]"
        />

        {inspection && (
          <div className="p-2.5 rounded bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>{FORMAT_LABELS[inspection.detectedFormat]}:</strong> {inspection.previewNote}
              </span>
            </div>
            {inspection.isFirestoreBackupArchive && isBureaucrat && (
              <button
                type="button"
                onClick={() => navigateToPage('Especial:Banco_de_Dados')}
                className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Database className="w-3 h-3" />
                <span>Abrir Restauração Completa</span>
              </button>
            )}
          </div>
        )}

        {inspectionError && (
          <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{inspectionError}</span>
          </div>
        )}
      </section>

      {/* Step 2: Conversion & Mapping Options */}
      <section className="p-4 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#1a1f2c] space-y-4 text-xs">
        <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-[#3366cc] dark:text-[#6ba4ff]" />
          <span>2. Opções de Conversão para Formato Wiki</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Formato de origem
            </label>
            <select
              value={selectedFormat}
              onChange={e => setSelectedFormat(e.target.value as GeneralDataFormat)}
              className="w-full p-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
            >
              {(Object.keys(FORMAT_LABELS) as GeneralDataFormat[]).map(fmt => (
                <option key={fmt} value={fmt}>
                  {FORMAT_LABELS[fmt]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Modo de geração
            </label>
            <select
              value={importMode}
              onChange={e => setImportMode(e.target.value as GeneralImportMode)}
              className="w-full p-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
            >
              <option value="single_article">Artigo único (Tabela / Ficha completa)</option>
              <option value="batch_pages" disabled={inspection ? !inspection.supportsBatch : false}>
                Múltiplos artigos em lote (1 registro = 1 página Wiki)
              </option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Espaço nominal de destino
            </label>
            <select
              value={targetNamespace}
              onChange={e => setTargetNamespace(e.target.value as PageNamespace)}
              className="w-full p-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
            >
              {NAMESPACE_OPTIONS.map(ns => (
                <option key={ns.value} value={ns.value}>
                  {ns.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Título base / do artigo
            </label>
            <input
              type="text"
              value={baseTitle}
              onChange={e => setBaseTitle(e.target.value)}
              placeholder="Ex: Catálogo de Dados Científicos"
              className="w-full p-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Categorias padrão (separadas por vírgula)
            </label>
            <input
              type="text"
              value={categoriesInput}
              onChange={e => setCategoriesInput(e.target.value)}
              placeholder="Ex: Dados Importados, Ciência e Tecnologia"
              className="w-full p-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Sumário de edição (opcional)
            </label>
            <input
              type="text"
              value={editSummary}
              onChange={e => setEditSummary(e.target.value)}
              placeholder="Descreva a origem ou lote importado..."
              className="w-full p-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
            />
          </div>
        </div>

        {/* Column mapping for batch CSV/JSON */}
        {importMode === 'batch_pages' && tabularHeaders.length > 0 && (
          <div className="p-3 rounded bg-[#f8f9fa] dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 space-y-2.5">
            <div className="font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
              <Table2 className="w-4 h-4 text-[#3366cc] dark:text-[#6ba4ff]" />
              <span>Mapeamento de Colunas / Campos para Artigos Individuais</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                  Coluna do Título
                </label>
                <select
                  value={titleColumn || inspection?.suggestedTitleColumn || tabularHeaders[0]}
                  onChange={e => setTitleColumn(e.target.value)}
                  className="w-full p-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                >
                  {tabularHeaders.map(h => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                  Coluna de Texto / Conteúdo
                </label>
                <select
                  value={contentColumn}
                  onChange={e => setContentColumn(e.target.value)}
                  className="w-full p-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                >
                  <option value="">(Gerar automaticamente)</option>
                  {tabularHeaders.map(h => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                  Coluna de Categoria(s)
                </label>
                <select
                  value={categoryColumn}
                  onChange={e => setCategoryColumn(e.target.value)}
                  className="w-full p-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                >
                  <option value="">(Apenas categorias padrão)</option>
                  {tabularHeaders.map(h => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                  Coluna de Sumário
                </label>
                <select
                  value={summaryColumn}
                  onChange={e => setSummaryColumn(e.target.value)}
                  className="w-full p-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                >
                  <option value="">(Sumário automático)</option>
                  {tabularHeaders.map(h => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={overwriteDuplicates}
                onChange={e => setOverwriteDuplicates(e.target.checked)}
                className="rounded border-gray-300 text-[#3366cc]"
              />
              <span>Sobrescrever páginas já existentes com nova revisão</span>
            </label>

            {inspection?.detectedFormat === 'json' && importMode === 'single_article' && (
              <label className="inline-flex items-center gap-2 cursor-pointer text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={includeJsonAppendix}
                  onChange={e => setIncludeJsonAppendix(e.target.checked)}
                  className="rounded border-gray-300 text-[#3366cc]"
                />
                <span>Anexar bloco JSON formatado (&lt;syntaxhighlight&gt;)</span>
              </label>
            )}
          </div>

          <button
            type="button"
            disabled={!rawInput.trim() || Boolean(inspectionError)}
            onClick={handleGenerateDrafts}
            className="px-4 py-2 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Sparkles className="w-4 h-4" />
            <span>Converter e Pré-visualizar em Wikitexto</span>
          </button>
        </div>

        {parseError && (
          <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}
      </section>

      {/* Step 3: Preview, Edit & Save to Firestore */}
      {drafts.length > 0 && activeDraft && (
        <section className="p-4 rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#1a1f2c] space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-200 dark:border-gray-800">
            <div>
              <h2 className="text-sm font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#3366cc] dark:text-[#6ba4ff]" />
                <span>
                  3. Revisão e Importação para o Banco de Dados ({drafts.length}{' '}
                  {drafts.length === 1 ? 'página gerada' : 'páginas geradas'})
                </span>
              </h2>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                Revise o wikitexto convertido abaixo antes de gravar permanentemente no Firestore.
              </p>
            </div>

            <button
              type="button"
              disabled={importing}
              onClick={handleCommitToDatabase}
              className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              {importing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Importando...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>
                    Importar {drafts.length === 1 ? 'Artigo' : `Lote (${drafts.length} páginas)`} para o Banco
                  </span>
                </>
              )}
            </button>
          </div>

          {drafts.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 bg-[#f8f9fa] dark:bg-gray-900/70 p-2.5 rounded border border-gray-200 dark:border-gray-800">
              <span className="font-semibold text-gray-700 dark:text-gray-300">
                Visualizando página:
              </span>
              <select
                value={selectedDraftIndex}
                onChange={e => setSelectedDraftIndex(Number(e.target.value))}
                className="flex-1 min-w-60 p-1.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
              >
                {drafts.map((d, idx) => (
                  <option key={`${d.slug}_${idx}`} value={idx}>
                    #{idx + 1} — {d.title} ({d.namespace})
                    {existingPageSlugs.has(d.slug) ? ' [Já existe]' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Título desta página
              </label>
              <input
                type="text"
                value={activeDraft.title}
                onChange={e => handleUpdateDraftField('title', e.target.value)}
                className="w-full p-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Sumário da revisão
              </label>
              <input
                type="text"
                value={activeDraft.summary}
                onChange={e => handleUpdateDraftField('summary', e.target.value)}
                className="w-full p-2 rounded border border-[#a2a9b1] dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-b border-gray-200 dark:border-gray-800 pb-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewMode('rendered')}
                className={`px-3 py-1.5 rounded border font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  previewMode === 'rendered'
                    ? 'bg-[#3366cc] text-white border-[#254b99]'
                    : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Pré-visualização Wiki</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('wikitext')}
                className={`px-3 py-1.5 rounded border font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  previewMode === 'wikitext'
                    ? 'bg-[#3366cc] text-white border-[#254b99]'
                    : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Editar Wikitexto</span>
              </button>
            </div>
            <span className="font-mono text-[11px] text-gray-500 dark:text-gray-400">
              Slug: {activeDraft.slug}
            </span>
          </div>

          {previewMode === 'rendered' && renderedPreview ? (
            <div className="p-4 rounded border border-gray-200 dark:border-gray-800 bg-[#fcfcfc] dark:bg-[#131722] overflow-x-auto">
              <h3 className="text-xl font-serif font-bold text-gray-900 dark:text-gray-100 border-b border-gray-200 dark:border-gray-700 pb-1.5 mb-3">
                {activeDraft.title}
              </h3>
              <div
                className="wiki-content max-w-none"
                dangerouslySetInnerHTML={{ __html: renderedPreview.html }}
              />
            </div>
          ) : (
            <textarea
              value={activeDraft.wikitext}
              onChange={e => handleUpdateDraftField('wikitext', e.target.value)}
              rows={16}
              className="w-full p-3 font-mono text-[11px] leading-relaxed bg-[#f8f9fa] dark:bg-gray-950 border border-[#a2a9b1] dark:border-gray-700 rounded text-gray-900 dark:text-gray-100"
            />
          )}

          {progress && importing && (
            <div className="p-3 rounded bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-1.5">
              <div className="flex items-center justify-between text-blue-900 dark:text-blue-200 font-medium">
                <span>Gravando no Firestore: {progress.currentTitle}</span>
                <span className="font-mono">
                  {progress.done}/{progress.total}
                </span>
              </div>
              <div className="w-full h-2 bg-blue-100 dark:bg-blue-950 rounded overflow-hidden">
                <div
                  className="h-full bg-[#3366cc] transition-all"
                  style={{
                    width: `${progress.total ? Math.round((progress.done / progress.total) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
          )}

          {importError && (
            <div className="p-3 rounded bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{importError}</span>
            </div>
          )}

          {results.length > 0 && (
            <div className="p-3 rounded bg-gray-50 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <span className="flex items-center gap-1.5">
                  <FileCode2 className="w-4 h-4 text-emerald-600" />
                  <span>Resultado da Importação ({importedSuccessCount} gravadas no Firestore)</span>
                </span>
              </div>
              <div className="max-h-56 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded bg-white dark:bg-[#1a1f2c]">
                {results.map((item, idx) => (
                  <div
                    key={`${item.slug}_${idx}`}
                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {item.title}
                      </span>
                      {item.message && (
                        <span className="ml-2 text-[11px] text-gray-500 dark:text-gray-400">
                          — {item.message}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          item.status === 'imported'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : item.status === 'updated'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                            : item.status === 'skipped'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                        }`}
                      >
                        {item.status === 'imported'
                          ? 'Importada'
                          : item.status === 'updated'
                          ? 'Atualizada'
                          : item.status === 'skipped'
                          ? 'Ignorada'
                          : 'Erro'}
                      </span>
                      {(item.status === 'imported' || item.status === 'updated' || item.status === 'skipped') && (
                        <button
                          type="button"
                          onClick={() => navigateToPage(item.slug)}
                          className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
