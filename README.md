# Agenda de Salas UEG — Sistema de Reserva de Salas e Laboratórios

Este repositório implementa o **Sistema de Reserva de Salas e Laboratórios da UEG**, construído sobre um monorepo com **NestJS 11** no backend, **Angular 21** no frontend, banco SQLite com TypeORM e autenticação JWT com controle de acesso por perfis e permissões.

---

## 🏫 Sistema de Reserva de Salas

### O que o sistema faz
- **Gestão de Salas e Laboratórios (`/salas`)**: cadastro completo de espaços (nome, bloco, tipo, capacidade, recursos e observações), impedindo nomes duplicados no mesmo bloco e bloqueando inativação ou exclusão de salas que possuam reservas futuras confirmadas.
- **Reserva de Salas (`/reservas`)**: agendamento por data e faixa de horário em blocos de 30 minutos (`07:00` às `23:00`), validando automaticamente conflitos de horário, datas/horários passados, capacidade máxima da sala e permissão de dono da reserva (apenas o autor ou quem possui `reservas:gerenciar-todas` pode alterar ou excluir). Cancelamentos são feitos alterando o status para **Cancelada**, liberando o horário.
- **Painel Inicial (`/dashboard`)**: mostra os cartões de **Reservas hoje**, **Salas livres agora** e **Salas ativas**, a **Agenda de hoje** e o ranking das **5 salas mais reservadas no mês**.

### Como rodar do zero
1. Instale as dependências na raiz do repositório:
   ```bash
   pnpm install
   ```
2. Crie o arquivo de ambiente do backend copiando o exemplo:
   ```bash
   cp apps/backend/.env.example apps/backend/.env
   ```
3. Inicie o backend e o frontend em paralelo:
   ```bash
   pnpm dev
   ```
   - Frontend Angular: `http://localhost:4200`
   - Documentação da API (Swagger): `http://localhost:3000/api/docs`

### Ativar dados de demonstração e reiniciar o banco
- Para criar automaticamente o perfil **Professor**, o usuário professor, 6 salas e 8 reservas de exemplo (relativas à data atual, incluindo uma em andamento), defina `SEED_DEMO=true` em `apps/backend/.env` antes de iniciar o sistema.
- Para limpar todos os dados e reiniciar o banco do zero, pare o servidor, apague o arquivo `apps/backend/database.sqlite` e execute `pnpm dev` novamente.

### Usuários de demonstração (quando `SEED_DEMO=true`)
| Perfil | E-mail | Senha | Permissões principais |
| :--- | :--- | :--- | :--- |
| **Administrador** | `admin@ueg.br` | `admin123` | Acesso total (usuários, perfis, salas e todas as reservas) |
| **Professor** | `professor@ueg.br` | `prof123` | Consultar salas, listar/criar reservas e alterar apenas suas próprias reservas |

> **Observação sobre o template:** Os módulos `Filmes` e `Categorias` do backend foram mantidos do template do professor porque servem de base para os testes de integração do motor de CRUD.

---

## 📌 Como Usar como Stub/Starter Project

Para utilizar este projeto como ponto de partida para um novo repositório:

### Passo 1: Clonar o Repositório Base
Clone o repositório especificando a branch desejada e a pasta destino do seu novo projeto:
```bash
git clone -b clean-project-AI-workflow --single-branch https://github.com/GuilianoRangel/UEG-CET-PROGWEB1-20261-monorepo-ueg.git meu-novo-projeto
cd meu-novo-projeto
```

### Passo 2: Inicializar o seu Próprio Repositório Git
Você tem duas opções dependendo de como deseja gerenciar o histórico:

#### Opção A: Começar um Histórico Limpo (Recomendado)
Se deseja remover o histórico de commits deste template e iniciar do zero:
```bash
# Remove a pasta .git existente
rm -rf .git

# Inicializa um novo repositório
git init

# Adiciona todos os arquivos do stub
git add .
git commit -m "chore: initial commit from stub template"

# Conecta ao seu novo repositório remoto
git remote add origin <URL_DO_SEU_NOVO_REPOSITORIO>
git branch -M main
git push -u origin main
```

#### Opção B: Manter o Histórico e Rastrear Atualizações (Recomendado)
Se você deseja manter o histórico do template para poder puxar futuras atualizações e melhorias deste stub utilizando comandos de merge:

```bash
# 1. Renomeie a branch atual do template local para 'template-base' (servirá para rastrear atualizações)
git branch -m clean-project-AI-workflow template-base

# 2. Crie e acesse a sua branch principal de desenvolvimento (ex: main)
git checkout -b main

# 3. Remova o remote 'origin' antigo (aponta para o stub) e adicione o seu novo repositório
git remote remove origin
git remote add origin <URL_DO_SEU_NOVO_REPOSITORIO>

# 4. Adicione o repositório original do stub como 'upstream' para receber atualizações futuras
git remote add upstream https://github.com/GuilianoRangel/UEG-CET-PROGWEB1-20261-monorepo-ueg.git

# 5. Envie ambas as branches para o seu novo repositório
git push -u origin main
git push -u origin template-base
```

Dessa forma, você poderá utilizar o script automatizado `scripts/update-template.sh` para puxar atualizações futuras do stub diretamente para a sua branch de trabalho. Veja mais detalhes no guia [docs/template-update.md](file:///home/guiliano/workspace/monorepo-ueg2/docs/template-update.md).

---


## 🛠️ Stack Tecnológico

O ecossistema do monorepo é construído com as seguintes tecnologias de ponta:

* **Gerenciamento de Monorepo**: `pnpm workspaces` + **Turborepo** (orquestração rápida de tarefas e cache)
* **Backend**: **NestJS 11** (TypeScript, SQLite com TypeORM, Passport JWT, Bcrypt, Nodemailer)
* **Frontend**: **Angular 21** (Standalone Components, **TailwindCSS v4**, **Signals** e **computed** signals)
* **Testes (TDD)**: **Jest** (Backend) e **Vitest** (Frontend com TestBed)

---

## 📁 Estrutura do Projeto

O repositório adota a estrutura padrão de workspaces:

```
├── apps/
│   ├── backend/           # API REST modular desenvolvida em NestJS 11
│   └── frontend/          # Aplicação Web SPA desenvolvida em Angular 21
├── packages/              # Pacotes e configurações compartilhados do monorepo
│   ├── eslint-config/     # Padrões de análise estática e linting
│   ├── typescript-config/ # Configurações Typescript compartilhadas
│   └── utils/             # Funções utilitárias compartilhadas
├── specs/                 # Especificações técnicas e planos do sistema
│   ├── auth.md            # Especificação de requisitos da autenticação
│   ├── arquitetura.md     # Detalhes de arquitetura, fluxos Mermaid e Signals
│   └── plan/              # Planos de implementação passo a passo
├── docs/                  # Documentação do projeto e guias
│   ├── migrations.md      # Guia de migrations TypeORM e recriação do banco
│   ├── smtp-config.md     # Configuração de envio de e-mails
│   └── template-update.md # Guia de atualização a partir do template (stub)
├── scripts/               # Scripts utilitários de automação
│   └── update-template.sh # Script para mesclar atualizações do template upstream
├── .agents/               # Instruções críticas, regras de codificação e skills para IA
└── AGENT.md               # Guia de governança de Inteligência Artificial
```

---

## ⚙️ Pré-requisitos de Desenvolvimento

Antes de rodar o projeto localmente, certifique-se de possuir instalado em sua máquina:
1. **Node.js**: Recomendado a versão LTS estável. O monorepo possui suporte ao **NVM** (Node Version Manager) para controle de versões.
2. **PNPM**: Gerenciador de pacotes rápido e eficiente (v9.0.0 ou superior). Instale globalmente com `npm i -g pnpm`.

---

## 🚀 Como Iniciar (Primeiros Passos)

Siga os passos abaixo para preparar seu ambiente local:

### 1. Clonar o repositório
```bash
git clone https://github.com/GuilianoRangel/UEG-CET-PROGWEB1-20261-monorepo-ueg.git
cd monorepo-ueg2
```

### 2. Configurar o Ambiente de Versão do Node (NVM)
Caso possua o NVM instalado, ative o ambiente do repositório:
```bash
nvm use
```

### 3. Instalar Dependências do Monorepo
Instale todos os pacotes das aplicações (`apps`) e pacotes internos (`packages`) em uma única operação eficiente:
```bash
pnpm install
```

### 4. Iniciar o Ambiente de Desenvolvimento
```bash
pnpm dev
```
Ao iniciar, o backend executará automaticamente as migrations pendentes e criará de forma idempotente o **perfil Administrador**, o **perfil Usuário Padrão** e o **usuário administrador inicial** caso não existam:

| Campo | Valor / Configuração |
| :--- | :--- |
| E-mail | `admin@ueg.br` (configurável via `ADMIN_EMAIL`) |
| Senha | `admin123` (configurável via `ADMIN_PASSWORD`) |
| Perfil | `Administrador` (contém todas as permissões exceto `DADOS_SENSIVEIS`) |

> ⚠️ **Configuração de Segurança Obrigatória:**
> - `JWT_SECRET`: Obrigatória. Em produção, defina uma chave forte (sem valor padrão).
> - `ADMIN_PASSWORD`: Altere a senha padrão do admin antes de qualquer deploy em ambiente público.

---

## 🗄️ Migrations do Banco de Dados

O banco de dados SQLite é versionado através das migrations do TypeORM.

| Comando | Descrição |
| :--- | :--- |
| `pnpm --filter backend migration:run` | Executa todas as migrations pendentes |
| `pnpm --filter backend migration:revert` | Reverte a última migration aplicada |
| `pnpm --filter backend migration:generate -- <caminho>` | Gera uma nova migration baseada nas diferenças das entidades |

---

## 💻 Comandos Úteis do Workspace

Graças à integração do Turborepo, você pode executar tarefas globais a partir do diretório raiz:

| Comando | Descrição |
| :--- | :--- |
| `pnpm build` | Compila o backend e o frontend simultaneamente sem erros de type-check |
| `pnpm dev` | Inicia o backend (NestJS) e frontend (Angular) em paralelo com hot-reload ativo |
| `pnpm test` | Executa toda a suíte de testes unitários do monorepo (Jest no back, Vitest no front) |
| `pnpm lint` | Executa a varredura de erros de formatação e análise estática nos códigos |

### 🎯 Executando Comandos Filtrados (Por Aplicação)

Se você preferir atuar de forma focada em apenas um dos projetos, utilize os filtros do `pnpm`:

* **Apenas no Backend (NestJS)**:
  * Iniciar em desenvolvimento: `pnpm --filter backend dev`
  * Rodar testes unitários (Jest): `pnpm --filter backend test`
  * Compilar aplicação: `pnpm --filter backend build`

* **Apenas no Frontend (Angular)**:
  * Iniciar em desenvolvimento: `pnpm --filter frontend dev`
  * Rodar testes unitários (Vitest): `pnpm --filter frontend test`
  * Compilar aplicação: `pnpm --filter frontend build`

---

## 🐳 Deploy em Produção com Docker (VPS)

O projeto possui suporte a **Docker Compose** preparado para publicação em VPS, expondo **apenas o frontend (Nginx)** publicamente e mantendo o **backend (NestJS)** isolado na rede interna dos containers.

### Arquitetura de Rede e Proxy Reverso

- **Frontend (`${APP_NAME:-ueg-arquitetura}-frontend`)**: único serviço com porta publicada no host (`FRONTEND_PORT`, padrão `80`). Serve o build de produção do Angular (`apiUrl: '/api'`) e atua como proxy reverso via [apps/frontend/nginx.conf](apps/frontend/nginx.conf):
  - `/api/*` → encaminhado para `http://${BACKEND_HOST}:3000/` (removendo o prefixo `/api` para evitar conflito com as rotas da SPA como `/users`, `/perfis`, `/categorias` e `/filmes`).
  - `/api/docs` → encaminhado para o Swagger UI do backend mantendo o prefixo `/api/docs`.
  - Demais rotas → atendidas pela SPA Angular (`try_files $uri $uri/ /index.html`).
- **Backend (`${APP_NAME:-ueg-arquitetura}-backend`)**: acessível apenas internamente na porta `3000` (`expose`), com `healthcheck` nativo e persistência do banco SQLite e logs no volume `sqlite_data` (`/data`).

### Passo a Passo para Subir no VPS

1. **Configure as variáveis de ambiente** na raiz do repositório a partir de [.env.docker.example](.env.docker.example):
   ```bash
   cp .env.docker.example .env
   ```
   Edite o arquivo `.env` definindo principalmente:
   - `APP_NAME`: prefixo dos containers (`<APP_NAME>-backend` e `<APP_NAME>-frontend`).
   - `FRONTEND_PORT`: porta pública exposta pelo Nginx (ex.: `80` ou outra porta atrás de um proxy SSL do host).
   - `JWT_SECRET` e `ADMIN_PASSWORD`: segredos fortes de produção.
   - `FRONTEND_URL` e `CORS_ORIGIN`: URL pública da aplicação (usada nos links de recuperação de senha e CORS).

2. **Construa e inicie os containers**:
   ```bash
   docker compose up -d --build
   ```
   *(Caso utilize um arquivo com outro nome, como `.env.docker`, execute `docker compose --env-file .env.docker up -d --build`.)*

3. **Comandos úteis de operação**:
   ```bash
   docker compose ps          # Verifica status, healthcheck e portas expostas
   docker compose logs -f     # Acompanha os logs dos containers
   docker compose down        # Para e remove os containers (mantendo o volume sqlite_data)
   ```

---

## 🛡️ Diretrizes de Qualidade e Governança de Código

Se você é um desenvolvedor humano ou um agente de Inteligência Artificial (IA), você **DEVE** seguir rigorosamente as regras abaixo:

1. **🚫 Sem `any` no TypeScript**: O uso de `any` está **terminantemente proibido** sob qualquer pretexto. Todas as assinaturas de métodos, retornos, controladores, serviços, guards e variáveis devem ser explicitamente e fortemente tipados.
2. **🧪 100% Cobertura em Testes (TDD)**: Toda alteração ou nova funcionalidade deve ser suportada por testes unitários correspondentes que garantam regressão zero.
3. **📚 Leitura Prévia de Governança**: Antes de iniciar uma sessão ou gerar planos de ação, consulte obrigatoriamente:
   - [AGENT.md](file:///home/guiliano/workspace/monorepo-ueg2/AGENT.md) — Regras e Skills de IA.
   - [specs/arquitetura.md](file:///home/guiliano/workspace/monorepo-ueg2/specs/arquitetura.md) — Fluxos de Segurança, tipagens corretas e reatividade baseada em Angular Signals.
