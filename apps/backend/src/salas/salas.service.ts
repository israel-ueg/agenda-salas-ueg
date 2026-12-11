import { HttpStatus, Injectable } from '@nestjs/common';
import { EntityManager, Not, Raw } from 'typeorm';
import { ERROR_CODES } from '@repo/utils';
import { CrudService, CrudDeps } from '../common/crud/crud.service';
import { CrudContext } from '../common/crud/crud.types';
import { BusinessException } from '../common/exceptions/business.exception';
import { Sala } from './entities/sala.entity';
import { CreateSalaDto, UpdateSalaDto } from './dto/sala.dto';
import { salaCrudConfig } from './sala.config';

@Injectable()
export class SalasService extends CrudService<
  Sala,
  CreateSalaDto,
  UpdateSalaDto
> {
  constructor(deps: CrudDeps) {
    super(deps, salaCrudConfig);

    this.addBeforeHook('create', (ctx) => this.prepararDadosCreate(ctx));

    this.addValidator('create', (ctx) =>
      this.validarNomeUnicoPorBlocoCreate(ctx),
    );
    this.addValidator('update', (ctx) =>
      this.validarNomeUnicoPorBlocoUpdate(ctx),
    );

    this.addValidator('update', (ctx) =>
      this.validarSalaSemReservasFuturasUpdate(ctx),
    );
    this.addValidator('remove', (ctx) =>
      this.validarSalaSemReservasFuturasRemove(ctx),
    );
  }

  private prepararDadosCreate(ctx: CrudContext<Sala, CreateSalaDto>): void {
    if (ctx.input.ativo === undefined) {
      ctx.input.ativo = true;
    }
    if (ctx.input.recursos === undefined) {
      ctx.input.recursos = [];
    }
    if (ctx.input.observacoes === undefined) {
      ctx.input.observacoes = null;
    }
  }

  private async validarNomeUnicoPorBlocoCreate(
    ctx: CrudContext<Sala, CreateSalaDto>,
  ): Promise<void> {
    const nome = ctx.input.nome?.trim();
    const bloco = ctx.input.bloco?.trim();
    if (!nome || !bloco) return;

    const count = await ctx.manager.getRepository(Sala).count({
      where: {
        nome: Raw((alias) => `LOWER(${alias}) = LOWER(:nome)`, { nome }),
        bloco: Raw((alias) => `LOWER(${alias}) = LOWER(:bloco)`, { bloco }),
      },
    });

    if (count > 0) {
      throw new BusinessException(
        'Já existe uma sala ativa com este nome neste bloco',
        ERROR_CODES.SALA_NOME_EXISTS,
        HttpStatus.CONFLICT,
        'nome',
      );
    }
  }

  private async validarNomeUnicoPorBlocoUpdate(
    ctx: CrudContext<Sala, UpdateSalaDto>,
  ): Promise<void> {
    const existing = ctx.existing;
    const nome = (ctx.input.nome ?? existing?.nome)?.trim();
    const bloco = (ctx.input.bloco ?? existing?.bloco)?.trim();
    if (!nome || !bloco) return;

    if (
      existing &&
      existing.nome.toLowerCase() === nome.toLowerCase() &&
      existing.bloco.toLowerCase() === bloco.toLowerCase()
    ) {
      return;
    }

    const targetId = existing ? existing.id : ctx.id!;
    const count = await ctx.manager.getRepository(Sala).count({
      where: {
        nome: Raw((alias) => `LOWER(${alias}) = LOWER(:nome)`, { nome }),
        bloco: Raw((alias) => `LOWER(${alias}) = LOWER(:bloco)`, { bloco }),
        id: Not(targetId),
      },
    });

    if (count > 0) {
      throw new BusinessException(
        'Já existe uma sala ativa com este nome neste bloco',
        ERROR_CODES.SALA_NOME_EXISTS,
        HttpStatus.CONFLICT,
        'nome',
      );
    }
  }

  private async validarSalaSemReservasFuturasUpdate(
    ctx: CrudContext<Sala, UpdateSalaDto>,
  ): Promise<void> {
    if (ctx.input.ativo !== false) {
      return;
    }
    const existing = ctx.existing;
    if (existing && !existing.ativo) {
      return;
    }

    const salaId = existing ? existing.id : ctx.id;
    if (!salaId) return;

    const count = await this.contarReservasFuturasConfirmadas(
      ctx.manager,
      salaId,
      this.obterDataLocalHoje(),
    );

    if (count > 0) {
      throw new BusinessException(
        'Esta sala possui reservas futuras confirmadas e não pode ser inativada ou excluída',
        ERROR_CODES.SALA_COM_RESERVAS_FUTURAS,
        HttpStatus.CONFLICT,
        'ativo',
      );
    }
  }

  private async validarSalaSemReservasFuturasRemove(
    ctx: CrudContext<Sala, never>,
  ): Promise<void> {
    const salaId = ctx.id;
    if (!salaId) return;

    const count = await this.contarReservasFuturasConfirmadas(
      ctx.manager,
      salaId,
      this.obterDataLocalHoje(),
    );

    if (count > 0) {
      throw new BusinessException(
        'Esta sala possui reservas futuras confirmadas e não pode ser inativada ou excluída',
        ERROR_CODES.SALA_COM_RESERVAS_FUTURAS,
        HttpStatus.CONFLICT,
        'ativo',
      );
    }
  }

  private async contarReservasFuturasConfirmadas(
    manager: EntityManager,
    salaId: string,
    hoje: string,
  ): Promise<number> {
    const tables = await manager
      .createQueryBuilder()
      .select('sm.name', 'name')
      .from('sqlite_master', 'sm')
      .where('sm.type = :type', { type: 'table' })
      .andWhere('sm.name = :tableName', { tableName: 'reservas' })
      .getRawMany<{ name: string }>();

    if (tables.length === 0) {
      return 0;
    }

    const row = await manager
      .createQueryBuilder()
      .select('COUNT(*)', 'total')
      .from('reservas', 'r')
      .where('r.salaId = :salaId', { salaId })
      .andWhere('r.status = :status', { status: 'Confirmada' })
      .andWhere('r.data >= :hoje', { hoje })
      .andWhere('r.deletedAt IS NULL')
      .getRawOne<{ total: number | string }>();

    return Number(row?.total ?? 0);
  }

  private obterDataLocalHoje(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
