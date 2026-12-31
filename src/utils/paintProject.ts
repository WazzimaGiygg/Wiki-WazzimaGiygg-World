/**
 * WazzimaGiygg Paint Project JSON Schema (wazzima-paint-json/v1)
 * Ported from https://github.com/WazzimaGiygg/Gerenciador-do-Ecossistema-WazzimaGiygg
 * Update IDs: WZW.15.C.1557.7EA (Editor de Imagens JSON) | WZW.15.C.155754.7EA (Redimensionamento)
 */

export const PAINT_EDITOR_UPDATE_ID = 'WZW.15.C.1557.7EA';
export const IMAGE_RESIZE_UPDATE_ID = 'WZW.15.C.155754.7EA';
export const UPDATE_SPEC_UPDATE_ID = 'WZW.15.C.1558.7EA';
export const JSON_IMAGE_UPLOAD_UPDATE_ID = 'WZW.18.C.1237.7EA';
export const JSON_IMAGE_CATEGORIES_UPDATE_ID = 'WZW.18.C.123750.7EA';

export const JSON_IMAGE_CATEGORY_PRESETS = [
  'Imagens JSON do Editor',
  'Fotos Convertidas em JSON',
  'Ilustrações JSON',
  'Diagramas e Esquemas JSON',
  'Logotipos e Ícones JSON',
  'Capturas de Tela JSON',
  'Gráficos e Tabelas JSON',
  'Infográficos JSON',
  'Mapas e Plantas JSON',
  'Arte Digital JSON',
  'Bandeiras e Brasões JSON',
  'Retratos e Pessoas JSON',
  'Arquitetura e Monumentos JSON',
  'Transportes e Veículos JSON',
  'Ciência e Natureza JSON',
  'Astronomia e Espaço JSON',
  'Saúde e Medicina JSON',
  'História e Patrimônio JSON',
  'Documentos e Certidões JSON',
  'Esportes e Eventos JSON',
  'Tecnologia e Eletrônica JSON',
  'Culinária e Gastronomia JSON',
  'Cultura e Artes JSON',
  'Militar e Histórico JSON',
  'Flora e Fauna JSON',
  'Educação e Didáticos JSON',
  'Economia e Finanças JSON',
  'Sociedade e Política JSON',
  'Jogos e Entretenimento JSON',
  'Música e Cinema JSON',
  'Biomas e Paisagens JSON',
  'Estações e Ferrovias JSON',
  'Brasões de Estados e Municípios JSON',
  'Anatomia e Biologia JSON',
  'Sinalização e Símbolos JSON',
  'Rodovias e Pontes JSON',
  'Aviação e Aeronaves JSON',
  'Navios e Portos JSON',
  'Ciências Exatas e Fórmulas JSON',
  'Religião e Patrimônio Imaterial JSON',
  'Mapas Históricos JSON',
  'Organogramas e Hierarquias JSON',
  'Instrumentos e Equipamentos JSON',
  'Arquitetura Brasileira JSON',
  'Ícones de Interface e UI JSON',
  'Esboços e Rascunhos JSON',
  'Infográficos de Ciência de Dados JSON',
  'Fluxogramas de Software e Cloud JSON',
  'Diagramas de IA e Redes Neurais JSON',
  'Tipografia e Letras JSON',
  'Capas e Banners Wiki JSON',
  'Selos e Badges de Sistema JSON',
  'Diagramas de Arquitetura Web JSON',
  'Ilustrações Educacionais JSON',
  'Mapas Conceituais JSON',
  'Cronologias e Linhas do Tempo JSON',
  'Infoboxes e Miniaturas JSON',
  'Mapas de Biomas Brasileiros JSON',
  'Diagramas de Banco de Dados JSON',
  'Arquitetura de Microsserviços JSON',
  'Cadeias Moleculares e Química JSON',
  'Esquemas de Energia Renovável JSON',
  'Plantas de Estádios e Arenas JSON',
  'Rotas de Metrô e Mobilidade JSON',
  'Constelações e Exoplanetas JSON',
  'Personagens e Pixel Art JSON',
  'Gráficos Econômicos e Financeiros JSON',
  'Interfaces Acessíveis e Wireframes JSON',
] as const;

export type JsonImageCategoryPreset = (typeof JSON_IMAGE_CATEGORY_PRESETS)[number];

export const WAZZIMA_PAINT_JSON_SCHEMA = 'wazzima-paint-json/v1' as const;
export const MAX_PAINT_JSON_BYTES = 850_000; // Estritamente < 1 MB (deixando folga para metadados e miniatura no Firestore)
export const MAX_PAINT_PREVIEW_DATAURL_BYTES = 80_000; // Miniatura compacta; imagem completa fica gravada no JSON e é recompilada ao exibir
export const MAX_FIRESTORE_COMBINED_MEDIA_BYTES = 960_000;
export const PAINT_SOURCE_REPO_URL =
  'https://github.com/WazzimaGiygg/Gerenciador-do-Ecossistema-WazzimaGiygg';

export type PaintToolId =
  | 'pencil'
  | 'brush'
  | 'eraser'
  | 'fill'
  | 'eyedropper'
  | 'text'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'select';

export type PaintShapeFillMode = 'outline' | 'filled' | 'both';

export type PaintOperation =
  | {
      kind: 'clear';
      color: string;
    }
  | {
      kind: 'stroke';
      tool: 'pencil' | 'brush' | 'eraser';
      color: string;
      size: number;
      points: Array<[number, number]>;
    }
  | {
      kind: 'line';
      color: string;
      size: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }
  | {
      kind: 'rect';
      color: string;
      fillColor?: string;
      size: number;
      fillMode: PaintShapeFillMode;
      x: number;
      y: number;
      w: number;
      h: number;
    }
  | {
      kind: 'ellipse';
      color: string;
      fillColor?: string;
      size: number;
      fillMode: PaintShapeFillMode;
      x: number;
      y: number;
      w: number;
      h: number;
    }
  | {
      kind: 'fill';
      color: string;
      x: number;
      y: number;
    }
  | {
      kind: 'text';
      color: string;
      fontFamily: string;
      fontSizePx: number;
      bold: boolean;
      text: string;
      x: number;
      y: number;
    }
  | {
      kind: 'clear-rect';
      color: string;
      x: number;
      y: number;
      w: number;
      h: number;
    }
  | {
      kind: 'transform';
      action: 'rotate-cw' | 'flip-h' | 'flip-v';
    };

export interface WazzimaPaintProjectV1 {
  schema: typeof WAZZIMA_PAINT_JSON_SCHEMA;
  id: string;
  title: string;
  author: string;
  width: number;
  height: number;
  backgroundColor: string;
  createdAtIso: string;
  updatedAtIso: string;
  operations: PaintOperation[];
  rasterSnapshotDataUrl?: string;
}

export const MS_PAINT_PALETTE: string[] = [
  '#000000',
  '#7f7f7f',
  '#880015',
  '#ed1c24',
  '#ff7f27',
  '#fff200',
  '#22b14c',
  '#00a2e8',
  '#3f48cc',
  '#a349a4',
  '#1e293b',
  '#0f766e',
  '#b91c1c',
  '#1d4ed8',
  '#ffffff',
  '#c3c3c3',
  '#b97a57',
  '#ffaec9',
  '#ffc90e',
  '#efe4b0',
  '#b5e61d',
  '#99d9ea',
  '#7092be',
  '#c8bfe7',
  '#e2e8f0',
  '#99f6e4',
  '#fecaca',
  '#bfdbfe',
];

export const PAINT_BRUSH_SIZES = [1, 2, 4, 6, 10, 16, 24] as const;

export const PAINT_CANVAS_PRESETS: Array<{ label: string; width: number; height: number }> = [
  { label: '640 × 480 (Clássico)', width: 640, height: 480 },
  { label: '800 × 600 (Padrão)', width: 800, height: 600 },
  { label: '960 × 540 (Widescreen)', width: 960, height: 540 },
  { label: '1280 × 720 (HD)', width: 1280, height: 720 },
  { label: '512 × 512 (Ícone / Quadrado)', width: 512, height: 512 },
];

export const WIKI_IMAGE_WIDTH_PRESETS = [120, 200, 300, 450, 600, 800] as const;

export function sanitizePaintHexColor(raw: unknown, fallback = '#000000'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

export function sanitizePaintDataUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (
    /^data:image\/(png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) &&
    trimmed.length <= 4_500_000
  ) {
    return trimmed;
  }
  return undefined;
}

export function createEmptyPaintProject(
  author = 'Operador WazzimaGiygg',
  width = 800,
  height = 540
): WazzimaPaintProjectV1 {
  const now = new Date().toISOString();
  return {
    schema: WAZZIMA_PAINT_JSON_SCHEMA,
    id: `paint_${Date.now().toString(36)}`,
    title: 'Desenho_sem_titulo',
    author: String(author || 'Operador WazzimaGiygg').slice(0, 120),
    width,
    height,
    backgroundColor: '#ffffff',
    createdAtIso: now,
    updatedAtIso: now,
    operations: [],
  };
}

export function normalizePaintFileName(
  title: string,
  ext: 'json' | 'png' | 'jpg' | 'gif'
): string {
  const base = (title || 'desenho_paint')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\.(json|png|jpg|jpeg|gif)$/i, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 95);
  return `${base || 'desenho_paint'}.${ext}`;
}

export function isWazzimaPaintPayload(obj: unknown): obj is WazzimaPaintProjectV1 {
  if (!obj || typeof obj !== 'object') return false;
  const rec = obj as Record<string, unknown>;
  return (
    rec.schema === WAZZIMA_PAINT_JSON_SCHEMA &&
    typeof rec.width === 'number' &&
    typeof rec.height === 'number'
  );
}

function hexToRgbaTuple(hex: string): [number, number, number, number] {
  const clean = sanitizePaintHexColor(hex, '#000000');
  return [
    Number.parseInt(clean.slice(1, 3), 16),
    Number.parseInt(clean.slice(3, 5), 16),
    Number.parseInt(clean.slice(5, 7), 16),
    255,
  ];
}

export function floodFillCanvasContext(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillHex: string,
  tolerance = 22
): void {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const startOffset = (sy * width + sx) * 4;
  const tr = data[startOffset];
  const tg = data[startOffset + 1];
  const tb = data[startOffset + 2];
  const ta = data[startOffset + 3];
  const [fr, fg, fb, fa] = hexToRgbaTuple(fillHex);
  if (tr === fr && tg === fg && tb === fb && ta === fa) return;
  const visited = new Uint8Array(width * height);
  const matchesTarget = (pixelIndex: number): boolean => {
    const off = pixelIndex * 4;
    return (
      Math.abs(data[off] - tr) <= tolerance &&
      Math.abs(data[off + 1] - tg) <= tolerance &&
      Math.abs(data[off + 2] - tb) <= tolerance &&
      Math.abs(data[off + 3] - ta) <= tolerance
    );
  };
  const stack: number[] = [sy * width + sx];
  while (stack.length > 0) {
    const idx = stack.pop()!;
    if (visited[idx]) continue;
    if (!matchesTarget(idx)) continue;
    const x = idx % width;
    const y = Math.floor(idx / width);
    let left = x;
    while (left > 0 && !visited[y * width + left - 1] && matchesTarget(y * width + left - 1)) {
      left -= 1;
    }
    let right = x;
    while (
      right < width - 1 &&
      !visited[y * width + right + 1] &&
      matchesTarget(y * width + right + 1)
    ) {
      right += 1;
    }
    for (let xi = left; xi <= right; xi += 1) {
      const p = y * width + xi;
      visited[p] = 1;
      const off = p * 4;
      data[off] = fr;
      data[off + 1] = fg;
      data[off + 2] = fb;
      data[off + 3] = fa;
      if (y > 0) {
        const up = (y - 1) * width + xi;
        if (!visited[up] && matchesTarget(up)) stack.push(up);
      }
      if (y < height - 1) {
        const down = (y + 1) * width + xi;
        if (!visited[down] && matchesTarget(down)) stack.push(down);
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

export function drawOperationOnContext(
  ctx: CanvasRenderingContext2D,
  op: PaintOperation
): void {
  if (op.kind === 'clear') {
    ctx.save();
    ctx.fillStyle = sanitizePaintHexColor(op.color, '#ffffff');
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    return;
  }
  if (op.kind === 'clear-rect') {
    ctx.save();
    ctx.fillStyle = sanitizePaintHexColor(op.color, '#ffffff');
    ctx.fillRect(op.x, op.y, op.w, op.h);
    ctx.restore();
    return;
  }
  if (op.kind === 'stroke') {
    if (op.points.length === 0) return;
    ctx.save();
    ctx.strokeStyle = sanitizePaintHexColor(op.color, '#000000');
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = Math.max(1, Math.min(64, op.size));
    ctx.lineCap = op.tool === 'pencil' ? 'square' : 'round';
    ctx.lineJoin = op.tool === 'pencil' ? 'miter' : 'round';
    if (op.points.length === 1) {
      const [px, py] = op.points[0];
      ctx.beginPath();
      ctx.arc(px, py, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(op.points[0][0], op.points[0][1]);
    for (let i = 1; i < op.points.length; i += 1) {
      ctx.lineTo(op.points[i][0], op.points[i][1]);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (op.kind === 'line') {
    ctx.save();
    ctx.strokeStyle = sanitizePaintHexColor(op.color, '#000000');
    ctx.lineWidth = Math.max(1, Math.min(64, op.size));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(op.x1, op.y1);
    ctx.lineTo(op.x2, op.y2);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (op.kind === 'rect') {
    ctx.save();
    const strokeCol = sanitizePaintHexColor(op.color, '#000000');
    const fillCol = sanitizePaintHexColor(op.fillColor, '#ffffff');
    ctx.lineWidth = Math.max(1, Math.min(64, op.size));
    if (op.fillMode === 'filled' || op.fillMode === 'both') {
      ctx.fillStyle = op.fillMode === 'filled' ? strokeCol : fillCol;
      ctx.fillRect(op.x, op.y, op.w, op.h);
    }
    if (op.fillMode === 'outline' || op.fillMode === 'both') {
      ctx.strokeStyle = strokeCol;
      ctx.strokeRect(op.x, op.y, op.w, op.h);
    }
    ctx.restore();
    return;
  }
  if (op.kind === 'ellipse') {
    ctx.save();
    const strokeCol = sanitizePaintHexColor(op.color, '#000000');
    const fillCol = sanitizePaintHexColor(op.fillColor, '#ffffff');
    const cx = op.x + op.w / 2;
    const cy = op.y + op.h / 2;
    const rx = Math.abs(op.w) / 2;
    const ry = Math.abs(op.h) / 2;
    ctx.lineWidth = Math.max(1, Math.min(64, op.size));
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
    if (op.fillMode === 'filled' || op.fillMode === 'both') {
      ctx.fillStyle = op.fillMode === 'filled' ? strokeCol : fillCol;
      ctx.fill();
    }
    if (op.fillMode === 'outline' || op.fillMode === 'both') {
      ctx.strokeStyle = strokeCol;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (op.kind === 'fill') {
    floodFillCanvasContext(ctx, op.x, op.y, op.color);
    return;
  }
  if (op.kind === 'text') {
    ctx.save();
    ctx.fillStyle = sanitizePaintHexColor(op.color, '#000000');
    const safeSize = Math.min(120, Math.max(8, op.fontSizePx || 20));
    const safeFont = ['Arial', 'Georgia', 'Courier New', 'Verdana', 'Calibri'].includes(
      op.fontFamily
    )
      ? op.fontFamily
      : 'Arial';
    ctx.font = `${op.bold ? 'bold ' : ''}${safeSize}px "${safeFont}", sans-serif`;
    ctx.textBaseline = 'top';
    const lines = String(op.text || '').split(/\r?\n/);
    lines.forEach((line, idx) => {
      ctx.fillText(line, op.x, op.y + idx * safeSize * 1.25);
    });
    ctx.restore();
    return;
  }
  if (op.kind === 'transform') {
    const temp = document.createElement('canvas');
    temp.width = ctx.canvas.width;
    temp.height = ctx.canvas.height;
    const tctx = temp.getContext('2d');
    if (!tctx) return;
    tctx.drawImage(ctx.canvas, 0, 0);
    if (op.action === 'flip-h') {
      ctx.save();
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.translate(ctx.canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(temp, 0, 0);
      ctx.restore();
    } else if (op.action === 'flip-v') {
      ctx.save();
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.translate(0, ctx.canvas.height);
      ctx.scale(1, -1);
      ctx.drawImage(temp, 0, 0);
      ctx.restore();
    } else if (op.action === 'rotate-cw') {
      const nextW = temp.height;
      const nextH = temp.width;
      ctx.canvas.width = nextW;
      ctx.canvas.height = nextH;
      ctx.save();
      ctx.translate(nextW, 0);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(temp, 0, 0);
      ctx.restore();
    }
  }
}

export async function renderPaintProjectToCanvas(
  canvas: HTMLCanvasElement,
  project: WazzimaPaintProjectV1
): Promise<void> {
  const safeW = Math.min(2400, Math.max(32, Math.round(project.width || 800)));
  const safeH = Math.min(1800, Math.max(32, Math.round(project.height || 540)));
  canvas.width = safeW;
  canvas.height = safeH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  ctx.fillStyle = sanitizePaintHexColor(project.backgroundColor, '#ffffff');
  ctx.fillRect(0, 0, safeW, safeH);
  if (project.rasterSnapshotDataUrl) {
    await new Promise<void>(resolve => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, safeW, safeH);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = project.rasterSnapshotDataUrl!;
    });
    return;
  }
  for (const op of project.operations) {
    drawOperationOnContext(ctx, op);
  }
}

function sanitizePaintOperations(rawOps: unknown): PaintOperation[] {
  if (!Array.isArray(rawOps)) return [];
  const clean: PaintOperation[] = [];
  for (const item of rawOps.slice(0, 2500)) {
    if (!item || typeof item !== 'object') continue;
    const op = item as Record<string, unknown>;
    const kind = String(op.kind || '');
    if (kind === 'clear') {
      clean.push({ kind: 'clear', color: sanitizePaintHexColor(op.color, '#ffffff') });
    } else if (kind === 'clear-rect') {
      clean.push({
        kind: 'clear-rect',
        color: sanitizePaintHexColor(op.color, '#ffffff'),
        x: Number(op.x) || 0,
        y: Number(op.y) || 0,
        w: Number(op.w) || 0,
        h: Number(op.h) || 0,
      });
    } else if (kind === 'stroke') {
      const tool =
        op.tool === 'pencil' || op.tool === 'eraser' ? op.tool : ('brush' as const);
      const rawPoints = Array.isArray(op.points) ? op.points : [];
      const points: Array<[number, number]> = [];
      for (const pt of rawPoints.slice(0, 4000)) {
        if (Array.isArray(pt) && pt.length >= 2) {
          points.push([Math.round(Number(pt[0]) || 0), Math.round(Number(pt[1]) || 0)]);
        }
      }
      if (points.length > 0) {
        clean.push({
          kind: 'stroke',
          tool,
          color: sanitizePaintHexColor(op.color, '#000000'),
          size: Math.min(64, Math.max(1, Number(op.size) || 2)),
          points,
        });
      }
    } else if (kind === 'line') {
      clean.push({
        kind: 'line',
        color: sanitizePaintHexColor(op.color, '#000000'),
        size: Math.min(64, Math.max(1, Number(op.size) || 2)),
        x1: Number(op.x1) || 0,
        y1: Number(op.y1) || 0,
        x2: Number(op.x2) || 0,
        y2: Number(op.y2) || 0,
      });
    } else if (kind === 'rect' || kind === 'ellipse') {
      const fillMode =
        op.fillMode === 'filled' || op.fillMode === 'both' ? op.fillMode : 'outline';
      clean.push({
        kind,
        color: sanitizePaintHexColor(op.color, '#000000'),
        fillColor: sanitizePaintHexColor(op.fillColor, '#ffffff'),
        size: Math.min(64, Math.max(1, Number(op.size) || 2)),
        fillMode,
        x: Number(op.x) || 0,
        y: Number(op.y) || 0,
        w: Number(op.w) || 0,
        h: Number(op.h) || 0,
      });
    } else if (kind === 'fill') {
      clean.push({
        kind: 'fill',
        color: sanitizePaintHexColor(op.color, '#000000'),
        x: Math.round(Number(op.x) || 0),
        y: Math.round(Number(op.y) || 0),
      });
    } else if (kind === 'text') {
      clean.push({
        kind: 'text',
        color: sanitizePaintHexColor(op.color, '#000000'),
        fontFamily: typeof op.fontFamily === 'string' ? op.fontFamily : 'Arial',
        fontSizePx: Math.min(120, Math.max(8, Number(op.fontSizePx) || 20)),
        bold: Boolean(op.bold),
        text: String(op.text || '').slice(0, 1000),
        x: Number(op.x) || 0,
        y: Number(op.y) || 0,
      });
    } else if (kind === 'transform') {
      const action =
        op.action === 'flip-h' || op.action === 'flip-v' ? op.action : 'rotate-cw';
      clean.push({ kind: 'transform', action });
    }
  }
  return clean;
}

export function parseImportedPaintJson(
  rawTextOrObj: string | unknown,
  fallbackTitle = 'Modelo_Importado'
): { ok: true; project: WazzimaPaintProjectV1 } | { ok: false; error: string } {
  let parsed: unknown = rawTextOrObj;
  if (typeof rawTextOrObj === 'string') {
    const trimmed = rawTextOrObj.trim();
    if (!trimmed) {
      return { ok: false, error: 'O arquivo JSON selecionado está vazio.' };
    }
    if (new TextEncoder().encode(trimmed).length > MAX_PAINT_JSON_BYTES * 6) {
      return { ok: false, error: 'O arquivo JSON excede o tamanho máximo suportado.' };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { ok: false, error: 'JSON inválido. Selecione um modelo .json válido do editor de imagens.' };
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Estrutura JSON inválida para o editor de imagem.' };
  }
  const root = parsed as Record<string, unknown>;
  const candidate =
    root.payload && typeof root.payload === 'object' && isWazzimaPaintPayload(root.payload)
      ? (root.payload as unknown as Record<string, unknown>)
      : root;
  if (candidate.schema !== WAZZIMA_PAINT_JSON_SCHEMA && !Array.isArray(candidate.operations)) {
    return {
      ok: false,
      error: `Formato JSON não reconhecido. Esperado modelo "${WAZZIMA_PAINT_JSON_SCHEMA}".`,
    };
  }
  const now = new Date().toISOString();
  const width = Math.min(2400, Math.max(32, Math.round(Number(candidate.width) || 800)));
  const height = Math.min(1800, Math.max(32, Math.round(Number(candidate.height) || 540)));
  return {
    ok: true,
    project: {
      schema: WAZZIMA_PAINT_JSON_SCHEMA,
      id:
        typeof candidate.id === 'string' && candidate.id.trim()
          ? candidate.id.trim().slice(0, 80)
          : `paint_${Date.now().toString(36)}`,
      title:
        typeof candidate.title === 'string' && candidate.title.trim()
          ? candidate.title.trim().slice(0, 120)
          : fallbackTitle,
      author:
        typeof candidate.author === 'string' && candidate.author.trim()
          ? candidate.author.trim().slice(0, 120)
          : 'Operador WazzimaGiygg',
      width,
      height,
      backgroundColor: sanitizePaintHexColor(candidate.backgroundColor, '#ffffff'),
      createdAtIso:
        typeof candidate.createdAtIso === 'string' && candidate.createdAtIso
          ? candidate.createdAtIso
          : now,
      updatedAtIso:
        typeof candidate.updatedAtIso === 'string' && candidate.updatedAtIso
          ? candidate.updatedAtIso
          : now,
      operations: sanitizePaintOperations(candidate.operations),
      rasterSnapshotDataUrl: sanitizePaintDataUrl(candidate.rasterSnapshotDataUrl),
    },
  };
}

/**
 * Compresses a canvas into a safe raster preview data URL sized so it can
 * live alongside `paintProjectJson` inside a single Firestore `wiki_files` doc (< 1 MB).
 */
export function exportCanvasPreviewForFirestore(
  sourceCanvas: HTMLCanvasElement,
  maxBytes = MAX_PAINT_PREVIEW_DATAURL_BYTES
): { dataUrl: string; mimeType: string; sizeBytes: number; width: number; height: number } {
  const srcW = Math.max(1, sourceCanvas.width);
  const srcH = Math.max(1, sourceCanvas.height);

  const attempt = document.createElement('canvas');
  const ctx = attempt.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador sem suporte a renderização 2D para gerar pré-visualização.');
  }

  for (const scale of [1, 0.85, 0.7, 0.55, 0.4, 0.3]) {
    const w = Math.max(64, Math.round(srcW * scale));
    const h = Math.max(64, Math.round(srcH * scale));
    attempt.width = w;
    attempt.height = h;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(sourceCanvas, 0, 0, w, h);

    for (const mime of ['image/webp', 'image/jpeg'] as const) {
      for (const quality of [0.82, 0.68, 0.52, 0.38]) {
        const candidate = attempt.toDataURL(mime, quality);
        if (candidate.length <= maxBytes) {
          return {
            dataUrl: candidate,
            mimeType: mime,
            sizeBytes: Math.round((candidate.length * 3) / 4),
            width: srcW,
            height: srcH,
          };
        }
      }
    }
  }

  const fallback = attempt.toDataURL('image/jpeg', 0.32);
  if (fallback.length <= 850_000) {
    return {
      dataUrl: fallback,
      mimeType: 'image/jpeg',
      sizeBytes: Math.round((fallback.length * 3) / 4),
      width: srcW,
      height: srcH,
    };
  }

  throw new Error('A imagem gerada excede o limite do Firestore mesmo após compressão.');
}

/**
 * Serializes a paint project into compact JSON guaranteed to fit within `MAX_PAINT_JSON_BYTES`.
 * If the vector operations + embedded snapshot exceed the limit, it drops redundant history
 * in favor of a compressed `rasterSnapshotDataUrl` so it can always be saved loss-safely.
 */
export function buildCompactPaintProjectJson(
  project: WazzimaPaintProjectV1,
  canvas: HTMLCanvasElement
): string {
  const withOps: WazzimaPaintProjectV1 = {
    ...project,
    schema: WAZZIMA_PAINT_JSON_SCHEMA,
    width: canvas.width,
    height: canvas.height,
    updatedAtIso: new Date().toISOString(),
  };

  let serialized = JSON.stringify(withOps);
  if (serialized.length <= MAX_PAINT_JSON_BYTES) {
    return serialized;
  }

  // Try stripping rasterSnapshotDataUrl if operations alone reproduce the drawing compactly
  if (withOps.rasterSnapshotDataUrl && withOps.operations.length > 0) {
    const opsOnly: WazzimaPaintProjectV1 = {
      ...withOps,
      rasterSnapshotDataUrl: undefined,
    };
    const opsSerialized = JSON.stringify(opsOnly);
    if (opsSerialized.length <= MAX_PAINT_JSON_BYTES) {
      return opsSerialized;
    }
  }

  // Fall back to a compact raster snapshot so the JSON remains 100% self-contained & editable
  const preview = exportCanvasPreviewForFirestore(canvas, Math.min(800_000, MAX_PAINT_JSON_BYTES - 40_000));
  const snapshotOnly: WazzimaPaintProjectV1 = {
    ...withOps,
    operations: [],
    rasterSnapshotDataUrl: preview.dataUrl,
  };
  serialized = JSON.stringify(snapshotOnly);
  if (serialized.length > MAX_PAINT_JSON_BYTES) {
    throw new Error('O projeto JSON excede o limite máximo de 850 KB (< 1 MB) para anexo no Firestore.');
  }
  return serialized;
}

/**
 * Converts an imported `wazzima-paint-json/v1` JSON file into a preview image + compact JSON payload
 * ready to be attached in Firestore `wiki_files` and embedded in Wiki articles.
 */
export async function preparePaintJsonForWikiUpload(file: File): Promise<{
  project: WazzimaPaintProjectV1;
  paintProjectJson: string;
  previewDataUrl: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}> {
  const rawText = await file.text();
  const baseTitle = file.name.replace(/\.json$/i, '').replace(/\s+/g, '_') || 'Imagem_Paint';
  const parsed = parseImportedPaintJson(rawText, baseTitle);
  if (!parsed.ok) {
    throw new Error(parsed.error);
  }

  const canvas = document.createElement('canvas');
  await renderPaintProjectToCanvas(canvas, parsed.project);

  const paintProjectJson = buildCompactPaintProjectJson(parsed.project, canvas);
  const previewBudget = Math.max(
    20_000,
    Math.min(MAX_PAINT_PREVIEW_DATAURL_BYTES, MAX_FIRESTORE_COMBINED_MEDIA_BYTES - paintProjectJson.length)
  );
  const preview = exportCompactThumbnailDataUrl(canvas, previewBudget);

  return {
    project: parsed.project,
    paintProjectJson,
    previewDataUrl: preview.dataUrl,
    mimeType: preview.mimeType,
    sizeBytes: new TextEncoder().encode(paintProjectJson).length,
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Generates a compact thumbnail preview dataURL (<= maxBytes) so the wiki_files doc
 * keeps maximum budget for the full-resolution image stored inside paintProjectJson.
 */
function exportCompactThumbnailDataUrl(
  sourceCanvas: HTMLCanvasElement,
  maxBytes = MAX_PAINT_PREVIEW_DATAURL_BYTES
): { dataUrl: string; mimeType: string } {
  const srcW = Math.max(1, sourceCanvas.width);
  const srcH = Math.max(1, sourceCanvas.height);
  const maxDim = 320;
  const baseScale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const thumb = document.createElement('canvas');
  const ctx = thumb.getContext('2d');
  if (!ctx) {
    return exportCanvasPreviewForFirestore(sourceCanvas, maxBytes);
  }

  for (const factor of [1, 0.75, 0.55, 0.4]) {
    const w = Math.max(24, Math.round(srcW * baseScale * factor));
    const h = Math.max(24, Math.round(srcH * baseScale * factor));
    thumb.width = w;
    thumb.height = h;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceCanvas, 0, 0, w, h);
    for (const mime of ['image/webp', 'image/jpeg'] as const) {
      for (const quality of [0.72, 0.52, 0.36]) {
        const url = thumb.toDataURL(mime, quality);
        if (url.length <= maxBytes) {
          return { dataUrl: url, mimeType: mime };
        }
      }
    }
  }
  return { dataUrl: thumb.toDataURL('image/jpeg', 0.3), mimeType: 'image/jpeg' };
}

/**
 * Converts any safe raster image file (PNG, JPG, WebP, GIF, AVIF) into a self-contained
 * `wazzima-paint-json/v1` JSON payload guaranteed to be strictly smaller than 1 MB
 * (`<= MAX_PAINT_JSON_BYTES`, default 850 KB) and ready to be stored in Firestore and
 * recompiled on demand whenever used in articles or pages.
 */
export async function convertRasterFileToJsonImage(
  file: File,
  author = 'Operador WazzimaGiygg',
  maxJsonBytes = MAX_PAINT_JSON_BYTES
): Promise<{
  project: WazzimaPaintProjectV1;
  paintProjectJson: string;
  previewDataUrl: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  wasOptimized: boolean;
}> {
  const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/avif'];
  const fileMime = (file.type || '').toLowerCase();
  if (!allowedMimes.includes(fileMime)) {
    throw new Error('Selecione uma imagem raster válida (PNG, JPG, WebP, GIF ou AVIF) para converter em JSON.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem selecionado.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Não foi possível decodificar a imagem selecionada.'));
    el.src = rawDataUrl;
  });

  const origW = Math.max(32, img.naturalWidth || 800);
  const origH = Math.max(32, img.naturalHeight || 600);
  const maxInitialSide = 1600;
  const initialScale = Math.min(1, maxInitialSide / Math.max(origW, origH));
  const titleBase =
    file.name
      .replace(/\.(png|jpg|jpeg|webp|gif|avif|json)$/i, '')
      .replace(/\s+/g, '_')
      .slice(0, 110) || 'Imagem_JSON';
  const now = new Date().toISOString();
  const encoder = new TextEncoder();

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador sem suporte a renderização 2D para converter a imagem em JSON.');
  }

  let wasOptimized = initialScale < 1;

  for (const scaleStep of [1, 0.85, 0.72, 0.6, 0.5, 0.4, 0.3]) {
    const w = Math.max(32, Math.round(origW * initialScale * scaleStep));
    const h = Math.max(32, Math.round(origH * initialScale * scaleStep));
    if (scaleStep < 1) wasOptimized = true;
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);

    const mimeAttempts: Array<{ mime: 'image/webp' | 'image/jpeg' | 'image/png'; qualities: Array<number | undefined> }> =
      fileMime === 'image/png' && scaleStep === 1 && w * h <= 640 * 480
        ? [
            { mime: 'image/png', qualities: [undefined] },
            { mime: 'image/webp', qualities: [0.9, 0.8, 0.68, 0.55] },
            { mime: 'image/jpeg', qualities: [0.85, 0.7, 0.55, 0.4] },
          ]
        : [
            { mime: 'image/webp', qualities: [0.9, 0.8, 0.68, 0.55, 0.42] },
            { mime: 'image/jpeg', qualities: [0.85, 0.72, 0.58, 0.44] },
          ];

    for (const attempt of mimeAttempts) {
      for (const quality of attempt.qualities) {
        const snapshotUrl = canvas.toDataURL(attempt.mime, quality);
        const project: WazzimaPaintProjectV1 = {
          schema: WAZZIMA_PAINT_JSON_SCHEMA,
          id: `jsonimg_${Date.now().toString(36)}`,
          title: titleBase,
          author: String(author || 'Operador WazzimaGiygg').slice(0, 120),
          width: w,
          height: h,
          backgroundColor: '#ffffff',
          createdAtIso: now,
          updatedAtIso: now,
          operations: [],
          rasterSnapshotDataUrl: snapshotUrl,
        };
        const jsonStr = JSON.stringify(project);
        const byteSize = encoder.encode(jsonStr).length;
        if (byteSize <= maxJsonBytes) {
          const thumbBudget = Math.max(
            20_000,
            Math.min(MAX_PAINT_PREVIEW_DATAURL_BYTES, MAX_FIRESTORE_COMBINED_MEDIA_BYTES - jsonStr.length)
          );
          const thumb = exportCompactThumbnailDataUrl(canvas, thumbBudget);
          return {
            project,
            paintProjectJson: jsonStr,
            previewDataUrl: thumb.dataUrl,
            mimeType: thumb.mimeType,
            sizeBytes: byteSize,
            width: w,
            height: h,
            wasOptimized: wasOptimized || attempt.mime !== fileMime || quality !== undefined,
          };
        }
      }
    }
  }

  throw new Error(
    `Não foi possível compactar esta imagem para um JSON menor que 1 MB (${Math.round(maxJsonBytes / 1000)} KB). Reduza a resolução e tente novamente.`
  );
}

const recompiledJsonCache = new Map<string, string>();

/**
 * Recompiles a stored `wazzima-paint-json/v1` JSON string back into a renderable image dataURL.
 * Uses an in-memory cache keyed by `cacheKey` (e.g. `${id}:${timestamp}:${size}`) so repeated
 * renders across articles are instantaneous.
 */
export async function recompilePaintJsonToDataUrl(
  rawJson: string,
  cacheKey?: string
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  const effectiveKey = cacheKey || `${rawJson.length}:${rawJson.slice(0, 64)}`;
  const cached = recompiledJsonCache.get(effectiveKey);
  if (cached) {
    return { dataUrl: cached, width: 0, height: 0 };
  }

  const parsed = parseImportedPaintJson(rawJson);
  if (!parsed.ok) return null;

  const project = parsed.project;
  // Fast path: raster-to-JSON images with no vector operations recompile losslessly directly from snapshot
  if (project.operations.length === 0 && project.rasterSnapshotDataUrl) {
    const safeUrl = sanitizePaintDataUrl(project.rasterSnapshotDataUrl);
    if (safeUrl) {
      if (recompiledJsonCache.size > 80) {
        const firstKey = recompiledJsonCache.keys().next().value;
        if (firstKey) recompiledJsonCache.delete(firstKey);
      }
      recompiledJsonCache.set(effectiveKey, safeUrl);
      return { dataUrl: safeUrl, width: project.width, height: project.height };
    }
  }

  // Vector / hybrid path: render all operations onto an offscreen canvas and compile to PNG/WebP
  const canvas = document.createElement('canvas');
  await renderPaintProjectToCanvas(canvas, project);
  let compiledUrl = canvas.toDataURL('image/png');
  if (compiledUrl.length > 1_200_000) {
    compiledUrl = canvas.toDataURL('image/webp', 0.9);
  }
  if (recompiledJsonCache.size > 80) {
    const firstKey = recompiledJsonCache.keys().next().value;
    if (firstKey) recompiledJsonCache.delete(firstKey);
  }
  recompiledJsonCache.set(effectiveKey, compiledUrl);
  return { dataUrl: compiledUrl, width: canvas.width, height: canvas.height };
}

/**
 * Extracts deduplicated wiki file names referenced in wikitext (`[[Ficheiro:...]]`, `[[File:...]]`,
 * `[[Imagem:...]]`, `[[Image:...]]`, and infobox `foto`/`imagem` fields).
 */
export function extractReferencedFileNames(wikitext: string): string[] {
  if (!wikitext) return [];
  const found = new Set<string>();
  const regex = /(?:Ficheiro|File|Imagem|Image):([^|\]]+)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(wikitext)) !== null) {
    const raw = (match[1] || '').trim().replace(/\s+/g, '_').replace(/[<>"]/g, '');
    if (raw && !/^https?:/i.test(raw) && !/^data:/i.test(raw)) {
      found.add(raw);
      if (found.size >= 50) break;
    }
  }
  return Array.from(found);
}

/**
 * Resizes a `wazzima-paint-json/v1` project to exact target pixel dimensions and returns
 * a compact Firestore-ready JSON payload alongside its optimized preview image.
 */
export async function resizePaintProjectForWikiUpload(
  sourceProjectOrJson: WazzimaPaintProjectV1 | string,
  targetWidth: number,
  targetHeight: number,
  scaleContent = true
): Promise<{
  project: WazzimaPaintProjectV1;
  paintProjectJson: string;
  previewDataUrl: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}> {
  let baseProject: WazzimaPaintProjectV1;
  if (typeof sourceProjectOrJson === 'string') {
    const parsed = parseImportedPaintJson(sourceProjectOrJson);
    if (!parsed.ok) {
      throw new Error(parsed.error);
    }
    baseProject = parsed.project;
  } else {
    baseProject = sourceProjectOrJson;
  }

  const safeW = Math.min(2400, Math.max(32, Math.round(targetWidth)));
  const safeH = Math.min(1800, Math.max(32, Math.round(targetHeight)));

  const srcCanvas = document.createElement('canvas');
  await renderPaintProjectToCanvas(srcCanvas, baseProject);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = safeW;
  outCanvas.height = safeH;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador sem suporte a redimensionamento de imagem JSON.');
  }
  ctx.fillStyle = sanitizePaintHexColor(baseProject.backgroundColor, '#ffffff');
  ctx.fillRect(0, 0, safeW, safeH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (scaleContent) {
    ctx.drawImage(srcCanvas, 0, 0, safeW, safeH);
  } else {
    ctx.drawImage(srcCanvas, 0, 0);
  }

  const resizedProject: WazzimaPaintProjectV1 = {
    ...baseProject,
    width: safeW,
    height: safeH,
    updatedAtIso: new Date().toISOString(),
    operations: [],
    rasterSnapshotDataUrl: outCanvas.toDataURL('image/png'),
  };

  const paintProjectJson = buildCompactPaintProjectJson(resizedProject, outCanvas);
  const previewBudget = Math.max(
    20_000,
    Math.min(MAX_PAINT_PREVIEW_DATAURL_BYTES, MAX_FIRESTORE_COMBINED_MEDIA_BYTES - paintProjectJson.length)
  );
  const preview = exportCompactThumbnailDataUrl(outCanvas, previewBudget);

  return {
    project: resizedProject,
    paintProjectJson,
    previewDataUrl: preview.dataUrl,
    mimeType: preview.mimeType,
    sizeBytes: new TextEncoder().encode(paintProjectJson).length,
    width: safeW,
    height: safeH,
  };
}

/**
 * Resizes a raster image DataURL to exact target pixel dimensions using an offscreen canvas.
 */
export async function resizeRasterDataUrl(
  sourceDataUrl: string,
  targetWidth: number,
  targetHeight: number,
  preferredMime = 'image/webp'
): Promise<{ dataUrl: string; mimeType: string; sizeBytes: number; width: number; height: number }> {
  const safeW = Math.min(2400, Math.max(24, Math.round(targetWidth)));
  const safeH = Math.min(2400, Math.max(24, Math.round(targetHeight)));

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Não foi possível carregar a imagem para redimensionar.'));
    el.src = sourceDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = safeW;
  canvas.height = safeH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Navegador sem suporte a redimensionamento de imagem.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, safeW, safeH);

  const outMime =
    preferredMime === 'image/png' || preferredMime === 'image/jpeg' || preferredMime === 'image/webp'
      ? preferredMime
      : 'image/webp';

  let dataUrl = canvas.toDataURL(outMime, outMime === 'image/png' ? undefined : 0.88);
  let actualMime = outMime;
  if (dataUrl.length > 720_000) {
    actualMime = 'image/webp';
    for (const q of [0.8, 0.65, 0.5]) {
      const candidate = canvas.toDataURL('image/webp', q);
      if (candidate.length <= 720_000) {
        dataUrl = candidate;
        break;
      }
      dataUrl = candidate;
    }
  }
  if (dataUrl.length > 920_000) {
    actualMime = 'image/jpeg';
    dataUrl = canvas.toDataURL('image/jpeg', 0.55);
  }

  return {
    dataUrl,
    mimeType: actualMime,
    sizeBytes: Math.round((dataUrl.length * 3) / 4),
    width: safeW,
    height: safeH,
  };
}
