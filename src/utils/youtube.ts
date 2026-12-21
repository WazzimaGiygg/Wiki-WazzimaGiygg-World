export const YOUTUBE_TEMPLATE_UPDATE_ID = 'WZW.14.C.111610.7EA';
export const YOUTUBE_TEMPLATE_ALIAS_IDS = ['WZW.14.C.1116.7EA', 'WZW.14.C.1115.7EA'] as const;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

function escapeAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function parseYouTubeStartSeconds(raw?: string): number {
  if (!raw) return 0;
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) {
    return Math.min(86400, Math.max(0, parseInt(trimmed, 10)));
  }
  const hmsMatch = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (hmsMatch && (hmsMatch[1] || hmsMatch[2] || hmsMatch[3])) {
    const h = parseInt(hmsMatch[1] || '0', 10);
    const m = parseInt(hmsMatch[2] || '0', 10);
    const s = parseInt(hmsMatch[3] || '0', 10);
    return Math.min(86400, h * 3600 + m * 60 + s);
  }
  return 0;
}

export function extractYouTubeVideoInfo(rawInput: string): {
  videoId: string;
  startSeconds: number;
  watchUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
} | null {
  const input = String(rawInput || '').trim();
  if (!input) return null;

  let videoId = '';
  let startSeconds = 0;

  if (YOUTUBE_ID_REGEX.test(input)) {
    videoId = input;
  } else {
    let parsed: URL | null = null;
    try {
      const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`;
      parsed = new URL(candidate);
    } catch {
      return null;
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
      return null;
    }

    if (host === 'youtu.be' || host === 'www.youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
      if (YOUTUBE_ID_REGEX.test(seg)) {
        videoId = seg;
      }
    } else {
      const vParam = parsed.searchParams.get('v') || '';
      if (YOUTUBE_ID_REGEX.test(vParam)) {
        videoId = vParam;
      } else {
        const pathMatch = parsed.pathname.match(
          /^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})(?:[/?#]|$)/
        );
        if (pathMatch) {
          videoId = pathMatch[1];
        }
      }
    }

    const tParam = parsed.searchParams.get('t') || parsed.searchParams.get('start') || '';
    if (tParam) {
      startSeconds = parseYouTubeStartSeconds(tParam);
    }
  }

  if (!YOUTUBE_ID_REGEX.test(videoId)) {
    return null;
  }

  const startSuffix = startSeconds > 0 ? `&start=${startSeconds}` : '';
  const watchStartSuffix = startSeconds > 0 ? `&t=${startSeconds}s` : '';

  return {
    videoId,
    startSeconds,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}${watchStartSuffix}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0${startSuffix}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

export function buildYouTubeEmbedUrl(videoId: string, startSeconds = 0, autoplay = true): string | null {
  if (!YOUTUBE_ID_REGEX.test(videoId)) return null;
  const safeStart = Number.isFinite(startSeconds)
    ? Math.min(86400, Math.max(0, Math.floor(startSeconds)))
    : 0;
  const params = new URLSearchParams();
  params.set('rel', '0');
  if (autoplay) params.set('autoplay', '1');
  if (safeStart > 0) params.set('start', String(safeStart));
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function parseYouTubeTemplateArgs(parts: string[]): {
  rawUrl: string;
  title: string;
  caption: string;
  startOverride?: string;
} {
  let rawUrl = '';
  let title = '';
  let caption = '';
  let startOverride: string | undefined;
  const positional: string[] = [];

  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    const hasNamedParam = eqIdx > 0 && /^[a-zA-ZÀ-ÿ0-9_\s-]+$/.test(part.slice(0, eqIdx));
    if (hasNamedParam) {
      const key = part.slice(0, eqIdx).trim().toLowerCase();
      const val = part.slice(eqIdx + 1).trim();
      if (['url', 'link', 'video', 'vídeo', 'id', '1'].includes(key)) {
        rawUrl = val;
      } else if (['titulo', 'título', 'title', 'nome', '2'].includes(key)) {
        title = val;
      } else if (['legenda', 'descricao', 'descrição', 'caption', '3'].includes(key)) {
        caption = val;
      } else if (['inicio', 'início', 'start', 't'].includes(key)) {
        startOverride = val;
      }
    } else {
      positional.push(part.trim());
    }
  }

  if (!rawUrl && positional[0]) rawUrl = positional[0];
  if (!title && positional[1]) title = positional[1];
  if (!caption && positional[2]) caption = positional[2];

  return { rawUrl, title, caption, startOverride };
}

export function renderYouTubeTemplateHtml(parts: string[]): string {
  const { rawUrl, title, caption, startOverride } = parseYouTubeTemplateArgs(parts);
  const info = extractYouTubeVideoInfo(rawUrl);

  if (!info) {
    return `<div class="my-3 p-3 rounded border border-red-300 dark:border-red-800 bg-red-50/90 dark:bg-red-950/35 text-xs text-red-900 dark:text-red-200 flex items-start justify-between gap-2"><div><div class="font-bold">URL do YouTube inválida na predefinição {{YouTube}}</div><div class="mt-0.5 text-[11px]">Use um link oficial do YouTube (ex.: <code>{{YouTube|url=https://www.youtube.com/watch?v=dQw4w9WgXcQ|titulo=Título do vídeo}}</code>).</div></div><span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-red-200/80 dark:bg-red-900 text-red-900 dark:text-red-100 shrink-0">${YOUTUBE_TEMPLATE_UPDATE_ID}</span></div>`;
  }

  const startSeconds = startOverride ? parseYouTubeStartSeconds(startOverride) : info.startSeconds;
  const safeTitle = escapeAttr(title || 'Vídeo do YouTube');
  const safeCaption = caption ? escapeAttr(caption) : '';
  const safeWatchUrl = escapeAttr(info.watchUrl);
  const safeThumb = escapeAttr(info.thumbnailUrl);
  const safeId = escapeAttr(info.videoId);

  return `<figure class="wzw-youtube-card my-4 max-w-2xl rounded-lg overflow-hidden border border-[#a2a9b1] dark:border-gray-700 bg-[#f8f9fa] dark:bg-gray-900 shadow-xs" data-youtube-id="${safeId}" data-youtube-start="${startSeconds}" data-youtube-title="${safeTitle}"><div class="wzw-youtube-stage relative aspect-video w-full bg-black overflow-hidden"><button type="button" class="wzw-youtube-play-btn group relative w-full h-full block cursor-pointer border-0 p-0 bg-black" data-youtube-id="${safeId}" data-youtube-start="${startSeconds}" data-youtube-title="${safeTitle}" aria-label="Reproduzir vídeo do YouTube: ${safeTitle}"><img src="${safeThumb}" alt="${safeTitle}" loading="lazy" class="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" /><span class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/25 pointer-events-none"></span><span class="absolute inset-0 flex items-center justify-center pointer-events-none"><span class="w-16 h-11 rounded-xl bg-red-600 group-hover:bg-red-700 transition-colors flex items-center justify-center shadow-lg text-white text-xl leading-none pl-1">▶</span></span><span class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-semibold tracking-wide">YouTube Player</span><span class="absolute bottom-2.5 left-3 right-3 text-left text-white text-sm font-semibold drop-shadow-sm truncate">${safeTitle}</span></button></div><figcaption class="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-700 dark:text-gray-300 border-t border-gray-200 dark:border-gray-800"><div class="min-w-0 flex-1"><span class="font-semibold text-gray-900 dark:text-gray-100">${safeTitle}</span>${safeCaption ? `<span class="text-gray-500 dark:text-gray-400"> — ${safeCaption}</span>` : ''}</div><div class="flex items-center gap-2 shrink-0"><a href="${safeWatchUrl}" target="_blank" rel="noopener noreferrer" class="text-[#0645ad] dark:text-[#6ba4ff] hover:underline font-medium whitespace-nowrap">Abrir no YouTube ↗</a><span class="text-gray-400" aria-hidden="true">·</span><span class="font-mono text-[10px] text-gray-500 dark:text-gray-400" title="ID de atualização">${YOUTUBE_TEMPLATE_UPDATE_ID}</span></div></figcaption></figure>`;
}

export function renderWikimediaAlertTemplateHtml(parts: string[]): string {
  let motivo = '';
  let bot = 'BotVerificadorWikimedia';
  let data = '';
  let updateId = 'WZW.14.C.111618.7EA';
  let termos = '';

  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx > 0) {
      const key = part.slice(0, eqIdx).trim().toLowerCase();
      const val = part.slice(eqIdx + 1).trim();
      if (['motivo', '1'].includes(key)) motivo = val;
      else if (key === 'bot') bot = val;
      else if (key === 'data') data = val;
      else if (['id', 'update', 'codigo'].includes(key)) updateId = val;
      else if (['termos', 'ocorrencias', 'ocorrências'].includes(key)) termos = val;
    } else if (!motivo) {
      motivo = part.trim();
    }
  }

  const safeMotivo = escapeAttr(
    motivo ||
      'Foram detectados indícios de uso ou referência a dados da Wikimedia Foundation, prática não permitida no ecossistema WazzimaGiygg.'
  );
  const safeBot = escapeAttr(bot);
  const safeData = escapeAttr(data);
  const safeId = escapeAttr(updateId);
  const safeTermos = escapeAttr(termos);

  return `<div class="my-3 p-3.5 rounded border border-amber-500 dark:border-amber-700 border-l-[6px] border-l-amber-600 bg-amber-50/95 dark:bg-amber-950/45 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-3 shadow-xs"><span class="text-lg leading-none shrink-0 mt-0.5" aria-hidden="true">⚠</span><div class="min-w-0 flex-1 space-y-1"><div class="flex flex-wrap items-center justify-between gap-2"><div class="font-bold text-sm text-amber-900 dark:text-amber-200">Alerta de Conformidade: Possível uso de dados da Wikimedia Foundation</div><span class="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-200/90 dark:bg-amber-900 text-amber-950 dark:text-amber-100 border border-amber-400/60 dark:border-amber-700">${safeId}</span></div><div class="leading-relaxed">O uso de dados, textos, imagens ou URLs provenientes da <strong>Wikimedia Foundation</strong> (Wikipédia, Wikimedia Commons, Wikidata e projetos irmãos) <strong>não é permitido</strong> no ecossistema WazzimaGiygg. <strong>Motivo apontado:</strong> ${safeMotivo}</div>${safeTermos ? `<div class="text-[11px] font-mono text-amber-900/90 dark:text-amber-200/90 break-words">Ocorrências detectadas: ${safeTermos}</div>` : ''}<div class="text-[11px] text-amber-900/80 dark:text-amber-300/90 flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5"><span>Verificado por: <code>${safeBot}</code></span>${safeData ? `<span>Data: ${safeData}</span>` : ''}<span>ID de atualização: <code>${safeId}</code></span></div></div></div>`;
}
