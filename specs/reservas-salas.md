# Especificação: Sistema de Reserva de Salas e Laboratórios (`salas` e `reservas`)

> **Status:** APROVADA PARA PLANEJAMENTO. Todas as decisões de escopo foram tomadas pelo usuário.
> **Plano técnico:** [specs/plan/reservas-salas-plan.md](plan/reservas-salas-plan.md)
> **Documentos relacionados:** [specs/arquitetura.md](arquitetura.md), [specs/crud-generico.md](crud-generico.md), [specs/crud-generico-frontend.md](crud-generico-frontend.md), [specs/design-system.md](design-system.md), [specs/filmes.md](filmes.md) (caso de uso de referência)

---

## 1. Visão Geral

### 1.1 Problema
No campus, salas de aula, laboratórios e auditórios são reservados por papel, mensagens ou combinação verbal. Isso gera dois professores marcados para a mesma sala no mesmo horário, laboratórios ocupados sem registro e nenhuma visibilidade sobre o uso dos espaços.

### 1.2 Público
Coordenação de curso, professores e centro acadêmico de uma unidade da UEG.

### 1.3 Histórias de Usuário
- **Como** coordenação (perfil Administrador), **quero** cadastrar e manter as salas e laboratórios do campus, **para** que fiquem disponíveis para reserva com informações de capacidade e recursos.
- **Como** professor (perfil Professor), **quero** reservar uma sala para uma data e faixa de horário, **para** garantir o espaço da minha aula, prova, reunião ou evento sem conflitos.
- **Como** qualquer usuário autenticado, **quero** ver no painel inicial a agenda do dia e as salas livres agora, **para** saber rapidamente o que está ocupado.

### 1.4 Atores e Permissões (RBAC)
| Ator | Perfil | Roles |
| :--- | :--- | :--- |
| Coordenação | `Administrador` (já existe) | Todas, incluindo `reservas:gerenciar-todas` |
| Professor | `Professor` (novo, criado pelo seed de demonstração) | `salas:read`, `reservas:read`, `reservas:create`, `reservas:update` |

### 1.5 Escopo desta Entrega
| Item | Incluído |
| :--- | :---: |
| Contratos compartilhados em `@repo/utils` (constantes, DTOs de leitura e códigos de erro) | ✅ |
| CRUD de **Salas** (backend + frontend) usando o CRUD genérico | ✅ |
| CRUD de **Reservas** (backend + frontend) usando o CRUD genérico, com regras de negócio | ✅ |
| Proteção de sala com reservas futuras (não pode ser inativada nem excluída) | ✅ |
| Endpoint de resumo do painel (`GET /dashboard/resumo`) e novo `DashboardComponent` | ✅ |
| Itens de menu "Salas" e "Reservas"; grupo "Catálogo" (Filmes/Categorias) oculto da sidebar | ✅ |
| Seed de demonstração opcional (`SEED_DEMO=true`) com perfil Professor, usuário professor, salas e reservas | ✅ |
| Envio de e-mail de confirmação, reservas recorrentes, calendário visual semanal, deploy | ❌ (fora do escopo) |

---

## 2. Decisões de Escopo Consolidadas

1. **Responsável pela reserva = usuário logado.** Não existe cadastro separado de responsáveis. O backend preenche automaticamente `solicitanteId` e `solicitanteNome` a partir do usuário autenticado (`ctx.user`) no hook de criação. Esses campos **não** fazem parte do DTO de entrada. O nome é copiado (desnormalizado) para evitar carregar a entidade `User`, que contém o hash de senha.
2. **Horários em blocos de 30 minutos, via seleção.** `horaInicio` e `horaFim` são strings `HH:mm` escolhidas de uma lista estática (`HORARIOS_RESERVA`, de `07:00` a `23:00`, a cada 30 min). Assim **não é necessário criar um novo tipo de input** no formulário genérico: usa-se `inputType: 'select'` com `optionsStatic`.
3. **Data como texto `YYYY-MM-DD`.** Coluna `varchar(10)` para evitar problemas de fuso horário do SQLite. No formulário usa-se `inputType: 'date'`.
4. **Cancelamento = mudança de status.** A reserva tem `status` (`Confirmada` | `Cancelada`). Cancelar é editar o status para `Cancelada`. Reservas canceladas **não** contam para conflito de horário. A exclusão (`DELETE`) continua existindo como soft delete.
5. **Listas estáticas como texto legível**, no mesmo padrão de `FILME_GENEROS`: tipos de sala, recursos, finalidades e status são guardados com o próprio rótulo (ex.: `'Laboratório de informática'`).
6. **Sala inativa não pode ser reservada.** Isso já é coberto automaticamente pelo `CrudService` (validação `INACTIVE_OPTION_NOT_ALLOWED`) quando a entidade `Sala` usa `@EntityStatus()` no campo `ativo` e o campo `salaId` do DTO declara `optionsEndpoint: '/salas'`. **Não reimplementar.**
7. **Filmes e Categorias permanecem no código** (como referência e para não quebrar testes), mas o grupo "Catálogo" é removido da sidebar. As rotas podem permanecer.

---

## 3. Contratos Compartilhados (`@repo/utils`)

### 3.1 Constantes e tipos (`packages/utils/src/contracts/entities.ts`)
```typescript
export const SALA_TIPOS = [
  'Sala de aula',
  'Laboratório de informática',
  'Laboratório',
  'Auditório',
  'Sala de reunião',
] as const;
export type SalaTipo = (typeof SALA_TIPOS)[number];

export const SALA_RECURSOS = [
  'Projetor',
  'Ar-condicionado',
  'Computadores',
  'Quadro branco',
  'Caixa de som',
  'Acessibilidade',
] as const;
export type SalaRecurso = (typeof SALA_RECURSOS)[number];

export const RESERVA_FINALIDADES = [
  'Aula',
  'Aula prática',
  'Prova',
  'Reunião',
  'Evento',
  'Defesa de TCC',
  'Outro',
] as const;
export type ReservaFinalidade = (typeof RESERVA_FINALIDADES)[number];

export const RESERVA_STATUS = ['Confirmada', 'Cancelada'] as const;
export type ReservaStatus = (typeof RESERVA_STATUS)[number];

// '07:00', '07:30', ..., '22:30', '23:00'
export const HORARIOS_RESERVA: readonly string[] = gerarHorarios('07:00', '23:00', 30);
```
> `gerarHorarios` pode ser uma função interna do arquivo ou a lista pode ser escrita literalmente. O importante é o resultado: 33 strings `HH:mm` em ordem crescente.

### 3.2 DTOs de leitura
```typescript
export interface SalaDto {
  id: string;
  nome: string;
  bloco: string;
  tipo: SalaTipo;
  capacidade: number;
  recursos: SalaRecurso[];
  observacoes: string | null;
  ativo: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReservaDto {
  id: string;
  salaId: string;
  sala?: Pick<SalaDto, 'id' | 'nome' | 'bloco' | 'capacidade'>;
  solicitanteId: string;
  solicitanteNome: string;
  data: string;        // 'YYYY-MM-DD'
  horaInicio: string;  // 'HH:mm'
  horaFim: string;     // 'HH:mm'
  finalidade: ReservaFinalidade;
  descricao: string;
  quantidadePessoas: number;
  status: ReservaStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface AgendaItemDto {
  reservaId: string;
  salaNome: string;
  horaInicio: string;
  horaFim: string;
  finalidade: ReservaFinalidade;
  descricao: string;
  solicitanteNome: string;
}

export interface SalaUsoDto {
  salaId: string;
  salaNome: string;
  totalReservas: number;
}

export interface DashboardResumoDto {
  data: string;                       // dia de referência 'YYYY-MM-DD'
  totalSalasAtivas: number;
  totalReservasHoje: number;
  salasLivresAgora: number;
  agendaHoje: AgendaItemDto[];        // reservas confirmadas de hoje, ordenadas por horaInicio
  salasMaisReservadasMes: SalaUsoDto[]; // top 5 do mês corrente, reservas confirmadas
}
```

### 3.3 Códigos de erro (`packages/utils/src/contracts/error-codes.ts`)
| Código | HTTP | Campo | Mensagem |
| :--- | :---: | :--- | :--- |
| `SALA_NOME_EXISTS` | 409 | `nome` | Já existe uma sala ativa com este nome neste bloco |
| `SALA_COM_RESERVAS_FUTURAS` | 409 | `ativo` | Esta sala possui reservas futuras confirmadas e não pode ser inativada ou excluída |
| `RESERVA_HORARIO_INVALIDO` | 400 | `horaFim` | O horário de término deve ser posterior ao horário de início |
| `RESERVA_DATA_PASSADA` | 400 | `data` | Não é possível reservar uma data ou horário que já passou |
| `RESERVA_CONFLITO_HORARIO` | 409 | `horaInicio` | Esta sala já está reservada neste horário (mensagem deve citar o horário e o solicitante da reserva existente) |
| `RESERVA_CAPACIDADE_EXCEDIDA` | 400 | `quantidadePessoas` | A quantidade de pessoas excede a capacidade da sala (N lugares) |
| `RESERVA_SEM_PERMISSAO` | 403 | — | Você só pode alterar ou excluir as suas próprias reservas |

### 3.4 Role transversal
- `reservas:gerenciar-todas`: permite editar e excluir reservas de outros usuários. Deve ser registrada no `RolesCatalog` (mesmo mecanismo usado para `global:dados-sensiveis` em `permissions.module.ts`) para ser sincronizada e vinculada automaticamente ao perfil Administrador.

---

## 4. Modelagem de Dados (Backend)

### 4.1 Entidade `Sala` (tabela `salas`, estende `BaseEntity`)
| Campo | Tipo coluna | Regras |
| :--- | :--- | :--- |
| `nome` | `varchar(100)` | Obrigatório. Ex.: "Sala 101", "Lab 2" |
| `bloco` | `varchar(50)` | Obrigatório. Ex.: "Bloco A" |
| `tipo` | `varchar(50)` | Obrigatório, um de `SALA_TIPOS` |
| `capacidade` | `integer` | Obrigatório, inteiro entre 1 e 500 |
| `recursos` | `simple-json` (`string[]`) | Opcional (pode ser lista vazia), itens de `SALA_RECURSOS` |
| `observacoes` | `text`, nullable | Opcional, até 500 caracteres |
| `ativo` | `boolean`, default `true` | Decorado com `@EntityStatus()` |

Índice único parcial: `(nome, bloco) WHERE "deletedAt" IS NULL`.

### 4.2 Entidade `Reserva` (tabela `reservas`, estende `BaseEntity`)
| Campo | Tipo coluna | Regras |
| :--- | :--- | :--- |
| `salaId` | `varchar(36)` | Obrigatório, UUID de sala ativa |
| `sala` | `@ManyToOne(() => Sala)` + `@JoinColumn({ name: 'salaId' })` | Carregada via `relations: ['sala']` |
| `solicitanteId` | `varchar(36)` | Preenchido pelo backend com `ctx.user.id` |
| `solicitanteNome` | `varchar(150)` | Preenchido pelo backend com `ctx.user.nome` |
| `data` | `varchar(10)` | `YYYY-MM-DD` |
| `horaInicio` | `varchar(5)` | Um de `HORARIOS_RESERVA` |
| `horaFim` | `varchar(5)` | Um de `HORARIOS_RESERVA` |
| `finalidade` | `varchar(50)` | Um de `RESERVA_FINALIDADES` |
| `descricao` | `varchar(200)` | Obrigatório. Ex.: "Prova de Estrutura de Dados – 3º período" |
| `quantidadePessoas` | `integer` | Obrigatório, ≥ 1 |
| `status` | `varchar(20)`, default `'Confirmada'` | Um de `RESERVA_STATUS` |

Índices: `(salaId, data)` para acelerar a verificação de conflito; FK `salaId → salas.id`.

---

## 5. Regras de Negócio (implementadas como hooks/validadores nomeados)

### 5.1 Salas (`SalasService`)
- **RN-S1 Nome único por bloco**: não permitir duas salas não excluídas com o mesmo `nome` (case-insensitive) no mesmo `bloco`. Na atualização, ignorar o próprio registro. → `SALA_NOME_EXISTS`.
- **RN-S2 Sala com reservas futuras**: ao **inativar** (`update` com `ativo: false`) ou **excluir** (`remove`) uma sala, bloquear se existir ao menos uma reserva `Confirmada`, não excluída, com `data` maior ou igual a hoje. → `SALA_COM_RESERVAS_FUTURAS`.

### 5.2 Reservas (`ReservasService`)
- **RN-R1 Preencher solicitante** (before hook de `create`): `solicitanteId = ctx.user.id`, `solicitanteNome = ctx.user.nome`; `status` default `'Confirmada'`.
- **RN-R2 Horário válido**: `horaFim` deve ser estritamente maior que `horaInicio` (comparação de strings `HH:mm` funciona). → `RESERVA_HORARIO_INVALIDO`.
- **RN-R3 Sem data passada**: a combinação `data + horaInicio` deve ser posterior ao momento atual. Na atualização, aplicar apenas se `data`, `horaInicio` ou `horaFim` forem alterados e o status resultante for `Confirmada` (cancelar uma reserva passada é permitido). → `RESERVA_DATA_PASSADA`.
- **RN-R4 Conflito de horário (regra principal)**: não permitir reserva `Confirmada` se já existir outra reserva `Confirmada`, não excluída, na mesma `salaId` e mesma `data`, cujos horários se sobreponham. Dois intervalos se sobrepõem quando `novoInicio < existenteFim && novoFim > existenteInicio`. Reservas que terminam exatamente quando a outra começa **não** conflitam (ex.: 08:00–10:00 e 10:00–12:00 são permitidas). Na atualização, usar os valores finais (input mesclado com o registro existente) e ignorar o próprio registro. → `RESERVA_CONFLITO_HORARIO`.
- **RN-R5 Capacidade**: `quantidadePessoas` ≤ `sala.capacidade`. → `RESERVA_CAPACIDADE_EXCEDIDA`.
- **RN-R6 Dono da reserva**: em `update` e `remove`, se `existing.solicitanteId !== ctx.user.id` e o usuário não possuir a role `reservas:gerenciar-todas` (`ctx.userRoles`), bloquear. → `RESERVA_SEM_PERMISSAO` (403).
- **RN-R7 Sala ativa**: coberto automaticamente pelo CRUD genérico (ver Decisão 6).

> As validações rodam dentro da transação serializada do `CrudService` (mutex do SQLite), o que evita que duas reservas simultâneas passem pela verificação de conflito ao mesmo tempo.

---

## 6. API

Rotas geradas pelo `createCrudController` para `salas` e `reservas` (`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`, `GET /meta`, `/meta/filters`, `/meta/form`), protegidas por `<recurso>:<acao>`.

Rota customizada:
| Método | Rota | Role | Retorno |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard/resumo` | `reservas:read` | `DashboardResumoDto` |

"Salas livres agora" = salas ativas sem reserva `Confirmada` hoje cujo intervalo contenha o horário atual (`horaInicio <= agora < horaFim`).

---

## 7. Requisitos de UI/UX (Frontend)

### 7.1 Página Salas (`/salas`, `roleGuard('salas:read')`)
`GenericCrudPageComponent` com colunas: Nome, Bloco, Tipo, Capacidade (formatada "40 lugares"), Recursos (badges), Status (Ativa/Inativa). Filtros rápidos: nome, bloco, tipo, status.

### 7.2 Página Reservas (`/reservas`, `roleGuard('reservas:read')`)
`GenericCrudPageComponent` com colunas: Data (formatada `dd/MM/yyyy` via `formatter` de texto, sem conversão de fuso horário), Horário (`08:00 – 10:00`), Sala (`sala.nome`), Finalidade (badge), Descrição, Solicitante, Status (badge: Confirmada = success, Cancelada = secondary). Ordenação padrão: `data` e `horaInicio` crescentes (`initialSorts`). Filtros rápidos: data (`type: 'string'` e `controlType: 'date'`), sala, status; avançados: finalidade.

Formulário (gerado por `@FormFieldMeta`): Sala (select com `/salas`), Data (date), Início e Fim (select com `HORARIOS_RESERVA`), Finalidade (select), Descrição (text), Quantidade de pessoas (number), Status (select, apenas no formulário de edição ou com default `Confirmada`). Erros de regra de negócio devem aparecer no campo indicado na tabela 3.3.

### 7.3 Painel inicial (`/dashboard`)
Substituir o conteúdo de boas-vindas atual por:
- Saudação com o nome do usuário (manter).
- 3 cartões numéricos (`ui-card`): **Reservas hoje**, **Salas livres agora**, **Salas ativas**.
- Lista **Agenda de hoje**: horário, sala, finalidade, descrição e solicitante; estado vazio "Nenhuma reserva para hoje".
- Lista **Salas mais reservadas no mês**: até 5 itens com uma barra horizontal proporcional (Tailwind, sem biblioteca de gráficos).
- Botão **Nova reserva** que leva a `/reservas`.
- Estados de carregando, erro e vazio, como exige o padrão do projeto.

### 7.4 Sidebar
Novo grupo **Espaços** com "Reservas" (ícone `calendar`) e "Salas" (ícone `building`), além de "Início". Remover o grupo "Catálogo". Os ícones novos devem ser adicionados em `SidebarIconName` e `SidebarIconComponent`.

---

## 8. Dados de Demonstração (seed opcional)

Executado somente quando `SEED_DEMO=true`, de forma idempotente (não duplica se já existir):
- Perfil **Professor** com as roles da seção 1.4.
- Usuário `professor@ueg.br` / senha `prof123`, nome "Prof. Ana Souza", ativo, perfil Professor.
- 6 salas: Sala 101 e Sala 102 (Bloco A, sala de aula, 40 lugares), Lab 1 e Lab 2 (Bloco B, laboratório de informática, 30 lugares, com computadores e projetor), Auditório (Bloco C, 120 lugares), Sala de Reuniões (Bloco A, 12 lugares).
- 8 reservas distribuídas entre hoje e os próximos 5 dias, incluindo ao menos 3 para hoje e 1 cancelada.
