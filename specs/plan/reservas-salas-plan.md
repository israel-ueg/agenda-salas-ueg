# Plano de Implementação: Sistema de Reserva de Salas e Laboratórios

> **Especificação de negócio (fonte da verdade):** [specs/reservas-salas.md](../reservas-salas.md)
> **Caso de uso de referência a ser copiado:** módulo `filmes` (backend e frontend) e [specs/plan/filmes-plan.md](filmes-plan.md).
> Em caso de dúvida, a especificação prevalece. Se surgir algo não coberto, **pare e pergunte** ao usuário e marque a tarefa como `[!]`.

---

## Regras de Execução (leia antes de começar)

1. **Uma fase por vez.** Ao iniciar uma tarefa, marque `- [/]`; marque `- [x]` somente depois que os testes e o checkpoint da fase passarem. Ao fim de cada fase, **pare** e apresente ao usuário um resumo em linguagem simples do que foi feito e de como verificar na tela.
2. **Skills ativas:**
   - Backend: `generic-crud-usecase`, `nestjs-best-practices`, `nestjs-testing-expert`, `clean-code`.
   - Frontend: `generic-crud-usecase`, `angular-dev`, `angular-testing`, `tailwind-design-system`, `frontend-design`, `clean-code`.
3. **Padrões obrigatórios:** config em `<entidade>.config.ts`; hooks e validadores como métodos privados nomeados; `BusinessException` com o 4º parâmetro `field`; testes antes da implementação; proibido `any`.
4. **Fonte de padrão:** copie a estrutura do módulo `filmes`. **Não** use `docs/novo-crud.md` como referência, pois está desatualizado em relação ao código (assinatura de `createCrudController`, nomes de campos de `BaseEntity`, pasta de migrations).
5. **Ambiente:** ignore o comando com caminho `/home/guiliano/...` do `AGENT.md`. Use o terminal do usuário diretamente (`pnpm ...`).
6. **Escopo:** não remova os módulos `filmes` e `categorias`; apenas oculte o grupo "Catálogo" da sidebar (Fase 7). Os testes existentes devem continuar passando.

---

## Fase 1 — Contratos Compartilhados (`packages/utils`)

> **Contexto:** `specs/reservas-salas.md` (Seção 3), `packages/utils/src/contracts/entities.ts`, `error-codes.ts`, `roles.ts`, `contracts.spec.ts`.

- [x] 1.1 **Testes** em `packages/utils/src/contracts/contracts.spec.ts`:
  - `should export SALA_TIPOS, SALA_RECURSOS, RESERVA_FINALIDADES and RESERVA_STATUS`
  - `should export HORARIOS_RESERVA from 07:00 to 23:00 in 30 minute steps (33 items, ascending)`
  - `should include all reservation error codes in ERROR_CODES`
  - `should export a valid reservas:gerenciar-todas role matching ROLE_FORMAT`
- [x] 1.2 Em `entities.ts`: constantes, tipos, `SalaDto`, `ReservaDto`, `AgendaItemDto`, `SalaUsoDto`, `DashboardResumoDto`.
- [x] 1.3 Em `error-codes.ts`: os 7 códigos da tabela 3.3.
- [x] 1.4 Em `roles.ts`: exportar a constante `RESERVAS_GERENCIAR_TODAS_ROLE = 'reservas:gerenciar-todas'`.
- [x] 1.5 **Checkpoint:** `pnpm --filter @repo/utils test && pnpm --filter @repo/utils build`.

**Verificação pelo usuário:** nenhum efeito visível na tela. Os testes do pacote passam.

---

## Fase 2 — Backend: Salas

> **Contexto:** Seções 4.1 e 5.1 da spec; módulo `apps/backend/src/filmes/` inteiro; `categorias/categorias.service.ts` (regra de "em uso"); `database/data-source.ts`; `app.module.ts`.

- [x] 2.1 Entidade `salas/entities/sala.entity.ts` (estende `BaseEntity`, `recursos` como `simple-json`, `@EntityStatus()` em `ativo`, índice único parcial `(nome, bloco)`). Registrar em `data-source.ts`.
- [x] 2.2 Migration `database/migrations/1793400000000-CreateSalas.ts` com `up` e `down`.
- [x] 2.3 DTOs `salas/dto/sala.dto.ts` com `class-validator`, `@ApiProperty` e `@FormFieldMeta` (tipo e recursos usam `optionsStatic`; recursos é `multiselect`). `UpdateSalaDto extends createUpdateDto(CreateSalaDto)`.
- [x] 2.4 `salas/sala.config.ts` com filtros (nome `like` rápido, bloco `like` rápido, tipo `select` rápido, capacidade numérico, ativo `boolean` rápido) e `sortable`.
- [x] 2.5 **Testes** em `salas/salas.service.spec.ts`:
  - `should create a sala with default ativo true`
  - `should throw SALA_NOME_EXISTS when nome and bloco already exist (case-insensitive)`
  - `should allow same nome in a different bloco`
  - `should ignore the record itself when updating nome`
  - `should throw SALA_COM_RESERVAS_FUTURAS when inactivating a sala with future confirmed reservas`
  - `should throw SALA_COM_RESERVAS_FUTURAS when removing a sala with future confirmed reservas`
  - `should allow inactivating a sala with only past or cancelled reservas`
  > Os três últimos testes podem ser escritos aqui com o repositório de `Reserva` mockado, ou movidos para o fim da Fase 4, quando a entidade existir. Registrar a decisão no plano. *(Decisão: os 3 testes já foram escritos e validados na Fase 2 usando tabela `reservas` no SQLite em memória em `salas.service.spec.ts` e consulta via `QueryBuilder`; na Fase 4.9 serão complementados com a entidade `Reserva`.)*
- [x] 2.6 `SalasService` com os validadores nomeados (`validarNomeUnicoPorBlocoCreate/Update`, `validarSalaSemReservasFuturasUpdate/Remove`).
- [x] 2.7 `SalasController` (factory) e `SalasModule`; registrar no `AppModule`.
- [x] 2.8 **Checkpoint:** `pnpm --filter backend test` e `pnpm --filter backend build`.

**Verificação pelo usuário:** com `pnpm dev` rodando, abrir `http://localhost:3000/api/docs` e ver a seção **salas** no Swagger.

---

## Fase 3 — Frontend: Página de Salas

> **Contexto:** Seção 7.1 da spec; `apps/frontend/src/app/pages/filmes/*`; `app.routes.ts`; `sidebar-menu.config.ts`.

- [x] 3.1 `pages/salas/salas.service.ts` (`GenericCrudService<SalaDto>('salas')`).
- [x] 3.2 `pages/salas/salas-page.component.ts/.html/.scss` com as colunas da Seção 7.1 e **teste** `salas-page.component.spec.ts` (`should render generic crud page with salas config`).
- [x] 3.3 Rota `/salas` com `authGuard` e `roleGuard('salas:read')`.
- [x] 3.4 Item temporário "Salas" na sidebar (a reorganização final é na Fase 7).
- [x] 3.5 **Checkpoint:** `pnpm --filter frontend test` e `pnpm --filter frontend build`.

**Verificação pelo usuário:** entrar como `admin@ueg.br`, abrir **Salas**, cadastrar "Sala 101 / Bloco A", tentar cadastrar outra "sala 101 / Bloco A" e ver o erro no campo Nome.

---

## Fase 4 — Backend: Reservas e Regras de Negócio

> **Contexto:** Seções 2, 4.2 e 5.2 da spec; `filmes/filmes.service.ts`; `common/crud/crud.types.ts` (`CrudContext`); `auth/permissions/permissions.module.ts` (registro de role transversal).

- [x] 4.1 Entidade `reservas/entities/reserva.entity.ts` com `@ManyToOne(() => Sala)` + `@JoinColumn({ name: 'salaId' })` e coluna `salaId`. Registrar em `data-source.ts`.
- [x] 4.2 Migration `database/migrations/1793500000000-CreateReservas.ts` com FK para `salas`, índice `(salaId, data)` e `down`.
- [x] 4.3 DTOs `reservas/dto/reserva.dto.ts`. `solicitanteId` e `solicitanteNome` **não** entram no DTO. `salaId` usa `optionsEndpoint: '/salas'`; horários usam `optionsStatic` de `HORARIOS_RESERVA`; `data` valida formato `YYYY-MM-DD`.
- [x] 4.4 `reservas/reserva.config.ts` com `relations: ['sala']`, filtros (`data` com `type: 'string'` e `controlType: 'date'` rápido para manter comparação exata em `YYYY-MM-DD` sem conversão UTC, `salaId` `select` rápido com `/salas`, `status` `select` rápido, `finalidade` `select` avançado) e `sortable` incluindo `data` e `horaInicio`.
- [x] 4.5 Registrar `RESERVAS_GERENCIAR_TODAS_ROLE` no `RolesCatalog`.
- [x] 4.6 **Testes** em `reservas/reservas.service.spec.ts`:
  - `should fill solicitanteId and solicitanteNome from the authenticated user on create`
  - `should default status to Confirmada`
  - `should throw RESERVA_HORARIO_INVALIDO when horaFim is not after horaInicio`
  - `should throw RESERVA_DATA_PASSADA when date and start time are in the past`
  - `should allow cancelling a past reserva`
  - `should throw RESERVA_CONFLITO_HORARIO when time ranges overlap in the same sala and date`
  - `should allow back-to-back reservas (08:00-10:00 and 10:00-12:00)`
  - `should allow overlapping times in different salas`
  - `should ignore cancelled reservas when checking conflicts`
  - `should ignore the record itself when updating times`
  - `should throw RESERVA_CAPACIDADE_EXCEDIDA when quantidadePessoas exceeds sala capacidade`
  - `should throw RESERVA_SEM_PERMISSAO when a user updates someone else's reserva without reservas:gerenciar-todas`
  - `should allow a user with reservas:gerenciar-todas to update any reserva`
- [x] 4.7 `ReservasService` com hooks/validadores nomeados: `prepararDadosCreate`, `validarHorarioValido`, `validarDataNaoPassada`, `validarConflitoHorario`, `validarCapacidadeSala`, `validarDonoReserva` (separar Create/Update onde necessário).
- [x] 4.8 `ReservasController` (factory) e `ReservasModule`; registrar no `AppModule`.
- [x] 4.9 Substituir a consulta provisória em `SalasService` (`sqlite_master` + `QueryBuilder` de tabela) por consulta usando a entidade `Reserva` e seu repositório TypeORM, e atualizar os testes de RN-S2 em `salas.service.spec.ts` para usar a entidade `Reserva` real.
- [x] 4.10 **Checkpoint:** `pnpm --filter backend test` e `pnpm --filter backend build`.

**Verificação pelo usuário:** no Swagger, a seção **reservas** aparece. A lista de testes acima aparece como aprovada no terminal.

---

## Fase 5 — Frontend: Página de Reservas

> **Contexto:** Seção 7.2 da spec; `pages/filmes/*`; `generic-crud-page.component.ts` (tipos de coluna, `formatter` e `initialSorts`).

- [x] 5.1 `pages/reservas/reservas.service.ts`.
- [x] 5.2 Adicionar propriedade opcional `initialSorts?: CrudSortItem[]` em `CrudPageConfig` (`generic-crud-page.component.ts`) e repassar para `CrudTableDataSource` sem alterar o comportamento das demais páginas, com teste cobrindo a nova opção em `generic-crud-page.component.spec.ts`.
- [x] 5.3 `pages/reservas/reservas-page.component.*` com as colunas da Seção 7.2 (data formatada `dd/MM/yyyy` via `formatter` de texto sem conversão de fuso, horário combinado, sala, badges de finalidade e status, e `initialSorts` padrão por `data` e `horaInicio` crescentes) e **teste** do componente.
- [x] 5.4 Rota `/reservas` com `roleGuard('reservas:read')` e item temporário na sidebar.
- [x] 5.5 **Checkpoint:** `pnpm --filter frontend test` e `pnpm --filter frontend build`.

**Verificação pelo usuário (a demonstração principal):**
1. Reservar a Sala 101 para amanhã, 08:00–10:00. Deve funcionar.
2. Reservar a mesma sala, mesmo dia, 09:00–11:00. Deve aparecer o erro de conflito no campo de horário.
3. Reservar 10:00–12:00. Deve funcionar (horários encostados não conflitam).
4. Tentar uma data de ontem. Deve dar erro no campo Data.
5. Colocar mais pessoas do que a capacidade. Deve dar erro no campo Quantidade.
6. Cancelar a primeira reserva (status "Cancelada") e então reservar 08:00–10:00 de novo. Deve funcionar.

---

## Fase 6 — Painel Inicial

> **Contexto:** Seções 6 e 7.3 da spec; `pages/dashboard/dashboard.component.ts`; componentes `ui-card`, `ui-badge`, `ui-button`.

- [x] 6.1 Backend: `dashboard/dashboard.service.ts`, `dashboard.controller.ts` (`GET /dashboard/resumo`, `JwtAuthGuard` + `@Operation('reservas:read')`) e `dashboard.module.ts`.
- [x] 6.2 **Testes** `dashboard.service.spec.ts`:
  - `should count active salas`
  - `should list only confirmed reservas of today ordered by horaInicio`
  - `should count salas free right now`
  - `should return the top 5 most reserved salas of the current month`
- [x] 6.3 Frontend: `core/dashboard/dashboard.service.ts` (HTTP) e novo `DashboardComponent` com Signals, cartões, agenda do dia, ranking com barras e estados de loading/erro/vazio. **Teste** do componente.
- [x] 6.4 **Checkpoint:** `pnpm test` e `pnpm build` na raiz.

**Verificação pelo usuário:** a tela inicial mostra os números e a agenda de hoje batendo com as reservas cadastradas.

---

## Fase 7 — Menu, Seed de Demonstração e Acabamento

> **Contexto:** Seções 7.4 e 8 da spec; `sidebar-menu.config.ts`; `sidebar-icon.component.ts`; `database/seed/seed.service.ts`; `.env.example`.

- [ ] 7.1 Sidebar final: Início, grupo **Espaços** (Reservas, Salas) e grupo Administração. Remover o grupo Catálogo. Adicionar os ícones `calendar` e `building`. Atualizar o spec da sidebar se existir teste dependente.
- [ ] 7.2 Seed de demonstração idempotente controlado por `SEED_DEMO=true` (perfil Professor, usuário professor, 6 salas, 8 reservas relativas à data atual). Documentar `SEED_DEMO` em `apps/backend/.env.example`. **Teste:** `should not duplicate demo data when run twice`.
- [ ] 7.3 Atualizar o `README.md` com uma seção curta "Sistema de Reserva de Salas": o que faz, como rodar, usuários de demonstração.
- [ ] 7.4 **Checkpoint final:** `pnpm test`, `pnpm build` e `pnpm lint` na raiz, todos sem erros.

**Verificação pelo usuário:**
1. Apagar o arquivo `database.sqlite`, rodar com `SEED_DEMO=true` e entrar como admin: salas e reservas de exemplo aparecem.
2. Entrar como `professor@ueg.br`: o menu mostra apenas Início, Reservas e Salas; consegue reservar; **não** consegue editar a reserva de outra pessoa.
