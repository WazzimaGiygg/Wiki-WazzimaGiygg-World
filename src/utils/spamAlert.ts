/**
 * Constantes de ID Update da série WZW.18.C (24/12/2026)
 * e renderizador seguro da predefinição {{Possível_spam|...}}.
 */

export const JSON_IMAGE_CATEGORIES_UPDATE_ID = 'WZW.18.C.123750.7EA';
export const ADMIN_COLLECTIONS_UPDATE_ID = 'WZW.18.C.123742.7EA';
export const WIKI_FILE_BROWSER_UPDATE_ID = 'WZW.18.C.123730.7EA';
export const JSON_IMAGE_UPLOAD_UPDATE_ID = 'WZW.18.C.1237.7EA';
export const SPAM_BOTS_UPDATE_ID = 'WZW.18.C.1236.7EA';

function escapeHtmlAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderPossibleSpamTemplateHtml(parts: string[]): string {
  let motivo = '';
  let bots = 'BotAntiSpamLinks';
  let autor = '';
  let data = '';
  let updateId = SPAM_BOTS_UPDATE_ID;

  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx > 0) {
      const key = part.slice(0, eqIdx).trim().toLowerCase();
      const val = part.slice(eqIdx + 1).trim();
      if (['motivo', '1'].includes(key)) motivo = val;
      else if (['bots', 'bot'].includes(key)) bots = val;
      else if (['autor', 'editor', 'usuario', 'usuário'].includes(key)) autor = val;
      else if (key === 'data') data = val;
      else if (['id', 'update', 'codigo'].includes(key)) updateId = val;
    } else if (!motivo) {
      motivo = part.trim();
    }
  }

  const safeMotivo = escapeHtmlAttr(
    motivo ||
      'Foram detectados indícios de spam ou irregularidades pelos robôs automáticos de verificação. O editor optou por ignorar o aviso prévio.'
  );
  const safeBots = escapeHtmlAttr(bots);
  const safeAutor = escapeHtmlAttr(autor);
  const safeData = escapeHtmlAttr(data);
  const safeId = escapeHtmlAttr(updateId);

  return `<div class="my-3 p-3.5 rounded border border-red-500 dark:border-red-700 border-l-[6px] border-l-red-600 bg-red-50/95 dark:bg-red-950/45 text-xs text-red-950 dark:text-red-100 flex items-start gap-3 shadow-xs"><span class="text-lg leading-none shrink-0 mt-0.5" aria-hidden="true">⛔</span><div class="min-w-0 flex-1 space-y-1"><div class="flex flex-wrap items-center justify-between gap-2"><div class="font-bold text-sm text-red-900 dark:text-red-200">Atenção: Este artigo pode ser spam ou conter irregularidades</div><span class="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-200/90 dark:bg-red-900 text-red-950 dark:text-red-100 border border-red-400/60 dark:border-red-700">${safeId}</span></div><div class="leading-relaxed">Os robôs de verificação anti-spam identificaram possíveis irregularidades nesta publicação e o aviso foi ignorado durante a edição. A administração e os burocratas foram notificados para revisão. <strong>Indícios detectados:</strong> ${safeMotivo}</div><div class="text-[11px] text-red-900/85 dark:text-red-300/90 flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5"><span>Robôs acionados: <code>${safeBots}</code></span>${safeAutor ? `<span>Editor: <strong>${safeAutor}</strong></span>` : ''}${safeData ? `<span>Data: ${safeData}</span>` : ''}<span>ID: <code>${safeId}</code></span></div></div></div>`;
}
