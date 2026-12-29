# Sistema de Autenticação, 2FA e Testes Automatizados

Este documento explica o fluxo real de autenticação, verificação em duas etapas (TOTP / Google Authenticator), controle de permissões (RBAC) e toda a infraestrutura de testes automatizados e CI do projeto.

---

## 1. Sistema de Autenticação e 2FA

### 1.1 Primeiro fator — Firebase Authentication

- O login de usuários é gerenciado pelo **Firebase Auth** (ex.: conta Google com `email_verified == true`).
- Usuários anônimos ou não verificados têm gravações bloqueadas pelas regras do Firestore (`isSignedIn()` e `isVerifiedUser()`) e pelas APIs do Express (`verifyFirebaseIdToken`).
- No servidor (`server/totpAuth.ts`), os tokens JWT do Firebase são validados contra os certificados públicos **X.509 do Google** (`securetoken@system.gserviceaccount.com`), com verificação estrita de algoritmo, emissor, audiência e `email_verified`.

### 1.2 Segundo fator — TOTP (Google Authenticator) validado no servidor

Implementado em `server/totpAuth.ts` e exposto em `/api/auth/totp/*`:

- **Padrão:** TOTP RFC 6238 com janela estrita de `±1` passo de 30 segundos (`DEFAULT_TOTP_WINDOW_STEPS = 1`).
- **Armazenamento seguro do segredo:** criptografado em envelope **AES-256-GCM** (`v1.<iv>.<tag>.<ciphertext>`) vinculado ao `uid` do usuário (`secretEnvelope`).
- **Códigos de recuperação:** 8 códigos gerados no setup e salvos exclusivamente como hashes **scrypt** com salt (`N=16384`, `r=8`, `p=1`, `keylen=32`). Cada código é consumido após o uso.
- **Derivação de chaves:** subchaves independentes derivadas via **HKDF-SHA256** (`totp-session-hmac`, `totp-enrollment-hmac`, `totp-secret-envelope`, `totp-attestation-hmac`).
- **Proteção contra replay e força bruta:**
  - `lastUsedTotpCounter` impede reuso do mesmo código de 6 dígitos na mesma janela.
  - Rate limit por IP e por UID (com cabeçalho `Retry-After` e resposta HTTP `429`).
- **Fluxo de ativação/rotação:**
  1. `/api/auth/totp/setup` gera segredo, QR Code, códigos de recuperação e `pendingEnrollmentToken` de uso único (TTL 10 min).
  2. `/api/auth/totp/enroll` valida o código (e o código atual em rotações) e grava em `user_two_factor/{uid}` **exclusivamente pelo servidor** via Service Account.
  3. `/api/auth/totp/verify` valida o código sem aceitar segredos ou hashes vindos do corpo da requisição.
- **Sessão 2FA:** emitida no cookie **`wzm_2fa_session`** (TTL 12 h), assinado por HMAC e vinculado ao `uid` e ao `auth_time` do Firebase.
- **Acesso protegido:** endpoints sensíveis (Gemini, grounding, importador por URL e eventos de segurança) chamam `requireVerifiedTwoFactorUser`, que exige ID token válido + cookie 2FA válido + verificação de que o usuário não está no grupo `bloqueado`.

> **Limitação conhecida em desenvolvimento:** quando `TOTP_SESSION_SECRET` não é definida, uma chave efêmera aleatória é gerada em memória (`EPHEMERAL_MASTER_SECRET`). Ao reiniciar o servidor, sessões 2FA anteriores são invalidadas. Quando `FIREBASE_SERVICE_ACCOUNT_JSON` não é definida, `/api/auth/totp/enroll` e `/api/auth/totp/regenerate-recovery` retornam HTTP `503`.

### 1.3 Permissões e Grupos RBAC

Grupos oficiais permitidos em `user_roles/{uid}` (ver `isAllowedUserGroupList` em `firestore.rules`):

- `burocrata` — gestão de grupos, políticas internas, snapshots estruturais e auditoria completa (o burocrata fundador possui regra dedicada em `firestore.rules` e `server.ts`).
- `administrador` — moderação, proteção de páginas, decisões administrativas, discussões e dossiês internos.
- `eliminador`, `reversor`, `autorrevisor`, `confirmado` — níveis de confiança editorial (incluindo edição de páginas `semi_protected`).
- `bot` — contas de automação editorial.
- `bloqueado` — impede escrita no Firestore e acesso às APIs protegidas no servidor.

---

## 2. Infraestrutura de Testes Automatizados

Os testes utilizam **zero credenciais reais** e **nunca acessam o banco de dados de produção**.

### 2.1 Ferramentas

- **Vitest (`vitest.config.ts`)** + **jsdom** + **React Testing Library** + **`@testing-library/jest-dom`** — testes unitários, de serviços (com mocks), servidor (`totpAuth`, `wikiAiAssistant`, `articleImporter`) e responsividade/acessibilidade de componentes.
- **Suítes legadas via `tsx` (`tests/*.test.ts`)** — verificações diretas executadas via Node/tsx.
- **`@firebase/rules-unit-testing` (`vitest.rules.config.ts`)** — validação real de `firestore.rules` contra o Firebase Emulator Suite usando o projeto sintético `demo-wiki-wazzimagiygg`.

### 2.2 Cobertura das 15 Áreas Testadas

| # | Área | Arquivos de Teste |
| --- | --- | --- |
| 1 | Login e logout | `tests/vitest/auth-and-2fa.test.tsx` |
| 2 | Autenticação de dois fatores (TOTP) | `tests/vitest/auth-and-2fa.test.tsx`, `tests/security.test.ts` |
| 3 | Permissões de usuários (RBAC) | `tests/vitest/auth-and-2fa.test.tsx`, `tests/security.test.ts` |
| 4 | Criação de artigos | `tests/vitest/articles-and-history.test.ts` |
| 5 | Edição de artigos | `tests/vitest/articles-and-history.test.ts`, `tests/editor.test.ts` |
| 6 | Histórico de revisões | `tests/vitest/articles-and-history.test.ts`, `tests/editor.test.ts` |
| 7 | Recuperação de versões | `tests/vitest/articles-and-history.test.ts`, `tests/editor.test.ts` |
| 8 | Proteção de páginas | `tests/vitest/articles-and-history.test.ts` |
| 9 | Bloqueios | `tests/vitest/articles-and-history.test.ts`, `tests/governance.test.ts` |
| 10 | Pedidos de desbloqueio | `tests/vitest/governance-workflows.test.ts`, `tests/governance.test.ts` |
| 11 | Conselho de arbitragem | `tests/vitest/governance-workflows.test.ts`, `tests/governance.test.ts` |
| 12 | Importação de artigos | `tests/vitest/import-and-gemini.test.ts`, `tests/import-compliance.test.ts` |
| 13 | Integração com Gemini | `tests/vitest/import-and-gemini.test.ts`, `tests/ai-assistant.test.ts` |
| 14 | Responsividade e acessibilidade | `tests/vitest/responsiveness-and-ui.test.tsx`, `tests/ux-accessibility.test.ts` |
| 15 | Regras de segurança do Firestore | `tests/rules/firestore.rules.test.ts` |

*Suíte complementar:* `tests/performance.test.ts` cobre cache, paginação e monitoramento de desempenho/cotas.

### 2.3 Como Executar

```bash
# Typecheck
npm run lint

# Testes unitários e de UI (Vitest: 34 testes)
npm run test:unit

# Modo watch durante desenvolvimento
npm run test:watch

# Suítes legadas via tsx (65 testes)
npm run test:legacy

# Todos os testes sem emulador (99 testes)
npm run test:all

# Testes reais das regras no Firebase Emulator Suite (requer Java 21+)
npm run test:rules
```

### 2.4 Integração Contínua (GitHub Actions)

O workflow [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) é disparado em `push` e `pull_request` para `main`/`master` com dois jobs:

1. **`lint-test-build`:** instala dependências (`npm ci`), roda `npm run lint`, `npm run test:all` e `npm run build` em Node 22.
2. **`firestore-rules-emulator`:** instala Node 22 + **Java 21 (Temurin)** e executa:
   ```bash
   npx --yes firebase-tools emulators:exec --project demo-wiki-wazzimagiygg --only firestore "npm run test:rules:ci"
   ```

### 2.5 Último Resultado Consolidado

- **`npm run lint` (`tsc --noEmit`):** aprovado sem erros.
- **`npm run build`:** aprovado.
- **`npm run test:all`:** **99/99 testes aprovados** (34 Vitest em 5 arquivos + 65 `tsx` em 7 suítes).
- **`npm run test:rules`:** configurado para execução automática no CI; requer Java 21+ quando rodado localmente.
