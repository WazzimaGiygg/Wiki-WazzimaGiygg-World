# Arquitetura, Modelo de Dados e Regras de Segurança

Este documento detalha a arquitetura técnica, os endpoints do servidor Express, o modelo de dados completo no Cloud Firestore (conforme `firebase-blueprint.json`) e o funcionamento das regras de segurança (`firestore.rules`).

---

## 1. Visão Geral da Arquitetura

```mermaid
flowchart LR
    U[Navegador / PWA<br/>React 19 + Vite + Tailwind] -->|Auth / Leitura e Escrita<br/>conforme regras| FB[(Firebase Auth +<br/>Cloud Firestore)]
    U -->|Bearer ID Token +<br/>Cookie 2FA HttpOnly| EX[Servidor Express<br/>server.ts]
    EX -->|Valida JWT Google X.509<br/>+ TOTP / AES-GCM / scrypt| FB
    EX -->|Service Account REST<br/>user_two_factor| FB
    EX -->|@google/genai<br/>gemini-helium / gemini-4-hydrogen| GM[Google Gemini API]
    EX -->|HTTP seguro + SSRF guard<br/>sem Wikipédia| EXT[Feeds e Sites Externos]
```

### Camadas principais

1. **Cliente SPA/PWA (`src/`):**
   - Roteamento baseado em hash (`/#/wiki/...`) com *lazy loading* de componentes e `ChunkErrorBoundary`.
   - Estado global em `src/context/WikiContext.tsx`.
   - Comunicação direta com Firebase Auth e Cloud Firestore em `src/services/` (respeitando `firestore.rules`).
   - Cache local de leituras públicas (`src/utils/wikiCache.ts`), rascunhos locais (`src/utils/editorDrafts.ts`), histórico de navegação (`src/utils/browsingHistory.ts`), preferências de interface (`src/utils/uiPreferences.ts`) e monitor de cotas/erros (`src/utils/firestoreQuotaMonitor.ts`).
   - PWA via `vite-plugin-pwa` (`vite.config.ts`), com `navigateFallbackDenylist: [/^\/api\//]` para nunca interceptar chamadas de API.

2. **Servidor Confiável (`server.ts` + `server/`):**
   - Executa na porta `PORT` (padrão `3000`).
   - Em desenvolvimento, monta `vite.middlewares` diretamente no Express (`npm run dev`). Em produção (`NODE_ENV=production`), serve `dist/` estaticamente e mantém fallback SPA para rotas não-API.
   - Aplica cabeçalhos de segurança: `Content-Security-Policy` (`frame-ancestors`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` e `X-Privacy-Compliance`.
   - Aplica rate limiting em memória com janela deslizante limitada (`MAX_RATE_BUCKETS = 5000`).

3. **Persistência e Autorização (`firebase-blueprint.json` + `firestore.rules`):**
   - O projeto foi desenhado para operar no **plano Spark** do Firebase.
   - Coleções críticas de segurança (`user_two_factor`, logs de auditoria e governança) possuem restrições severas contra gravação arbitrária ou exclusão pelo cliente.

---

## 2. Rotas da API Express (`server.ts`)

| Método e Rota | Autenticação | Função |
| --- | --- | --- |
| `GET /api/health` | Pública | Verificação de saúde, versão (`WZM1.9`) e metadados de conformidade. |
| `POST /api/auth/totp/setup` | Firebase ID Token (+ cookie 2FA se `purpose=rotate`) | Gera segredo TOTP, URI `otpauth://`, QR Code, 8 códigos de recuperação (`scrypt`) e token temporário de ativação. |
| `POST /api/auth/totp/enroll` | Firebase ID Token + `pendingEnrollmentToken` | Valida o código de 6 dígitos (e o atual em rotações) e persiste `user_two_factor` via Service Account (`FIREBASE_SERVICE_ACCOUNT_JSON`). Retorna `503` se a Service Account não estiver configurada. |
| `POST /api/auth/totp/verify` | Firebase ID Token | Verifica código TOTP (com proteção anti-replay) ou código de recuperação no servidor; emite cookie `wzm_2fa_session` assinado via HMAC. |
| `POST /api/auth/totp/regenerate-recovery` | Firebase ID Token + cookie 2FA + código TOTP atual | Gera novo lote de 8 códigos de recuperação com hash `scrypt` (exige Service Account). |
| `GET /api/auth/totp/session` | Firebase ID Token | Retorna status da sessão 2FA, se o usuário está bloqueado e se a persistência server-side está disponível. |
| `POST /api/auth/totp/logout` | Origem válida + cabeçalho customizado CSRF | Revoga o cookie de sessão 2FA. |
| `GET /api/security/events` | Firebase + 2FA + `administrador` ou `burocrata` | Lista eventos recentes do ring buffer de segurança em memória (sem segredos). |
| `POST /api/search-grounding` | Firebase + 2FA (não bloqueado) | Pesquisa web via `gemini-4-hydrogen` + Google Search grounding (`mode: research | seo-check`). |
| `GET /api/ai/quota` | Firebase + 2FA (não bloqueado) | Retorna uso diário, limite e disponibilidade da API Gemini para o usuário. |
| `POST /api/ai/assistant` | Firebase + 2FA (não bloqueado) | Executa um dos 12 modos do assistente editorial (`gemini-helium`). |
| `GET /api/import/popular` | Firebase + 2FA (não bloqueado) | Busca artigos populares em feeds não-Wikipédia (`all`, `scielo`, `news_br`, `tech`, `science`, `world`). |
| `POST /api/import/search-popular` | Firebase + 2FA (não bloqueado) | Pesquisa artigos externos (com grounding opcional via `gemini-4-hydrogen`). |
| `POST /api/import/extract-url` | Firebase + 2FA (não bloqueado) | Extrai metadados/texto/imagens de URL externa com bloqueio SSRF e bloqueio de domínios Wikipédia/Wikimedia. |
| `POST /api/import/search-external-wikis` | Firebase + 2FA (não bloqueado) | Busca em wikis independentes (ex.: Fandom, Wiki.gg, Miraheze, ArchWiki), bloqueando Wikimedia. |
| `POST /api/import/extract-wiki` | Firebase + 2FA (não bloqueado) | Extrai e adapta página de wiki externo (bloqueando Wikimedia). |

> **Observação sobre `server/articleImporter.ts`:** todas as requisições de extração aplicam validação contra SSRF (endereços privados/locais e redirecionamentos inválidos) e recusam domínios Wikipédia/Wikimedia.

---

## 3. Modelo de Dados do Cloud Firestore

Fonte oficial: [`firebase-blueprint.json`](../firebase-blueprint.json).

### 3.1 Conteúdo Enciclopédico e Configuração

| Coleção / Subcoleção | Entidade | Finalidade |
| --- | --- | --- |
| `wiki_pages/{pageId}` | `WikiPage` | Artigos e páginas da wiki (`slug`, `title`, `namespace`, `content` ≤ 500 KB, `categories`, metadados de proteção). |
| `wiki_pages/{pageId}/revisions/{revId}` | `Revision` | Revisões históricas imutáveis (`revId`, `content`, `summary`, `byteSize`, `minorEdit`). |
| `wiki_pages/{pageId}/talks/{talkId}` | `TalkComment` | Tópicos e comentários de discussão por página. |
| `recent_changes/{changeId}` | `RecentChange` | Fluxo cronológico de edições (`Especial:Mudanças_recentes`). |
| `wiki_settings/{settingId}` | `WikiSettings` | Configurações globais (equivalente ao `LocalSettings.php`), aviso global, modo manutenção e LGPD. |
| `wiki_extensions/{extensionId}` | `WikiExtension` | Registro de extensões sincronizado entre código e Firestore (inclui `config.blazePlanEnabled`). |
| `wiki_files/{fileId}` | `WikiFile` | Arquivos e imagens em JSON (`wazzima-paint-json/v1`) ou raster (sujeito a `blazePlanEnabled`), com `categories` e metadados. |
| `user_watchlists/{userId}` | `UserWatchlist` | Lista privada de páginas vigiadas e preferências de notificação do usuário. |

### 3.2 Segurança, Identidade e Auditoria

| Coleção | Entidade | Finalidade |
| --- | --- | --- |
| `user_two_factor/{userId}` | `UserTwoFactor` | Configuração TOTP gerenciada pelo servidor (`secretEnvelope` AES-256-GCM, `recoveryCodeHashes` scrypt, `lastUsedTotpCounter`, `serverAttestation`). |
| `user_roles/{userId}` | `UserRole` | Grupos RBAC isolados por usuário (evita exposição de PII e escalada de privilégio). |
| `bureaucrat_logs/{logId}` | `BureaucratLog` | Log imutável (*append-only*) de alterações de grupos e permissões. |
| `admin_audit_logs/{logId}` | `AdminAuditLog` | Log imutável de ações administrativas no banco (exclusão, backups, importações, bots, resets 2FA etc.). |
| `page_protection_logs/{logId}` | `PageProtectionLog` | Histórico auditável de proteções e desproteções de páginas. |

### 3.3 Governança Comunitária e Conformidade Legal

| Coleção | Entidade | Finalidade |
| --- | --- | --- |
| `arbcom_cases/{caseId}` | `ArbComCase` | Casos do Conselho de Arbitragem (admissibilidade, instrução, deliberação, decisão, remédios). |
| `unblock_requests/{requestId}` | `UnblockRequest` | Pedidos de desbloqueio e votação comunitária/administrativa. |
| `ucoc_reports/{reportId}` | `UCoCReport` | Denúncias confidenciais do Código Universal de Conduta (UCoC). |
| `checkuser_cases/{caseId}` | `CheckUserCase` | Investigações de contas fantoches (sockpuppetry). |
| `governance_decisions/{decisionId}` | `GovernanceDecision` | Registro público sanitizado e imutável de decisões administrativas. |
| `sanction_records/{sanctionId}` | `SanctionRecord` | Registro formal de sanções revisadas por humanos (sem exclusão). |
| `governance_appeals/{appealId}` | `GovernanceAppeal` | Recursos formais com revisão independente e triagem de COI. |
| `protection_requests/{requestId}` | `ProtectionRequest` | Pedidos comunitários de proteção/desproteção de páginas. |
| `conflict_of_interest_declarations/{declId}` | `ConflictOfInterestDeclaration` | Declarações imutáveis de conflito de interesse e recusa. |
| `admin_participation_logs/{logId}` | `AdminParticipationLog` | Registro transparente de participação de administradores e burocratas. |
| `privacy_requests/{requestId}` | `PrivacyRequest` | Solicitações LGPD (Art. 18) e notificações Marco Civil (Art. 19/21), com PII isolado. |
| `import_logs/{logId}` | `ImportLog` | Histórico imutável de importações externas com URL, licença, autoria e revisão humana. |

### 3.4 Coleções e Subcoleções Exclusivas da Administração (`WZW.18.C.123742.7EA`)

| Coleção / Subcoleção | Entidade | Finalidade |
| --- | --- | --- |
| `admin_discussions/{topicId}` | `AdminDiscussionTopic` | Fórum interno restrito a administradores e burocratas. |
| `admin_discussions/{topicId}/notes/{noteId}` | `AdminInternalNote` | Anotações privadas (*append-only*) da equipe em discussões. |
| `admin_notifications/{notifId}` | `AdminNotification` | Caixa de entrada administrativa (inclui alertas de spam ignorados). |
| `admin_notifications/{notifId}/notes/{noteId}` | `AdminInternalNote` | Notas internas de triagem (*append-only*). |
| `admin_moderation_queue/{itemId}` | `AdminModerationQueueItem` | Fila exclusiva de moderação administrativa. |
| `admin_dossiers/{dossierId}` | `AdminDossier` | Dossiês confidenciais de investigação/segurança. |
| `admin_dossiers/{dossierId}/entries/{entryId}` | `AdminDossierEntry` | Entradas cronológicas (*append-only*) de um dossiê. |
| `admin_dossiers/{dossierId}/attachments/{attachId}` | `AdminDossierAttachment` | Referências anexadas a um dossiê. |
| `admin_policies_internal/{policyId}` | `AdminInternalPolicy` | Políticas internas da administração e burocracia. |
| `admin_policies_internal/{policyId}/revisions/{revId}` | `AdminInternalPolicyRevision` | Histórico imutável de versões das políticas internas. |
| `admin_system_snapshots/{snapshotId}` | `AdminSystemSnapshot` | Snapshots estruturais do banco restritos a burocratas. |

---

## 4. Regras de Segurança do Firestore (`firestore.rules`)

Principais mecanismos implementados em `firestore.rules` (versão de regras `2`, ~1.411 linhas):

- **Bloqueio de anônimos:** `isSignedIn()` rejeita `sign_in_provider == 'anonymous'`; gravações exigem `isVerifiedUser()` (`email_verified == true`).
- **Bloqueio de usuários suspensos:** `isNotBlocked()` consulta `user_roles/$(uid)` e nega acesso privilegiado/escrita a quem pertence ao grupo `bloqueado`.
- **Hierarquia RBAC:** funções `isFounderBureaucrat()`, `isBureaucrat()`, `isAdminOrBureaucrat()` e `isTrustedEditor()` validam pertencimento em `user_roles/$(uid)` e impedem auto-promoção.
- **2FA obrigatório:** `hasActiveTwoFactor()` verifica existência de registro ativo em `user_two_factor/$(uid)` com `secretEnvelope` (ou `secret` legado ≥ 16 chars).
- **Lista fechada de grupos:** `isAllowedUserGroupList()` permite apenas os 8 grupos oficiais (`burocrata`, `administrador`, `eliminador`, `reversor`, `autorrevisor`, `bot`, `confirmado`, `bloqueado`).
- **Validação estrita de esquema:** funções como `isValidPage()` e `isValidRevision()` usam `hasAll()` e `hasOnly()` com limites de tamanho para evitar campos extras ou payloads abusivos.
- **Logs imutáveis:** coleções de auditoria, decisões, sanções, COI, participação e importação são *append-only* — administradores não podem apagá-las arbitrariamente.
- **Modo de manutenção:** `isMaintenanceMode()` verifica `wiki_settings/global.maintenanceMode == true`.

### Divergências conhecidas identificadas nos testes

Estas inconsistências reais existem atualmente entre cliente e regras e estão listadas como itens planejados no `README.md`:

1. **Proteção de páginas (`src/services/wikiService.ts` vs `firestore.rules`):** o cliente trata `protectionExpiry` expirado como desprotegido e libera `semi_protected` para contas com `editCount >= 3`, enquanto `firestore.rules` verifica apenas `groups.hasAny(['confirmado', ...])` e não avalia expiração.
2. **Namespace `Wiki:` (`src/services/wikiService.ts`, `savePage`):** usa `nsCheck.includes('Wiki:')` em vez de verificar apenas prefixo.
3. **Pedido de desbloqueio sem `blockedByUid` (`firestore.rules`):** se `blockedByUid` estiver vazio (`''`), a comparação `request.auth.uid != ''` pode permitir que o autor do bloqueio resolva o próprio recurso.
4. **Guarda de sessão no cliente em `updateArbComCase` (`src/services/wikiService.ts`):** não verifica `auth.currentUser` / `emailVerified` antes de chamar `setDoc` (depende apenas das regras do Firestore).

---

## 5. Subpastas de Componentes React (`src/components/`)

| Subpasta | Responsabilidade |
| --- | --- |
| `admin/` (16 arquivos) | Painéis de administração Firebase, dossiês (`AdminVaultPanel`), discussões e notificações internas, CheckUser, ArbCom, UCoC, desbloqueios, LGPD, patrulha de bots, explorador de sistema/extensões, SEO e monitor de consumo do Firestore. |
| `editor/` (8 arquivos) | Índice do artigo, busca/substituição, gaveta de referências, avisos editoriais, redirecionamentos, modelos iniciais, visualizador de diff e painel do assistente Gemini. |
| `governance/` (6 arquivos) | Abas de decisões, sanções, recursos, pedidos de proteção, declarações de COI e participação administrativa. |
| `import/` (2 arquivos) | Painel de revisão de metadados/licença e histórico verificável de importações. |
