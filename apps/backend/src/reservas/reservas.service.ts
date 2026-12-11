import { HttpStatus, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import {
  ERROR_CODES,
  RESERVAS_GERENCIAR_TODAS_ROLE,
  ReservaStatus,
} from '@repo/utils';
import { CrudService, CrudDeps } from '../common/crud/crud.service';
import { CrudContext } from '../common/crud/crud.types';
import { BusinessException } from '../common/exceptions/business.exception';
import { Sala } from '../salas/entities/sala.entity';
import { Reserva } from './entities/reserva.entity';
import { CreateReservaDto, UpdateReservaDto } from './dto/reserva.dto';
import { reservaCrudConfig } from './reserva.config';

type CreateReservaInputComSolicitante = CreateReservaDto & {
  solicitanteId?: string;
  solicitanteNome?: string;
};

@Injectable()
export class ReservasService extends CrudService<
  Reserva,
  CreateReservaDto,
  UpdateReservaDto
> {
  constructor(deps: CrudDeps) {
    super(deps, reservaCrudConfig);

    // 1. Before hook: preencher solicitante e status padrão
    this.addBeforeHook('create', (ctx) => this.prepararDadosCreate(ctx));

    // 2. Validators: dono da reserva (RN-R6)
    this.addValidator('update', (ctx) => this.validarDonoReservaUpdate(ctx));
    this.addValidator('remove', (ctx) => this.validarDonoReservaRemove(ctx));

    // 3. Validators: horário válido (RN-R2)
    this.addValidator('create', (ctx) => this.validarHorarioValidoCreate(ctx));
    this.addValidator('update', (ctx) => this.validarHorarioValidoUpdate(ctx));

    // 4. Validators: sem data passada (RN-R3)
    this.addValidator('create', (ctx) => this.validarDataNaoPassadaCreate(ctx));
    this.addValidator('update', (ctx) => this.validarDataNaoPassadaUpdate(ctx));

    // 5. Validators: capacidade da sala (RN-R5)
    this.addValidator('create', (ctx) => this.validarCapacidadeSalaCreate(ctx));
    this.addValidator('update', (ctx) => this.validarCapacidadeSalaUpdate(ctx));

    // 6. Validators: conflito de horário (RN-R4)
    this.addValidator('create', (ctx) =>
      this.validarConflitoHorarioCreate(ctx),
    );
    this.addValidator('update', (ctx) =>
      this.validarConflitoHorarioUpdate(ctx),
    );
  }

  private prepararDadosCreate(
    ctx: CrudContext<Reserva, CreateReservaDto>,
  ): void {
    if (!ctx.user) {
      throw new BusinessException(
        'Usuário autenticado é obrigatório para criar reserva',
        ERROR_CODES.UNAUTHORIZED,
        HttpStatus.UNAUTHORIZED,
      );
    }

    const inputComDono = ctx.input as CreateReservaInputComSolicitante;
    inputComDono.solicitanteId = ctx.user.id;
    inputComDono.solicitanteNome = ctx.user.nome;
    if (!inputComDono.status) {
      inputComDono.status = 'Confirmada';
    }
  }

  private validarDonoReservaUpdate(
    ctx: CrudContext<Reserva, UpdateReservaDto>,
  ): void {
    this.verificarPermissaoDono(ctx.existing, ctx);
  }

  private validarDonoReservaRemove(ctx: CrudContext<Reserva, never>): void {
    this.verificarPermissaoDono(ctx.existing, ctx);
  }

  private verificarPermissaoDono(
    existing: Reserva | null,
    ctx: CrudContext<Reserva, unknown>,
  ): void {
    if (!existing) return;

    const ehDono = ctx.user?.id === existing.solicitanteId;
    const podeGerenciarTodas = ctx.userRoles.has(RESERVAS_GERENCIAR_TODAS_ROLE);

    if (!ehDono && !podeGerenciarTodas) {
      throw new BusinessException(
        'Você só pode alterar ou excluir as suas próprias reservas',
        ERROR_CODES.RESERVA_SEM_PERMISSAO,
        HttpStatus.FORBIDDEN,
      );
    }
  }

  private validarHorarioValidoCreate(
    ctx: CrudContext<Reserva, CreateReservaDto>,
  ): void {
    this.verificarFaixaHoraria(ctx.input.horaInicio, ctx.input.horaFim);
  }

  private validarHorarioValidoUpdate(
    ctx: CrudContext<Reserva, UpdateReservaDto>,
  ): void {
    const existing = ctx.existing;
    if (!existing) return;

    const horaInicio = ctx.input.horaInicio ?? existing.horaInicio;
    const horaFim = ctx.input.horaFim ?? existing.horaFim;
    this.verificarFaixaHoraria(horaInicio, horaFim);
  }

  private verificarFaixaHoraria(horaInicio: string, horaFim: string): void {
    if (horaFim <= horaInicio) {
      throw new BusinessException(
        'O horário de término deve ser posterior ao horário de início',
        ERROR_CODES.RESERVA_HORARIO_INVALIDO,
        HttpStatus.BAD_REQUEST,
        'horaFim',
      );
    }
  }

  private validarDataNaoPassadaCreate(
    ctx: CrudContext<Reserva, CreateReservaDto>,
  ): void {
    const statusResultante: ReservaStatus = ctx.input.status ?? 'Confirmada';
    if (statusResultante !== 'Confirmada') {
      return;
    }
    this.verificarMomentoFuturo(ctx.input.data, ctx.input.horaInicio);
  }

  private validarDataNaoPassadaUpdate(
    ctx: CrudContext<Reserva, UpdateReservaDto>,
  ): void {
    const existing = ctx.existing;
    if (!existing) return;

    const statusResultante: ReservaStatus = ctx.input.status ?? existing.status;
    if (statusResultante !== 'Confirmada') {
      return;
    }

    const alterouHorarioOuData =
      (ctx.input.data !== undefined && ctx.input.data !== existing.data) ||
      (ctx.input.horaInicio !== undefined &&
        ctx.input.horaInicio !== existing.horaInicio) ||
      (ctx.input.horaFim !== undefined &&
        ctx.input.horaFim !== existing.horaFim);

    if (!alterouHorarioOuData) {
      return;
    }

    const dataFinal = ctx.input.data ?? existing.data;
    const horaInicioFinal = ctx.input.horaInicio ?? existing.horaInicio;
    this.verificarMomentoFuturo(dataFinal, horaInicioFinal);
  }

  private verificarMomentoFuturo(data: string, horaInicio: string): void {
    const [ano, mes, dia] = data.split('-').map(Number);
    const [hora, minuto] = horaInicio.split(':').map(Number);
    const inicioReserva = new Date(ano, mes - 1, dia, hora, minuto, 0, 0);

    if (
      Number.isNaN(inicioReserva.getTime()) ||
      inicioReserva.getTime() <= Date.now()
    ) {
      throw new BusinessException(
        'Não é possível reservar uma data ou horário que já passou',
        ERROR_CODES.RESERVA_DATA_PASSADA,
        HttpStatus.BAD_REQUEST,
        'data',
      );
    }
  }

  private async validarCapacidadeSalaCreate(
    ctx: CrudContext<Reserva, CreateReservaDto>,
  ): Promise<void> {
    await this.verificarCapacidadeSala(
      ctx.manager,
      ctx.input.salaId,
      ctx.input.quantidadePessoas,
    );
  }

  private async validarCapacidadeSalaUpdate(
    ctx: CrudContext<Reserva, UpdateReservaDto>,
  ): Promise<void> {
    const existing = ctx.existing;
    if (!existing) return;

    const salaIdFinal = ctx.input.salaId ?? existing.salaId;
    const quantidadeFinal =
      ctx.input.quantidadePessoas ?? existing.quantidadePessoas;

    await this.verificarCapacidadeSala(
      ctx.manager,
      salaIdFinal,
      quantidadeFinal,
    );
  }

  private async verificarCapacidadeSala(
    manager: EntityManager,
    salaId: string,
    quantidadePessoas: number,
  ): Promise<void> {
    const sala = await manager.getRepository(Sala).findOne({
      where: { id: salaId },
    });

    if (!sala) {
      return;
    }

    if (quantidadePessoas > sala.capacidade) {
      throw new BusinessException(
        `A quantidade de pessoas excede a capacidade da sala (${sala.capacidade} lugares)`,
        ERROR_CODES.RESERVA_CAPACIDADE_EXCEDIDA,
        HttpStatus.BAD_REQUEST,
        'quantidadePessoas',
      );
    }
  }

  private async validarConflitoHorarioCreate(
    ctx: CrudContext<Reserva, CreateReservaDto>,
  ): Promise<void> {
    const statusResultante: ReservaStatus = ctx.input.status ?? 'Confirmada';
    if (statusResultante !== 'Confirmada') {
      return;
    }

    await this.verificarConflitoHorario(
      ctx.manager,
      ctx.input.salaId,
      ctx.input.data,
      ctx.input.horaInicio,
      ctx.input.horaFim,
    );
  }

  private async validarConflitoHorarioUpdate(
    ctx: CrudContext<Reserva, UpdateReservaDto>,
  ): Promise<void> {
    const existing = ctx.existing;
    if (!existing) return;

    const statusResultante: ReservaStatus = ctx.input.status ?? existing.status;
    if (statusResultante !== 'Confirmada') {
      return;
    }

    const salaIdFinal = ctx.input.salaId ?? existing.salaId;
    const dataFinal = ctx.input.data ?? existing.data;
    const horaInicioFinal = ctx.input.horaInicio ?? existing.horaInicio;
    const horaFimFinal = ctx.input.horaFim ?? existing.horaFim;

    await this.verificarConflitoHorario(
      ctx.manager,
      salaIdFinal,
      dataFinal,
      horaInicioFinal,
      horaFimFinal,
      existing.id,
    );
  }

  private async verificarConflitoHorario(
    manager: EntityManager,
    salaId: string,
    data: string,
    horaInicio: string,
    horaFim: string,
    ignorarReservaId?: string,
  ): Promise<void> {
    const qb = manager
      .getRepository(Reserva)
      .createQueryBuilder('r')
      .where('r.deletedAt IS NULL')
      .andWhere('r.salaId = :salaId', { salaId })
      .andWhere('r.data = :data', { data })
      .andWhere('r.status = :status', { status: 'Confirmada' })
      .andWhere('r.horaInicio < :horaFim', { horaFim })
      .andWhere('r.horaFim > :horaInicio', { horaInicio });

    if (ignorarReservaId) {
      qb.andWhere('r.id != :ignorarReservaId', { ignorarReservaId });
    }

    const conflito = await qb.getOne();
    if (conflito) {
      throw new BusinessException(
        `Esta sala já está reservada neste horário (${conflito.horaInicio}–${conflito.horaFim} por ${conflito.solicitanteNome})`,
        ERROR_CODES.RESERVA_CONFLITO_HORARIO,
        HttpStatus.CONFLICT,
        'horaInicio',
      );
    }
  }
}
