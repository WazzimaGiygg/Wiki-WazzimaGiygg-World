export type LicenseCompatibility = 'compatible' | 'review_required' | 'incompatible';

export interface DetectedLicenseInfo {
  code: string;
  label: string;
  url?: string;
  compatibility: LicenseCompatibility;
  detectedFrom:
    | 'mediawiki-rightsinfo'
    | 'link-rel-license'
    | 'meta-tag'
    | 'json-ld'
    | 'footer-text'
    | 'known-open-repository'
    | 'none';
  evidence: string;
  attributionRequired: boolean;
}

export interface ExtractedImageAsset {
  url: string;
  alt: string;
  caption?: string;
  sourceHint: 'og:image' | 'json-ld' | 'figure' | 'article-img' | 'fallback';
}

export type ImportHistoryStatus =
  | 'imported'
  | 'duplicate_blocked'
  | 'license_blocked'
  | 'error';

export interface ImportHistoryRecord {
  id?: string;
  title: string;
  slug: string;
  sourceUrl: string;
  sourceDomain: string;
  sourceName: string;
  sourceKind: string;
  originalAuthor: string;
  originalPublishedAt: string;
  importedAt: string;
  licenseCode: string;
  licenseLabel: string;
  licenseUrl?: string;
  licenseStatus: 'compatible' | 'authorized_exception' | 'review_confirmed' | 'incompatible_blocked';
  authorizationNote?: string;
  humanReviewed: boolean;
  duplicateDetected: boolean;
  duplicateTargetSlug?: string;
  extractedImagesCount: number;
  importedBy: string;
  importedByUid: string;
  status: ImportHistoryStatus;
  notes?: string;
}

export function isSafeHttpImageUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || trimmed.length > 2000) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    if (/\.(svg|ico)(\?|$)/i.test(parsed.pathname) && /pixel|track|spacer|blank|logo/i.test(trimmed)) {
      return false;
    }
    if (/doubleclick|googlesyndication|facebook\.com\/tr|pixel|beacon|1x1/i.test(trimmed)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function classifyLicenseText(params: {
  text?: string;
  url?: string;
  detectedFrom: DetectedLicenseInfo['detectedFrom'];
  domain?: string;
}): DetectedLicenseInfo {
  const rawText = (params.text || '').replace(/\s+/g, ' ').trim();
  const rawUrl = (params.url || '').trim();
  const combined = `${rawText} ${rawUrl}`.toLowerCase();
  const safeUrl = rawUrl && isSafeHttpImageUrl(rawUrl) ? rawUrl : undefined;

  // 1. Incompatible restrictive Creative Commons variants FIRST (NC / ND)
  if (
    /\bcc[- ]by[- ]nc[- ]nd\b|creativecommons\.org\/licenses\/by-nc-nd/i.test(combined) ||
    /by-nc-nd/i.test(combined)
  ) {
    return {
      code: 'CC-BY-NC-ND',
      label: 'Creative Commons BY-NC-ND (Não Comercial / Sem Derivações)',
      url: safeUrl || 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
      compatibility: 'incompatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }
  if (
    /\bcc[- ]by[- ]nc[- ]sa\b|creativecommons\.org\/licenses\/by-nc-sa/i.test(combined) ||
    /by-nc-sa/i.test(combined)
  ) {
    return {
      code: 'CC-BY-NC-SA',
      label: 'Creative Commons BY-NC-SA (Não Comercial)',
      url: safeUrl || 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
      compatibility: 'incompatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }
  if (
    /\bcc[- ]by[- ]nd\b|creativecommons\.org\/licenses\/by-nd/i.test(combined) ||
    /by-nd/i.test(combined)
  ) {
    return {
      code: 'CC-BY-ND',
      label: 'Creative Commons BY-ND (Sem Obras Derivadas)',
      url: safeUrl || 'https://creativecommons.org/licenses/by-nd/4.0/',
      compatibility: 'incompatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }
  if (
    /\bcc[- ]by[- ]nc\b|creativecommons\.org\/licenses\/by-nc/i.test(combined) ||
    /by-nc/i.test(combined)
  ) {
    return {
      code: 'CC-BY-NC',
      label: 'Creative Commons BY-NC (Não Comercial)',
      url: safeUrl || 'https://creativecommons.org/licenses/by-nc/4.0/',
      compatibility: 'incompatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }

  // 2. Compatible open licenses (check CC0 / Public Domain / CC BY-SA / CC BY / MIT / GFDL / Apache)
  if (/\bcc0\b|publicdomain\/zero|creative commons zero/i.test(combined)) {
    return {
      code: 'CC0-1.0',
      label: 'Creative Commons Zero (CC0 — Domínio Público)',
      url: safeUrl || 'https://creativecommons.org/publicdomain/zero/1.0/',
      compatibility: 'compatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: false,
    };
  }
  if (/public domain|domínio público|dominio publico|publicdomain\/mark/i.test(combined)) {
    return {
      code: 'PD',
      label: 'Domínio Público',
      url: safeUrl,
      compatibility: 'compatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: false,
    };
  }
  if (
    /\bcc[- ]by[- ]sa\b|creativecommons\.org\/licenses\/by-sa|attribution-sharealike/i.test(
      combined
    )
  ) {
    const versionMatch = combined.match(/by-sa[ /_-]?(\d\.\d)/i);
    const ver = versionMatch?.[1] || '4.0';
    return {
      code: `CC-BY-SA-${ver}`,
      label: `Creative Commons Attribution-ShareAlike ${ver} (CC BY-SA ${ver})`,
      url: safeUrl || `https://creativecommons.org/licenses/by-sa/${ver}/`,
      compatibility: 'compatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }
  if (
    /\bcc[- ]by\b|creativecommons\.org\/licenses\/by(?:\/|$|\s)|attribution\s+\d\.\d/i.test(
      combined
    )
  ) {
    const versionMatch = combined.match(/(?:by|attribution)[ /_-]?(\d\.\d)/i);
    const ver = versionMatch?.[1] || '4.0';
    return {
      code: `CC-BY-${ver}`,
      label: `Creative Commons Attribution ${ver} (CC BY ${ver})`,
      url: safeUrl || `https://creativecommons.org/licenses/by/${ver}/`,
      compatibility: 'compatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }
  if (/\bgfdl\b|gnu free documentation license/i.test(combined)) {
    return {
      code: 'GFDL',
      label: 'GNU Free Documentation License (GFDL)',
      url: safeUrl || 'https://www.gnu.org/licenses/fdl-1.3.html',
      compatibility: 'compatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }
  if (/\bmit license\b|licença mit/i.test(combined)) {
    return {
      code: 'MIT',
      label: 'Licença MIT',
      url: safeUrl,
      compatibility: 'compatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }
  if (/apache license|apache-2\.0/i.test(combined)) {
    return {
      code: 'Apache-2.0',
      label: 'Licença Apache 2.0',
      url: safeUrl,
      compatibility: 'compatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }

  // 3. Explicit restrictive copyright notices
  if (
    /all rights reserved|todos os direitos reservados|proibida a reprodução|reprodução proibida|direitos autorais reservados|copyright\s*(?:©|\(c\))?\s*(?:19|20)\d{2}/i.test(
      combined
    )
  ) {
    return {
      code: 'ALL-RIGHTS-RESERVED',
      label: 'Todos os direitos reservados (restritiva — não importar sem autorização)',
      url: safeUrl,
      compatibility: 'incompatible',
      detectedFrom: params.detectedFrom,
      evidence: (rawText || rawUrl).slice(0, 240),
      attributionRequired: true,
    };
  }

  // 4. Known open-access scientific repositories when page metadata omits explicit tag
  const domain = (params.domain || '').toLowerCase();
  if (domain.includes('scielo.')) {
    return {
      code: 'CC-BY-OPEN-ACCESS',
      label: 'SciELO Acesso Aberto (verifique a licença específica do periódico — geralmente CC BY)',
      url: safeUrl || 'https://creativecommons.org/licenses/by/4.0/',
      compatibility: 'review_required',
      detectedFrom: 'known-open-repository',
      evidence: `Repositório científico aberto (${domain}) — confirmar licença do artigo.`,
      attributionRequired: true,
    };
  }

  return {
    code: 'DESCONHECIDA',
    label: 'Licença não identificada automaticamente (revisão humana obrigatória)',
    url: safeUrl,
    compatibility: 'review_required',
    detectedFrom: params.detectedFrom === 'none' ? 'none' : params.detectedFrom,
    evidence: (rawText || rawUrl || 'Nenhuma declaração de licença encontrada na página.').slice(
      0,
      240
    ),
    attributionRequired: true,
  };
}

export interface ImportComplianceCheckInput {
  license: DetectedLicenseInfo;
  humanReviewed: boolean;
  attributionConfirmed: boolean;
  existingExactPage: boolean;
  manualLicenseDeclaration?: string;
  authorizationNote?: string;
}

export interface ImportComplianceCheckResult {
  allowed: boolean;
  licenseStatus: ImportHistoryRecord['licenseStatus'];
  blockReason?: string;
}

export function evaluateImportCompliance(
  input: ImportComplianceCheckInput
): ImportComplianceCheckResult {
  if (input.existingExactPage) {
    return {
      allowed: false,
      licenseStatus: 'review_confirmed',
      blockReason:
        'Já existe um artigo com este título/identificador. Importações nunca substituem páginas existentes automaticamente — altere o título ou abra o editor da página existente para mesclar manualmente.',
    };
  }

  if (!input.humanReviewed || !input.attributionConfirmed) {
    return {
      allowed: false,
      licenseStatus: 'review_confirmed',
      blockReason:
        'Confirme a revisão humana do conteúdo e a preservação da autoria e fonte original antes de importar.',
    };
  }

  const authNote = (input.authorizationNote || '').trim();
  const manualLicense = (input.manualLicenseDeclaration || '').trim();

  if (input.license.compatibility === 'incompatible') {
    if (authNote.length >= 20) {
      return {
        allowed: true,
        licenseStatus: 'authorized_exception',
      };
    }
    return {
      allowed: false,
      licenseStatus: 'incompatible_blocked',
      blockReason:
        'Conteúdo com licença restritiva ou todos os direitos reservados. Importação bloqueada para proteger direitos autorais (registre autorização expressa com pelo menos 20 caracteres caso possua permissão formal).',
    };
  }

  if (input.license.compatibility === 'review_required') {
    if (manualLicense.length >= 3 || authNote.length >= 20) {
      return {
        allowed: true,
        licenseStatus: 'review_confirmed',
      };
    }
    return {
      allowed: false,
      licenseStatus: 'review_confirmed',
      blockReason:
        'A licença não foi confirmada automaticamente como compatível. Informe a licença verificada (ex.: CC BY 4.0, CC BY-SA 4.0, Domínio Público) ou registre a autorização formal.',
    };
  }

  return {
    allowed: true,
    licenseStatus: 'compatible',
  };
}
