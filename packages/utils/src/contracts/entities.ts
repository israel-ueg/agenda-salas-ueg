export interface PerfilDto {
  id: string;
  nome: string;
  ativo: boolean;
  roles: string[];
  sistema: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  ultimoUsuarioId: string | null;
}

export interface CategoriaDto {
  id: string;
  nome: string;
  ativo: boolean;
  valor: number | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  ultimoUsuarioId: string | null;
}

export interface UserDto {
  id: string;
  email: string;
  nome: string;
  ativo: boolean;
  perfis: PerfilDto[];
  version: number;
  createdAt: string;
  updatedAt: string;
  ultimoUsuarioId: string | null;
}

export interface UserRolesResponse {
  roles: string[];
}

export const FILME_GENEROS = [
  "Ação",
  "Aventura",
  "Animação",
  "Comédia",
  "Crime",
  "Documentário",
  "Drama",
  "Fantasia",
  "Ficção Científica",
  "Musical",
  "Romance",
  "Suspense",
  "Terror",
] as const;

export type FilmeGenero = (typeof FILME_GENEROS)[number];

export interface FilmeDto {
  id: string;
  titulo: string;
  ano: number;
  diretor: string;
  duracao: number;
  sinopse: string;
  generos: string[];
  ativo: boolean;
  categorias: CategoriaDto[];
  categoriaIds: string[];
  version: number;
  createdAt: string;
  updatedAt: string;
  ultimoUsuarioId: string | null;
}

export const SALA_TIPOS = [
  "Sala de aula",
  "Laboratório de informática",
  "Laboratório",
  "Auditório",
  "Sala de reunião",
] as const;
export type SalaTipo = (typeof SALA_TIPOS)[number];

export const SALA_RECURSOS = [
  "Projetor",
  "Ar-condicionado",
  "Computadores",
  "Quadro branco",
  "Caixa de som",
  "Acessibilidade",
] as const;
export type SalaRecurso = (typeof SALA_RECURSOS)[number];

export const RESERVA_FINALIDADES = [
  "Aula",
  "Aula prática",
  "Prova",
  "Reunião",
  "Evento",
  "Defesa de TCC",
  "Outro",
] as const;
export type ReservaFinalidade = (typeof RESERVA_FINALIDADES)[number];

export const RESERVA_STATUS = ["Confirmada", "Cancelada"] as const;
export type ReservaStatus = (typeof RESERVA_STATUS)[number];

function gerarHorarios(
  inicio: string,
  fim: string,
  passoMinutos: number,
): string[] {
  const [hIni, mIni] = inicio.split(":").map(Number);
  const [hFim, mFim] = fim.split(":").map(Number);
  const inicioTotal = hIni * 60 + mIni;
  const fimTotal = hFim * 60 + mFim;
  const result: string[] = [];

  for (let min = inicioTotal; min <= fimTotal; min += passoMinutos) {
    const h = String(Math.floor(min / 60)).padStart(2, "0");
    const m = String(min % 60).padStart(2, "0");
    result.push(`${h}:${m}`);
  }

  return result;
}

export const HORARIOS_RESERVA: readonly string[] = gerarHorarios(
  "07:00",
  "23:00",
  30,
);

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
  sala?: Pick<SalaDto, "id" | "nome" | "bloco" | "capacidade">;
  solicitanteId: string;
  solicitanteNome: string;
  data: string;
  horaInicio: string;
  horaFim: string;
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
  data: string;
  totalSalasAtivas: number;
  totalReservasHoje: number;
  salasLivresAgora: number;
  agendaHoje: AgendaItemDto[];
  salasMaisReservadasMes: SalaUsoDto[];
}
