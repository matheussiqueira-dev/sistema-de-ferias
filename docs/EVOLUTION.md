# Plano de Evolução — sistema-de-ferias

> Documento vivo, revisado semanalmente. Última revisão: 2026-12-29.
> Regra central: nenhuma mudança entra sem estar ligada a um objetivo desta página e sem manter ou melhorar as métricas da seção 2.

## 1. Identidade do projeto

- **Propósito:** sistema interno de solicitação e acompanhamento de férias de servidores de um órgão público municipal: o servidor solicita o período, a gerência aprova ou reprova e a secretaria acompanha o controle geral.
- **Tipo:** web app (Next.js) + API REST (Express) com banco PostgreSQL via Prisma.
- **Stack:** backend Node.js (ESM, JavaScript), Express 4.22.3, Prisma 6.9.0 (`@prisma/client` e CLI), `bcryptjs` 3.0.2, `date-fns` 4, `jsonwebtoken` 9 (sessão em cookie HttpOnly); frontend Next.js 15.5.31 (App Router, Turbopack no dev), React 19, Tailwind CSS 3.4, Axios 1.22.0, Font Awesome 6 (`fontawesome-free`), ESLint 9 (`eslint-config-next` 15.5.31), TypeScript 5.
- **Gerenciador de pacotes:** npm, dois lockfiles (`backend/package-lock.json`, `frontend/package-lock.json`).
- **Deploy:** nenhum configurado (sem `vercel.json`, Dockerfile ou compose no HEAD).
- **Estrutura:** `backend/server.js` (inicialização), `backend/src/app.js` (`createApp`), `backend/src/auth/session.js` e `backend/src/middleware/auth.js` (sessão e papéis), `backend/src/controllers/` (auth, férias, gerências, painel e `solicitacaoController.js`, nunca montado em rota) e `backend/src/routes/` (auth, férias, gerências, painel), `backend/src/utils/feriasService.js`, `backend/test/`, `backend/prisma/schema.prisma` (schema `sist_ferias`); `frontend/src/app/` (rotas `/`, `/login`, `/tela`, `/solicitar-ferias`, `/gerencias`, `/cadastro-funcionario`, `/alterar-senha`, `/nova-senha`, `/periodo-aquisitivo`), `frontend/components/` (formulários, cabeçalho, filtros, cards), `frontend/lib/http.ts` (cliente com credenciais).
- **Comandos:** install `cd backend && npm ci` e `cd frontend && npm ci` · dev `cd backend && npm run dev` (exige `JWT_SECRET`, ver `backend/.env.example`) e `cd frontend && npm run dev` · lint `cd frontend && npm run lint` · typecheck `cd frontend && npx tsc --noEmit` · test `cd backend && npm test` · build `cd frontend && npm run build`

## 2. Estado atual (baseline)

| Verificação | Comando | Resultado | Data |
| --- | --- | --- | --- |
| Instalação | `npm ci` (backend) / `npm ci` (frontend) | PASS / PASS | 2026-12-29 |
| Lint | `npm run lint` (frontend) | PASS: 0 erros, 8 avisos (variáveis sem uso e `no-img-element`); backend sem linter | 2026-12-29 |
| Typecheck | `npx tsc --noEmit` (frontend) | PASS (0 erros) | 2026-12-29 |
| Testes | `cd backend && npm test` | PASS: 79 passando / 0 falhando em 4 arquivos (Prisma substituído por mock, dados fictícios; sem mudança); frontend sem testes | 2026-12-29 |
| Cobertura | `npm run test:coverage` (backend) | 94,40% de linhas e 96,46% de ramos no total (métrica do Node, inclui os arquivos de teste; sem mudança) | 2026-12-29 |
| Build | `npm run build` (frontend) | PASS com respostas de fonte simuladas (`NEXT_FONT_GOOGLE_MOCKED_RESPONSES`); build com Google Fonts real não verificado até B8/B10. `npx prisma validate`: não verificado (download do engine bloqueado no ambiente) | 2026-12-29 |
| Vulnerabilidades (audit) | `npm audit` | 0 nos dois pacotes, com e sem dev (Axios 1.22.0 desde `b799bf9`, fora da faixa do CVE-2026-144328); alerta moderate do Dependabot citado em 2026-12-01 segue não verificado (API de alertas inacessível, 403, B19) | 2026-12-29 |
| CI no GitHub | API do GitHub | nenhum workflow do repositório (B10); em `b799bf9` o único check é do Dependabot (`success`); nenhum PR aberto; visibilidade ainda `public` | 2026-12-29 |

Observações: **em 2026-12-01 a API do GitHub informa visibilidade `public`** (em 2026-11-03 constava `private`; a data da mudança não é conhecida). Por isso este documento passa a descrever achados ainda não corrigidos só de forma genérica, e O1 volta a ativo. A API exige sessão: cookie HttpOnly com JWT, `JWT_SECRET` obrigatório na inicialização e `GESTOR_TIPOS_USUARIO` com os IDs de `tipo_user` de gestão (os IDs precisam vir do dono, seção 9). Desde 2026-12-01 há limite de falhas de login por IP e por matrícula (`6b9f4a6`); desde 2026-12-08, também na troca de senha, por IP e pela matrícula da sessão (`aef1153`). Nenhum fluxo foi exercitado contra banco real; a integração entre frontend e API foi conferida por tipos e build, sem navegador. Os achados de autenticação da baseline de 2026-10-23 foram corrigidos em 2026-11-03 (B2–B4). Pendências conhecidas, sem detalhes: há dados institucionais no HEAD e dados sensíveis no histórico (O6/B5), e a gravação da solicitação de férias não funciona contra o schema (B14). `nova-senha/page.tsx` e `periodo-aquisitivo/page.tsx` estão vazios.

## 3. Histórico e trajetória

Sete commits, todos de Matheus Henrique Dias Siqueira:

- **2025-10-02 — primeira versão.** Backend Express/Prisma em TypeScript com frontend estático e calendário; dois commits de documentação de execução.
- **2025-10-04 — integração.** Painel de férias com aprovação da gerência.
- **2025-10-06 — reescrita.** `Atualiza frontend e backend do sistema de férias` (`11ff751`): troca para Next.js 15 e backend em JavaScript; remove a API TypeScript, o compose, o seed e o `.env.example`, que continuam acessíveis no histórico.
- **2025-11-16 / 2026-10-11 — manutenção.** Licença MIT pela interface do GitHub e `.gitignore` de dados locais.

Arquivos com mais mudanças (todos já apagados no HEAD): `backend/tsconfig.json`, `backend/src/routes/ferias.ts`, `backend/src/index.ts` e `backend/src/config.ts` (3 commits cada). Mensagens mistas (Conventional Commits e frases livres em português). Débitos deixados pela reescrita: README desatualizado, dependências sem uso (`jsonwebtoken`, `bcrypt` duplicado com `bcryptjs`, `@prisma/client`, `prisma` e `cors` no frontend), `solicitacaoRoutes.js` não montado e com import sem extensão, `postcss.config.js` e `.mjs` duplicados, metadados padrão do template `create-next-app` em `layout.tsx`. Sem atividade de código desde 2025-10-06.

## 4. Objetivos definidos (critério de parada)

Cada objetivo tem métrica, baseline e meta. Atingida a meta, o objetivo sai do ciclo ativo e passa a ser apenas monitorado (sem novas mudanças por ele).

| # | Eixo | Objetivo | Métrica | Baseline | Meta | Prioridade | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| O1 | Segurança | Eliminar a exposição pública e as falhas exploráveis | rotas sensíveis sem autenticação; segredos/credenciais no HEAD e no histórico | todas as rotas abertas; credenciais no README e no histórico | 0 rotas sensíveis abertas; repositório privado ou histórico purgado (decisão do dono) | P0 | ativo (reaberto em 2026-12-01: o repositório está público e o histórico não foi purgado; em 2026-12-08 continuava `public` pela API; rotas seguem com sessão desde `03a00b4`, limite de login em `6b9f4a6` e de troca de senha em `aef1153`) |
| O2 | Funcionamento | Build e typecheck verdes | `npm run build`, `tsc --noEmit`, `npm run lint` | FAIL / 1 erro / 11 erros | PASS / 0 / 0 | P0 | monitorado (meta atingida em 2026-11-03, `56446c0`; build com fonte simulada) |
| O3 | Segurança | Dependências sem vulnerabilidade crítica | critical+high (prod) | backend 10, frontend 7 | 0 critical e 0 high nos dois pacotes | P1 | monitorado (meta atingida em 2026-10-28, `fe4ab18` e `13c7289`) |
| O4 | Cobertura de testes | Testar regras de férias e autorização | nº de testes; cobertura de `feriasService.js` e controllers | 46 testes; 63,3% (2026-11-03) | ≥ 20 testes; ≥ 70% de linhas no backend | P1 | monitorado (meta atingida em 2026-11-10, `9373853`: 61 testes, 92,3% de linhas) |
| O5 | Qualidade/Manutenibilidade | README e manifests verdadeiros | divergências entre README e código; dependências sem uso | README de versão removida; 5 dependências sem uso | README descreve o código atual; 0 dependências sem uso | P2 | monitorado (meta atingida em 2026-11-24: README reescrito em `4a7571b`, 0 dependências sem uso por conferência de imports e B13 em `d942b41`) |
| O6 | Dados e privacidade | Nenhum dado institucional ou pessoal real no repositório | ocorrências de dados institucionais no HEAD | presentes no HEAD | 0 ocorrências (dados fictícios) | P0 | ativo (2026-12-01, `8600573`: nome do órgão retirado do `.gitignore`; restam itens que dependem do dono) |

## 5. Guardrails

- Mudança só com objetivo associado (O#) ou item de backlog (B#); refatoração sem ganho mensurável é proibida.
- Nenhuma métrica da seção 2 pode piorar; se piorar, a mudança é revertida.
- Upgrade de versão major, mudança de arquitetura, remoção de funcionalidade e alteração de deploy exigem aprovação do dono (entram em "Decisões pendentes").
- No máximo uma feature nova por semana, de risco baixo, atrás de testes.
- Nenhuma evolução funcional antes da decisão sobre visibilidade (O1): só correções de segurança.
- Com o repositório público, achados de segurança ou privacidade ainda não corrigidos aparecem aqui só como objetivo e critério de aceite, sem caminho, linha ou descrição de exploração.
- Nenhum valor sensível (e-mail institucional, senha, matrícula, código de cargo) em commits, issues, PRs ou documentos; achados citam apenas `caminho:linha`.
- Testes e desenvolvimento só com dados fictícios e banco local descartável; nunca contra o banco do órgão.
- Reescrita de histórico (purga) só com aprovação explícita e separada do dono.

## 6. Backlog priorizado

- P0 = quebra funcionamento/segurança · P1 = risco alto · P2 = qualidade · P3 = melhoria

- [ ] **B1 (P0, O1)** (reaberto em 2026-12-01: a API do GitHub informa `public`; em 2026-11-03 constava `private`) Decidir a visibilidade: tornar o repositório privado ou sanitizar — decisão registrada; se privado, visibilidade conferida no GitHub.
- [x] **B2 (P0, O1)** (2026-11-03, `03a00b4`, `abfa6dc`; cookie HttpOnly em vez de token no navegador; servidor só acessa os próprios dados) Exigir autenticação (JWT com segredo obrigatório por variável) em todas as rotas exceto login, com papéis servidor/gerente/secretaria — testes de rota: 401 sem token e 403 com papel insuficiente em cada rota.
- [x] **B3 (P0, O1)** (2026-11-03, `03a00b4`; matrícula vem da sessão, senha atual exigida) Reescrever `POST /nova-senha`: exige sessão e senha atual (ou token de redefinição de uso único) e nunca registra senha ou hash no log — teste de troca negada sem credencial; `grep -n "console.log" authController.js` sem campos de senha.
- [x] **B4 (P0, O1)** (2026-11-03, `03a00b4`; rota duplicada removida de `server.js`, que também devolvia o hash) Fechar `POST /register` (somente papel administrativo) e unificar a rota `/login` duplicada com mensagem única para falha — testes de registro anônimo negado e resposta idêntica para usuário inexistente e senha errada.
- [ ] **B5 (P0, O6)** (parcial 2026-11-03 e 2026-11-17, `4a7571b`; parcial 2026-12-01, `8600573`: nome do órgão fora do `.gitignore`) Remover do HEAD os dados institucionais restantes e planejar a purga do histórico — busca por cada padrão sem resultado no HEAD; plano de purga aprovado à parte. Itens restantes dependem do dono (seção 9).
- [x] **B6 (P0, O2)** (2026-11-03, `abfa6dc`, `56446c0`) Corrigir os 11 erros de lint, o erro de tipos em `alterar-senha/page.tsx` e as páginas vazias (`nova-senha`, `periodo-aquisitivo`) — `npm run lint`, `tsc --noEmit` e `npm run build` com exit 0.
- [x] **B7 (P1, O3)** (2026-10-28, `fe4ab18`, `13c7289`; `bcrypt` removido em 2026-11-03, `03a00b4`) Atualizar dependências na mesma major (`express` 4.x, `next` 15.5.x, `axios`, `form-data`) e remover `bcrypt` em favor de `bcryptjs` — `npm audit --omit=dev` com 0 critical e 0 high nos dois pacotes.
- [ ] **B8 (P1, O2)** Trocar `next/font/google` por fontes locais — `npm run build` sem acesso a `fonts.googleapis.com`.
- [x] **B9 (P1, O4)** (2026-11-10, `9373853`; 15 testes novos em `backend/test/gestao.test.js` com `node --test` e `mock.module`, sem supertest) Testes do backend (Node test runner + supertest) para cálculo de períodos em `feriasService.js` e decisões de aprovação — ≥ 20 testes verdes sem banco real (Prisma mockado).
- [ ] **B10 (P1, O2)** Criar CI com jobs `api` (testes, audit) e `web` (lint, typecheck, build) — dois jobs verdes no PR.
- [x] **B11 (P2, O5)** (2026-11-24: `depcheck` não pôde ser executado no ambiente; no lugar dele, script que cruza cada dependência declarada com imports, `require` e arquivos de configuração: só sobraram ferramentas e pares sem import direto, `prisma` CLI, `react-dom`, `@types/*`, `typescript`, `eslint`, `eslint-config-next`, `postcss` e `autoprefixer`, todos em uso; parcial em 2026-11-10, `f7c66cb`: `@prisma/client`, `prisma` e `cors` removidos do frontend; 2026-11-17: `87d064a` remove `date-fns-tz`, `ts-node`, `typescript`, `@types/express` e `@types/jsonwebtoken` da API e três pacotes Font Awesome e `recharts` da web, sem import no código; `4a7571b` README reescrito; falta rodar `depcheck`, não executado neste ambiente) Reescrever o README para o código atual (Next.js + Express JS), sem credenciais, e remover dependências sem uso (`jsonwebtoken` até B2, `@prisma/client`, `prisma`, `cors` no frontend) — README conferido contra `package.json`; `npx depcheck` sem itens não usados.
- [x] **B12 (P2, O5)** (2026-11-17, `87d064a` e `7d4e025`: `solicitacaoRoutes.js` removido, pois não carregava e o frontend não usa as rotas; teste confirma 404 nas quatro rotas; parcial em 2026-11-10, `9373853`: `GET /gerencias/:sigla/funcionarios` respondia 500 sempre que havia férias, porque formatava um campo inexistente; agora devolve `MES_FIM` como data, igual a `/gerencias/emferias`, com teste) Montar ou remover `solicitacaoRoutes.js` (import sem extensão, `prisma` não importado) e corrigir `gerenciaController.js:94-95` (`ferias.MES` inexistente) — teste de rota cobre o caminho corrigido.
- [ ] **B14 (P1, O1)** (parcial 2026-12-01, `46f03c0`: datas, período, ano e matrícula validados no servidor antes de acessar o banco, 7 testes de rota) Fazer a gravação da solicitação de férias funcionar contra o schema — teste de rota com Prisma mockado confere o payload contra o schema; solicitação concluída em banco descartável. O destino das datas solicitadas no modelo de dados depende do dono (seção 9).
- [x] **B15 (P0, O1)** (2026-12-01, `6b9f4a6`, `cbb21c0`; sem dependência nova: contador em memória por processo, 5 falhas por matrícula e 20 por IP em 15 min, só respostas 401 contam, sucesso zera a matrícula; 6 testes) Limitar tentativas de login por IP e matrícula — teste recebe 429 após o limite.
- [ ] **B16 (P2, O5)** Decidir o destino do controller de aprovação por gerente e secretaria, hoje sem rota: montar atrás de `requireGestor` com testes ou remover — decisão do dono (seção 9).
- [x] **B17 (P3, O3)** (2026-12-01, `cdc7cc5`: `npm audit fix` sem `--force` passou a resolver; `@typescript-eslint` 8.74.0, `cross-spawn` 7.1.2, `sucrase` 3.35.1; frontend com 0 vulnerabilidades, inclusive dev) Acompanhar a correção de `minimatch`/`glob` na cadeia do ESLint — `npm audit` do frontend sem moderate.
- [x] **B20 (P1, O1)** (2026-12-08, `aef1153`; o mesmo limitador em memória do login, com a matrícula lida da sessão; 5 falhas por matrícula e 20 por IP em 15 min; 4 testes) Limitar tentativas de credencial com falha nos fluxos autenticados — teste recebe 429 após o limite, contado pela matrícula da sessão.
- [x] **B21 (P1, O3)** (2026-12-22, `8630b6a`; a release saiu com backport em 15.5.31, Maintenance LTS, então o patch foi aplicado na mesma linha, sem major; lint 0 erros/8 avisos, tipos, build e audit sem piora) Planejar a saída da linha 15 do Next.js antes da próxima security release: a de 2026-12-15 será publicada na linha 16.5.x e o aviso oficial não menciona backport para 15.5.x — decisão do dono sobre o upgrade major (seção 9); se houver backport, aplicar o patch na mesma linha.
- [ ] **B19 (P2, O3)** Identificar e corrigir o alerta moderate do Dependabot que o `npm audit` não acusa — painel de alertas do repositório sem alertas abertos.
- [x] **B18 (P3, O3)** (2026-12-08: fechados pelo próprio Dependabot em 2026-12-01, sem merge, após `cdc7cc5`) Fechar os PRs #12 e #13 do Dependabot, redundantes com `cdc7cc5` — PRs fechados ou rebaseados sem diff (decisão do dono, sem ação automática).
- [x] **B13 (P3, O5)** (2026-11-24, `d942b41`; metadados da página, `lang="pt-BR"`, README do frontend, `postcss.config.mjs` sem uso removido, pois o Next carrega `postcss.config.js` primeiro; nomes de pacote neutros; `next.config.ts` mantido, já sem resíduo funcional) Limpar resíduos de template (`layout.tsx`, `frontend/README.md`, `next.config.ts`, `postcss.config` duplicado) e corrigir `package.json` do backend (`name`, `license` MIT, scripts `dev`/`start`) — arquivos coerentes com o `LICENSE`.

## 7. Radar técnico

Itens a pesquisar e reavaliar toda semana (novas versões, bibliotecas, práticas). Cada entrada traz fonte e veredito.

| Data | Item | Fonte | Veredito (adotar / avaliar / descartar) | Motivo |
| --- | --- | --- | --- | --- |
| 2026-12-08 | Next.js: security release agendada para 2026-12-15 (8 high, 1 medium, 1 low), publicada na linha 16.5.x; 16.5.1 é `latest`, `backport` segue em 15.5.29 | https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026 | avaliar (B21) | sem backport anunciado para 15.x; upgrade para 16 é major (seção 9) |
| 2026-12-08 | Express: release de segurança de 2026-08-31 cobre só `hbs`, `multer` e `morgan`, nenhum usado aqui; `latest-4` segue 4.22.3 (já no lock) | https://expressjs.com/en/blog/2026-08-31-security-releases | descartar (nada a fazer) | sem release 4.x nova |
| 2026-12-08 | Patches disponíveis na mesma major: axios 1.22.0, jsonwebtoken 9.0.3, bcryptjs 3.0.3, Prisma 6.19.3 (npm registry; `npm audit` sem aviso) | https://www.npmjs.com/package/axios | avaliar | sem aviso aberto; O3 monitorado, não geram mudança neste ciclo |
| 2026-12-08 | Limite de tentativas também em reautenticação (troca de senha) | https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html | adotado | B20/O1, `aef1153` |
| 2026-12-01 | `cross-spawn` GHSA-ghv9-86vm-4v8m (critical, só dev via ESLint/`foreground-child`; lock em 7.0.6) | https://github.com/advisories/GHSA-ghv9-86vm-4v8m | adotado | correção na mesma major (7.1.2) via `npm audit fix`, `cdc7cc5` (O3) |
| 2026-12-01 | Next.js 15.5.29 segue a tag `backport`; última de segurança é a de novembro (sem release de dezembro até hoje); `latest` em 16.4.6 | https://nextjs.org/blog/november-2026-security-release | monitorar | lock já em 15.5.29; 16 é major (seção 9) |
| 2026-12-01 | Axios 1.21.1, Express 4.22.3, Prisma 6.19.3 (npm registry) | https://www.npmjs.com/package/axios | avaliar | sem aviso no `npm audit`; patch/minor de Axios e Prisma aceitáveis via Dependabot |
| 2026-12-01 | Limite de login sem dependência (no lugar de `express-rate-limit`) | https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html | adotado | B15/O1; processo único, sem armazenamento compartilhado; com várias instâncias, rever |
| 2026-11-24 | Next.js 15.5.29 segue a tag `backport` (sem release nova da linha 15 após 2026-11-03) | https://www.npmjs.com/package/next | monitorar | lock já em 15.5.29 |
| 2026-11-24 | Axios 1.21.1 (lock em 1.21.0) | https://www.npmjs.com/package/axios | avaliar | patch sem aviso no `npm audit --omit=dev`; aceitar via Dependabot |
| 2026-11-17 | Next.js 15.5.29 (security release de novembro: GHSA-mfr8-8qww-v76h high e seis medium; lock estava em 15.5.28) | https://nextjs.org/blog/november-2026-security-release | adotado | patch da mesma linha (O3), aplicado em `14c12b8`; o app não usa Cache Components, mas o aviso high cai na meta de 0 high |
| 2026-11-17 | Prisma 6.19.3 (última da major 6; lock em 6.9.0) | https://github.com/prisma/prisma/releases | avaliar | mesma major; exige `prisma generate` e banco descartável para conferir; sem aviso aberto |
| 2026-11-17 | Express 4.22.3 (última da linha 4; já no lock) | https://expressjs.com/en/blog | descartar (nada a fazer) | sem release 4.x nova desde o lock |
| 2026-11-17 | `express-rate-limit` 8.7.4 para login | https://github.com/i0natan/nodebestpractices/blob/security-best-practices-section/sections/security/login-rate-limit.md | avaliar | candidato para B15 (O1 monitorado; depende do dono reabrir O1) |
| 2026-11-10 | Next.js 15.5.29 (lock em 15.5.28) | https://www.npmjs.com/package/next | avaliar | patch da linha atual; `npm audit --omit=dev` sem aviso; aplicar no próximo ciclo de dependências |
| 2026-11-10 | `@prisma/client` 7.10.1; a tag `latest` do CLI aponta para 8.0.0-rc.33 | https://github.com/prisma/prisma/releases | avaliar | majors; seguem dependentes de banco descartável e aprovação |
| 2026-11-03 | Prisma 7.10 (lock em 6.9.0) | https://github.com/prisma/orm/releases/tag/7.10.0 | avaliar | major; só com banco descartável e aprovação |
| 2026-11-03 | Next.js 16.4.4 e Express 5.3.0 (lock em 15.5.28 e 4.22.3) | https://www.npmjs.com/package/next | avaliar | majors; sem aviso aberto nas linhas atuais |
| 2026-11-03 | `node --test` com `mock.module` | https://nodejs.org/api/test.html | adotado | testes de rota sem dependência nova (no lugar de supertest) |
| 2026-10-23 | Next.js 15.5.28 | https://nextjs.org/blog | adotado | aplicado em `fe4ab18` |
| 2026-10-23 | GitHub: remoção de dados sensíveis do histórico | https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository | adotar | procedimento oficial para B5 (`git filter-repo` + pedido de limpeza de cache) |
| 2026-10-23 | OWASP ASVS 5.0 (autenticação e gestão de sessão) | https://owasp.org/www-project-application-security-verification-standard/ | adotar | checklist para B2 a B4 |
| 2026-10-23 | Prisma 6.x atual (lock em 6.9.0) | https://github.com/prisma/prisma/releases | avaliar | atualizar na mesma major junto de B7 |
| 2026-10-23 | `next/font/local` | https://nextjs.org/docs/app/api-reference/components/font | adotar | build sem rede externa (B8) |
| 2026-12-15 | Release de segurança do Next.js de 2026-12-15 (8 high, 1 medium, 1 low; correção anunciada só para a linha 16.5.x) | https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026 | avaliar | no momento da auditoria ainda não publicada no npm; a tag `backport` segue em 15.5.29 (versão travada); se sair 15.5.30, aplicar como patch; caso contrário, B21 depende do dono |
| 2026-12-15 | Express 4.22.3 e Axios 1.22.0 (lock em 4.22.3 e 1.21.0) | https://www.npmjs.com/package/axios | avaliar | `npm audit` sem aviso para as versões travadas; Axios 1.22 é minor, aceitar pelo Dependabot |
| 2026-12-29 | CVE-2026-144328 e outros três avisos do Axios com PoC pública (redirecionamento de requisições Node.js para proxy do atacante), corrigidos em 1.22.0 | https://pasqualepillitteri.it/en/news/46158/axios-vulnerabilities-public-pocs-cve-2026-144328 | adotado | o frontend já usa Axios 1.22.0 desde `b799bf9` (PR #15 do dono); 1.23.0 é minor sem aviso, pode entrar pelo Dependabot |
| 2026-12-29 | Next.js 15.5.31 segue a última da linha 15; Express 4.22.3 (`latest-4`) e Prisma 6.19.3 sem release nova | https://www.npmjs.com/package/next | monitorar | versões travadas sem aviso no `npm audit` |
| 2026-12-22 | Next.js December 2026 Security Release publicada em 16.5.2 (Active LTS) e 15.5.31 (Maintenance LTS) | https://nextjs.org/blog/december-2026-security-release | adotado | backport na linha 15; aplicado em `8630b6a` (B21) |
| 2026-12-22 | GHSA-rfgr-cjwv-66j6 (`semver` ReDoS; moderate) | https://github.com/advisories/GHSA-rfgr-cjwv-66j6 | adotado | patch sem major nos dois pacotes |
| 2026-12-22 | Express 4.22.3 (`latest-4`), Axios 1.22.0, Prisma 6.19.3 | https://www.npmjs.com/package/axios | avaliar | sem aviso no `npm audit`; O3 monitorado |

## 8. Ideias de features

| # | Feature | Valor para o usuário/portfólio | Risco | Status (proposta / aprovada / implementada / descartada) |
| --- | --- | --- | --- | --- |
| F1 | Versão de portfólio com dados fictícios ("sistema interno de RH"), sem referência ao órgão | permite mostrar o fluxo de aprovação sem expor dados reais | médio (depende de autorização e sanitização) | proposta |
| F2 | Validação de regras de férias (período aquisitivo, fracionamento, antecedência mínima) no servidor | regra de negócio testável e visível | médio | proposta |
| F3 | Trilha de auditoria de decisões (quem aprovou, quando, observação) | rastreabilidade exigida em RH público | baixo | proposta |
| F4 | Exportação CSV do controle geral para a secretaria | relatório sem acesso direto ao banco | baixo | proposta |
| F5 | Fluxo de aprovação na interface (gerente aprova ou reprova a solicitação), reaproveitando a regra de `solicitacaoController.js` | completa o propósito descrito na seção 1 | médio (depende de B14 e B16) | proposta |

## 9. Decisões pendentes do dono

- **Urgente: o repositório está público (API do GitHub, 2026-12-01).** Foi intencional? Se não, voltar a privado nas configurações do GitHub; se sim, decidir a purga do histórico (credenciais antigas do README e dados institucionais) e trocar qualquer senha que tenha existido em ambiente real.
- O sistema esteve ou está em uso real, com dados reais? Publicar exige sanitizar.
- **Quais `ID_TIPO_USER` são de gestão?** Sem `GESTOR_TIPOS_USUARIO` o painel, as gerências e o cadastro ficam bloqueados para todos.
- Há autorização do órgão para publicar uma versão derivada, mesmo com dados fictícios?
- A matrícula que ficava fixa no formulário (removida do HEAD em 2026-11-03) pertence a uma pessoa real (entra na purga do histórico)?
- Existe fork ou clone público que exija pedido de remoção ao GitHub?
- As contas e a senha do README existiram em algum ambiente real (trocar antes de qualquer outra ação)?
- O projeto entra no portfólio depois de sanitizado?
- Aprova a purga do histórico e os upgrades de dependências listados em B7?
- O controller de aprovação por gerente e secretaria, sem rota: montar com testes (B16/F5) ou remover? Os códigos de cargo nele são reais?
- B14: onde o modelo de dados deve guardar as datas solicitadas antes da aprovação (hoje só existem no registro de gozo, criado na aprovação)?
- O logotipo institucional pode sair do HEAD (B5)? A troca muda a tela de login.
- **Next.js 15 → 16:** a security release de 2026-12-15 teve backport para 15.5.31 (aplicado em `8630b6a`). A linha 15 está em Maintenance LTS: aprova planejar o upgrade major para 16.5.x (exige teste completo do frontend) ou prefere seguir nos backports?

## 10. Registro semanal

| Data | Auditoria | Mudanças (commits) | Métricas | Próximo foco |
| --- | --- | --- | --- | --- |
| 2026-10-23 | Documento inicial e baseline | — | ver seção 2 | O1/B1 |
| 2026-11-03 | install, lint, tipos, build com fonte simulada e audit; sem feature (guardrail: só segurança) | `03a00b4` sessão, papéis e troca de senha; `abfa6dc` frontend com cookie; `56446c0` build restaurado | testes 0 → 46; lint 11 → 0 erros; typecheck 1 → 0; build FAIL → PASS; prod 0 vulnerabilidades | B5, B14, B8–B10; IDs de gestão aguardam o dono |
| 2026-11-17 | install, testes com cobertura, lint, tipos, build com fonte simulada e audit nos dois pacotes; CI consultado na API (só Dependabot); sem feature (guardrail: só segurança e correção até a decisão de visibilidade) | `14c12b8` Next.js 15.5.29 (aviso high); `87d064a` dependências sem uso e remoção de `solicitacaoRoutes.js`; `7d4e025` teste das rotas antigas; `4a7571b` README | testes 61 → 62; cobertura 92,24% → 92,30%; dependências diretas 33 → 24 (API 13 → 8, web 20 → 16); lint, tipos, build e audit prod iguais | B14, B16 (aguarda o dono), B11 (`depcheck`), B13; B5 e IDs de gestão aguardam o dono |
| 2026-11-10 | install, testes com cobertura, lint, tipos, build com fonte simulada e audit nos dois pacotes; sem feature (guardrail: só segurança e correção até a decisão de visibilidade) | `9373853` data final das férias por gerência e testes de gestão; `f7c66cb` dependências sem uso do frontend | testes 46 → 61; cobertura 63,3% → 92,3%; dev audit frontend 16 → 8 moderate | B14, B12 (rota de solicitação), B15 (aguarda reabrir O1); B5 e IDs de gestão aguardam o dono |
| 2026-11-24 | install, testes com cobertura, lint, tipos, build com fonte simulada e audit nos dois pacotes; CI consultado na API (só Dependabot, verde); sem feature (guardrail: só segurança e correção até a decisão de visibilidade); `depcheck` substituído por conferência de imports | `d942b41` resíduos de template e metadados dos pacotes (B13); B11 concluído | testes 62 → 62; cobertura 92,30% (igual); lint 0 erros/8 avisos (igual); build PASS; audit prod 0, dev 8 moderate (igual); O5 → monitorado | B14/B15 (pedem reabrir O1), B16 e B5 aguardam o dono; B8/B10 em objetivo monitorado |
| 2026-12-01 | install, testes com cobertura, lint, tipos, build com fonte simulada e audit nos dois pacotes; CI consultado na API (só Dependabot); visibilidade `public` detectada, O1 e B1 reabertos e documento sanitizado; sem feature (guardrail: só segurança e correção) | `cdc7cc5` advisories de dev do frontend (B17); `6b9f4a6` e `cbb21c0` limite de login (B15); `46f03c0` validação da solicitação (B14 parcial); `8600573` `.gitignore` (B5 parcial) | testes 62 → 75; cobertura de linhas 92,30% → 94,01% (ramos 96,90% → 96,24%, ver seção 2); lint 0 erros/8 avisos (igual); build PASS; audit dev frontend 9 (1 critical) → 0; prod 0 | visibilidade (dono, urgente); B14 e B5 aguardam o dono; B8/B10 |
| 2026-12-08 | install, testes com cobertura, lint, tipos, build com fonte simulada e audit nos dois pacotes; CI consultado na API (só Dependabot, verde); visibilidade ainda `public`; PRs #12/#13 já fechados (B18); radar: security release do Next.js em 2026-12-15 só na linha 16 (B21); sem feature (guardrail: só segurança e correção até a decisão de visibilidade) | `aef1153` limite de tentativas na troca de senha (B20) | testes 75 → 79; cobertura de linhas 94,01% → 94,40%, ramos 96,24% → 96,46%; lint 0 erros/8 avisos (igual); tipos 0; build PASS; audit 0 nos dois pacotes (igual) | visibilidade (dono, urgente); B21 antes de 2026-12-15; B14 e B5 aguardam o dono; B8/B10 |
| 2026-12-15 | install, testes com cobertura, lint, tipos, build com fonte simulada e audit nos dois pacotes; CI consultado na API (nenhum check); visibilidade ainda `public`; nenhum item elegível (B1, B5, B14, B16 e B21 dependem do dono; B8, B10 e B19 em objetivos monitorados); sem feature (guardrail: só segurança e correção até a decisão de visibilidade) | — (somente este documento) | sem variação: 79 testes; 94,40% de linhas; 0 vulnerabilidades; lint 0 erros, 8 avisos | decisão de visibilidade (B1); Next.js 15.5.30 ou upgrade para 16 (B21) |
| 2026-12-22 | install, testes com cobertura, lint, tipos, build com fonte simulada e audit nos dois pacotes; CI consultado na API (nenhum workflow); visibilidade ainda `public`; 1 moderate novo (`semver`) por pacote; Next.js com backport de segurança na linha 15; sem feature (guardrail de O1) | `7e7b91f` `semver` no backend; `8630b6a` Next.js 15.5.31 e `semver` no frontend (B21) | audit 1+1 moderate → 0; testes 79 → 79; cobertura 94,40% (sem mudança); lint 0 erros/8 avisos | B1 (visibilidade) e demais itens dependem do dono |
| 2026-12-29 | install, testes com cobertura, lint, tipos, build com fonte simulada e audit nos dois pacotes; CI consultado na API (só Dependabot, verde); visibilidade ainda `public`; nenhum aviso novo aberto (Axios já corrigido pelo dono em `b799bf9`); sem feature (guardrail de O1) | — (somente este documento) | sem variação: 79 testes; 94,40% de linhas; 0 vulnerabilidades; lint 0 erros/8 avisos | B1 (visibilidade) e demais itens dependem do dono |
