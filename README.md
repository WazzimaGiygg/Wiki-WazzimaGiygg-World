# Wiki WazzimaGiygg World (`WikiWazzimaGiygg`)

Reimplementação moderna da arquitetura enciclopédica estilo MediaWiki em **TypeScript**, **React 19**, **Express** e **Firebase Firestore** (compatível com o plano **Spark**), com suporte a wikitexto, histórico de revisões imutável, governança comunitária auditável, importação verificável de conhecimento, assistência editorial via **Google Gemini** e autenticação de dois fatores (**TOTP / Google Authenticator**) validada no servidor.

- **Versão declarada no código:** `WZM1.9` (`Update WZM1.9` — ver [`src/core/version.ts`](src/core/version.ts))
- **Domínio oficial:** `wikiwazzimagiygg.wazzimagiygg.com`
- **Licença:** `GPL-2.0-or-later` (ver [`LICENSE`](LICENSE))
- **Conformidade legal prevista:** LGPD (Lei nº 13.709/2018) e Marco Civil da Internet (Lei nº 12.965/2014)

---

## Sumário

1. [Apresentação do Projeto](#1-apresentação-do-projeto)
2. [Objetivos](#2-objetivos)
3. [Funcionalidades (Status Real)](#3-funcionalidades-status-real)
4. [Tecnologias Utilizadas](#4-tecnologias-utilizadas)
5. [Arquitetura e Estrutura de Diretórios](#5-arquitetura-e-estrutura-de-diretórios)
6. [Instalação Local Rápida](#6-instalação-local-rápida)
7. [Testes Automatizados e CI](#7-testes-automatizados-e-ci)
8. [Documentação Complementar](#8-documentação-complementar)
9. [Política de Segurança e Licença](#9-política-de-segurança-e-licença)
10. [Contribuição](#10-contribuição)

---

## 1. Apresentação do Projeto

O **Wiki WazzimaGiygg World** substitui a pilha clássica PHP/MySQL do MediaWiki por uma aplicação web **SPA/PWA** construída em React + Vite, apoiada por um servidor **Express** para operações sensíveis (validação TOTP 2FA, integração segura com a API Gemini e extração controlada de artigos externos) e pelo **Firebase Auth + Firestore** para identidade, regras de acesso e persistência em nuvem.

A plataforma prioriza:
- Operação dentro das cotas do **Firebase Spark** (sem exigir Blaze para o funcionamento principal).
- Rastreabilidade editorial e administrativa por meio de logs imutáveis (*append-only*).
- Revisão humana obrigatória em importações, sanções e sugestões de inteligência artificial.

---

## 2. Objetivos

- Oferecer uma enciclopédia colaborativa rápida, acessível e responsiva (computador, tablet e smartphone).
- Preservar o modelo de edição wikitexto, namespaces, predefinições, categorias, discussões e histórico de revisões comparável.
- Garantir governança transparente e auditável (Conselho de Arbitragem, UCoC, sanções, recursos, pedidos de proteção, conflitos de interesse e participação administrativa).
- Proteger contas, permissões RBAC e dados sensíveis com validação no servidor e regras estritas no Firestore.
- Assistir editores com recursos de IA sem publicação automática nem fabricação de fontes.
- Viabilizar importação verificável de fontes independentes (bloqueando domínios Wikipédia/Wikimedia), com atribuição de licença e autoria.

---

## 3. Funcionalidades (Status Real)

A tabela abaixo diferencia rigorosamente o que está **concluído no código**, o que é **experimental / condicionado a configuração de ambiente** e o que está **planejado**.

### 3.1 Concluídas (implementadas no repositório)

| Área | Recursos Implementados |
| --- | --- |
| **Motor Wiki e Parser** | Sintaxe wikitexto, namespaces, redirecionamentos, transclusão de predefinições/infoboxes, categorias, páginas especiais (`Especial:*`), pré-visualização ao vivo, incorporação `{{YouTube}}` click-to-load (`youtube-nocookie.com`). |
| **Editor Enciclopédico** | Editor visual e de código-fonte, índice automático (`EditorOutlineBar`), busca/substituição (`EditorFindReplaceBar`), referências/citações em múltiplos formatos (ABNT, APA, Vancouver, MLA, Chicago, IEEE, Harvard, BibTeX, RIS, Wiki), notas de rodapé, avisos editoriais, modelos iniciais, redirecionamentos e salvamento automático de rascunhos. |
| **Histórico e Comparação** | Histórico de revisões paginado (`fetchPageRevisionsPage`), comparação visual (*diff*) via biblioteca `diff` e restauração de versões anteriores. |
| **Mídia e Arquivos** | Editor de imagens nativo (`Especial:Editor_de_Imagens`, formato `wazzima-paint-json/v1`), conversão de imagens para JSON abaixo de 1 MB em `wiki_files`, redimensionamento, categorias de mídia e navegador de arquivos estilo sistema operacional (`Especial:Navegador_de_Arquivos`). |
| **Governança Comunitária** | Conselho de Arbitragem (ArbCom), pedidos de desbloqueio com votação transacional, denúncias UCoC, pedidos de proteção de páginas, registro público sanitizado de decisões, registro de sanções, sistema de recursos, declarações de conflito de interesse (COI), log de participação administrativa e investigações CheckUser. |
| **Segurança e RBAC** | Firebase Auth com e-mail verificado, grupos (`burocrata`, `administrador`, `eliminador`, `reversor`, `autorrevisor`, `bot`, `confirmado`, `bloqueado`), proteção de páginas, trilha de auditoria imutável (`bureaucrat_logs`, `admin_audit_logs`), coleções administrativas restritas, cabeçalhos CSP/segurança no Express e controle LGPD/Marco Civil (`Especial:Privacidade`, banner de consentimento). |
| **Desempenho e Cache** | Paginação de artigos/histórico, cache local de dados públicos (`wikiCache.ts`), debounce em pesquisas (`useDebounce.ts`), monitoramento de cotas/erros do Firestore (`firestoreQuotaMonitor.ts`), compressão de imagens e `ChunkErrorBoundary` com lazy loading. |
| **UX, Acessibilidade e PWA** | Layout responsivo (desktop, tablet, smartphone), modo claro/escuro, menu lateral adaptável, busca global com relevância (`searchRelevance.ts`), página inicial personalizável (`HomePortalPanel`), histórico de navegação (`BrowsingHistoryModal`), atalhos de teclado (`KeyboardShortcutsModal`), notificações acessíveis, `OfflineIndicator` e suporte PWA via `vite-plugin-pwa`. |
| **Bots de Verificação** | Patrulha editorial (anti-spam de links, promocional, repetição, contato, duplicados, vandalismo e verificador Wikimedia) com alertas pré-publicação e notificações. |
| **Importação Estruturada** | Importação de dados gerais (CSV/JSON/XML/MD), pré-visualização, detecção de duplicados, metadados de licença/autoria/revisão humana e histórico imutável em `import_logs`. |
| **Testes Automatizados** | 99 testes unitários/integração passando (Vitest + RTL + `tsx`), testes de regras com `@firebase/rules-unit-testing` e pipeline GitHub Actions em [`.github/workflows/ci.yml`](.github/workflows/ci.yml). |

### 3.2 Experimentais ou Condicionadas a Ambiente

| Recurso | Dependência / Restrição Real |
| --- | --- |
| **2FA TOTP no Servidor (novas ativações e rotações)** | Implementado em `server.ts` e `server/totpAuth.ts`, mas a persistência segura em `user_two_factor` exige **`FIREBASE_SERVICE_ACCOUNT_JSON`** (ou `GOOGLE_APPLICATION_CREDENTIALS`) no servidor. Sem ela, `/api/auth/totp/enroll` e `/api/auth/totp/regenerate-recovery` retornam HTTP `503`. |
| **Chaves persistentes de sessão/criptografia 2FA** | Sem `TOTP_SESSION_SECRET` e `TOTP_ENCRYPTION_KEY`, o servidor gera chave efêmera aleatória em memória a cada reinicialização (adequado apenas para desenvolvimento local). |
| **Assistente Editorial IA (12 modos)** | Requer **`GEMINI_API_KEY`** configurada no servidor + sessão Firebase verificada + sessão 2FA válida. Usa o modelo `gemini-helium` com cota diária por usuário (`AI_DAILY_LIMIT_PER_USER`, padrão `40`). |
| **Pesquisa Web com Grounding e Importador por URL** | Endpoints `/api/search-grounding`, `/api/import/popular`, `/api/import/search-popular`, `/api/import/extract-url`, `/api/import/search-external-wikis` e `/api/import/extract-wiki` dependem do servidor Express em execução; o enriquecimento web usa `gemini-4-hydrogen` com `googleSearch` (requer `GEMINI_API_KEY`). |
| **Upload direto de imagens raster no Firestore** | A entidade `WikiFile` contempla configuração `blazePlanEnabled` em extensões para evitar estouro de armazenamento no plano Spark; o fluxo padrão Spark usa JSON compactado (`< 1 MB`). |
| **Execução dos testes de regras do Firestore** | Os testes em `tests/rules/firestore.rules.test.ts` exigem **Java 21+** para o Firebase Emulator Suite. Já estão configurados no CI (GitHub Actions), mas não rodam em ambientes sem Java. |
| **Deploy Full-Stack na Vercel** | Não há `vercel.json` nem funções `api/*.ts` dedicadas no repositório; o build padrão do Vite publica apenas o SPA/PWA estático. As rotas `/api/*` do `server.ts` precisam de hospedagem Node.js ou adaptação serverless (detalhes em [`docs/CONFIGURACAO_E_IMPLANTACAO.md`](docs/CONFIGURACAO_E_IMPLANTACAO.md)). |

### 3.3 Planejadas (não implementadas)

- **Correção das 4 pendências identificadas pela suíte de testes:**
  1. Ajustar classificação do namespace `Wiki:` em `savePage` (`src/services/wikiService.ts`, atualmente usa `.includes('Wiki:')` em vez de verificar prefixo).
  2. Alinhar `firestore.rules` com o cliente para expiração de proteção (`protectionExpiry`) e regra de `editCount >= 3` em páginas `semi_protected`.
  3. Adicionar verificação explícita de `auth.currentUser` e `emailVerified` em `updateArbComCase` (`src/services/wikiService.ts`).
  4. Endurecer a checagem de `blockedByUid` vazio em `unblock_requests` (`firestore.rules`).
- **Adaptador serverless para Vercel (`api/*` + `vercel.json`)** para executar as rotas Express em hospedagem serverless sem servidor dedicado.
- **Armazenamento persistente de rate limiting e cotas diárias de IA** (atualmente em `Map` em memória no processo Node.js, reiniciados a cada restart ou escala horizontal).
- **Migração da configuração Vite** de `__dirname` para `import.meta.dirname` para compatibilidade futura com o `configLoader: 'native'` do Vite.

---

## 4. Tecnologias Utilizadas

| Camada | Tecnologias |
| --- | --- |
| **Frontend** | React `19.0.1`, TypeScript `7.0.2`, Vite `8.3.0`, Tailwind CSS `4.3.3` (`@tailwindcss/vite`), `lucide-react`, `motion` |
| **PWA** | `vite-plugin-pwa` `2.0.0` (Workbox com cache de fontes e fallback SPA exceto `/api/`) |
| **Backend** | Node.js (22+ no CI), Express `4.21.2`, `tsx` `4.21.0`, `dotenv` `17.2.3`, `qrcode` `1.5.4` |
| **Banco e Auth** | Firebase SDK `13.3.0` (Firebase Auth + Cloud Firestore) |
| **IA** | `@google/genai` `2.4.0` (`gemini-helium` no assistente editorial; `gemini-4-hydrogen` com Google Search grounding) |
| **Diff / Utilidades** | `diff` `9.0.0` |
| **Testes e CI** | Vitest `5.1.2`, jsdom `31.3.0`, `@testing-library/react` `16.3.3`, `@testing-library/jest-dom` `8.0.0`, `@testing-library/user-event` `14.6.15`, `@firebase/rules-unit-testing` `6.0.0`, GitHub Actions |

---

## 5. Arquitetura e Estrutura de Diretórios

```text
/
├── .github/workflows/ci.yml        # Pipeline CI (lint, testes, build e emulator)
├── docs/                           # Documentação técnica complementar
│   ├── ARQUITETURA_E_DADOS.md      # Arquitetura, modelo Firestore e regras
│   ├── CONFIGURACAO_E_IMPLANTACAO.md # Firebase, env vars, Gemini e Vercel
│   └── AUTENTICACAO_E_TESTES.md    # Fluxo Auth/2FA e guia completo de testes
├── public/                         # Ícones PWA, manifest/assets, sw-notifications.js
├── server/                         # Módulos backend confiáveis
│   ├── articleImporter.ts          # Feeds externos, SSRF guard e extração URL
│   ├── firestoreServerClient.ts    # Cliente REST Firestore via Service Account
│   ├── totpAuth.ts                 # JWT guard, TOTP RFC 6238, AES-GCM, scrypt, cookies
│   └── wikiAiAssistant.ts          # Assistente editorial Gemini (12 modos + cota)
├── server.ts                       # Servidor Express + rotas /api/* + middleware Vite
├── src/
│   ├── App.tsx                     # Shell principal, roteamento por hash e lazy loading
│   ├── components/                 # 43 componentes + subpastas admin/, editor/, governance/, import/
│   ├── context/WikiContext.tsx     # Estado global da wiki e sessão do usuário
│   ├── core/                       # Parser wikitexto, diff, templates, versão, LGPD
│   ├── extensions/                 # Registro modular de extensões estilo MediaWiki
│   ├── hooks/                      # useOnlineStatus, usePWAInstall
│   ├── services/                   # 20 serviços (Firestore, Auth, 2FA, IA, governança, bots)
│   ├── types/                      # Contratos TypeScript (wiki.ts, aiAssistant.ts)
│   └── utils/                      # Cache, rascunhos, citações, relevância, cotas, UI
├── tests/
│   ├── setup.ts                    # Setup global jsdom/Testing Library
│   ├── vitest/                     # 5 suítes Vitest (34 testes)
│   ├── rules/firestore.rules.test.ts # Testes reais das regras no Firebase Emulator
│   └── *.test.ts                   # 7 suítes legadas via tsx (65 testes)
├── firebase.json                   # Referência de firestore.rules e config dos emuladores
├── firebase-blueprint.json         # Esquema declarativo das entidades e coleções
├── firestore.rules                 # Regras de segurança do Cloud Firestore
├── vitest.config.ts                # Config Vitest (jsdom / unitários e UI)
├── vitest.rules.config.ts          # Config Vitest (node / emulador Firestore)
├── vite.config.ts                  # Config Vite + Tailwind + VitePWA
├── SECURITY.md                     # Política de segurança e reporte
├── CONTRIBUTING.md                 # Guia de contribuição
└── LICENSE                         # Licença GPL-2.0-or-later
```

Para diagramas de fluxo, detalhamento de todas as coleções Firestore e regras de acesso, veja [`docs/ARQUITETURA_E_DADOS.md`](docs/ARQUITETURA_E_DADOS.md).

---

## 6. Instalação Local Rápida

**Pré-requisitos:** Node.js **22+** (alinhado ao CI), npm e, opcionalmente, **Java 21+** para executar os testes de regras no Firebase Emulator Suite.

```bash
# 1. Instalar dependências
npm install

# 2. Criar arquivo de ambiente a partir do modelo
cp .env.example .env

# 3. Preencher GEMINI_API_KEY e (para 2FA persistente) FIREBASE_SERVICE_ACCOUNT_JSON,
#    TOTP_SESSION_SECRET e TOTP_ENCRYPTION_KEY

# 4. Iniciar servidor Express + frontend Vite (porta 3000)
npm run dev
```

Acesse `http://localhost:3000`. Para configuração detalhada do Firebase, variáveis de ambiente, Gemini e deploy na Vercel, consulte [`docs/CONFIGURACAO_E_IMPLANTACAO.md`](docs/CONFIGURACAO_E_IMPLANTACAO.md).

---

## 7. Testes Automatizados e CI

| Script | O que executa |
| --- | --- |
| `npm run lint` | Checagem estática de tipos (`tsc --noEmit`). |
| `npm run test:unit` | Suítes Vitest + React Testing Library em `tests/vitest/` (34 testes). |
| `npm run test:watch` | Vitest em modo observação. |
| `npm run test:legacy` | 7 suítes de verificação via `tsx` em `tests/*.test.ts` (65 testes). |
| `npm run test:all` | Executa `test:unit` e `test:legacy` (99 testes). |
| `npm run test:rules` | Sobe o Firestore Emulator (`demo-wiki-wazzimagiygg`) e roda `tests/rules/firestore.rules.test.ts` (requer Java 21+). |
| `npm run build` | Gera o build de produção do frontend em `dist/`. |

Nenhum teste usa credenciais reais nem toca o banco de produção. Mais detalhes em [`docs/AUTENTICACAO_E_TESTES.md`](docs/AUTENTICACAO_E_TESTES.md).

---

## 8. Documentação Complementar

- [`docs/ARQUITETURA_E_DADOS.md`](docs/ARQUITETURA_E_DADOS.md) — Arquitetura em camadas, endpoints Express, modelo de dados completo do Firestore e resumo das regras de segurança.
- [`docs/CONFIGURACAO_E_IMPLANTACAO.md`](docs/CONFIGURACAO_E_IMPLANTACAO.md) — Configuração do Firebase, todas as variáveis de ambiente, integração Gemini e guia realista de implantação na Vercel.
- [`docs/AUTENTICACAO_E_TESTES.md`](docs/AUTENTICACAO_E_TESTES.md) — Sistema de autenticação, TOTP 2FA no servidor, RBAC, estratégia de testes automatizados (15 áreas), CI e problemas conhecidos encontrados pelos testes.
- [`SECURITY.md`](SECURITY.md) — Política de segurança, conformidade legal e canal de reporte de vulnerabilidades.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — Diretrizes e checklist para contribuição de desenvolvedores.

---

## 9. Política de Segurança e Licença

- Consulte [`SECURITY.md`](SECURITY.md) para detalhes sobre controles de segurança, higiene de segredos e como reportar vulnerabilidades.
- Este projeto é distribuído sob a licença **GNU General Public License v2.0 or later (`GPL-2.0-or-later`)**, conforme declarado em `src/core/version.ts` e no arquivo [`LICENSE`](LICENSE).

---

## 10. Contribuição

Contribuições são bem-vindas mediante Pull Request com checagem de tipos, testes e build verdes no CI. Leia [`CONTRIBUTING.md`](CONTRIBUTING.md) antes de abrir uma PR.
