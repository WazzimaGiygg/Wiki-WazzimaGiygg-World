import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  classifyLicenseText,
  evaluateImportCompliance,
  isSafeHttpImageUrl,
} from '../src/utils/importCompliance';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('classifyLicenseText identifies compatible open licenses', () => {
  const ccBySa = classifyLicenseText({
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    detectedFrom: 'link-rel-license',
  });
  assert.equal(ccBySa.compatibility, 'compatible');
  assert.equal(ccBySa.code, 'CC-BY-SA-4.0');
  assert.equal(ccBySa.attributionRequired, true);

  const ccBy = classifyLicenseText({
    text: 'Licensed under CC BY 3.0',
    detectedFrom: 'meta-tag',
  });
  assert.equal(ccBy.compatibility, 'compatible');
  assert.equal(ccBy.code, 'CC-BY-3.0');

  const cc0 = classifyLicenseText({
    url: 'https://creativecommons.org/publicdomain/zero/1.0/',
    detectedFrom: 'footer-text',
  });
  assert.equal(cc0.compatibility, 'compatible');
  assert.equal(cc0.code, 'CC0-1.0');
  assert.equal(cc0.attributionRequired, false);

  const pd = classifyLicenseText({
    text: 'Este conteúdo está em domínio público.',
    detectedFrom: 'footer-text',
  });
  assert.equal(pd.compatibility, 'compatible');
  assert.equal(pd.code, 'PD');
});

test('classifyLicenseText blocks restrictive NC/ND and all-rights-reserved licenses', () => {
  for (const text of [
    'Creative Commons CC BY-NC-ND 4.0',
    'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    'CC-BY-ND 3.0',
    'CC BY-NC 4.0',
    'Copyright © 2025 Editora Exemplo. Todos os direitos reservados.',
    'All Rights Reserved',
  ]) {
    const res = classifyLicenseText({ text, detectedFrom: 'footer-text' });
    assert.equal(res.compatibility, 'incompatible', `Expected incompatible for: ${text}`);
  }
});

test('classifyLicenseText flags unknown and open-repo hints for human review', () => {
  const unknown = classifyLicenseText({ detectedFrom: 'none', domain: 'example.com' });
  assert.equal(unknown.compatibility, 'review_required');
  assert.equal(unknown.code, 'DESCONHECIDA');

  const scielo = classifyLicenseText({ detectedFrom: 'none', domain: 'www.scielo.br' });
  assert.equal(scielo.compatibility, 'review_required');
  assert.equal(scielo.detectedFrom, 'known-open-repository');
});

test('isSafeHttpImageUrl accepts public http/https and rejects unsafe/local URLs', () => {
  assert.equal(isSafeHttpImageUrl('https://cdn.example.org/photo.jpg'), true);
  assert.equal(isSafeHttpImageUrl('http://example.org/img.png'), true);
  assert.equal(isSafeHttpImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpImageUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeHttpImageUrl('http://localhost:3000/a.png'), false);
  assert.equal(isSafeHttpImageUrl('https://internal.local/a.png'), false);
  assert.equal(isSafeHttpImageUrl('https://doubleclick.net/pixel.gif'), false);
});

test('evaluateImportCompliance blocks overwrites, unreviewed drafts, and incompatible licenses without authorization', () => {
  const compatible = classifyLicenseText({
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    detectedFrom: 'mediawiki-rightsinfo',
  });
  const incompatible = classifyLicenseText({
    text: 'All rights reserved',
    detectedFrom: 'footer-text',
  });
  const unknown = classifyLicenseText({ detectedFrom: 'none', domain: 'blog.example.org' });

  // Existing page ALWAYS blocked
  assert.equal(
    evaluateImportCompliance({
      license: compatible,
      humanReviewed: true,
      attributionConfirmed: true,
      existingExactPage: true,
    }).allowed,
    false
  );

  // Missing human review or attribution confirmation blocked
  assert.equal(
    evaluateImportCompliance({
      license: compatible,
      humanReviewed: false,
      attributionConfirmed: true,
      existingExactPage: false,
    }).allowed,
    false
  );
  assert.equal(
    evaluateImportCompliance({
      license: compatible,
      humanReviewed: true,
      attributionConfirmed: false,
      existingExactPage: false,
    }).allowed,
    false
  );

  // Compatible + reviewed + attributed -> allowed
  assert.deepEqual(
    evaluateImportCompliance({
      license: compatible,
      humanReviewed: true,
      attributionConfirmed: true,
      existingExactPage: false,
    }),
    { allowed: true, licenseStatus: 'compatible' }
  );

  // Incompatible without formal authorization -> blocked
  assert.equal(
    evaluateImportCompliance({
      license: incompatible,
      humanReviewed: true,
      attributionConfirmed: true,
      existingExactPage: false,
      authorizationNote: 'ok',
    }).allowed,
    false
  );

  // Incompatible with documented formal authorization >= 20 chars -> authorized_exception
  assert.deepEqual(
    evaluateImportCompliance({
      license: incompatible,
      humanReviewed: true,
      attributionConfirmed: true,
      existingExactPage: false,
      authorizationNote: 'Autorização formal recebida via protocolo #2026-441 do autor original.',
    }),
    { allowed: true, licenseStatus: 'authorized_exception' }
  );

  // Unknown license requires manual license declaration
  assert.equal(
    evaluateImportCompliance({
      license: unknown,
      humanReviewed: true,
      attributionConfirmed: true,
      existingExactPage: false,
    }).allowed,
    false
  );
  assert.deepEqual(
    evaluateImportCompliance({
      license: unknown,
      humanReviewed: true,
      attributionConfirmed: true,
      existingExactPage: false,
      manualLicenseDeclaration: 'CC BY 4.0',
    }),
    { allowed: true, licenseStatus: 'review_confirmed' }
  );
});

test('Static invariants: no overwrite bypass, server license/image extraction, immutable import_logs rules', () => {
  const root = process.cwd();
  const uiSrc = fs.readFileSync(path.join(root, 'src/components/SpecialImportArticles.tsx'), 'utf8');
  const serviceSrc = fs.readFileSync(path.join(root, 'src/services/articleImportService.ts'), 'utf8');
  const serverImporterSrc = fs.readFileSync(path.join(root, 'server/articleImporter.ts'), 'utf8');
  const rulesSrc = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');

  // UI must not allow direct bypass or overwrite checkbox
  assert.doesNotMatch(uiSrc, /overwriteDuplicates/);
  assert.doesNotMatch(uiSrc, /handleQuickDirectImport/);
  assert.doesNotMatch(uiSrc, /handleBatchImport/);
  assert.match(uiSrc, /ImportReviewMetaPanel/);
  assert.match(uiSrc, /ImportHistoryPanel/);

  // Service must enforce no overwrite and persist import_logs
  assert.match(serviceSrc, /status:\s*'duplicate_blocked'/);
  assert.match(serviceSrc, /status:\s*'license_blocked'/);
  assert.match(serviceSrc, /evaluateImportCompliance/);
  assert.match(serviceSrc, /'import_logs'/);

  // Server importer keeps SSRF checks and adds license & image extraction
  assert.match(serverImporterSrc, /isPrivateOrLocalIp/);
  assert.match(serverImporterSrc, /general\|rightsinfo/);
  assert.match(serverImporterSrc, /detectLicenseFromHtml/);
  assert.match(serverImporterSrc, /extractImagesFromHtml/);

  // Firestore rules keep import_logs append-only and gate 'imported' status
  const importRuleIdx = rulesSrc.indexOf('match /import_logs/{logId}');
  assert.ok(importRuleIdx > -1, 'Missing import_logs rules');
  const ruleSlice = rulesSrc.slice(importRuleIdx, rulesSrc.indexOf('\n    }', importRuleIdx) + 6);
  assert.match(ruleSlice, /allow read:\s*if isAdminOrBureaucrat\(\);/);
  assert.match(ruleSlice, /hasActiveTwoFactor\(\)/);
  assert.match(ruleSlice, /importedByUid == request\.auth\.uid/);
  assert.match(ruleSlice, /humanReviewed == true/);
  assert.match(ruleSlice, /duplicateDetected == false/);
  assert.match(ruleSlice, /licenseStatus != 'incompatible_blocked'/);
  assert.match(ruleSlice, /allow update, delete:\s*if false;/);
});

console.log(`\nALL ${passed} IMPORT COMPLIANCE TESTS PASSED.`);
