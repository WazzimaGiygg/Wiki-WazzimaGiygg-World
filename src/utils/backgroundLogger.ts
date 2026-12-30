/**
 * Background Session Logger for WikiWazzimaGiygg (WZW.1E.C.1314.7EA & WZW.1E.C.131437.7EA).
 *
 * Records user actions, navigation, console messages, runtime errors, connectivity changes,
 * and system/Firestore events strictly in memory + bounded sessionStorage (zero Firestore writes,
 * 100% compatible with Firebase Spark). Sensitive credentials/tokens are automatically redacted.
 */

export type BackgroundLogLevel = 'info' | 'warn' | 'error' | 'debug';

export type BackgroundLogCategory =
  | 'sessao'
  | 'navegacao'
  | 'acao'
  | 'console'
  | 'erro'
  | 'rede'
  | 'firestore'
  | 'auth'
  | 'ui'
  | 'sistema';

export interface BackgroundLogEntry {
  id: string;
  seq: number;
  timestamp: string;
  level: BackgroundLogLevel;
  category: BackgroundLogCategory;
  message: string;
  route: string;
  details?: string;
}

export interface BackgroundLogSessionInfo {
  sessionId: string;
  startedAt: string;
  url: string;
  referrer: string;
  userAgent: string;
  language: string;
  viewport: string;
  online: boolean;
}

export interface BackgroundLogStats {
  total: number;
  info: number;
  warn: number;
  error: number;
  debug: number;
  byCategory: Record<string, number>;
}

const STORAGE_KEY = 'wiki_background_log_v1';
const MAX_ENTRIES = 600;
const MAX_PERSISTED_ENTRIES = 250;
const MAX_DETAILS_CHARS = 8000;
const MAX_MESSAGE_CHARS = 1200;

let initialized = false;
let isRecordingInternal = false;
let seqCounter = 0;
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let entries: BackgroundLogEntry[] = [];
let sessionInfo: BackgroundLogSessionInfo = createInitialSessionInfo();

type LogListener = (snapshot: BackgroundLogEntry[]) => void;
const listeners = new Set<LogListener>();

let originalConsole: {
  log: typeof console.log;
  info: typeof console.info;
  warn: typeof console.warn;
  error: typeof console.error;
} | null = null;

function createInitialSessionInfo(): BackgroundLogSessionInfo {
  const hasWindow = typeof window !== 'undefined';
  const hasNav = typeof navigator !== 'undefined';
  return {
    sessionId: `wzm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    startedAt: new Date().toISOString(),
    url: hasWindow ? window.location.href : 'node',
    referrer: typeof document !== 'undefined' ? document.referrer || '(direto)' : '(n/a)',
    userAgent: hasNav ? navigator.userAgent : 'node',
    language: hasNav ? navigator.language : 'pt-BR',
    viewport: hasWindow ? `${window.innerWidth}x${window.innerHeight}` : '0x0',
    online: hasNav ? navigator.onLine : true,
  };
}

function getCurrentRoute(): string {
  if (typeof window === 'undefined') return 'server/node';
  const hash = window.location.hash;
  if (hash) {
    try {
      return decodeURIComponent(hash);
    } catch {
      return hash;
    }
  }
  return window.location.pathname || '/';
}

const SECRET_PATTERNS: Array<[RegExp, string]> = [
  [/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDIGIDO]'],
  [/AIza[0-9A-Za-z\-_]{20,}/g, '[CHAVE_API_REDIGIDA]'],
  [/(["']?(?:password|senha|secret|secretEnvelope|apiKey|GEMINI_API_KEY|TOTP_SESSION_SECRET|TOTP_ENCRYPTION_KEY|FIREBASE_SERVICE_ACCOUNT_JSON|pendingEnrollmentToken|recoveryCode|authorization)["']?\s*[:=]\s*["']?)([^"',\s}\]]+)/gi, '$1[REDIGIDO]'],
];

export function redactSensitiveText(input: string): string {
  let out = input;
  for (const [pattern, replacement] of SECRET_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function safeSerializeValue(value: unknown): string {
  if (value === undefined) return '';
  if (typeof value === 'string') return redactSensitiveText(value);
  if (value instanceof Error) {
    return redactSensitiveText(
      JSON.stringify(
        {
          name: value.name,
          message: value.message,
          stack: value.stack,
        },
        null,
        2
      )
    );
  }
  try {
    const seen = new WeakSet<object>();
    const raw = JSON.stringify(
      value,
      (key, val: unknown) => {
        if (
          /^(password|senha|secret|secretEnvelope|apiKey|recoveryCode|pendingEnrollmentToken|authorization|token|cookie)$/i.test(
            key
          )
        ) {
          return '[REDIGIDO]';
        }
        if (typeof val === 'bigint') return val.toString();
        if (val instanceof Error) {
          return { name: val.name, message: val.message, stack: val.stack };
        }
        if (typeof val === 'object' && val !== null) {
          if (seen.has(val)) return '[Referência circular]';
          seen.add(val);
        }
        return val;
      },
      2
    );
    return raw ? redactSensitiveText(raw) : String(value);
  } catch {
    return redactSensitiveText(String(value));
  }
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen)}\n… [truncado: ${text.length - maxLen} caractere(s) omitido(s)]`;
}

function loadPersistedEntries(): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as {
      sessionInfo?: BackgroundLogSessionInfo;
      entries?: BackgroundLogEntry[];
      seqCounter?: number;
    };
    if (parsed.sessionInfo && typeof parsed.sessionInfo.sessionId === 'string') {
      sessionInfo = parsed.sessionInfo;
    }
    if (Array.isArray(parsed.entries)) {
      entries = parsed.entries.slice(-MAX_ENTRIES).filter(
        item => item && typeof item.id === 'string' && typeof item.message === 'string'
      );
      seqCounter = Math.max(
        Number(parsed.seqCounter) || 0,
        entries.reduce((max, item) => Math.max(max, Number(item.seq) || 0), 0)
      );
    }
  } catch {
    // Ignore storage unavailability / malformed payload
  }
}

function schedulePersist(): void {
  if (typeof sessionStorage === 'undefined') return;
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      const payload = JSON.stringify({
        sessionInfo,
        seqCounter,
        entries: entries.slice(-MAX_PERSISTED_ENTRIES),
      });
      sessionStorage.setItem(STORAGE_KEY, payload);
    } catch {
      // Ignore quota exceeded errors
    }
  }, 300);
}

function emit(): void {
  if (listeners.size === 0) return;
  const snapshot = entries.slice();
  listeners.forEach(listener => {
    try {
      listener(snapshot);
    } catch {
      // Never break logger on subscriber failure
    }
  });
}

export function logBackgroundEvent(
  category: BackgroundLogCategory,
  message: string,
  details?: unknown,
  level: BackgroundLogLevel = 'info'
): BackgroundLogEntry {
  const safeMessage = truncateText(redactSensitiveText(message || '(sem mensagem)'), MAX_MESSAGE_CHARS);
  const serializedDetails =
    details !== undefined && details !== null && details !== ''
      ? truncateText(safeSerializeValue(details), MAX_DETAILS_CHARS)
      : undefined;

  const entry: BackgroundLogEntry = {
    id: `log_${Date.now().toString(36)}_${++seqCounter}`,
    seq: seqCounter,
    timestamp: new Date().toISOString(),
    level,
    category,
    message: safeMessage,
    route: getCurrentRoute(),
    ...(serializedDetails ? { details: serializedDetails } : {}),
  };

  entries.push(entry);
  if (entries.length > MAX_ENTRIES) {
    entries = entries.slice(entries.length - MAX_ENTRIES);
  }

  schedulePersist();
  emit();
  return entry;
}

export function getBackgroundLogs(): BackgroundLogEntry[] {
  return entries.slice();
}

export function getBackgroundLogSessionInfo(): BackgroundLogSessionInfo {
  return { ...sessionInfo };
}

export function getBackgroundLogStats(list: BackgroundLogEntry[] = entries): BackgroundLogStats {
  const byCategory: Record<string, number> = {};
  let info = 0;
  let warn = 0;
  let error = 0;
  let debug = 0;

  for (const item of list) {
    if (item.level === 'info') info++;
    else if (item.level === 'warn') warn++;
    else if (item.level === 'error') error++;
    else debug++;
    byCategory[item.category] = (byCategory[item.category] || 0) + 1;
  }

  return {
    total: list.length,
    info,
    warn,
    error,
    debug,
    byCategory,
  };
}

export function subscribeBackgroundLogs(listener: LogListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function clearBackgroundLogs(): void {
  entries = [];
  seqCounter = 0;
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore
  }
  logBackgroundEvent('sistema', 'Log de fundo limpo manualmente pelo usuário.', undefined, 'info');
}

export function formatBackgroundLogsAsTxt(
  list: BackgroundLogEntry[] = entries,
  meta?: { filterSummary?: string }
): string {
  const stats = getBackgroundLogStats(list);
  const generatedAt = new Date();
  const lines: string[] = [
    '====================================================================',
    'WIKIWAZZIMAGIYGG — LOG DE FUNDO DA SESSÃO',
    'Updates relacionados: WZW.1E.C.1314.7EA | WZW.1E.C.131437.7EA',
    '====================================================================',
    `Gerado em:        ${generatedAt.toLocaleString('pt-BR')} (${generatedAt.toISOString()})`,
    `Sessão ID:        ${sessionInfo.sessionId}`,
    `Início da sessão: ${new Date(sessionInfo.startedAt).toLocaleString('pt-BR')} (${sessionInfo.startedAt})`,
    `URL inicial:      ${sessionInfo.url}`,
    `Referrer:         ${sessionInfo.referrer}`,
    `Idioma:           ${sessionInfo.language}`,
    `Viewport inicial: ${sessionInfo.viewport}`,
    `Navegador:        ${sessionInfo.userAgent}`,
    `Online agora:     ${typeof navigator !== 'undefined' ? (navigator.onLine ? 'Sim' : 'Não') : 'N/A'}`,
    `Filtro aplicado:  ${meta?.filterSummary || 'Nenhum (log completo)'}`,
    `Resumo:           ${stats.total} registro(s) | info=${stats.info} | warn=${stats.warn} | error=${stats.error} | debug=${stats.debug}`,
    'Aviso de segurança: tokens, senhas e chaves sensíveis são redigidos automaticamente.',
    '====================================================================',
    '',
  ];

  if (list.length === 0) {
    lines.push('(Nenhum registro disponível para exportar.)');
  } else {
    for (const item of list) {
      const localTime = new Date(item.timestamp).toLocaleString('pt-BR');
      lines.push(
        `[#${String(item.seq).padStart(4, '0')}] [${item.timestamp} | ${localTime}] [${item.level.toUpperCase()}] [${item.category.toUpperCase()}] (${item.route})`
      );
      lines.push(`  Mensagem: ${item.message}`);
      if (item.details) {
        lines.push('  Detalhes:');
        for (const detailLine of item.details.split('\n')) {
          lines.push(`    ${detailLine}`);
        }
      }
      lines.push('');
    }
  }

  lines.push('====================================================================');
  lines.push('Fim do log de fundo WikiWazzimaGiygg.');
  lines.push('====================================================================');

  return lines.join('\n');
}

export function downloadBackgroundLogsTxt(
  list: BackgroundLogEntry[] = entries,
  meta?: { filterSummary?: string; filenamePrefix?: string }
): string {
  const txt = formatBackgroundLogsAsTxt(list, meta);
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
  const filename = `${meta?.filenamePrefix || 'wikiwazzimagiygg-log-de-fundo'}-${stamp}.txt`;

  if (typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }

  logBackgroundEvent(
    'acao',
    `Download de log de fundo (.txt) gerado: ${filename}`,
    { exportedCount: list.length, bytes: txt.length, filterSummary: meta?.filterSummary || 'completo' },
    'info'
  );

  return filename;
}

function captureConsole(level: BackgroundLogLevel, method: 'log' | 'info' | 'warn' | 'error'): void {
  if (!originalConsole) return;
  const orig = originalConsole[method];
  console[method] = (...args: unknown[]) => {
    orig.apply(console, args);
    if (isRecordingInternal) return;
    isRecordingInternal = true;
    try {
      const first = args.length > 0 ? (typeof args[0] === 'string' ? args[0] : safeSerializeValue(args[0])) : '';
      const rest = args.length > 1 ? args.slice(1) : undefined;
      logBackgroundEvent('console', first || `(console.${method})`, rest, level);
    } catch {
      // Never throw from console hook
    } finally {
      isRecordingInternal = false;
    }
  };
}

function getSafeElementLabel(target: EventTarget | null): string | null {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return null;
  const clickable = target.closest('button, a, [role="button"], [role="tab"], [role="menuitem"]');
  if (!clickable || !(clickable instanceof HTMLElement)) return null;
  // Never capture values from form controls or password fields
  if (clickable.tagName === 'INPUT' || clickable.tagName === 'TEXTAREA' || clickable.tagName === 'SELECT') {
    return null;
  }
  const aria = clickable.getAttribute('aria-label') || clickable.getAttribute('title');
  const rawText = aria || clickable.innerText || clickable.textContent || '';
  const clean = rawText.replace(/\s+/g, ' ').trim().slice(0, 90);
  if (!clean) return clickable.tagName.toLowerCase();
  return `${clickable.tagName.toLowerCase()}: "${clean}"`;
}

export function initBackgroundLogger(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  loadPersistedEntries();

  if (!originalConsole) {
    originalConsole = {
      log: console.log,
      info: console.info,
      warn: console.warn,
      error: console.error,
    };
    captureConsole('debug', 'log');
    captureConsole('info', 'info');
    captureConsole('warn', 'warn');
    captureConsole('error', 'error');
  }

  logBackgroundEvent(
    'sessao',
    'Log de fundo inicializado durante o uso da aplicação.',
    {
      sessionId: sessionInfo.sessionId,
      url: window.location.href,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    },
    'info'
  );

  window.addEventListener('error', event => {
    logBackgroundEvent(
      'erro',
      event.message || 'Erro de execução em janela.',
      {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error instanceof Error ? { name: event.error.name, stack: event.error.stack } : undefined,
      },
      'error'
    );
  });

  window.addEventListener('unhandledrejection', event => {
    logBackgroundEvent(
      'erro',
      'Promise rejeitada sem tratamento.',
      event.reason,
      'error'
    );
  });

  window.addEventListener('hashchange', () => {
    logBackgroundEvent('navegacao', `Rota alterada para ${getCurrentRoute()}`, {
      href: window.location.href,
    });
  });

  window.addEventListener('popstate', () => {
    logBackgroundEvent('navegacao', `Histórico do navegador alterado para ${getCurrentRoute()}`);
  });

  window.addEventListener('online', () => {
    logBackgroundEvent('rede', 'Conexão com a internet restabelecida.', undefined, 'info');
  });

  window.addEventListener('offline', () => {
    logBackgroundEvent('rede', 'Aplicação entrou em modo offline.', undefined, 'warn');
  });

  document.addEventListener('visibilitychange', () => {
    logBackgroundEvent(
      'sessao',
      document.visibilityState === 'hidden'
        ? 'Aba minimizada ou em segundo plano.'
        : 'Aba voltou para o primeiro plano.',
      { visibilityState: document.visibilityState },
      'debug'
    );
  });

  document.addEventListener(
    'click',
    event => {
      const label = getSafeElementLabel(event.target);
      if (!label) return;
      // Avoid feedback loop from clicking inside the log viewer itself when marked
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('[data-bglog-ignore="true"]')
      ) {
        return;
      }
      logBackgroundEvent('ui', `Clique em ${label}`, undefined, 'debug');
    },
    { capture: true, passive: true }
  );
}

/**
 * Resets internal state strictly for automated tests.
 */
export function __resetBackgroundLoggerForTests(): void {
  entries = [];
  seqCounter = 0;
  sessionInfo = createInitialSessionInfo();
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
}
