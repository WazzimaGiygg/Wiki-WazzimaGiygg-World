import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Braces,
  Brush,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Crop,
  Download,
  Eraser,
  ExternalLink,
  FileCode2,
  FilePlus2,
  Flame,
  FlipHorizontal2,
  FlipVertical2,
  FolderOpen,
  Grid,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minus,
  PaintBucket,
  Palette,
  Pencil,
  Pipette,
  Redo2,
  RotateCw,
  Save,
  Scissors,
  Square,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
  Move,
} from 'lucide-react';
import { useWiki } from '../context/WikiContext';
import { WikiFileDoc } from '../extensions/types';
import { getFileDoc, saveUploadedFile, subscribeToUploadedFiles } from '../services/extensionService';
import { encodeImageDataToGifBlob } from '../utils/gifEncoder';
import {
  buildCompactPaintProjectJson,
  createEmptyPaintProject,
  drawOperationOnContext,
  exportCanvasPreviewForFirestore,
  floodFillCanvasContext,
  IMAGE_RESIZE_UPDATE_ID,
  JSON_IMAGE_CATEGORIES_UPDATE_ID,
  JSON_IMAGE_CATEGORY_PRESETS,
  JSON_IMAGE_UPLOAD_UPDATE_ID,
  MAX_PAINT_JSON_BYTES,
  MAX_PAINT_PREVIEW_DATAURL_BYTES,
  MS_PAINT_PALETTE,
  normalizePaintFileName,
  PAINT_BRUSH_SIZES,
  PAINT_CANVAS_PRESETS,
  PAINT_EDITOR_UPDATE_ID,
  PAINT_SOURCE_REPO_URL,
  PaintOperation,
  PaintShapeFillMode,
  PaintToolId,
  parseImportedPaintJson,
  renderPaintProjectToCanvas,
  WAZZIMA_PAINT_JSON_SCHEMA,
  WazzimaPaintProjectV1,
  WIKI_IMAGE_WIDTH_PRESETS,
} from '../utils/paintProject';
import { UpdateIdBadge } from './UpdateIdBadge';

export const OPEN_PAINT_FILE_STORAGE_KEY = 'wzw_open_paint_file_id';

interface SelectionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FloatingSelection {
  x: number;
  y: number;
  w: number;
  h: number;
  imageData: ImageData;
}

const TOOL_LIST: Array<{
  id: PaintToolId;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'select', label: 'Selecionar', shortcut: 'S', icon: Move },
  { id: 'pencil', label: 'Lápis', shortcut: 'L', icon: Pencil },
  { id: 'brush', label: 'Pincel', shortcut: 'P', icon: Brush },
  { id: 'eraser', label: 'Borracha', shortcut: 'E', icon: Eraser },
  { id: 'fill', label: 'Balde (Preencher)', shortcut: 'G', icon: PaintBucket },
  { id: 'eyedropper', label: 'Conta-gotas', shortcut: 'I', icon: Pipette },
  { id: 'text', label: 'Texto', shortcut: 'T', icon: Type },
  { id: 'line', label: 'Linha', shortcut: '\\', icon: Minus },
  { id: 'rect', label: 'Retângulo', shortcut: 'R', icon: Square },
  { id: 'ellipse', label: 'Elipse', shortcut: 'O', icon: Circle },
];

const FONT_FAMILIES = ['Arial', 'Georgia', 'Courier New', 'Verdana', 'Calibri'] as const;

export const SpecialImageEditor: React.FC = () => {
  const {
    currentUser,
    isAdmin,
    isBureaucrat,
    isBlazePlanActive,
    toggleBlazePlan,
    navigateToPage,
    loginWithGoogle,
  } = useWiki();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const floatingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const importJsonRef = useRef<HTMLInputElement | null>(null);
  const importRasterRef = useRef<HTMLInputElement | null>(null);

  const [project, setProject] = useState<WazzimaPaintProjectV1>(() =>
    createEmptyPaintProject(currentUser.username || 'Operador WazzimaGiygg', 800, 540)
  );
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 540 });
  const [activeTool, setActiveTool] = useState<PaintToolId>('brush');
  const [primaryColor, setPrimaryColor] = useState('#000000');
  const [secondaryColor, setSecondaryColor] = useState('#ffffff');
  const [brushSize, setBrushSize] = useState<number>(4);
  const [shapeFillMode, setShapeFillMode] = useState<PaintShapeFillMode>('outline');
  const [zoom, setZoom] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(false);

  // Text tool
  const [fontFamily, setFontFamily] = useState<string>('Arial');
  const [fontSizePx, setFontSizePx] = useState<number>(22);
  const [fontBold, setFontBold] = useState<boolean>(false);
  const [pendingText, setPendingText] = useState<{ x: number; y: number; value: string } | null>(null);

  // Selection tool
  const [selection, setSelection] = useState<SelectionRect | null>(null);
  const [floating, setFloating] = useState<FloatingSelection | null>(null);

  // History stacks (dataURL snapshots for lossless undo/redo)
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  // Drawing pointer state
  const isDrawingRef = useRef(false);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);
  const currentStrokeRef = useRef<Array<[number, number]>>([]);
  const snapshotBeforeShapeRef = useRef<ImageData | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  // Status & UI modals
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [showResizeModal, setShowResizeModal] = useState(false);
  const [resizeWidth, setResizeWidth] = useState(800);
  const [resizeHeight, setResizeHeight] = useState(540);
  const [resizeLockRatio, setResizeLockRatio] = useState(true);
  const [resizeScaleContent, setResizeScaleContent] = useState(true);

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveFileName, setSaveFileName] = useState('Desenho_sem_titulo.json');
  const [saveDescription, setSaveDescription] = useState('');
  const [saveLicense, setSaveLicense] = useState('CC BY-SA 4.0');
  const [saveCategories, setSaveCategories] = useState<string[]>([
    'Imagens JSON do Editor',
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [savedDoc, setSavedDoc] = useState<WikiFileDoc | null>(null);
  const [snippetWidth, setSnippetWidth] = useState<number>(400);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingExistingFile, setEditingExistingFile] = useState<{ fileName: string; ownerUid: string } | null>(null);
  const [allowOverwriteExisting, setAllowOverwriteExisting] = useState<boolean>(false);

  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'json'>('all');
  const [wikiFiles, setWikiFiles] = useState<WikiFileDoc[]>([]);
  const [showJsonInspector, setShowJsonInspector] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const notify = useCallback((type: 'ok' | 'err' | 'info', text: string) => {
    setStatusMessage({ type, text });
  }, []);

  const copyText = useCallback((key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 1800);
  }, []);

  // Initialize blank canvas once on mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 800;
    canvas.height = 540;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  // Subscribe to wiki_files for gallery / open existing JSON or raster
  useEffect(() => {
    const unsub = subscribeToUploadedFiles(list => setWikiFiles(list), 60);
    return () => unsub();
  }, []);

  // Paint floating selection pixels into the preview canvas whenever moved/created
  useEffect(() => {
    const fCanvas = floatingCanvasRef.current;
    if (!floating || !fCanvas) return;
    fCanvas.width = floating.w;
    fCanvas.height = floating.h;
    const fCtx = fCanvas.getContext('2d');
    if (fCtx) {
      fCtx.putImageData(floating.imageData, 0, 0);
    }
  }, [floating]);

  const pushUndoSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const snap = canvas.toDataURL('image/png');
      setUndoStack(prev => [...prev.slice(-24), snap]);
      setRedoStack([]);
    } catch {
      // ignore snapshot failure
    }
  }, []);

  const restoreDataUrlToCanvas = useCallback(async (dataUrl: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Falha ao restaurar imagem no editor.'));
      el.src = dataUrl;
    });
    canvas.width = img.naturalWidth || canvas.width;
    canvas.height = img.naturalHeight || canvas.height;
    setCanvasSize({ width: canvas.width, height: canvas.height });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
  }, []);

  const commitFloatingSelection = useCallback(() => {
    if (!floating) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.putImageData(floating.imageData, Math.round(floating.x), Math.round(floating.y));
    }
    setFloating(null);
    setSelection(null);
  }, [floating]);

  const loadPaintProject = useCallback(
    async (
      nextProj: WazzimaPaintProjectV1,
      sourceLabel?: string,
      existingMeta?: { fileName: string; ownerUid: string } | null
    ) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      pushUndoSnapshot();
      setFloating(null);
      setSelection(null);
      setPendingText(null);
      await renderPaintProjectToCanvas(canvas, nextProj);
      setProject(nextProj);
      setCanvasSize({ width: canvas.width, height: canvas.height });
      setResizeWidth(canvas.width);
      setResizeHeight(canvas.height);
      const nextName = existingMeta?.fileName || normalizePaintFileName(nextProj.title, 'json');
      setSaveFileName(nextName);
      setEditingExistingFile(existingMeta || null);
      setAllowOverwriteExisting(Boolean(existingMeta));
      notify(
        'ok',
        sourceLabel
          ? `Projeto "${nextProj.title}" carregado de ${sourceLabel} (${canvas.width}×${canvas.height}px).`
          : `Projeto "${nextProj.title}" carregado (${canvas.width}×${canvas.height}px).`
      );
    },
    [notify, pushUndoSnapshot]
  );

  const loadRasterOntoCanvas = useCallback(
    async (dataUrl: string, titleHint: string) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Não foi possível decodificar a imagem.'));
        el.src = dataUrl;
      });
      pushUndoSnapshot();
      const targetW = Math.min(2000, Math.max(64, img.naturalWidth || 800));
      const targetH = Math.min(1600, Math.max(64, img.naturalHeight || 540));
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      setCanvasSize({ width: targetW, height: targetH });
      setResizeWidth(targetW);
      setResizeHeight(targetH);
      const nextProj: WazzimaPaintProjectV1 = {
        ...createEmptyPaintProject(currentUser.username || 'Operador WazzimaGiygg', targetW, targetH),
        title: titleHint.replace(/\.(png|jpg|jpeg|webp|gif|avif|json)$/i, ''),
        rasterSnapshotDataUrl: canvas.toDataURL('image/png'),
      };
      setProject(nextProj);
      setSaveFileName(normalizePaintFileName(nextProj.title, 'json'));
      setEditingExistingFile(null);
      setAllowOverwriteExisting(false);
      notify('ok', `Imagem "${titleHint}" aberta na tela (${targetW}×${targetH}px).`);
    },
    [currentUser.username, notify, pushUndoSnapshot]
  );

  // Check if user navigated here from a Ficheiro: page requesting to open a specific file
  useEffect(() => {
    const fileId = sessionStorage.getItem(OPEN_PAINT_FILE_STORAGE_KEY);
    if (!fileId) return;
    sessionStorage.removeItem(OPEN_PAINT_FILE_STORAGE_KEY);
    (async () => {
      try {
        const doc = await getFileDoc(fileId);
        if (!doc) return;
        if (doc.paintProjectJson) {
          const parsed = parseImportedPaintJson(doc.paintProjectJson, doc.fileName.replace(/\.json$/i, ''));
          if (parsed.ok) {
            await loadPaintProject(parsed.project, doc.title, {
              fileName: doc.fileName,
              ownerUid: doc.uploadedByUid,
            });
            setSaveDescription(doc.description || '');
            setSaveLicense(doc.license || 'CC BY-SA 4.0');
            return;
          }
        }
        await loadRasterOntoCanvas(doc.url, doc.fileName);
      } catch (err: any) {
        notify('err', err?.message || 'Não foi possível abrir o ficheiro no editor.');
      }
    })();
  }, [loadPaintProject, loadRasterOntoCanvas, notify]);

  const handleUndo = useCallback(async () => {
    if (undoStack.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const currentSnap = canvas.toDataURL('image/png');
    const prevSnap = undoStack[undoStack.length - 1];
    setUndoStack(prev => prev.slice(0, -1));
    setRedoStack(prev => [...prev.slice(-24), currentSnap]);
    await restoreDataUrlToCanvas(prevSnap);
    setProject(p => ({ ...p, operations: p.operations.slice(0, -1), updatedAtIso: new Date().toISOString() }));
  }, [restoreDataUrlToCanvas, undoStack]);

  const handleRedo = useCallback(async () => {
    if (redoStack.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const currentSnap = canvas.toDataURL('image/png');
    const nextSnap = redoStack[redoStack.length - 1];
    setRedoStack(prev => prev.slice(0, -1));
    setUndoStack(prev => [...prev.slice(-24), currentSnap]);
    await restoreDataUrlToCanvas(nextSnap);
  }, [redoStack, restoreDataUrlToCanvas]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(canvas.width - 1, Math.round(((e.clientX - rect.left) / rect.width) * canvas.width)));
    const y = Math.max(0, Math.min(canvas.height - 1, Math.round(((e.clientY - rect.top) / rect.height) * canvas.height)));
    return { x, y };
  };

  const constrainPoint = (
    start: { x: number; y: number },
    end: { x: number; y: number },
    tool: PaintToolId,
    shiftKey: boolean
  ): { x: number; y: number } => {
    if (!shiftKey) return end;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    if (tool === 'line') {
      const dist = Math.hypot(dx, dy);
      const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      return {
        x: Math.round(start.x + Math.cos(angle) * dist),
        y: Math.round(start.y + Math.sin(angle) * dist),
      };
    }
    if (tool === 'rect' || tool === 'ellipse') {
      const side = Math.max(Math.abs(dx), Math.abs(dy));
      return {
        x: start.x + (dx < 0 ? -side : side),
        y: start.y + (dy < 0 ? -side : side),
      };
    }
    return end;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    const pt = getCanvasPoint(e);
    const activeColor = e.button === 2 ? secondaryColor : primaryColor;

    if (activeTool === 'eyedropper') {
      const pixel = ctx.getImageData(pt.x, pt.y, 1, 1).data;
      const hex = `#${[pixel[0], pixel[1], pixel[2]].map(v => v.toString(16).padStart(2, '0')).join('')}`;
      if (e.button === 2) {
        setSecondaryColor(hex);
      } else {
        setPrimaryColor(hex);
      }
      notify('info', `Cor capturada: ${hex.toUpperCase()}`);
      return;
    }

    if (activeTool === 'fill') {
      commitFloatingSelection();
      pushUndoSnapshot();
      floodFillCanvasContext(ctx, pt.x, pt.y, activeColor);
      const op: PaintOperation = { kind: 'fill', color: activeColor, x: pt.x, y: pt.y };
      setProject(p => ({
        ...p,
        updatedAtIso: new Date().toISOString(),
        operations: [...p.operations, op],
      }));
      return;
    }

    if (activeTool === 'text') {
      commitFloatingSelection();
      setPendingText({ x: pt.x, y: pt.y, value: '' });
      return;
    }

    if (activeTool === 'select') {
      if (
        floating &&
        pt.x >= floating.x &&
        pt.x <= floating.x + floating.w &&
        pt.y >= floating.y &&
        pt.y <= floating.y + floating.h
      ) {
        dragOffsetRef.current = { dx: pt.x - floating.x, dy: pt.y - floating.y };
        isDrawingRef.current = true;
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      commitFloatingSelection();
      startPtRef.current = pt;
      isDrawingRef.current = true;
      canvas.setPointerCapture(e.pointerId);
      setSelection({ x: pt.x, y: pt.y, w: 0, h: 0 });
      return;
    }

    // Freehand / shape tools
    commitFloatingSelection();
    pushUndoSnapshot();
    isDrawingRef.current = true;
    startPtRef.current = pt;
    canvas.setPointerCapture(e.pointerId);

    if (activeTool === 'pencil' || activeTool === 'brush' || activeTool === 'eraser') {
      currentStrokeRef.current = [[pt.x, pt.y]];
      const op: PaintOperation = {
        kind: 'stroke',
        tool: activeTool,
        color: activeTool === 'eraser' ? secondaryColor : activeColor,
        size: activeTool === 'pencil' ? Math.max(1, Math.min(8, brushSize)) : brushSize,
        points: [[pt.x, pt.y]],
      };
      drawOperationOnContext(ctx, op);
      return;
    }

    if (activeTool === 'line' || activeTool === 'rect' || activeTool === 'ellipse') {
      snapshotBeforeShapeRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    const pt = getCanvasPoint(e);
    setCursorPos(pt);

    if (!isDrawingRef.current) return;

    if (activeTool === 'select') {
      if (floating && dragOffsetRef.current) {
        setFloating(prev =>
          prev
            ? {
                ...prev,
                x: Math.round(pt.x - dragOffsetRef.current!.dx),
                y: Math.round(pt.y - dragOffsetRef.current!.dy),
              }
            : null
        );
        return;
      }
      if (startPtRef.current) {
        const sx = Math.min(startPtRef.current.x, pt.x);
        const sy = Math.min(startPtRef.current.y, pt.y);
        const sw = Math.abs(pt.x - startPtRef.current.x);
        const sh = Math.abs(pt.y - startPtRef.current.y);
        setSelection({ x: sx, y: sy, w: sw, h: sh });
      }
      return;
    }

    if (activeTool === 'pencil' || activeTool === 'brush' || activeTool === 'eraser') {
      const prevPt = currentStrokeRef.current[currentStrokeRef.current.length - 1];
      if (!prevPt) return;
      currentStrokeRef.current.push([pt.x, pt.y]);
      const color = activeTool === 'eraser' ? secondaryColor : primaryColor;
      drawOperationOnContext(ctx, {
        kind: 'stroke',
        tool: activeTool,
        color,
        size: activeTool === 'pencil' ? Math.max(1, Math.min(8, brushSize)) : brushSize,
        points: [prevPt, [pt.x, pt.y]],
      });
      return;
    }

    if (
      (activeTool === 'line' || activeTool === 'rect' || activeTool === 'ellipse') &&
      startPtRef.current &&
      snapshotBeforeShapeRef.current
    ) {
      ctx.putImageData(snapshotBeforeShapeRef.current, 0, 0);
      const s = startPtRef.current;
      const endPt = constrainPoint(s, pt, activeTool, e.shiftKey);
      if (activeTool === 'line') {
        drawOperationOnContext(ctx, {
          kind: 'line',
          color: primaryColor,
          size: brushSize,
          x1: s.x,
          y1: s.y,
          x2: endPt.x,
          y2: endPt.y,
        });
      } else {
        drawOperationOnContext(ctx, {
          kind: activeTool,
          color: primaryColor,
          fillColor: secondaryColor,
          size: brushSize,
          fillMode: shapeFillMode,
          x: Math.min(s.x, endPt.x),
          y: Math.min(s.y, endPt.y),
          w: Math.abs(endPt.x - s.x),
          h: Math.abs(endPt.y - s.y),
        });
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx || !isDrawingRef.current) return;

    const pt = getCanvasPoint(e);
    isDrawingRef.current = false;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (activeTool === 'select') {
      if (dragOffsetRef.current) {
        dragOffsetRef.current = null;
        return;
      }
      if (selection && selection.w > 4 && selection.h > 4) {
        pushUndoSnapshot();
        const data = ctx.getImageData(selection.x, selection.y, selection.w, selection.h);
        ctx.fillStyle = secondaryColor;
        ctx.fillRect(selection.x, selection.y, selection.w, selection.h);
        setFloating({
          x: selection.x,
          y: selection.y,
          w: selection.w,
          h: selection.h,
          imageData: data,
        });
      }
      startPtRef.current = null;
      return;
    }

    if (activeTool === 'pencil' || activeTool === 'brush' || activeTool === 'eraser') {
      const pts = currentStrokeRef.current.slice();
      currentStrokeRef.current = [];
      if (pts.length > 0) {
        const op: PaintOperation = {
          kind: 'stroke',
          tool: activeTool,
          color: activeTool === 'eraser' ? secondaryColor : primaryColor,
          size: activeTool === 'pencil' ? Math.max(1, Math.min(8, brushSize)) : brushSize,
          points: pts,
        };
        setProject(p => ({
          ...p,
          updatedAtIso: new Date().toISOString(),
          operations: [...p.operations, op],
        }));
      }
      return;
    }

    if (
      (activeTool === 'line' || activeTool === 'rect' || activeTool === 'ellipse') &&
      startPtRef.current
    ) {
      const s = startPtRef.current;
      const endPt = constrainPoint(s, pt, activeTool, e.shiftKey);
      let op: PaintOperation;
      if (activeTool === 'line') {
        op = { kind: 'line', color: primaryColor, size: brushSize, x1: s.x, y1: s.y, x2: endPt.x, y2: endPt.y };
      } else {
        op = {
          kind: activeTool,
          color: primaryColor,
          fillColor: secondaryColor,
          size: brushSize,
          fillMode: shapeFillMode,
          x: Math.min(s.x, endPt.x),
          y: Math.min(s.y, endPt.y),
          w: Math.abs(endPt.x - s.x),
          h: Math.abs(endPt.y - s.y),
        };
      }
      setProject(p => ({
        ...p,
        updatedAtIso: new Date().toISOString(),
        operations: [...p.operations, op],
      }));
      snapshotBeforeShapeRef.current = null;
      startPtRef.current = null;
    }
  };

  const handleDeleteSelection = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    if (floating) {
      pushUndoSnapshot();
      setFloating(null);
      setSelection(null);
      notify('info', 'Seleção removida.');
      return;
    }
    if (selection && selection.w > 0 && selection.h > 0) {
      pushUndoSnapshot();
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(selection.x, selection.y, selection.w, selection.h);
      setSelection(null);
      notify('info', 'Área selecionada apagada.');
    }
  }, [floating, notify, pushUndoSnapshot, secondaryColor, selection]);

  const handleCropToSelection = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    const rect = floating || selection;
    if (!rect || rect.w < 8 || rect.h < 8) {
      notify('info', 'Faça uma seleção maior que 8×8 px para recortar.');
      return;
    }
    pushUndoSnapshot();
    const targetW = Math.min(canvas.width, Math.max(8, Math.round(rect.w)));
    const targetH = Math.min(canvas.height, Math.max(8, Math.round(rect.h)));
    let cropData: ImageData;
    if (floating) {
      cropData = floating.imageData;
    } else {
      const sx = Math.max(0, Math.min(canvas.width - targetW, Math.round(rect.x)));
      const sy = Math.max(0, Math.min(canvas.height - targetH, Math.round(rect.y)));
      cropData = ctx.getImageData(sx, sy, targetW, targetH);
    }
    canvas.width = targetW;
    canvas.height = targetH;
    const nextCtx = canvas.getContext('2d', { willReadFrequently: true });
    if (!nextCtx) return;
    nextCtx.putImageData(cropData, 0, 0);
    const snap = canvas.toDataURL('image/png');
    setCanvasSize({ width: targetW, height: targetH });
    setResizeWidth(targetW);
    setResizeHeight(targetH);
    setFloating(null);
    setSelection(null);
    setProject(p => ({
      ...p,
      width: targetW,
      height: targetH,
      updatedAtIso: new Date().toISOString(),
      operations: [],
      rasterSnapshotDataUrl: snap,
    }));
    notify('ok', `Imagem recortada para ${targetW}×${targetH}px.`);
  }, [floating, notify, pushUndoSnapshot, selection]);

  const applyPendingText = () => {
    if (!pendingText || !pendingText.value.trim()) {
      setPendingText(null);
      return;
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    pushUndoSnapshot();
    const op: PaintOperation = {
      kind: 'text',
      color: primaryColor,
      fontFamily,
      fontSizePx,
      bold: fontBold,
      text: pendingText.value,
      x: pendingText.x,
      y: pendingText.y,
    };
    drawOperationOnContext(ctx, op);
    setProject(p => ({
      ...p,
      updatedAtIso: new Date().toISOString(),
      operations: [...p.operations, op],
    }));
    setPendingText(null);
  };

  const applyTransform = (action: 'rotate-cw' | 'flip-h' | 'flip-v') => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    commitFloatingSelection();
    pushUndoSnapshot();
    drawOperationOnContext(ctx, { kind: 'transform', action });
    setCanvasSize({ width: canvas.width, height: canvas.height });
    setResizeWidth(canvas.width);
    setResizeHeight(canvas.height);
    setProject(p => ({
      ...p,
      width: canvas.width,
      height: canvas.height,
      updatedAtIso: new Date().toISOString(),
      operations: [...p.operations, { kind: 'transform', action }],
    }));
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    commitFloatingSelection();
    pushUndoSnapshot();
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setProject(p => ({
      ...p,
      backgroundColor: secondaryColor,
      rasterSnapshotDataUrl: undefined,
      updatedAtIso: new Date().toISOString(),
      operations: [{ kind: 'clear', color: secondaryColor }],
    }));
    notify('info', 'Tela limpa.');
  };

  const handleNewProject = () => {
    commitFloatingSelection();
    const empty = createEmptyPaintProject(currentUser.username || 'Operador WazzimaGiygg', 800, 540);
    setProject(empty);
    setUndoStack([]);
    setRedoStack([]);
    setSavedDoc(null);
    setSaveFileName('Desenho_sem_titulo.json');
    setSaveDescription('');
    setEditingExistingFile(null);
    setAllowOverwriteExisting(false);
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 800;
      canvas.height = 540;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 800, 540);
      }
    }
    setCanvasSize({ width: 800, height: 540 });
    setResizeWidth(800);
    setResizeHeight(540);
    notify('info', 'Novo desenho criado (800×540px).');
  };

  const handleApplyResize = (e: React.FormEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const targetW = Math.min(2400, Math.max(64, Math.round(resizeWidth || canvas.width)));
    const targetH = Math.min(1800, Math.max(64, Math.round(resizeHeight || canvas.height)));
    commitFloatingSelection();
    pushUndoSnapshot();

    const temp = document.createElement('canvas');
    temp.width = canvas.width;
    temp.height = canvas.height;
    const tctx = temp.getContext('2d');
    if (!tctx) return;
    tctx.drawImage(canvas, 0, 0);

    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (resizeScaleContent) {
      ctx.drawImage(temp, 0, 0, targetW, targetH);
    } else {
      ctx.drawImage(temp, 0, 0);
    }

    const resizedSnapshot = canvas.toDataURL('image/png');
    setCanvasSize({ width: targetW, height: targetH });
    setProject(p => ({
      ...p,
      width: targetW,
      height: targetH,
      updatedAtIso: new Date().toISOString(),
      operations: [],
      rasterSnapshotDataUrl: resizedSnapshot,
    }));
    setShowResizeModal(false);
    notify(
      'ok',
      `Imagem redimensionada para ${targetW}×${targetH}px (${resizeScaleContent ? 'conteúdo escalado' : 'tela ajustada'}).`
    );
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    commitFloatingSelection();
    canvas.toBlob(blob => {
      if (blob) {
        downloadBlob(blob, normalizePaintFileName(project.title, 'png'));
        notify('ok', 'PNG exportado com sucesso.');
      }
    }, 'image/png');
  };

  const handleExportJpg = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    commitFloatingSelection();
    const flat = document.createElement('canvas');
    flat.width = canvas.width;
    flat.height = canvas.height;
    const fctx = flat.getContext('2d');
    if (!fctx) return;
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(0, 0, flat.width, flat.height);
    fctx.drawImage(canvas, 0, 0);
    flat.toBlob(
      blob => {
        if (blob) {
          downloadBlob(blob, normalizePaintFileName(project.title, 'jpg'));
          notify('ok', 'JPG exportado com sucesso.');
        }
      },
      'image/jpeg',
      0.92
    );
  };

  const handleExportGif = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    commitFloatingSelection();
    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const blob = encodeImageDataToGifBlob(imgData);
      downloadBlob(blob, normalizePaintFileName(project.title, 'gif'));
      notify('ok', 'GIF exportado com sucesso.');
    } catch (err: any) {
      notify('err', 'Falha ao exportar GIF: ' + (err?.message || String(err)));
    }
  };

  const handleExportJson = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    commitFloatingSelection();
    const fullProject: WazzimaPaintProjectV1 = {
      ...project,
      schema: WAZZIMA_PAINT_JSON_SCHEMA,
      width: canvas.width,
      height: canvas.height,
      updatedAtIso: new Date().toISOString(),
      rasterSnapshotDataUrl:
        project.operations.length === 0 ? canvas.toDataURL('image/png') : project.rasterSnapshotDataUrl,
    };
    const jsonText = JSON.stringify(fullProject, null, 2);
    const blob = new Blob([jsonText], { type: 'application/json' });
    downloadBlob(blob, normalizePaintFileName(project.title, 'json'));
    notify('ok', `Arquivo JSON (${WAZZIMA_PAINT_JSON_SCHEMA}) exportado!`);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedPaintJson(text, file.name.replace(/\.json$/i, ''));
      if (!parsed.ok) {
        notify('err', parsed.error);
        return;
      }
      await loadPaintProject(parsed.project, file.name);
    } catch (err: any) {
      notify('err', err?.message || 'Erro ao importar JSON.');
    }
  };

  const handleImportRasterFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|gif|avif)$/i.test(file.type)) {
      notify('err', 'Selecione uma imagem raster válida (PNG, JPG, WebP, GIF ou AVIF).');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await loadRasterOntoCanvas(String(reader.result || ''), file.name);
      } catch (err: any) {
        notify('err', err?.message || 'Falha ao carregar imagem no editor.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDropOnCanvas = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (/\.json$/i.test(file.name) || file.type === 'application/json') {
      try {
        const text = await file.text();
        const parsed = parseImportedPaintJson(text, file.name.replace(/\.json$/i, ''));
        if (!parsed.ok) {
          notify('err', parsed.error);
          return;
        }
        await loadPaintProject(parsed.project, file.name, null);
      } catch (err: any) {
        notify('err', err?.message || 'Erro ao importar JSON arrastado.');
      }
      return;
    }
    if (/^image\/(png|jpeg|jpg|webp|gif|avif)$/i.test(file.type)) {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          await loadRasterOntoCanvas(String(reader.result || ''), file.name);
        } catch (err: any) {
          notify('err', err?.message || 'Falha ao carregar imagem arrastada.');
        }
      };
      reader.readAsDataURL(file);
      return;
    }
    notify('err', 'Arraste um arquivo .json (wazzima-paint-json/v1) ou imagem PNG/JPG/WebP/GIF/AVIF.');
  };

  const handleSaveToFirestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser.isAnonymous) {
      notify('err', 'Entre com sua conta Google para anexar a imagem no banco de dados.');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    commitFloatingSelection();

    setIsSaving(true);
    try {
      const normalizedFileName = normalizePaintFileName(saveFileName || project.title, 'json');
      const projectToSave: WazzimaPaintProjectV1 = {
        ...project,
        title: normalizedFileName.replace(/\.json$/i, ''),
        author: currentUser.username || project.author,
        width: canvas.width,
        height: canvas.height,
        updatedAtIso: new Date().toISOString(),
      };
      const compactJson = buildCompactPaintProjectJson(projectToSave, canvas);
      const previewBudget = Math.max(
        20_000,
        Math.min(MAX_PAINT_PREVIEW_DATAURL_BYTES, 960_000 - compactJson.length)
      );
      const preview = exportCanvasPreviewForFirestore(canvas, previewBudget);

      const docResult = await saveUploadedFile({
        fileName: normalizedFileName,
        dataUrl: preview.dataUrl,
        mimeType: preview.mimeType,
        size: new TextEncoder().encode(compactJson).length,
        description:
          saveDescription.trim() ||
          `Imagem JSON editável (${WAZZIMA_PAINT_JSON_SCHEMA}) criada no Editor de Imagens WazzimaGiygg.`,
        license: saveLicense,
        author: currentUser.username,
        authorId: currentUser.uid,
        width: canvas.width,
        height: canvas.height,
        isPaintProject: true,
        paintProjectJson: compactJson,
        categories: saveCategories,
        allowOverwrite: allowOverwriteExisting,
        isBureaucrat,
      });

      setSavedDoc(docResult);
      setEditingExistingFile({ fileName: docResult.fileName, ownerUid: docResult.uploadedByUid });
      setAllowOverwriteExisting(true);
      setShowSaveModal(false);
      notify(
        'ok',
        `Ficheiro "${docResult.fileName}" salvo no Firestore com sucesso! Copie o wikitexto abaixo para usar em artigos.`
      );
    } catch (err: any) {
      notify('err', err?.message || 'Erro ao anexar imagem JSON no banco de dados.');
    } finally {
      setIsSaving(false);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (floating || (selection && selection.w > 0 && selection.h > 0)) {
          e.preventDefault();
          handleDeleteSelection();
        }
      } else if (e.key === 'Escape') {
        if (pendingText) {
          setPendingText(null);
        } else if (floating) {
          commitFloatingSelection();
        } else if (selection) {
          setSelection(null);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commitFloatingSelection, floating, handleDeleteSelection, handleRedo, handleUndo, pendingText, selection]);

  const liveJsonPreview = useMemo(() => {
    const payload: WazzimaPaintProjectV1 = {
      ...project,
      width: canvasSize.width,
      height: canvasSize.height,
      rasterSnapshotDataUrl: project.rasterSnapshotDataUrl
        ? `[dataURL omitida na prévia: ${project.rasterSnapshotDataUrl.length.toLocaleString('pt-BR')} chars]`
        : undefined,
    };
    return JSON.stringify(payload, null, 2);
  }, [canvasSize.height, canvasSize.width, project]);

  const estimatedJsonBytes = useMemo(
    () => new TextEncoder().encode(JSON.stringify(project)).length,
    [project]
  );

  const filteredWikiFiles = useMemo(
    () => (galleryFilter === 'json' ? wikiFiles.filter(f => Boolean(f.isPaintProject)) : wikiFiles),
    [galleryFilter, wikiFiles]
  );

  const savedWikitext = savedDoc
    ? `[[${savedDoc.title}|thumb|${snippetWidth}px|${savedDoc.description || savedDoc.fileName}]]`
    : '';

  return (
    <div className="py-2 space-y-4 text-xs">
      {/* Header */}
      <div className="border-b border-[#a2a9b1] dark:border-gray-700 pb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-serif text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Palette className="w-6 h-6 text-[#0645ad] dark:text-[#6ba4ff]" />
            <span>Editor de Imagens WazzimaGiygg</span>
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-600 dark:text-gray-400">
            <span>
              Portado de{' '}
              <a
                href={PAINT_SOURCE_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-medium inline-flex items-center gap-0.5"
              >
                Gerenciador-do-Ecossistema-WazzimaGiygg
                <ExternalLink className="w-3 h-3" />
              </a>
            </span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {PAINT_EDITOR_UPDATE_ID}
            </span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              {IMAGE_RESIZE_UPDATE_ID}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigateToPage('Especial:Carregar_arquivo')}
            className="px-2.5 py-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>UploadWizard</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSaveFileName(normalizePaintFileName(project.title, 'json'));
              setShowSaveModal(true);
            }}
            className="px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white font-semibold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Anexar JSON na Wiki</span>
          </button>
        </div>
      </div>

      {/* Blaze Notice (informational only — JSON attachments work without Blaze) */}
      {!isBlazePlanActive && (
        <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded flex flex-wrap items-center justify-between gap-2 text-blue-900 dark:text-blue-200">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-500 shrink-0" />
            <span>
              Anexos <strong>.JSON</strong> do Editor de Imagens (<code>{WAZZIMA_PAINT_JSON_SCHEMA}</code>) salvam diretamente no Firestore sem precisar do Plano Blaze. O Blaze é exigido apenas para imagens raster no UploadWizard.
            </span>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => toggleBlazePlan(true)}
              className="px-2.5 py-1 rounded bg-orange-600 hover:bg-orange-700 text-white font-semibold cursor-pointer"
            >
              Ativar Plano Blaze
            </button>
          )}
        </div>
      )}

      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`p-2.5 rounded border flex items-center justify-between gap-2 ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : statusMessage.type === 'err'
              ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
              : 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {statusMessage.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </span>
          <button type="button" onClick={() => setStatusMessage(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Attached Result Wikitext Banner */}
      {savedDoc && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-sm text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Anexado na Wiki: {savedDoc.title}</span>
            </div>
            <button
              type="button"
              onClick={() => navigateToPage(savedDoc.id)}
              className="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Abrir página do ficheiro</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-gray-700 dark:text-gray-300">Largura no artigo ({IMAGE_RESIZE_UPDATE_ID}):</span>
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
            <code className="flex-1 p-2 rounded bg-white dark:bg-gray-900 border border-emerald-300 dark:border-emerald-800 font-mono text-[11px] select-all">
              {savedWikitext}
            </code>
            <button
              type="button"
              onClick={() => copyText('saved', savedWikitext)}
              className="px-3 py-2 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'saved' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'saved' ? 'Copiado!' : 'Copiar'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Editor Shell */}
      <div className="border border-[#a2a9b1] dark:border-gray-700 rounded bg-[#f8f9fa] dark:bg-gray-900 overflow-hidden shadow-xs">
        {/* Top Action Toolbar */}
        <div className="p-2 bg-[#eaecf0] dark:bg-gray-800 border-b border-[#a2a9b1] dark:border-gray-700 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              value={project.title}
              onChange={e => setProject(p => ({ ...p, title: e.target.value }))}
              title="Título do projeto"
              className="px-2 py-1 w-44 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-xs font-mono text-gray-900 dark:text-gray-100"
            />
            <button
              type="button"
              onClick={handleNewProject}
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-700 inline-flex items-center gap-1 cursor-pointer"
              title="Novo desenho"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Novo</span>
            </button>
            <button
              type="button"
              onClick={() => importJsonRef.current?.click()}
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-700 inline-flex items-center gap-1 cursor-pointer"
              title="Importar arquivo .json exportado do editor"
            >
              <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Abrir JSON</span>
            </button>
            <button
              type="button"
              onClick={() => importRasterRef.current?.click()}
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-700 inline-flex items-center gap-1 cursor-pointer"
              title="Carregar imagem PNG/JPG/WebP/GIF na tela"
            >
              <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
              <span>Abrir Imagem</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGalleryModal(true)}
              className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-700 inline-flex items-center gap-1 cursor-pointer"
              title="Abrir ficheiro já salvo na Wiki"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-600" />
              <span>Da Wiki ({wikiFiles.length})</span>
            </button>

            <input
              ref={importJsonRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportJsonFile}
            />
            <input
              ref={importRasterRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              className="hidden"
              onChange={handleImportRasterFile}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 disabled:opacity-40 cursor-pointer"
              title="Desfazer (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 disabled:opacity-40 cursor-pointer"
              title="Refazer (Ctrl+Shift+Z)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setResizeWidth(canvasSize.width);
                setResizeHeight(canvasSize.height);
                setShowResizeModal(true);
              }}
              className="px-2 py-1 rounded border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-[#0645ad] dark:text-[#6ba4ff] font-semibold inline-flex items-center gap-1 cursor-pointer"
              title={`Redimensionar tela/imagem (${IMAGE_RESIZE_UPDATE_ID})`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Redimensionar ({canvasSize.width}×{canvasSize.height})</span>
            </button>
            <button
              type="button"
              onClick={() => applyTransform('rotate-cw')}
              className="p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 cursor-pointer"
              title="Girar 90° horário"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyTransform('flip-h')}
              className="p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 cursor-pointer"
              title="Espelhar horizontalmente"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyTransform('flip-v')}
              className="p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 cursor-pointer"
              title="Espelhar verticalmente"
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
            </button>
            {(selection || floating) && (
              <>
                <button
                  type="button"
                  onClick={handleCropToSelection}
                  className="px-2 py-1 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  title="Recortar tela para a seleção atual"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Recortar</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelection}
                  className="px-2 py-1 rounded border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  title="Apagar área selecionada (Delete)"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Apagar seleção</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowJsonInspector(v => !v)}
              className={`px-2 py-1 rounded border inline-flex items-center gap-1 font-semibold cursor-pointer ${
                showJsonInspector
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200'
              }`}
              title="Mostrar/ocultar inspetor do modelo JSON ao vivo"
            >
              <Braces className="w-3.5 h-3.5" />
              <span>JSON ao vivo</span>
            </button>
            <button
              type="button"
              onClick={handleClearCanvas}
              className="p-1.5 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-red-600 cursor-pointer"
              title="Limpar tela"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sub Toolbar: Brush size, shape fill, font, zoom, exports */}
        <div className="px-2 py-1.5 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5">
              <span className="text-gray-600 dark:text-gray-400 font-medium">Traço:</span>
              <select
                value={brushSize}
                onChange={e => setBrushSize(Number(e.target.value))}
                className="px-1.5 py-0.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
              >
                {PAINT_BRUSH_SIZES.map(sz => (
                  <option key={sz} value={sz}>
                    {sz} px
                  </option>
                ))}
              </select>
            </label>

            {(activeTool === 'rect' || activeTool === 'ellipse') && (
              <label className="inline-flex items-center gap-1.5">
                <span className="text-gray-600 dark:text-gray-400 font-medium">Forma:</span>
                <select
                  value={shapeFillMode}
                  onChange={e => setShapeFillMode(e.target.value as PaintShapeFillMode)}
                  className="px-1.5 py-0.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                >
                  <option value="outline">Apenas contorno</option>
                  <option value="filled">Preenchida</option>
                  <option value="both">Contorno + preenchimento</option>
                </select>
              </label>
            )}

            {activeTool === 'text' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={fontFamily}
                  onChange={e => setFontFamily(e.target.value)}
                  className="px-1.5 py-0.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900"
                >
                  {FONT_FAMILIES.map(f => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={8}
                  max={120}
                  value={fontSizePx}
                  onChange={e => setFontSizePx(Number(e.target.value) || 20)}
                  className="w-14 px-1.5 py-0.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setFontBold(b => !b)}
                  className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                    fontBold
                      ? 'bg-[#3366cc] text-white border-[#254b99]'
                      : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700'
                  }`}
                >
                  B
                </button>
              </div>
            )}

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom(z => Math.max(0.25, +(z - 0.25).toFixed(2)))}
                className="p-1 rounded border border-gray-300 dark:border-gray-700 cursor-pointer"
                title="Diminuir zoom"
              >
                <ZoomOut className="w-3 h-3" />
              </button>
              <span className="font-mono w-10 text-center">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom(z => Math.min(3, +(z + 0.25).toFixed(2)))}
                className="p-1 rounded border border-gray-300 dark:border-gray-700 cursor-pointer"
                title="Aumentar zoom"
              >
                <ZoomIn className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setShowGrid(g => !g)}
                className={`ml-1 p-1 rounded border cursor-pointer ${
                  showGrid
                    ? 'bg-blue-100 dark:bg-blue-900/60 border-blue-400 text-blue-700'
                    : 'border-gray-300 dark:border-gray-700'
                }`}
                title="Mostrar/ocultar grade"
              >
                <Grid className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Local Export Buttons */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-gray-500 mr-1">Exportar:</span>
            <button
              type="button"
              onClick={handleExportJson}
              className="px-2 py-0.5 rounded border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>.JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportPng}
              className="px-2 py-0.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
            >
              .PNG
            </button>
            <button
              type="button"
              onClick={handleExportJpg}
              className="px-2 py-0.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
            >
              .JPG
            </button>
            <button
              type="button"
              onClick={handleExportGif}
              className="px-2 py-0.5 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
            >
              .GIF
            </button>
          </div>
        </div>

        {/* Workspace: Left Tool Column + Canvas */}
        <div className="flex flex-col md:flex-row min-h-[440px]">
          {/* Tool Palette Column */}
          <div className="md:w-14 bg-[#eaecf0] dark:bg-gray-800 border-b md:border-b-0 md:border-r border-[#a2a9b1] dark:border-gray-700 p-1.5 flex md:flex-col flex-wrap gap-1 justify-center md:justify-start shrink-0">
            {TOOL_LIST.map(tool => {
              const Icon = tool.icon;
              const isActive = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    commitFloatingSelection();
                    setActiveTool(tool.id);
                  }}
                  title={`${tool.label} (${tool.shortcut})`}
                  className={`p-2 rounded border transition-colors flex items-center justify-center cursor-pointer ${
                    isActive
                      ? 'bg-[#3366cc] text-white border-[#254b99] shadow-2xs'
                      : 'bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          {/* Scrollable Canvas Stage (supports drag-and-drop .json / images) */}
          <div
            onDragOver={e => {
              e.preventDefault();
              if (!isDragOver) setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDropOnCanvas}
            className={`flex-1 overflow-auto p-4 flex items-start justify-center relative transition-colors ${
              isDragOver
                ? 'bg-indigo-100/80 dark:bg-indigo-950/60 ring-2 ring-inset ring-indigo-500'
                : 'bg-[#d8dde3] dark:bg-[#0d111a]'
            }`}
          >
            {isDragOver && (
              <div className="pointer-events-none absolute inset-3 z-20 rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-500/10 flex items-center justify-center">
                <span className="px-4 py-2 rounded bg-indigo-700 text-white font-semibold shadow-lg">
                  Solte o arquivo .JSON ou imagem aqui para abrir no editor
                </span>
              </div>
            )}
            <div
              className="relative shadow-md border border-gray-400 dark:border-gray-600 bg-white select-none"
              style={{
                width: Math.round(canvasSize.width * zoom),
                height: Math.round(canvasSize.height * zoom),
              }}
            >
              <canvas
                ref={canvasRef}
                onContextMenu={e => e.preventDefault()}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                style={{
                  width: '100%',
                  height: '100%',
                  imageRendering: zoom >= 1.5 ? 'pixelated' : 'auto',
                  cursor:
                    activeTool === 'eyedropper'
                      ? 'crosshair'
                      : activeTool === 'text'
                      ? 'text'
                      : activeTool === 'select'
                      ? 'default'
                      : 'crosshair',
                }}
              />

              {/* Subtle CSS grid overlay */}
              {showGrid && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(59,130,246,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(59,130,246,0.22) 1px, transparent 1px)',
                    backgroundSize: `${Math.round(16 * zoom)}px ${Math.round(16 * zoom)}px`,
                  }}
                />
              )}

              {/* Active Selection Box */}
              {selection && !floating && selection.w > 0 && selection.h > 0 && (
                <div
                  className="pointer-events-none absolute border border-dashed border-[#3366cc] bg-blue-500/10"
                  style={{
                    left: selection.x * zoom,
                    top: selection.y * zoom,
                    width: selection.w * zoom,
                    height: selection.h * zoom,
                  }}
                />
              )}

              {/* Floating Selection Preview (renders actual moved pixels) */}
              {floating && (
                <div
                  className="pointer-events-none absolute border border-dashed border-[#3366cc] shadow-md overflow-hidden"
                  style={{
                    left: floating.x * zoom,
                    top: floating.y * zoom,
                    width: floating.w * zoom,
                    height: floating.h * zoom,
                  }}
                >
                  <canvas
                    ref={floatingCanvasRef}
                    className="w-full h-full block"
                    style={{ imageRendering: zoom >= 1.5 ? 'pixelated' : 'auto' }}
                  />
                </div>
              )}

              {/* Inline Text Box Overlay */}
              {pendingText && (
                <div
                  className="absolute z-10 bg-white/95 dark:bg-gray-900/95 border border-[#3366cc] rounded p-1.5 shadow-lg space-y-1"
                  style={{
                    left: Math.min(pendingText.x * zoom, Math.max(0, canvasSize.width * zoom - 200)),
                    top: pendingText.y * zoom,
                  }}
                >
                  <textarea
                    autoFocus
                    rows={2}
                    value={pendingText.value}
                    onChange={e => setPendingText(prev => (prev ? { ...prev, value: e.target.value } : null))}
                    placeholder="Digite o texto..."
                    className="w-44 text-xs p-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100"
                  />
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setPendingText(null)}
                      className="px-2 py-0.5 rounded border border-gray-300 text-[10px] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={applyPendingText}
                      className="px-2 py-0.5 rounded bg-[#3366cc] text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Live JSON Model Inspector Side Panel */}
          {showJsonInspector && (
            <aside className="w-full md:w-80 border-t md:border-t-0 md:border-l border-[#a2a9b1] dark:border-gray-700 bg-gray-950 text-gray-100 flex flex-col max-h-[560px] shrink-0">
              <div className="px-3 py-2 bg-gray-900 border-b border-gray-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-[11px] font-bold text-indigo-300 truncate">
                    {WAZZIMA_PAINT_JSON_SCHEMA}
                  </div>
                  <div className="text-[10px] text-gray-400 tabular-nums">
                    {(estimatedJsonBytes / 1024).toFixed(1)} KB / {Math.round(MAX_PAINT_JSON_BYTES / 1000)} KB máx.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText('inspector', liveJsonPreview)}
                  className="px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedKey === 'inspector' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'inspector' ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
              <pre className="flex-1 overflow-auto p-3 text-[10px] font-mono leading-relaxed text-emerald-200 whitespace-pre-wrap break-all">
                {liveJsonPreview}
              </pre>
            </aside>
          )}
        </div>

        {/* Bottom Classic MS Paint Color Palette + Status Bar */}
        <div className="p-2 bg-[#eaecf0] dark:bg-gray-800 border-t border-[#a2a9b1] dark:border-gray-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Primary / Secondary Swatches */}
            <div className="flex items-center gap-1.5">
              <label className="flex flex-col items-center text-[10px] text-gray-600 dark:text-gray-400 cursor-pointer" title="Cor principal (clique esquerdo)">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={e => setPrimaryColor(e.target.value)}
                  className="w-7 h-7 rounded border border-gray-500 cursor-pointer p-0 bg-transparent"
                />
                <span>Cor 1</span>
              </label>
              <label className="flex flex-col items-center text-[10px] text-gray-600 dark:text-gray-400 cursor-pointer" title="Cor secundária / fundo (clique direito)">
                <input
                  type="color"
                  value={secondaryColor}
                  onChange={e => setSecondaryColor(e.target.value)}
                  className="w-7 h-7 rounded border border-gray-500 cursor-pointer p-0 bg-transparent"
                />
                <span>Cor 2</span>
              </label>
            </div>

            {/* 28-color Classic Palette */}
            <div className="grid grid-cols-14 gap-0.5">
              {MS_PAINT_PALETTE.map(hex => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setPrimaryColor(hex)}
                  onContextMenu={e => {
                    e.preventDefault();
                    setSecondaryColor(hex);
                  }}
                  title={`${hex.toUpperCase()} (Esq: Cor 1 / Dir: Cor 2)`}
                  className={`w-4 h-4 rounded-[2px] border cursor-pointer ${
                    primaryColor.toLowerCase() === hex.toLowerCase()
                      ? 'border-blue-600 ring-1 ring-blue-500'
                      : 'border-gray-500/60'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-gray-600 dark:text-gray-400">
            <span>{WAZZIMA_PAINT_JSON_SCHEMA}</span>
            <span>•</span>
            <span>{canvasSize.width} × {canvasSize.height} px</span>
            <span>•</span>
            <span>{cursorPos ? `X:${cursorPos.x} Y:${cursorPos.y}` : 'X:— Y:—'}</span>
            <span>•</span>
            <span>{project.operations.length} op(s)</span>
          </div>
        </div>
      </div>

      {/* RESIZE MODAL (WZW.15.C.155754.7EA) */}
      {showResizeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleApplyResize}
            className="bg-white dark:bg-[#1a1f2c] border border-gray-300 dark:border-gray-700 rounded-lg shadow-2xl w-full max-w-md overflow-hidden text-xs"
          >
            <div className="px-4 py-3 bg-[#eaecf0] dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700 flex items-center justify-between">
              <div className="font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Maximize2 className="w-4 h-4 text-[#0645ad]" />
                <span>Redimensionar Imagem ({IMAGE_RESIZE_UPDATE_ID})</span>
              </div>
              <button type="button" onClick={() => setShowResizeModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-gray-700 dark:text-gray-300">Largura (px)</span>
                  <input
                    type="number"
                    min={64}
                    max={2400}
                    value={resizeWidth}
                    onChange={e => {
                      const nextW = Number(e.target.value) || 64;
                      setResizeWidth(nextW);
                      if (resizeLockRatio && canvasSize.width > 0) {
                        setResizeHeight(Math.max(64, Math.round((nextW / canvasSize.width) * canvasSize.height)));
                      }
                    }}
                    className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-gray-700 dark:text-gray-300">Altura (px)</span>
                  <input
                    type="number"
                    min={64}
                    max={1800}
                    value={resizeHeight}
                    onChange={e => {
                      const nextH = Number(e.target.value) || 64;
                      setResizeHeight(nextH);
                      if (resizeLockRatio && canvasSize.height > 0) {
                        setResizeWidth(Math.max(64, Math.round((nextH / canvasSize.height) * canvasSize.width)));
                      }
                    }}
                    className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 font-mono"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resizeLockRatio}
                    onChange={e => setResizeLockRatio(e.target.checked)}
                  />
                  <span>Manter proporção original ({canvasSize.width}×{canvasSize.height})</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={resizeScaleContent}
                    onChange={e => setResizeScaleContent(e.target.checked)}
                  />
                  <span>Redimensionar/escalar o conteúdo desenhado (desmarque para apenas ajustar a tela)</span>
                </label>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-gray-600 dark:text-gray-400">Predefinições:</div>
                <div className="flex flex-wrap gap-1.5">
                  {PAINT_CANVAS_PRESETS.map(preset => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setResizeWidth(preset.width);
                        setResizeHeight(preset.height);
                      }}
                      className="px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-[11px] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResizeModal(false)}
                className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] text-white font-semibold cursor-pointer"
              >
                Aplicar Redimensionamento
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SAVE / ATTACH TO FIRESTORE MODAL */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveToFirestore}
            className="bg-white dark:bg-[#1a1f2c] border border-gray-300 dark:border-gray-700 rounded-lg shadow-2xl w-full max-w-md overflow-hidden text-xs"
          >
            <div className="px-4 py-3 bg-[#eaecf0] dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700 flex items-center justify-between">
              <div className="font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#0645ad]" />
                <span>Anexar Imagem JSON na Wiki</span>
              </div>
              <button type="button" onClick={() => setShowSaveModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <p className="text-[11px] text-gray-600 dark:text-gray-400">
                Grava o arquivo <code>{WAZZIMA_PAINT_JSON_SCHEMA}</code> (máx. {Math.round(MAX_PAINT_JSON_BYTES / 1000)} KB) + pré-visualização raster otimizada em <code>/wiki_files</code> no Firestore para uso em qualquer artigo via <code>[[Ficheiro:...]]</code>.
              </p>

              <label className="block space-y-1">
                <span className="font-semibold text-gray-700 dark:text-gray-300">Nome do ficheiro (.json) *</span>
                <div className="flex">
                  <span className="inline-flex items-center px-2 rounded-l border border-r-0 border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 font-mono text-gray-500">
                    Ficheiro:
                  </span>
                  <input
                    type="text"
                    required
                    value={saveFileName}
                    onChange={e => setSaveFileName(e.target.value.replace(/^Ficheiro:/i, ''))}
                    className="flex-1 p-2 rounded-r border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 font-mono"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-gray-700 dark:text-gray-300">Descrição / Legenda</span>
                <textarea
                  rows={2}
                  value={saveDescription}
                  onChange={e => setSaveDescription(e.target.value)}
                  placeholder="Descreva esta imagem ou diagrama..."
                  className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-gray-700 dark:text-gray-300">Licença</span>
                <select
                  value={saveLicense}
                  onChange={e => setSaveLicense(e.target.value)}
                  className="w-full p-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900"
                >
                  <option value="CC BY-SA 4.0">CC BY-SA 4.0</option>
                  <option value="Domínio Público">Domínio Público</option>
                  <option value="GNU Free Documentation License">GFDL</option>
                  <option value="Uso Justo / Fair Use">Uso Justo / Fair Use</option>
                </select>
              </label>

              <div className="p-2.5 rounded border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-semibold text-emerald-950 dark:text-emerald-200 text-[11px]">
                    Categorias da Imagem JSON
                  </span>
                  <div className="flex items-center gap-1">
                    <UpdateIdBadge id={JSON_IMAGE_UPLOAD_UPDATE_ID} tone="blue" />
                    <UpdateIdBadge id={JSON_IMAGE_CATEGORIES_UPDATE_ID} tone="teal" />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {JSON_IMAGE_CATEGORY_PRESETS.map(cat => {
                    const active = saveCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setSaveCategories(prev =>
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

              {editingExistingFile && (
                <label className="flex items-start gap-2 p-2.5 rounded bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowOverwriteExisting}
                    onChange={e => setAllowOverwriteExisting(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span className="text-[11px] text-indigo-950 dark:text-indigo-200">
                    <strong>Atualizar ficheiro existente na Wiki</strong> (<code>{editingExistingFile.fileName}</code>).
                    Desmarque para salvar como uma nova cópia com outro nome.
                  </span>
                </label>
              )}

              {currentUser.isAnonymous && (
                <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex items-center justify-between gap-2">
                  <span>Faça login com Google para anexar.</span>
                  <button
                    type="button"
                    onClick={loginWithGoogle}
                    className="px-2 py-1 rounded bg-[#3366cc] text-white font-semibold cursor-pointer"
                  >
                    Entrar
                  </button>
                </div>
              )}
            </div>
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="px-3 py-1.5 rounded border border-gray-300 dark:border-gray-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSaving || currentUser.isAnonymous}
                className="px-3 py-1.5 rounded bg-[#3366cc] hover:bg-[#254b99] disabled:opacity-50 text-white font-semibold cursor-pointer"
              >
                {isSaving
                  ? 'Salvando no Firestore...'
                  : allowOverwriteExisting && editingExistingFile
                  ? 'Atualizar Ficheiro JSON'
                  : 'Anexar e Gerar Wikitexto'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* OPEN FROM WIKI GALLERY MODAL */}
      {showGalleryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-[#1a1f2c] border border-gray-300 dark:border-gray-700 rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden text-xs">
            <div className="px-4 py-3 bg-[#eaecf0] dark:bg-gray-800 border-b border-gray-300 dark:border-gray-700 flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-amber-600" />
                <span>Abrir Ficheiro da Wiki ({filteredWikiFiles.length})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setGalleryFilter('all')}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                    galleryFilter === 'all'
                      ? 'bg-[#3366cc] text-white border-[#254b99]'
                      : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600'
                  }`}
                >
                  Todos ({wikiFiles.length})
                </button>
                <button
                  type="button"
                  onClick={() => setGalleryFilter('json')}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                    galleryFilter === 'json'
                      ? 'bg-indigo-600 text-white border-indigo-700'
                      : 'bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600'
                  }`}
                >
                  Somente JSON Editáveis ({wikiFiles.filter(f => Boolean(f.isPaintProject)).length})
                </button>
                <button type="button" onClick={() => setShowGalleryModal(false)} className="ml-1 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 max-h-96 overflow-y-auto">
              {filteredWikiFiles.length === 0 ? (
                <div className="py-10 text-center text-gray-500">
                  {galleryFilter === 'json'
                    ? 'Nenhum projeto JSON editável salvo ainda na Wiki.'
                    : 'Nenhum ficheiro anexado ainda na Wiki.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {filteredWikiFiles.map(file => (
                    <button
                      key={file.id}
                      type="button"
                      onClick={async () => {
                        setShowGalleryModal(false);
                        if (file.paintProjectJson) {
                          const parsed = parseImportedPaintJson(
                            file.paintProjectJson,
                            file.fileName.replace(/\.json$/i, '')
                          );
                          if (parsed.ok) {
                            await loadPaintProject(parsed.project, file.title, {
                              fileName: file.fileName,
                              ownerUid: file.uploadedByUid,
                            });
                            setSaveDescription(file.description || '');
                            setSaveLicense(file.license || 'CC BY-SA 4.0');
                            return;
                          }
                        }
                        await loadRasterOntoCanvas(file.url, file.fileName);
                      }}
                      className="p-2 rounded border border-gray-200 dark:border-gray-700 hover:border-[#3366cc] bg-gray-50 dark:bg-gray-800 text-left space-y-1.5 cursor-pointer"
                    >
                      <div className="h-20 bg-white dark:bg-black rounded border border-gray-200 dark:border-gray-700 flex items-center justify-center overflow-hidden p-1">
                        <img src={file.url} alt={file.title} className="max-h-full max-w-full object-contain" />
                      </div>
                      <div className="font-mono text-[10px] truncate text-gray-900 dark:text-gray-100">
                        {file.fileName}
                      </div>
                      {file.isPaintProject && (
                        <span className="inline-block px-1 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 text-[9px] font-mono font-bold">
                          JSON Editável
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
