import { test, expect } from '@playwright/test';

test.describe('Cabeçalhos HTTP de Segurança (Helmet)', () => {
  test('aplica cabeçalhos de proteção no endpoint /api/health e na página inicial', async ({
    request,
  }) => {
    const healthRes = await request.get('/api/health');
    expect(healthRes.status()).toBe(200);
    const healthBody = (await healthRes.json()) as { ok: boolean; version: string };
    expect(healthBody.ok).toBe(true);
    expect(typeof healthBody.version).toBe('string');

    const headers = healthRes.headers();
    expect(headers['x-powered-by']).toBeUndefined();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-permitted-cross-domain-policies']).toBe('none');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['cross-origin-opener-policy']).toBe('same-origin-allow-popups');
    expect(headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(headers['permissions-policy']).toContain('camera=()');
    expect(headers['permissions-policy']).toContain('microphone=()');
    expect(headers['strict-transport-security']).toContain('max-age=31536000');

    const csp = headers['content-security-policy'] || '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("script-src-attr 'none'");
    expect(csp).toContain('frame-ancestors');
    expect(csp).not.toContain("'unsafe-eval'");

    const pageRes = await request.get('/');
    expect(pageRes.status()).toBe(200);
    expect(pageRes.headers()['x-content-type-options']).toBe('nosniff');
    expect(pageRes.headers()['content-security-policy']).toContain("object-src 'none'");
  });

  test('rejeita rotas privadas da API sem autenticação', async ({ request }) => {
    const res = await request.get('/api/security/events');
    expect(res.status()).toBe(401);
  });
});
