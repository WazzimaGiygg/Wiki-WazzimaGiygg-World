# Guia de Contribuição — Wiki WazzimaGiygg World

Obrigado pelo interesse em contribuir com o **Wiki WazzimaGiygg World**. Siga estas orientações para manter o código, as regras de segurança e a documentação consistentes.

## 1. Preparação do Ambiente

1. Faça um fork e clone o repositório.
2. Use **Node.js 22+** (e **Java 21+** se for alterar `firestore.rules`).
3. Instale as dependências com `npm install`.
4. Copie `.env.example` para `.env` e configure apenas as variáveis locais necessárias (nunca comita o `.env`).
5. Consulte [`docs/CONFIGURACAO_E_IMPLANTACAO.md`](docs/CONFIGURACAO_E_IMPLANTACAO.md) para detalhes.

## 2. Convenções do Projeto

- **Linguagem e stack:** TypeScript estrito, React 19 funcional com hooks, Tailwind CSS v4 (`@import "tailwindcss";` em `src/index.css`) e Express no backend.
- **Idioma:** textos voltados ao usuário final, mensagens de erro e documentação em **português do Brasil (`pt-BR`)**.
- **Compatibilidade Spark:** evite consultas sem limite ao Firestore, prefira paginação, cache de dados públicos e imagens em JSON `< 1 MB` quando não houver Blaze habilitado.
- **Segurança por padrão:**
  - Não exponha chaves privadas com prefixo `VITE_`.
  - Não introduza bypasses de 2FA, publicação automática por IA ou exclusão de logs de auditoria.
  - Sempre que alterar `firestore.rules`, atualize `firebase-blueprint.json` e `tests/rules/firestore.rules.test.ts`.
- **Reutilização:** verifique os serviços em `src/services/` e utilitários em `src/utils/` antes de criar novas funções.

## 3. Fluxo de Trabalho para Pull Requests

1. Crie uma branch descritiva a partir da branch principal (ex.: `fix/namespace-prefix`, `docs/update-setup`, `feat/editor-shortcut`).
2. Faça alterações pequenas, focadas e sem refatorar código não relacionado.
3. Escreva ou atualize testes em `tests/vitest/` (e `tests/rules/` quando envolver Firestore).
4. **Não** utilize credenciais reais nem execute testes destrutivos contra bancos de produção.
5. Antes de abrir a PR, execute localmente:
   ```bash
   npm run lint
   npm run test:all
   npm run build
   ```
   *(Se tiver Java 21+ instalado e alterar regras, rode também `npm run test:rules`.)*
6. Abra a Pull Request descrevendo claramente o problema, a solução e como testar. Certifique-se de que todos os jobs do GitHub Actions (`.github/workflows/ci.yml`) passem.

## 4. Documentação

Ao adicionar novos endpoints, variáveis de ambiente, coleções Firestore ou funcionalidades, atualize os arquivos correspondentes em `README.md` e `docs/`, distinguindo corretamente recursos **concluídos**, **experimentais/condicionados a ambiente** e **planejados**.
