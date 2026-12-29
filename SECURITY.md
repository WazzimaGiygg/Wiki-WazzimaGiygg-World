# Política de Segurança — Wiki WazzimaGiygg World

A segurança das contas, das permissões administrativas, dos registros de auditoria e dos dados pessoais é prioridade neste projeto.

## 1. Controles Implementados

- **Autenticação em duas etapas no servidor (`server/totpAuth.ts`):** TOTP RFC 6238 validado exclusivamente no servidor, com proteção contra replay, rate limit por IP e UID, segredo criptografado com AES-256-GCM vinculado ao UID, códigos de recuperação armazenados como hashes `scrypt` e cookie de sessão `wzm_2fa_session` assinado via HMAC.
- **Regras restritas no Cloud Firestore (`firestore.rules`):** bloqueio de usuários anônimos, exigência de `email_verified`, bloqueio de contas no grupo `bloqueado`, validação de esquema (`hasAll`/`hasOnly`) e coleções administrativas e de auditoria imutáveis (*append-only*).
- **Isolamento de chaves privadas:** `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `TOTP_SESSION_SECRET` e `TOTP_ENCRYPTION_KEY` são lidas exclusivamente no servidor e nunca devem receber prefixo `VITE_`.
- **Proteção contra SSRF no importador (`server/articleImporter.ts`):** URLs externas passam por validação contra endereços locais/privados, redirecionamentos inválidos e domínios Wikipédia/Wikimedia.
- **Cabeçalhos HTTP defensivos (`server.ts`):** CSP (`frame-ancestors`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy` e `Permissions-Policy`.
- **Conformidade legal (`src/core/compliance.ts`):** consentimento explícito para preferências e integrações externas, isolamento de solicitações LGPD (`privacy_requests`) e referência à retenção mínima prevista no Marco Civil da Internet (Lei nº 12.965/2014).

## 2. Versões Suportadas

| Versão | Suporte de Segurança |
| --- | --- |
| `WZM1.9` (branch principal) | Suportada |
| Anteriores | Não suportadas |

## 3. Como Reportar uma Vulnerabilidade

**Não abra issues públicas** para falhas de segurança.

1. Envie um relato privado diretamente à mantença/encarregado (DPO) informado nas configurações da plataforma ou utilize o canal privado **Security Advisories** do repositório GitHub.
2. Inclua na descrição:
   - Tipo de vulnerabilidade e impacto estimado.
   - Passos reproduzíveis ou prova de conceito (usando apenas contas/ambientes de teste ou o emulador local — nunca o banco de produção).
   - Arquivo(s) e rota(s) afetados, se conhecidos.
3. Aguarde a confirmação e evite divulgação pública até que a correção seja publicada.

## 4. Higiene de Segredos e Testes

- Nunca faça commit de `.env`, chaves de Service Account ou tokens reais.
- Todos os testes automatizados usam dados sintéticos e o projeto fictício `demo-wiki-wazzimagiygg`.
- Para uso em produção, defina explicitamente `TOTP_SESSION_SECRET`, `TOTP_ENCRYPTION_KEY` e `FIREBASE_SERVICE_ACCOUNT_JSON`.

## 5. Riscos e Limitações Conhecidos

- Os limitadores de taxa (`apiRateBuckets`) e cotas diárias de IA (`dailyUsageBuckets`) ficam em memória no processo Node.js e são reiniciados em cada restart.
- As divergências técnicas documentadas em [`docs/ARQUITETURA_E_DADOS.md`](docs/ARQUITETURA_E_DADOS.md) (proteção expirada/`editCount` entre cliente e regras, `blockedByUid` vazio em `unblock_requests`, guarda de sessão no cliente em `updateArbComCase` e classificação de namespace `Wiki:`) permanecem pendentes de correção.
