import helmet, { type contentSecurityPolicy } from 'helmet';
import type { Request, Response, NextFunction } from 'express';

export const ALLOWED_FRAME_ANCESTORS = [
  "'self'",
  'https://aistudio.google.com',
  'https://*.aistudio.google.com',
  'https://makersuite.google.com',
  'https://*.googleusercontent.com',
  'https://*.usercontent.goog',
  'https://*.run.app',
  'https://*.web.app',
  'https://*.firebaseapp.com',
] as const;

export const PERMISSIONS_POLICY_VALUE =
  'camera=(), microphone=(), geolocation=(), payment=(), usb=()';

export const PRIVACY_COMPLIANCE_HEADER =
  'LGPD-13709-2018; MarcoCivil-12965-2014';

export type SecurityHeadersOptions = {
  isProduction: boolean;
  wikiVersion: string;
};

type CspDirectives = NonNullable<
  NonNullable<Parameters<typeof contentSecurityPolicy>[0]>['directives']
>;

/**
 * Builds Content-Security-Policy directives compatible with:
 * - AI Studio preview iframe embedding (`frame-ancestors`)
 * - Firebase Auth popup/iframe sign-in and Firestore real-time connections
 * - Local PDF viewer iframe (`/assets/aistudio/*`) and YouTube nocookie embeds
 * - PWA Service Worker (`worker-src 'self' blob:`) and Google Fonts
 *
 * Notice `upgrade-insecure-requests` is disabled so local HTTP preview,
 * Playwright E2E, and Lighthouse CI runs on `127.0.0.1` work identically.
 */
export function buildCspDirectives(isProduction: boolean): CspDirectives {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    ...(isProduction ? [] : ["'unsafe-eval'"]),
    'https://apis.google.com',
    'https://www.gstatic.com',
    'https://accounts.google.com',
  ];

  const connectSrc = [
    "'self'",
    'https://*.googleapis.com',
    'https://*.firebaseio.com',
    'wss://*.firebaseio.com',
    'https://firestore.googleapis.com',
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
    'https://firebaseinstallations.googleapis.com',
    'https://*.firebaseapp.com',
    'https://*.google.com',
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com',
    ...(isProduction ? [] : ['ws:', 'wss:']),
  ];

  return {
    defaultSrc: ["'self'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: [...ALLOWED_FRAME_ANCESTORS],
    objectSrc: ["'none'"],
    scriptSrc,
    scriptSrcAttr: ["'none'"],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
    imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
    mediaSrc: ["'self'", 'data:', 'blob:', 'https:'],
    connectSrc,
    frameSrc: [
      "'self'",
      'https://www.youtube-nocookie.com',
      'https://www.youtube.com',
      'https://*.firebaseapp.com',
      'https://accounts.google.com',
      'https://*.google.com',
    ],
    workerSrc: ["'self'", 'blob:'],
    manifestSrc: ["'self'"],
    upgradeInsecureRequests: null,
  };
}

/**
 * Serializes CSP directives into a single header string (used by unit tests
 * and kept in sync with `vercel.json`).
 */
export function serializeCspHeader(directives: CspDirectives): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(directives ?? {})) {
    if (value === null || value === undefined) continue;
    const kebab = key.replace(/[A-Z]/g, ch => `-${ch.toLowerCase()}`);
    if (Array.isArray(value)) {
      parts.push(`${kebab} ${value.join(' ')}`);
    } else if (typeof value === 'string') {
      parts.push(`${kebab} ${value}`);
    }
  }
  return parts.join('; ');
}

/**
 * Returns the Helmet middleware configured for Express + Firebase Auth +
 * AI Studio preview iframe embedding.
 */
export function createHelmetMiddleware(isProduction: boolean) {
  return helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: buildCspDirectives(isProduction),
    },
    // Allow Firebase Google Auth popups (`signInWithPopup`) to communicate back
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    // Keep COEP disabled so cross-origin images, YouTube embeds, and Firebase frames work
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // Framing is strictly governed by CSP `frame-ancestors` (allows AI Studio preview)
    xFrameOptions: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    // Enable HSTS only in production so local HTTP tests/previews remain accessible
    strictTransportSecurity: isProduction
      ? { maxAge: 31_536_000, includeSubDomains: true, preload: false }
      : false,
    xContentTypeOptions: true,
    xDnsPrefetchControl: { allow: false },
    xDownloadOptions: true,
    xPermittedCrossDomainPolicies: { permittedPolicies: 'none' },
    xPoweredBy: true,
    originAgentCluster: true,
  });
}

/**
 * Additional domain-specific privacy, version, and Permissions-Policy headers
 * applied alongside Helmet.
 */
export function createAdditionalSecurityHeadersMiddleware(wikiVersion: string) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Wiki-Version', wikiVersion);
    res.setHeader('Permissions-Policy', PERMISSIONS_POLICY_VALUE);
    res.setHeader('X-Privacy-Compliance', PRIVACY_COMPLIANCE_HEADER);
    next();
  };
}
