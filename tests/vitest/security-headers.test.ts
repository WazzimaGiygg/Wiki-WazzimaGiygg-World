import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import {
  ALLOWED_FRAME_ANCESTORS,
  PERMISSIONS_POLICY_VALUE,
  PRIVACY_COMPLIANCE_HEADER,
  buildCspDirectives,
  createAdditionalSecurityHeadersMiddleware,
  createHelmetMiddleware,
  serializeCspHeader,
} from '../../server/securityHeaders';

function runMiddleware(
  mw: (req: Request, res: Response, next: (err?: unknown) => void) => void
): Promise<Map<string, string>> {
  const headers = new Map<string, string>();
  const req = {
    method: 'GET',
    url: '/api/health',
    headers: {},
  } as unknown as Request;
  const res = {
    setHeader(name: string, value: string | number | readonly string[]) {
      headers.set(name.toLowerCase(), Array.isArray(value) ? value.join(', ') : String(value));
      return res;
    },
    getHeader(name: string) {
      return headers.get(name.toLowerCase());
    },
    removeHeader(name: string) {
      headers.delete(name.toLowerCase());
    },
  } as unknown as Response;

  return new Promise((resolve, reject) => {
    mw(req, res, err => {
      if (err) reject(err);
      else resolve(headers);
    });
  });
}

describe('Helmet Security Headers & Vercel Parity', () => {
  it('emite cabeçalhos seguros no modo produção compatíveis com Firebase Auth e iframe AI Studio', async () => {
    const helmetHeaders = await runMiddleware(createHelmetMiddleware(true));
    const extraHeaders = await runMiddleware(createAdditionalSecurityHeadersMiddleware('WZM1.9'));

    expect(helmetHeaders.get('x-content-type-options')).toBe('nosniff');
    expect(helmetHeaders.get('x-permitted-cross-domain-policies')).toBe('none');
    expect(helmetHeaders.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(helmetHeaders.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups');
    expect(helmetHeaders.get('cross-origin-resource-policy')).toBe('cross-origin');
    expect(helmetHeaders.get('cross-origin-embedder-policy')).toBeUndefined();
    expect(helmetHeaders.get('x-frame-options')).toBeUndefined();
    expect(helmetHeaders.get('x-dns-prefetch-control')).toBe('off');
    expect(helmetHeaders.get('x-download-options')).toBe('noopen');
    expect(helmetHeaders.get('origin-agent-cluster')).toBe('?1');
    expect(helmetHeaders.get('strict-transport-security')).toContain('max-age=31536000');
    expect(helmetHeaders.get('strict-transport-security')).toContain('includeSubDomains');

    const csp = helmetHeaders.get('content-security-policy') || '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("script-src-attr 'none'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toContain('upgrade-insecure-requests');
    expect(csp).toContain('https://www.youtube-nocookie.com');
    expect(csp).toContain('https://firestore.googleapis.com');
    expect(csp).toContain('https://identitytoolkit.googleapis.com');
    for (const ancestor of ALLOWED_FRAME_ANCESTORS) {
      expect(csp).toContain(ancestor);
    }

    expect(extraHeaders.get('permissions-policy')).toBe(PERMISSIONS_POLICY_VALUE);
    expect(extraHeaders.get('x-privacy-compliance')).toBe(PRIVACY_COMPLIANCE_HEADER);
    expect(extraHeaders.get('x-wiki-version')).toBe('WZM1.9');
  });

  it('mantém HSTS desativado no modo desenvolvimento/teste local HTTP', async () => {
    const headers = await runMiddleware(createHelmetMiddleware(false));
    expect(headers.get('strict-transport-security')).toBeUndefined();
    const csp = headers.get('content-security-policy') || '';
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain('ws:');
    expect(csp).toContain('wss:');
  });

  it('mantém vercel.json sincronizado com a política CSP e cabeçalhos de produção', () => {
    const vercelRaw = fs.readFileSync(path.resolve(import.meta.dirname, '../../vercel.json'), 'utf8');
    const vercelConfig = JSON.parse(vercelRaw) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
      rewrites: Array<{ source: string; destination: string }>;
    };

    const globalRule = vercelConfig.headers.find(h => h.source === '/(.*)');
    expect(globalRule).toBeDefined();
    const headerMap = new Map(globalRule!.headers.map(h => [h.key, h.value]));

    const expectedCsp = serializeCspHeader(buildCspDirectives(true));
    expect(headerMap.get('Content-Security-Policy')).toBe(expectedCsp);
    expect(headerMap.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headerMap.get('Cross-Origin-Opener-Policy')).toBe('same-origin-allow-popups');
    expect(headerMap.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headerMap.get('Permissions-Policy')).toBe(PERMISSIONS_POLICY_VALUE);
    expect(headerMap.get('X-Permitted-Cross-Domain-Policies')).toBe('none');
    expect(headerMap.get('Strict-Transport-Security')).toContain('max-age=31536000');
    expect(vercelConfig.rewrites.some(r => r.destination === '/index.html')).toBe(true);
  });
});
