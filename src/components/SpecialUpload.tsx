import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  Image,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Lock,
  FileCode,
  Copy,
  Check,
  ExternalLink,
  Info,
  Clock,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Palette,
  Maximize2,
  RotateCcw,
  Download,
  Braces,
} from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import { WikiFileDoc } from '../extensions/types';
import { saveUploadedFile, subscribeToUploadedFiles } from '../services/extensionService';
import { prepareImageForWikiUpload } from '../utils/imageCompression';
import {
  convertRasterFileToJsonImage,
  IMAGE_RESIZE_UPDATE_ID,
  JSON_IMAGE_CATEGORIES_UPDATE_ID,
  JSON_IMAGE_CATEGORY_PRESETS,
  JSON_IMAGE_UPLOAD_UPDATE_ID,
  MAX_PAINT_JSON_BYTES,
  PAINT_EDITOR_UPDATE_ID,
  preparePaintJsonForWikiUpload,
  resizePaintProjectForWikiUpload,
  resizeRasterDataUrl,
  WazzimaPaintProjectV1,
  WIKI_IMAGE_WIDTH_PRESETS,
} from '../utils/paintProject';
import { UpdateIdBadge } from './UpdateIdBadge';

export const SpecialUpload: React.FC = () => {
  const { currentUser, isAdmin, isBlazePlanActive, toggleBlazePlan, navigateToPage, loginWithGoogle } = useWiki();

  const [filesList, setFilesList] = useState<WikiFileDoc[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);

  // Upload Form State
  const [uploadMode, setUploadMode] = useState<'json' | 'raster'>('json');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [destFileName, setDestFileName] = useState('');
  const [description, setDescription] = useState('');
  const [license, setLicense] = useState('CC BY-SA 4.0');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    'Fotos Convertidas em JSON',
  ]);
  const [fileDimensions, setFileDimensions] = useState<{ width: number; height: number } | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [blazeError, setBlazeError] = useState<string | null>(null);
  const [preparedMeta, setPreparedMeta] = useState<{
    mimeType: string;
    sizeBytes: number;
    wasCompressed: boolean;
    isPaintProject?: boolean;
    paintProjectJson?: string;
  } | null>(null);
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);
  const [originalDimensions, setOriginalDimensions] = useState<{ width: number; height: number } | null>(null);
  const [originalMimeType, setOriginalMimeType] = useState<string>('image/webp');
  const [originalSizeBytes, setOriginalSizeBytes] = useState<number>(0);
  const [originalPaintProject, setOriginalPaintProject] = useState<WazzimaPaintProjectV1 | null>(null);
  const [originalPaintJson, setOriginalPaintJson] = useState<string | null>(null);
  const [resizeW, setResizeW] = useState<number>(0);
  const [resizeH, setResizeH] = useState<number>(0);
  const [lockRatio, setLockRatio] = useState<boolean>(true);
  const [scaleJsonContent, setScaleJsonContent] = useState<boolean>(true);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const [snippetWidth, setSnippetWidth] = useState<number>(300);
  const [uploadedResult, setUploadedResult] = useState<WikiFileDoc | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [activatingBlaze, setActivatingBlaze] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Subscribe to uploaded files
  useEffect(() => {
    const unsub = subscribeToUploadedFiles(list => {
      setFilesList(list);
      setLoadingFiles(false);
    });
    return () => unsub();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isJsonPaint = /\.json$/i.test(file.name) || file.type === 'application/json';
    const shouldStoreAsJson = isJsonPaint || uploadMode === 'json';
    const allowedRaster = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/avif'];
    if (!isJsonPaint && !allowedRaster.includes(file.type.toLowerCase())) {
      setUploadError('Por segurança da wiki, selecione uma imagem raster válida (PNG, JPG, GIF, WebP, AVIF) ou arquivo .json do Editor de Imagens.');
      return;
    }
    if (!shouldStoreAsJson && !isBlazePlanActive) {
      setUploadError('O envio de imagens raster diretas (PNG, JPG, GIF, WebP, AVIF) requer o Plano Blaze ativado na extensão UploadWizard. Alterne para "Enviar como JSON (< 1 MB)" para salvar a imagem no Firestore sem precisar do Blaze.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('O arquivo excede o limite máximo permitido de 10 MB.');
      return;
    }

    setUploadError(null);
    setSelectedFile(file);

    const rawClean = file.name.replace(/\s+/g, '_');
    const destClean =
      !isJsonPaint && shouldStoreAsJson
        ? `${rawClean.replace(/\.(png|jpg|jpeg|webp|gif|avif)$/i, '')}.json`
        : rawClean;
    setDestFileName(destClean);

    try {
      if (isJsonPaint) {
        const prepared = await preparePaintJsonForWikiUpload(file);
        setPreviewUrl(prepared.previewDataUrl);
        setOriginalPreviewUrl(prepared.previewDataUrl);
        setOriginalMimeType(prepared.mimeType);
        setOriginalSizeBytes(prepared.sizeBytes);
        setOriginalPaintProject(prepared.project);
        setOriginalPaintJson(prepared.paintProjectJson);
        setPreparedMeta({
          mimeType: prepared.mimeType,
          sizeBytes: prepared.sizeBytes,
          wasCompressed: false,
          isPaintProject: true,
          paintProjectJson: prepared.paintProjectJson,
        });
        setFileDimensions({ width: prepared.width, height: prepared.height });
        setOriginalDimensions({ width: prepared.width, height: prepared.height });
        setResizeW(prepared.width);
        setResizeH(prepared.height);
      } else if (shouldStoreAsJson) {
        const converted = await convertRasterFileToJsonImage(
          file,
          currentUser.username || 'Operador WazzimaGiygg',
          MAX_PAINT_JSON_BYTES
        );
        setPreviewUrl(converted.previewDataUrl);
        setOriginalPreviewUrl(converted.previewDataUrl);
        setOriginalMimeType(converted.mimeType);
        setOriginalSizeBytes(converted.sizeBytes);
        setOriginalPaintProject(converted.project);
        setOriginalPaintJson(converted.paintProjectJson);
        setPreparedMeta({
          mimeType: converted.mimeType,
          sizeBytes: converted.sizeBytes,
          wasCompressed: converted.wasOptimized,
          isPaintProject: true,
          paintProjectJson: converted.paintProjectJson,
        });
        setFileDimensions({ width: converted.width, height: converted.height });
        setOriginalDimensions({ width: converted.width, height: converted.height });
        setResizeW(converted.width);
        setResizeH(converted.height);
      } else {
        const prepared = await prepareImageForWikiUpload(file);
        setPreviewUrl(prepared.dataUrl);
        setOriginalPreviewUrl(prepared.dataUrl);
        setOriginalMimeType(prepared.mimeType);
        setOriginalSizeBytes(prepared.sizeBytes);
        setOriginalPaintProject(null);
        setOriginalPaintJson(null);
        setPreparedMeta({
          mimeType: prepared.mimeType,
          sizeBytes: prepared.sizeBytes,
          wasCompressed: prepared.wasCompressed,
        });
        if (prepared.width && prepared.height) {
          setFileDimensions({ width: prepared.width, height: prepared.height });
          setOriginalDimensions({ width: prepared.width, height: prepared.height });
          setResizeW(prepared.width);
          setResizeH(prepared.height);
        } else {
          setFileDimensions(null);
          setOriginalDimensions(null);
          setResizeW(0);
          setResizeH(0);
        }
      }
    } catch (err: any) {
      setSelectedFile(null);
      setPreviewUrl(null);
      setOriginalPreviewUrl(null);
      setOriginalPaintProject(null);
      setOriginalPaintJson(null);
      setPreparedMeta(null);
      setUploadError(err?.message || 'Erro ao preparar o arquivo selecionado.');
    }
  };

  const handleDownloadPreparedJson = () => {
    const jsonPayload = preparedMeta?.paintProjectJson;
    if (!jsonPayload) return;
    const blob = new Blob([jsonPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const base = (destFileName || selectedFile?.name || 'imagem').replace(/\.json$/i, '');
    a.download = `${base}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleApplyCanvasResize = async () => {
    if (!previewUrl || !resizeW || !resizeH) return;
    setIsResizing(true);
    setUploadError(null);
    try {
      if (preparedMeta?.isPaintProject) {
        const source = originalPaintProject || preparedMeta.paintProjectJson;
        if (!source) {
          throw new Error('Dados do projeto JSON indisponíveis para redimensionamento.');
        }
        const resized = await resizePaintProjectForWikiUpload(
          source,
          resizeW,
          resizeH,
          scaleJsonContent
        );
        setPreviewUrl(resized.previewDataUrl);
        setFileDimensions({ width: resized.width, height: resized.height });
        setResizeW(resized.width);
        setResizeH(resized.height);
        setPreparedMeta({
          mimeType: resized.mimeType,
          sizeBytes: resized.sizeBytes,
          wasCompressed: true,
          isPaintProject: true,
          paintProjectJson: resized.paintProjectJson,
        });
      } else {
        const resized = await resizeRasterDataUrl(
          originalPreviewUrl || previewUrl,
          resizeW,
          resizeH,
          originalMimeType || preparedMeta?.mimeType || 'image/webp'
        );
        setPreviewUrl(resized.dataUrl);
        setFileDimensions({ width: resized.width, height: resized.height });
        setResizeW(resized.width);
        setResizeH(resized.height);
        setPreparedMeta({
          mimeType: resized.mimeType,
          sizeBytes: resized.sizeBytes,
          wasCompressed: true,
        });
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Falha ao redimensionar a imagem.');
    } finally {
      setIsResizing(false);
    }
  };

  const handleResetCanvasResize = () => {
    if (!originalPreviewUrl || !originalDimensions) return;
    setPreviewUrl(originalPreviewUrl);
    setFileDimensions(originalDimensions);
    setResizeW(originalDimensions.width);
    setResizeH(originalDimensions.height);
    if (originalPaintJson) {
      setPreparedMeta({
        mimeType: originalMimeType,
        sizeBytes: originalSizeBytes,
        wasCompressed: false,
        isPaintProject: true,
        paintProjectJson: originalPaintJson,
      });
    } else {
      setPreparedMeta({
        mimeType: originalMimeType,
        sizeBytes: originalSizeBytes,
        wasCompressed: false,
      });
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && fileInputRef.current) {
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInputRef.current.files = dt.files;
      const fakeEvent = {
        target: fileInputRef.current,
      } as React.ChangeEvent<HTMLInputElement>;
      handleFileChange(fakeEvent);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.isAnonymous) {
      setUploadError('É obrigatório entrar com sua conta Google para enviar arquivos na wiki.');
      return;
    }
    if (!selectedFile || !previewUrl) {
      setUploadError('Selecione uma imagem para enviar.');
      return;
    }
    if (!destFileName.trim()) {
      setUploadError('Informe o nome de destino do ficheiro.');
      return;
    }

    const isJsonUpload = Boolean(preparedMeta?.isPaintProject);
    if (!isJsonUpload && !isBlazePlanActive) {
      setUploadError('O Plano Blaze do Firebase não está ativado na conta pelo administrador. Para imagens raster ative-o antes de enviar, ou anexe um arquivo .json do Editor de Imagens.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const docResult = await saveUploadedFile({
        fileName: destFileName.trim(),
        dataUrl: previewUrl,
        mimeType: preparedMeta?.mimeType || selectedFile.type,
        size: preparedMeta?.sizeBytes || selectedFile.size,
        description: description.trim(),
        license,
        author: currentUser.username,
        authorId: currentUser.uid,
        width: fileDimensions?.width,
        height: fileDimensions?.height,
        isPaintProject: preparedMeta?.isPaintProject,
        paintProjectJson: preparedMeta?.paintProjectJson,
        categories: isJsonUpload ? selectedCategories : undefined,
      });

      setUploadedResult(docResult);
      setSelectedFile(null);
      setPreviewUrl(null);
      setOriginalPreviewUrl(null);
      setOriginalDimensions(null);
      setPreparedMeta(null);
      setDestFileName('');
      setDescription('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: any) {
      console.error('Error uploading wiki file:', err);
      setUploadError(err.message || 'Falha ao salvar a imagem no Firestore.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCopyWikitext = (snippet: string) => {
    navigator.clipboard.writeText(snippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  const handleActivateBlazeFromBanner = async () => {
    if (!isAdmin) return;
    setActivatingBlaze(true);
    setBlazeError(null);
    try {
      await toggleBlazePlan(true);
    } catch (err: any) {
      setBlazeError('Erro ao ativar o Plano Blaze: ' + (err.message || String(err)));
    } finally {
      setActivatingBlaze(false);
    }
  };

  return (
    <div className="py-2 space-y-6 text-xs">
      {/* Title Header */}
      <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Upload className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <span>Carregar ficheiro / imagem</span>
          </h1>

          <div className="flex items-center gap-2">
            {isBlazePlanActive ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-semibold text-[11px]">
                <Flame className="w-3.5 h-3.5 fill-orange-500 text-orange-600" />
                <span>Plano Blaze Ativado na Extensão</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-semibold text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Raster requer Blaze • .JSON liberado</span>
              </span>
            )}
          </div>
        </div>

        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="flex flex-wrap items-center gap-1.5">
            <span>
              Extensão oficial <code>UploadWizard</code> (<span className="font-mono font-semibold text-gray-700 dark:text-gray-300">5.0.0.XL.1</span>) para imagens raster e projetos <code>.json</code> do Editor de Imagens.
            </span>
            <UpdateIdBadge id={JSON_IMAGE_UPLOAD_UPDATE_ID} tone="blue" />
            <UpdateIdBadge id={JSON_IMAGE_CATEGORIES_UPDATE_ID} tone="teal" />
            <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              {IMAGE_RESIZE_UPDATE_ID}
            </span>
            <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {PAINT_EDITOR_UPDATE_ID}
            </span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigateToPage('Especial:Editor_de_Imagens')}
              className="px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-indigo-100"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Abrir Editor de Imagens</span>
            </button>
            <span className="font-mono text-blue-700 dark:text-blue-300">
              Especial:Carregar_arquivo
            </span>
          </div>
        </div>
      </div>

      {/* BLAZE PLAN DISABLED NOTICE (WHEN INACTIVE) */}
      {!isBlazePlanActive && (
        <div className="p-5 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/30 border border-amber-300 dark:border-amber-700 rounded-lg shadow-xs space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/60 rounded-full text-orange-600 shrink-0 mt-0.5">
              <Flame className="w-6 h-6 fill-orange-500 text-orange-600" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <span>Upload de Arquivos Condicionado ao Plano Blaze (Extensão 5.0.0.XL.1)</span>
              </h2>
              <p className="text-gray-700 dark:text-gray-300 text-xs leading-relaxed">
                O envio de <strong>imagens raster</strong> (<code>PNG, JPG, GIF, WebP, AVIF</code>) pela extensão <code>UploadWizard 5.0.0.XL.1</code> requer que o <strong>Plano Blaze do Firebase</strong> esteja ativado. Já os arquivos <strong><code>.json</code> exportados do Editor de Imagens</strong> (<code>wazzima-paint-json/v1</code>) são salvos diretamente no Firestore e já podem ser anexados abaixo!
              </p>
              <p className="text-[11px] text-gray-600 dark:text-gray-400">
                Assim que o administrador habilitar o Plano Blaze na extensão, o carregamento de imagens raster em <code>Especial:Carregar_arquivo</code> e no editor de artigos é liberado instantaneamente em tempo real.
              </p>
            </div>
          </div>

          {blazeError && (
            <div className="p-2.5 bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-200 rounded text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{blazeError}</span>
            </div>
          )}

          <div className="pt-3 border-t border-amber-200 dark:border-amber-900/60 flex flex-wrap items-center justify-between gap-3">
            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={activatingBlaze}
                  onClick={handleActivateBlazeFromBanner}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white rounded font-bold text-xs flex items-center gap-2 shadow-2xs cursor-pointer transition-colors"
                >
                  <Flame className="w-4 h-4 fill-white" />
                  <span>{activatingBlaze ? 'Ativando no Firebase...' : 'Ativar Plano Blaze na Conta (Administrador)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToPage('Especial:Extensões')}
                  className="px-3 py-2 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Ver Extensão UploadWizard</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                <Lock className="w-4 h-4 text-gray-400 shrink-0" />
                <span>Solicite a um administrador ou burocrata para ativar o Plano Blaze na conta em <strong>Especial:Extensões</strong>.</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigateToPage('Especial:Extensões')}
              className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-medium text-xs cursor-pointer"
            >
              <span>Gerenciar Extensões da Wiki</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* SUCCESS UPLOAD NOTICE */}
      {uploadedResult && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-lg space-y-3 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Arquivo "{uploadedResult.fileName}" carregado com sucesso!</span>
            </div>
            <button
              type="button"
              onClick={() => setUploadedResult(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-3 h-28 bg-white dark:bg-black p-1 border border-emerald-200 dark:border-emerald-800 rounded flex items-center justify-center overflow-hidden">
              <img
                src={uploadedResult.url}
                alt={uploadedResult.title}
                className="max-h-full max-w-full object-contain"
              />
            </div>

            <div className="md:col-span-9 space-y-2">
              <p className="text-gray-700 dark:text-gray-300 text-xs">
                Para inserir esta imagem em qualquer artigo da WikiWazzimaGiygg, copie o wikitexto abaixo e cole no editor:
              </p>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-semibold text-gray-700 dark:text-gray-300">Tamanho no artigo:</span>
                {WIKI_IMAGE_WIDTH_PRESETS.map(w => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setSnippetWidth(w)}
                    className={`px-2 py-0.5 rounded border font-mono cursor-pointer ${
                      snippetWidth === w
                        ? 'bg-[#3366cc] text-white border-[#254b99]'
                        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600'
                    }`}
                  >
                    {w}px
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <code className="p-2 bg-white dark:bg-gray-800 border border-emerald-300 dark:border-emerald-800 rounded font-mono text-xs flex-1 select-all text-gray-900 dark:text-gray-100">
                  {`[[${uploadedResult.title}|thumb|${snippetWidth}px|${uploadedResult.description || uploadedResult.fileName}]]`}
                </code>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyWikitext(
                      `[[${uploadedResult.title}|thumb|${snippetWidth}px|${uploadedResult.description || uploadedResult.fileName}]]`
                    )
                  }
                  className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded font-medium flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  {copiedSnippet ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedSnippet ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>

              <div className="flex items-center gap-3 pt-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => navigateToPage(uploadedResult.id)}
                  className="text-blue-600 hover:underline flex items-center gap-1 font-medium"
                >
                  <span>Abrir página do ficheiro ({uploadedResult.title})</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD FORM (RASTER REQUIRES BLAZE; .JSON PAINT PROJECTS ALWAYS AVAILABLE) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Upload Form */}
        <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded-lg p-5 shadow-xs space-y-4">
          <h2 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2 pb-2 border-b border-gray-200 dark:border-gray-800">
            <Upload className="w-4 h-4 text-blue-600" />
            <span>
              {uploadMode === 'json'
                ? 'Enviar Imagem em JSON (< 1 MB) ou Projeto .JSON'
                : 'Enviar Imagem Raster Direta'}
            </span>
          </h2>

            {/* Upload mode toggle: JSON (< 1 MB) vs Direct Raster */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={() => {
                  setUploadMode('json');
                  setUploadError(null);
                }}
                className={`px-3 py-2 rounded-md text-left transition-colors cursor-pointer ${
                  uploadMode === 'json'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-gray-700'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-[11px]">
                  <Braces className="w-3.5 h-3.5" />
                  <span>Converter / Enviar em JSON (&lt; 1 MB)</span>
                </div>
                <div className={`text-[10px] mt-0.5 ${uploadMode === 'json' ? 'text-indigo-100' : 'text-gray-500 dark:text-gray-400'}`}>
                  Qualquer PNG/JPG/WebP/GIF gravado em JSON e recompilado nos artigos (sem Blaze)
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMode('raster');
                  setUploadError(null);
                }}
                className={`px-3 py-2 rounded-md text-left transition-colors cursor-pointer ${
                  uploadMode === 'raster'
                    ? 'bg-[#3366cc] text-white shadow-2xs'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-gray-700'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-[11px]">
                  <Image className="w-3.5 h-3.5" />
                  <span>Imagem Raster Direta {!isBlazePlanActive ? '(Requer Blaze)' : ''}</span>
                </div>
                <div className={`text-[10px] mt-0.5 ${uploadMode === 'raster' ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'}`}>
                  Envia a imagem diretamente sem conversão para JSON
                </div>
              </button>
            </div>

            {uploadError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-200 rounded text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              {/* Dropzone Area */}
              <div
                onDragOver={e => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`p-6 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors ${
                  previewUrl
                    ? 'border-emerald-400 bg-emerald-50/20 dark:bg-emerald-950/10'
                    : 'border-gray-300 dark:border-gray-700 hover:border-blue-500 bg-gray-50 dark:bg-gray-800/50'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept={
                    uploadMode === 'json' || isBlazePlanActive
                      ? 'image/png,image/jpeg,image/gif,image/webp,image/avif,.json,application/json'
                      : '.json,application/json'
                  }
                  className="hidden"
                />

                {previewUrl ? (
                  <div className="space-y-2">
                    <div className="max-h-48 flex items-center justify-center">
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="max-h-44 max-w-full object-contain rounded border border-gray-200 dark:border-gray-700 shadow-2xs"
                      />
                    </div>
                    <div className="text-xs text-gray-700 dark:text-gray-300 font-medium flex flex-wrap items-center justify-center gap-1.5">
                      <span>{destFileName || selectedFile?.name}</span>
                      {preparedMeta?.isPaintProject && (
                        <span className="px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 font-mono text-[10px] font-bold">
                          JSON · {((preparedMeta.sizeBytes || 0) / 1024).toFixed(1)} KB / {Math.round(MAX_PAINT_JSON_BYTES / 1024)} KB (&lt; 1 MB)
                        </span>
                      )}
                      {fileDimensions && (
                        <span className="text-gray-500 tabular-nums">
                          ({fileDimensions.width} × {fileDimensions.height} px
                          {preparedMeta?.wasCompressed ? ' · otimizada para < 1 MB' : ''})
                        </span>
                      )}
                    </div>
                    {preparedMeta?.isPaintProject && (
                      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
                        <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                          Recompilada automaticamente ao usar em artigos
                        </span>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            handleDownloadPreparedJson();
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-gray-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 cursor-pointer font-medium"
                        >
                          <Download className="w-3 h-3" />
                          <span>Baixar .JSON</span>
                        </button>
                      </div>
                    )}
                    <p className="text-[11px] text-blue-600 hover:underline">
                      Clique para trocar de arquivo
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 py-4">
                    <div className="w-12 h-12 mx-auto rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                      <Image className="w-6 h-6" />
                    </div>
                    <div className="font-medium text-gray-800 dark:text-gray-200">
                      {uploadMode === 'json'
                        ? 'Arraste qualquer imagem (PNG, JPG, WebP, GIF, AVIF) ou .json aqui'
                        : isBlazePlanActive
                        ? 'Arraste uma imagem raster aqui ou clique para selecionar'
                        : 'Modo raster direto requer Plano Blaze — alterne para JSON acima'}
                    </div>
                    <p className="text-[11px] text-gray-500">
                      {uploadMode === 'json'
                        ? 'Convertida automaticamente para JSON (< 1 MB / máx. 850 KB) no Firestore e recompilada ao exibir'
                        : 'Formatos aceitos: PNG, JPG, GIF, WebP, AVIF — Máximo 10 MB'}
                    </p>
                  </div>
                )}
              </div>

              {/* Canvas Resize Tool (WZW.15.C.155754.7EA — Raster & JSON Paint Projects) */}
              {previewUrl && originalDimensions && (
                <div className="p-3 rounded border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                      <Maximize2 className="w-3.5 h-3.5 text-[#0645ad]" />
                      <span>
                        {preparedMeta?.isPaintProject
                          ? 'Redimensionar Imagem JSON antes do envio'
                          : 'Redimensionar Imagem antes do envio'}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-[#0645ad] dark:text-[#6ba4ff]">
                      {IMAGE_RESIZE_UPDATE_ID}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                    <label className="space-y-0.5">
                      <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-400">Largura (px)</span>
                      <input
                        type="number"
                        min={preparedMeta?.isPaintProject ? 32 : 24}
                        max={2400}
                        value={resizeW || ''}
                        onChange={e => {
                          const w = Number(e.target.value) || 0;
                          setResizeW(w);
                          if (lockRatio && originalDimensions.width > 0 && w > 0) {
                            const minSide = preparedMeta?.isPaintProject ? 32 : 24;
                            setResizeH(Math.max(minSide, Math.round((w / originalDimensions.width) * originalDimensions.height)));
                          }
                        }}
                        className="w-full p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 font-mono text-xs"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-400">Altura (px)</span>
                      <input
                        type="number"
                        min={preparedMeta?.isPaintProject ? 32 : 24}
                        max={preparedMeta?.isPaintProject ? 1800 : 2400}
                        value={resizeH || ''}
                        onChange={e => {
                          const h = Number(e.target.value) || 0;
                          setResizeH(h);
                          if (lockRatio && originalDimensions.height > 0 && h > 0) {
                            const minSide = preparedMeta?.isPaintProject ? 32 : 24;
                            setResizeW(Math.max(minSide, Math.round((h / originalDimensions.height) * originalDimensions.width)));
                          }
                        }}
                        className="w-full p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 font-mono text-xs"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={isResizing}
                      onClick={handleApplyCanvasResize}
                      className="px-2.5 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white font-semibold cursor-pointer"
                    >
                      {isResizing ? 'Aplicando...' : 'Aplicar'}
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCanvasResize}
                      className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Original</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-600 dark:text-gray-400">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={lockRatio}
                          onChange={e => setLockRatio(e.target.checked)}
                        />
                        <span>Manter proporção ({originalDimensions.width}×{originalDimensions.height}px)</span>
                      </label>
                      {preparedMeta?.isPaintProject && (
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={scaleJsonContent}
                            onChange={e => setScaleJsonContent(e.target.checked)}
                          />
                          <span>Escalar conteúdo desenhado</span>
                        </label>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {WIKI_IMAGE_WIDTH_PRESETS.map(w => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => {
                            setResizeW(w);
                            if (originalDimensions.width > 0) {
                              const minSide = preparedMeta?.isPaintProject ? 32 : 24;
                              setResizeH(Math.max(minSide, Math.round((w / originalDimensions.width) * originalDimensions.height)));
                            }
                          }}
                          className="px-1.5 py-0.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 font-mono cursor-pointer hover:border-blue-500"
                        >
                          {w}px
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Destination file name */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Nome do Ficheiro de Destino (Título canônico da imagem) *
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l border border-r-0 border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-gray-500 font-mono text-xs">
                    Ficheiro:
                  </span>
                  <input
                    type="text"
                    required
                    value={destFileName}
                    onChange={e => setDestFileName(e.target.value.replace(/^Ficheiro:/i, ''))}
                    placeholder="Exemplo_Logo.png"
                    className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-r p-2 text-xs text-gray-900 dark:text-gray-100 font-mono"
                  />
                </div>
              </div>

              {/* Description and metadata */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Sumário / Descrição do Ficheiro
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Descreva o que a imagem representa, contexto ou legenda..."
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded p-2 text-xs text-gray-900 dark:text-gray-100"
                />
              </div>

              {/* License select */}
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Licença e Direitos Autorais
                </label>
                <select
                  value={license}
                  onChange={e => setLicense(e.target.value)}
                  className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded p-2 text-xs text-gray-900 dark:text-gray-100"
                >
                  <option value="CC BY-SA 4.0">Creative Commons Atribuição-CompartilhaIgual 4.0 (CC BY-SA 4.0)</option>
                  <option value="Domínio Público">Domínio Público (Obra livre / Isenta de direitos)</option>
                  <option value="GNU Free Documentation License">GNU Free Documentation License (GFDL)</option>
                  <option value="Uso Justo / Fair Use">Uso Justo / Marca Registrada (Fins enciclopédicos)</option>
                </select>
              </div>

              {(uploadMode === 'json' || preparedMeta?.isPaintProject) && (
                <div className="p-3 rounded border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-emerald-950 dark:text-emerald-200 text-xs">
                      Categorias da Imagem em JSON
                    </span>
                    <UpdateIdBadge id={JSON_IMAGE_CATEGORIES_UPDATE_ID} tone="teal" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {JSON_IMAGE_CATEGORY_PRESETS.map(cat => {
                      const active = selectedCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            setSelectedCategories(prev =>
                              prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
                            )
                          }
                          className={`px-2 py-0.5 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-700 text-white border-emerald-800'
                              : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 hover:border-emerald-500'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 dark:border-gray-800">
                <div className="text-[11px] text-gray-500">
                  Enviando como: <strong>{currentUser.username}</strong>
                </div>

                {currentUser.isAnonymous ? (
                  <button
                    type="button"
                    onClick={loginWithGoogle}
                    className="px-4 py-2 rounded font-medium text-xs bg-[#3366cc] hover:bg-[#254b99] text-white cursor-pointer"
                  >
                    Entrar com Google para enviar
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isUploading || !selectedFile}
                    className={`px-4 py-2 rounded font-medium text-xs flex items-center gap-2 shadow-2xs ${
                      isUploading || !selectedFile
                        ? 'bg-gray-300 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
                        : 'bg-[#3366cc] hover:bg-[#254b99] text-white cursor-pointer'
                    }`}
                  >
                    {isUploading ? (
                      <>
                        <Clock className="w-4 h-4 animate-spin" />
                        <span>Gravando no Firestore...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Carregar ficheiro na wiki</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Right Column: Instructions & MediaWiki Standards */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 bg-[#f8f9fa] dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded-lg shadow-xs space-y-3">
              <h3 className="font-serif font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Info className="w-4 h-4 text-blue-600" />
                <span>Instruções de Uso de Imagens</span>
              </h3>

              <div className="space-y-2 text-[11px] text-gray-700 dark:text-gray-300 leading-relaxed">
                <p>
                  Após carregar um ficheiro, ele ganha uma página própria no namespace <code>Ficheiro:</code> e pode ser incorporado instantaneamente em qualquer artigo:
                </p>

                <div className="p-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded font-mono text-[11px] space-y-1">
                  <div className="text-gray-400">// Imagem simples com miniatura e legenda:</div>
                  <div className="text-purple-700 dark:text-purple-300 font-bold">
                    {'[[Ficheiro:Nome.png|thumb|Legenda]]'}
                  </div>
                  <div className="text-gray-400 pt-1">// Com alinhamento à esquerda ou direita:</div>
                  <div className="text-blue-700 dark:text-blue-300">
                    {'[[Ficheiro:Nome.png|thumb|left|Legenda]]'}
                  </div>
                </div>

              <div className="pt-2 border-t border-gray-200 dark:border-gray-800 space-y-1">
                  <div className="font-bold text-gray-900 dark:text-gray-100">Status do Sistema:</div>
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>
                      {isBlazePlanActive
                        ? 'UploadWizard (v5.0.0.XL.1) ativo via Plano Blaze no Firebase'
                        : 'Anexo de projetos .JSON (wazzima-paint-json/v1) ativo diretamente no Firestore'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Link to Extensions settings */}
            <div className="p-3 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded text-[11px] flex items-center justify-between gap-2">
              <span className="text-blue-950 dark:text-blue-200">
                Deseja configurar limites ou opções da extensão UploadWizard?
              </span>
              <button
                type="button"
                onClick={() => navigateToPage('Especial:Extensões')}
                className="text-blue-700 dark:text-blue-300 font-bold hover:underline shrink-0 flex items-center gap-1"
              >
                <span>Configurar</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

      {/* RECENT UPLOADED MEDIA GALLERY */}
      <div className="bg-white dark:bg-gray-900 border border-[#a2a9b1] dark:border-gray-700 rounded-lg p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-base font-serif font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Image className="w-4 h-4 text-purple-600" />
            <span>Ficheiros e Imagens Carregados na Wiki ({filesList.length})</span>
          </h2>
          <span className="text-[11px] text-gray-500">
            Sincronizados em tempo real do Firestore (/wiki_files)
          </span>
        </div>

        {loadingFiles ? (
          <div className="p-8 text-center text-gray-500">
            <Clock className="w-6 h-6 mx-auto mb-2 animate-spin text-blue-600" />
            <span>Carregando galeria de ficheiros...</span>
          </div>
        ) : filesList.length === 0 ? (
          <div className="p-8 text-center text-gray-500 bg-gray-50 dark:bg-gray-800/40 rounded border border-gray-200 dark:border-gray-700">
            <Image className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p className="font-medium text-sm text-gray-700 dark:text-gray-300">Nenhum ficheiro carregado ainda</p>
            <p className="text-[11px] mt-1">
              {isBlazePlanActive
                ? 'Seja o primeiro a carregar uma imagem utilizando o formulário acima!'
                : 'Ative o Plano Blaze nas configurações da extensão para liberar o carregamento.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filesList.map(file => (
              <div
                key={file.id}
                onClick={() => navigateToPage(file.id)}
                className="group bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-blue-500 rounded p-2 text-center cursor-pointer transition-all flex flex-col justify-between"
              >
                <div className="h-28 w-full bg-white dark:bg-black rounded flex items-center justify-center overflow-hidden mb-1.5 p-1 border border-gray-200 dark:border-gray-800">
                  <img
                    src={file.url}
                    alt={file.title}
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                  />
                </div>

                <div className="space-y-0.5">
                  <div
                    className="font-bold text-[11px] text-gray-900 dark:text-gray-100 truncate group-hover:text-blue-600"
                    title={file.title}
                  >
                    {file.fileName}
                  </div>
                  <div className="text-[10px] text-gray-500">
                    {(file.size / 1024).toFixed(0)} KB • {new Date(file.timestamp).toLocaleDateString('pt-BR')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
