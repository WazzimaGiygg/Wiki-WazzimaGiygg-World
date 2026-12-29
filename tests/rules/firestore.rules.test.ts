import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'demo-wiki-wazzimagiygg';
const NOW = '2026-12-29T12:00:00.000Z';

let testEnv: RulesTestEnvironment;

const verifiedToken = (email: string) => ({
  email,
  email_verified: true,
  firebase: { sign_in_provider: 'google.com' as const },
});

const anonymousToken = () => ({
  firebase: { sign_in_provider: 'anonymous' as const },
});

function ctxAlice() {
  return testEnv.authenticatedContext('uid_alice', verifiedToken('alice@example.invalid')).firestore();
}

function ctxBob() {
  return testEnv.authenticatedContext('uid_bob', verifiedToken('bob@example.invalid')).firestore();
}

function ctxNo2FA() {
  return testEnv.authenticatedContext('uid_no2fa', verifiedToken('no2fa@example.invalid')).firestore();
}

function ctxBlocked() {
  return testEnv.authenticatedContext('uid_blocked', verifiedToken('blocked@example.invalid')).firestore();
}

function ctxAdmin() {
  return testEnv.authenticatedContext('uid_admin', verifiedToken('admin@example.invalid')).firestore();
}

function ctxBureaucrat() {
  return testEnv.authenticatedContext('uid_bureaucrat', verifiedToken('bureaucrat@example.invalid')).firestore();
}

function ctxAnon() {
  return testEnv.authenticatedContext('uid_anon', anonymousToken()).firestore();
}

function ctxUnauth() {
  return testEnv.unauthenticatedContext().firestore();
}

beforeAll(async () => {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules },
  });
});

afterAll(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();

  await testEnv.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();

    // Seed synthetic 2FA enrollment records (server-write only in real rules).
    // uid_admin and uid_bureaucrat intentionally omit user_two_factor to verify staff 2FA exemption.
    for (const uid of ['uid_alice', 'uid_bob', 'uid_blocked']) {
      await setDoc(doc(db, 'user_two_factor', uid), {
        uid,
        username: uid,
        enabled: true,
        secretEnvelope: 'v1.mock_iv.mock_tag.mock_cipher',
        recoveryCodeHashes: [],
        enrolledAt: NOW,
        lastVerifiedAt: NOW,
        updatedAt: NOW,
      });
    }

    // Seed synthetic roles
    await setDoc(doc(db, 'user_roles', 'uid_blocked'), {
      uid: 'uid_blocked',
      username: 'BlockedUser',
      groups: ['bloqueado'],
      updatedAt: NOW,
      updatedBy: 'Admin',
      updatedByUid: 'uid_admin',
    });
    await setDoc(doc(db, 'user_roles', 'uid_admin'), {
      uid: 'uid_admin',
      username: 'AdminUser',
      groups: ['administrador'],
      updatedAt: NOW,
      updatedBy: 'Bureaucrat',
      updatedByUid: 'uid_bureaucrat',
    });
    await setDoc(doc(db, 'user_roles', 'uid_bureaucrat'), {
      uid: 'uid_bureaucrat',
      username: 'BureaucratUser',
      groups: ['burocrata'],
      updatedAt: NOW,
      updatedBy: 'Founder',
      updatedByUid: 'uid_founder',
    });

    // Seed sample public and protected pages
    await setDoc(doc(db, 'wiki_pages', 'Artigo_Publico'), {
      slug: 'Artigo_Publico',
      title: 'Artigo Público',
      content: 'Conteúdo inicial',
      author: 'Alice',
      authorId: 'uid_alice',
      protectionLevel: 'unprotected',
      isLocked: false,
      createdAt: NOW,
      updatedAt: NOW,
    });
    await setDoc(doc(db, 'wiki_pages', 'Artigo_Trancado'), {
      slug: 'Artigo_Trancado',
      title: 'Artigo Trancado',
      content: 'Conteúdo protegido',
      author: 'AdminUser',
      authorId: 'uid_admin',
      protectionLevel: 'locked',
      isLocked: true,
      createdAt: NOW,
      updatedAt: NOW,
    });
  });
});

describe('15. Regras de Segurança do Firestore (Firebase Emulator Suite)', () => {
  it('permite leitura pública de artigos e bloqueia coleções desconhecidas (default deny)', async () => {
    await assertSucceeds(getDoc(doc(ctxUnauth(), 'wiki_pages', 'Artigo_Publico')));
    await assertFails(getDoc(doc(ctxUnauth(), 'colecao_secreta_inexistente', 'doc1')));
    await assertFails(setDoc(doc(ctxAlice(), 'colecao_secreta_inexistente', 'doc1'), { x: 1 }));
  });

  it('impede criação/edição sem login, anônima ou sem 2FA ativo', async () => {
    const pageData = {
      slug: 'Nova_Pagina',
      title: 'Nova Página',
      content: 'Texto válido',
      author: 'Test',
      authorId: 'uid_no2fa',
      createdAt: NOW,
      updatedAt: NOW,
    };

    await assertFails(setDoc(doc(ctxUnauth(), 'wiki_pages', 'Nova_Pagina'), pageData));
    await assertFails(setDoc(doc(ctxAnon(), 'wiki_pages', 'Nova_Pagina'), { ...pageData, authorId: 'uid_anon' }));
    await assertFails(setDoc(doc(ctxNo2FA(), 'wiki_pages', 'Nova_Pagina'), pageData));

    // Alice (verified + 2FA) can create unprotected page
    await assertSucceeds(
      setDoc(doc(ctxAlice(), 'wiki_pages', 'Nova_Pagina'), { ...pageData, authorId: 'uid_alice' })
    );
  });

  it('impede escrita direta do cliente em user_two_factor e auto-promoção em user_roles', async () => {
    await assertFails(
      setDoc(doc(ctxNo2FA(), 'user_two_factor', 'uid_no2fa'), {
        uid: 'uid_no2fa',
        enabled: true,
        secretEnvelope: 'v1.forged',
      })
    );
    await assertFails(
      updateDoc(doc(ctxAlice(), 'user_two_factor', 'uid_alice'), { enabled: false })
    );

    // Common user cannot self-promote
    await assertFails(
      setDoc(doc(ctxAlice(), 'user_roles', 'uid_alice'), {
        uid: 'uid_alice',
        username: 'Alice',
        groups: ['administrador'],
        updatedAt: NOW,
        updatedBy: 'Alice',
        updatedByUid: 'uid_alice',
      })
    );

    // Non-founder bureaucrat cannot grant 'burocrata' or modify self
    await assertFails(
      setDoc(doc(ctxBureaucrat(), 'user_roles', 'uid_alice'), {
        uid: 'uid_alice',
        username: 'Alice',
        groups: ['burocrata'],
        updatedAt: NOW,
        updatedBy: 'BureaucratUser',
        updatedByUid: 'uid_bureaucrat',
      })
    );
    await assertFails(
      updateDoc(doc(ctxBureaucrat(), 'user_roles', 'uid_bureaucrat'), {
        groups: ['burocrata', 'administrador'],
        updatedAt: NOW,
        updatedBy: 'BureaucratUser',
        updatedByUid: 'uid_bureaucrat',
      })
    );
  });

  it('protege páginas trancadas, impede usuário bloqueado de editar e vincula revisão ao pai', async () => {
    // Blocked user cannot edit
    await assertFails(
      updateDoc(doc(ctxBlocked(), 'wiki_pages', 'Artigo_Publico'), {
        content: 'Vandalismo',
        authorId: 'uid_blocked',
        updatedAt: NOW,
      })
    );

    // Regular user cannot edit locked page or flip protectionLevel
    await assertFails(
      updateDoc(doc(ctxAlice(), 'wiki_pages', 'Artigo_Trancado'), {
        content: 'Bypass',
        authorId: 'uid_alice',
        updatedAt: NOW,
      })
    );
    await assertFails(
      updateDoc(doc(ctxAlice(), 'wiki_pages', 'Artigo_Publico'), {
        protectionLevel: 'locked',
        isLocked: true,
        authorId: 'uid_alice',
        updatedAt: NOW,
      })
    );

    // Admin can edit locked page
    await assertSucceeds(
      updateDoc(doc(ctxAdmin(), 'wiki_pages', 'Artigo_Trancado'), {
        content: 'Atualização oficial',
        authorId: 'uid_admin',
        updatedAt: NOW,
      })
    );

    // Orphan revision without parent page write must fail
    await assertFails(
      setDoc(doc(ctxAlice(), 'wiki_pages', 'Pagina_Inexistente', 'revisions', 'rev_orphan'), {
        revId: 'rev_orphan',
        pageId: 'Pagina_Inexistente',
        pageTitle: 'Inexistente',
        content: 'Orphan',
        author: 'Alice',
        authorId: 'uid_alice',
        timestamp: NOW,
      })
    );

    // Atomic batch creating page + revision succeeds
    const aliceDb = ctxAlice();
    const batch = writeBatch(aliceDb);
    batch.set(doc(aliceDb, 'wiki_pages', 'Artigo_Batch'), {
      slug: 'Artigo_Batch',
      title: 'Artigo Batch',
      content: 'Conteúdo',
      author: 'Alice',
      authorId: 'uid_alice',
      createdAt: NOW,
      updatedAt: NOW,
    });
    batch.set(doc(aliceDb, 'wiki_pages', 'Artigo_Batch', 'revisions', 'rev_1'), {
      revId: 'rev_1',
      pageId: 'Artigo_Batch',
      pageTitle: 'Artigo Batch',
      content: 'Conteúdo',
      author: 'Alice',
      authorId: 'uid_alice',
      timestamp: NOW,
    });
    await assertSucceeds(batch.commit());
  });

  it('permite bloqueado pedir desbloqueio, mas proíbe exclusão de registros de governança e sigilo UCoC', async () => {
    // Blocked user CAN submit own unblock request
    await assertSucceeds(
      setDoc(doc(ctxBlocked(), 'unblock_requests', 'unb_1'), {
        userUid: 'uid_blocked',
        userName: 'BlockedUser',
        blockReason: 'Guerra de edições',
        appealReason: 'Solicito revisão independente do meu bloqueio.',
        status: 'pendente',
        votes: [],
        createdAt: NOW,
        updatedAt: NOW,
      })
    );
    // Blocked user CANNOT delete unblock request
    await assertFails(deleteDoc(doc(ctxBureaucrat(), 'unblock_requests', 'unb_1')));

    // Confidential UCoC report readable only by reporter and staff
    await assertSucceeds(
      setDoc(doc(ctxAlice(), 'ucoc_reports', 'rep_1'), {
        reportedUser: 'Bob',
        reporterUid: 'uid_alice',
        category: 'assedio',
        description: 'Relato confidencial de conduta inadequada.',
        status: 'pendente',
        createdAt: NOW,
      })
    );
    await assertSucceeds(getDoc(doc(ctxAlice(), 'ucoc_reports', 'rep_1')));
    await assertSucceeds(getDoc(doc(ctxAdmin(), 'ucoc_reports', 'rep_1')));
    await assertFails(getDoc(doc(ctxBob(), 'ucoc_reports', 'rep_1')));
    await assertFails(deleteDoc(doc(ctxBureaucrat(), 'ucoc_reports', 'rep_1')));
  });

  it('impede auto-julgamento em recursos e garante append-only em logs e import_logs', async () => {
    await testEnv.withSecurityRulesDisabled(async ctx => {
      await setDoc(doc(ctx.firestore(), 'governance_appeals', 'app_1'), {
        code: 'APP-2026-TEST01',
        targetKind: 'block',
        targetRefId: 'blk_1',
        targetTitle: 'Recurso de Bloqueio',
        appellantName: 'Alice',
        appellantUid: 'uid_alice',
        originalActorUid: 'uid_admin',
        originalActorName: 'AdminUser',
        grounds: 'Contestação formal com fundamentos claros e objetivos.',
        requestedOutcome: 'Revisão do bloqueio',
        status: 'aberto',
        createdAt: NOW,
        updatedAt: NOW,
      });
    });

    // Original actor (uid_admin) cannot issue final verdict
    await assertFails(
      updateDoc(doc(ctxAdmin(), 'governance_appeals', 'app_1'), {
        status: 'indeferido',
        outcomeRationale: 'Decisão mantida pelo próprio autor original.',
        updatedAt: NOW,
      })
    );
    // Independent bureaucrat can issue final verdict
    await assertSucceeds(
      updateDoc(doc(ctxBureaucrat(), 'governance_appeals', 'app_1'), {
        status: 'deferido',
        outcomeRationale: 'Revisão independente deferiu o pedido apresentado.',
        updatedAt: NOW,
      })
    );

    // import_logs blocks 'imported' status without human review
    await assertFails(
      setDoc(doc(ctxAdmin(), 'import_logs', 'imp_bad'), {
        title: 'Artigo Teste',
        slug: 'Artigo_Teste',
        sourceUrl: 'https://example.org/post',
        sourceDomain: 'example.org',
        sourceName: 'Example',
        sourceKind: 'web',
        originalAuthor: 'Autor',
        originalPublishedAt: NOW,
        importedAt: NOW,
        licenseCode: 'CC-BY-SA-4.0',
        licenseLabel: 'CC BY-SA 4.0',
        licenseStatus: 'compatible',
        humanReviewed: false,
        duplicateDetected: false,
        extractedImagesCount: 0,
        importedBy: 'AdminUser',
        importedByUid: 'uid_admin',
        status: 'imported',
      })
    );
  });
});
