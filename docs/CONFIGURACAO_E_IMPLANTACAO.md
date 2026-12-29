# Configuração, Variáveis de Ambiente, Gemini e Implantação

Este guia cobre a instalação local completa, a configuração do Firebase, o uso de variáveis de ambiente, a integração com o Google Gemini e o processo realista de implantação na Vercel.

---

## 1. Instalação Local

### Pré-requisitos

- **Node.js 22+** (mesma versão usada no GitHub Actions).
- **npm 10+**.
- **Java 21+** *(opcional, necessário apenas para rodar o Firebase Emulator Suite localmente com `npm run test:rules`)*.

### Passo a passo

```bash
git clone <URL_DO_REPOSITORIO>
cd <DIRETORIO_DO_PROJETO>
npm install
cp .env.example .env
```

Preencha as variáveis necessárias no `.env` (veja a seção 3) e execute:

```bash
npm run dev
```

O servidor Express iniciará em `http://localhost:3000` montando o frontend Vite como middleware.

### Scripts principais (`package.json`)

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia `server.ts` com `tsx` + Vite em modo desenvolvimento (porta `3000`). |
| `npm run build` | Compila o frontend React/PWA para `dist/`. |
| `npm run preview` | Pré-visualiza apenas os arquivos estáticos de `dist/` (sem rotas `/api/*`). |
| `npm run start` | Executa `node server.ts` (requer Node.js com suporte nativo a TypeScript ou execução via `tsx`). |
| `npm run lint` | Validação de tipos com `tsc --noEmit`. |
| `npm run clean` | Remove `dist` e `server.js`. |

---

## 2. Configuração do Firebase

### Como o projeto carrega o Firebase

- **Frontend (`src/services/firebase.ts`):** importa diretamente `firebase-applet-config.json` na raiz do projeto e inicializa o Firestore usando `firebaseConfig.firestoreDatabaseId`. Ele **não** lê variáveis `VITE_*` para o `firebaseConfig`.
- **Backend (`server/firestoreServerClient.ts`):** lê `FIREBASE_PROJECT_ID` e `FIRESTORE_DATABASE_ID` do ambiente; se vazios, usa `firebase-applet-config.json` como fallback.

### Para usar seu próprio projeto Firebase

1. No **Firebase Console**, crie um projeto (o plano **Spark** gratuito é suficiente para as funcionalidades principais).
2. Ative **Authentication** com provedor **Google** (recomendado para e-mail verificado).
3. Crie um banco **Cloud Firestore**.
4. Atualize `firebase-applet-config.json` com as credenciais web do seu projeto e o `firestoreDatabaseId` correspondente (ou `"(default)"`).
5. Revise o e-mail do burocrata fundador em `firestore.rules` e `server.ts` se for manter uma instância independente.
6. Publique as regras de segurança:
   ```bash
   npx firebase-tools deploy --only firestore:rules
   ```
7. *(Obrigatório para novas ativações/rotações de 2FA TOTP no servidor)* Gere uma chave de **Service Account** no Google Cloud / Firebase Console (com permissão de acesso ao Firestore) e configure-a em `FIREBASE_SERVICE_ACCOUNT_JSON` **somente no servidor**.

> **Nota sobre plano Spark vs Blaze:** o upload padrão de imagens converte arquivos para o formato `wazzima-paint-json/v1` abaixo de 1 MB dentro do Firestore. O campo `config.blazePlanEnabled` em `wiki_extensions` existe apenas como controle opcional para uploads raster diretos maiores.

### Emuladores locais (`firebase.json`)

O arquivo `firebase.json` configura os emuladores locais sem tocar na produção:
- **Auth:** `127.0.0.1:9099`
- **Firestore:** `127.0.0.1:8080`
- **UI:** desabilitada (`ui.enabled: false`)
- **singleProjectMode:** `true`

---

## 3. Variáveis de Ambiente

Baseado integralmente em [`.env.example`](../.env.example). Nunca coloque segredos privados em variáveis com prefixo `VITE_` nem faça commit do `.env`.

| Variável | Escopo | Obrigatória? | Descrição |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Servidor | Para IA / Grounding | Chave da API Google Gemini. Sem ela, `/api/ai/assistant` e `/api/search-grounding` retornam `503`. |
| `APP_URL` | Servidor | Recomendada | URL pública da aplicação (usada como referência de hospedagem). |
| `FIREBASE_PROJECT_ID` | Servidor | Opcional | Sobrescreve `projectId` de `firebase-applet-config.json`. |
| `FIRESTORE_DATABASE_ID` | Servidor | Opcional | Sobrescreve `firestoreDatabaseId` de `firebase-applet-config.json` (fallback `(default)`). |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Servidor | Para gravar 2FA | JSON completo da Service Account usado por `server/firestoreServerClient.ts` para gravar `user_two_factor` enquanto clientes ficam bloqueados. |
| `GOOGLE_APPLICATION_CREDENTIALS` | Servidor | Alternativa | Caminho para arquivo JSON da Service Account (aceito como alternativa a `FIREBASE_SERVICE_ACCOUNT_JSON`). |
| `TOTP_SESSION_SECRET` | Servidor | Recomendada em produção | Segredo mínimo de 24 caracteres usado na derivação HKDF das chaves HMAC de sessão 2FA, token de ativação e atestação. Se omitido, usa segredo efêmero em memória (reinícios invalidam sessões). |
| `TOTP_ENCRYPTION_KEY` | Servidor | Recomendada em produção | Chave mínima de 24 caracteres para derivar a subchave AES-256-GCM dos envelopes `secretEnvelope`. Se omitida, deriva de `TOTP_SESSION_SECRET`. |
| `AI_DAILY_LIMIT_PER_USER` | Servidor | Opcional | Limite diário de requisições por usuário ao assistente IA. Padrão: `40` (faixa aceita: `5` a `500`). |
| `PORT` | Servidor | Opcional | Porta HTTP do Express (padrão `3000`). |
| `NODE_ENV` | Servidor | Produção | Quando `production`, o Express serve os arquivos estáticos de `dist/`. |
| `DISABLE_HMR` | Dev | Opcional | Quando `true`, desativa HMR e file watching no Vite. |

---

## 4. Configuração da Integração Google Gemini

A integração utiliza exclusivamente o backend Express por meio do SDK `@google/genai` (`^2.4.0`), garantindo que `GEMINI_API_KEY` nunca chegue ao navegador.

### Modelos utilizados no código

| Módulo | Modelo | Uso |
| --- | --- | --- |
| `server/wikiAiAssistant.ts` | `gemini-helium` | Assistente editorial (`/api/ai/assistant`) com 12 tarefas: `draft_article`, `grammar`, `unsourced`, `references`, `contradictions`, `summarize`, `categories`, `internal_links`, `duplicates`, `neutrality`, `compare_sources`, `translate`. |
| `server.ts` | `gemini-4-hydrogen` | Pesquisa web com ferramenta `googleSearch` (`/api/search-grounding`, enriquecimento opcional em `/api/import/search-popular` e `/api/import/search-external-wikis`). |

### Salvaguardas implementadas

- **Autenticação obrigatória:** exige Firebase ID Token com e-mail verificado **e** cookie de sessão 2FA válido; usuários do grupo `bloqueado` são rejeitados com HTTP `403`.
- **Rate limit + cota diária:** limite por IP (`12 req/min` no assistente, `20 req/min` em grounding) e cota diária por UID (`AI_DAILY_LIMIT_PER_USER`, padrão `40`).
- **Limites de payload:** máximo de `18.000` caracteres para conteúdo, `8.000` para texto auxiliar, `400` para tópico e `200` para título.
- **Revisão humana:** o assistente nunca publica artigos automaticamente; toda sugestão deve ser revisada e aplicada manualmente pelo editor no `EditorAiAssistantPanel`.

### Como ativar localmente

1. Crie uma chave no Google AI Studio / Google Cloud.
2. Defina `GEMINI_API_KEY="sua_chave"` no `.env`.
3. Reinicie `npm run dev` e verifique `GET /api/ai/quota` autenticado (ou o painel do assistente dentro do editor).

---

## 5. Processo de Implantação na Vercel

> **Aviso arquitetural importante:** atualmente **não existe** `vercel.json` nem diretório `api/` de Serverless Functions neste repositório. O comando `npm run build` (`vite build`) gera **apenas o frontend estático/PWA (`dist/`)**.

### Opção A — Frontend estático na Vercel + Backend Express separado (recomendada sem refatoração)

1. **Publicar o frontend na Vercel:**
   - Importe o repositório na Vercel.
   - Configure **Framework Preset:** `Vite`.
   - **Build Command:** `npm run build`.
   - **Output Directory:** `dist`.
   - Garanta que `firebase-applet-config.json` aponte para o projeto Firebase correto e adicione o domínio da Vercel em **Firebase Console → Authentication → Settings → Authorized domains**.
2. **Publicar o backend (`server.ts`):**
   - Implante o servidor Express em um host Node.js (como Cloud Run, Railway, Render ou VPS) definindo `NODE_ENV=production`, `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `TOTP_SESSION_SECRET`, `TOTP_ENCRYPTION_KEY`, `AI_DAILY_LIMIT_PER_USER` e `APP_URL`.
3. **Rotear `/api/*`:**
   - Para manter cookies `SameSite` e verificação de origem (`isAllowedOrigin`) funcionando sem ajustes adicionais, utilize um proxy reverso/rewrite (ex.: em um `vercel.json` apontando `/api/:path*` para a URL do servidor Node.js) ou sirva frontend e backend no mesmo domínio via Express (`NODE_ENV=production`).

### Opção B — Tudo em um único servidor Node.js (ex.: Cloud Run / container)

O próprio `server.ts` já serve `dist/` quando `NODE_ENV=production`:

```bash
npm ci
npm run build
NODE_ENV=production npx tsx server.ts
```

*(Com Node.js que suporte type-stripping nativo para `.ts`, também é possível usar `npm run start`.)*

### Checklist pós-implantação

- [ ] `GET /api/health` responde `{ "ok": true, "version": "WZM1.9", ... }`.
- [ ] Login Google funciona no domínio publicado (adicionado aos domínios autorizados no Firebase Auth).
- [ ] `firestore.rules` publicadas no projeto correto (`npx firebase-tools deploy --only firestore:rules`).
- [ ] `TOTP_SESSION_SECRET`, `TOTP_ENCRYPTION_KEY` e `FIREBASE_SERVICE_ACCOUNT_JSON` configuradas como variáveis secretas de produção.
- [ ] `GEMINI_API_KEY` configurada somente no servidor (nunca em `VITE_*`).
