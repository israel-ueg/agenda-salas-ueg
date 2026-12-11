import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AgendaItemDto, DashboardResumoDto, SalaUsoDto } from '@repo/utils';
import { Sala } from '../salas/entities/sala.entity';
import { Reserva } from '../reservas/entities/reserva.entity';

interface SalaUsoRawRow {
  salaId: string;
  salaNome: string;
  totalReservas: string | number;
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Sala)
    private readonly salaRepository: Repository<Sala>,
    @InjectRepository(Reserva)
    private readonly reservaRepository: Repository<Reserva>,
  ) {}

  async obterResumo(
    referencia: Date = new Date(),
  ): Promise<DashboardResumoDto> {
    const dataHoje = this.formatarDataLocal(referencia);
    const horaAtual = this.formatarHoraLocal(referencia);
    const mesPrefix = dataHoje.slice(0, 7);

    const salasAtivas = await this.salaRepository.find({
      select: ['id'],
      where: { ativo: true, deletedAt: IsNull() },
    });
    const salasAtivasIds = new Set(salasAtivas.map((s) => s.id));
    const totalSalasAtivas = salasAtivasIds.size;

    const reservasHoje = await this.reservaRepository.find({
      where: {
        data: dataHoje,
        status: 'Confirmada',
        deletedAt: IsNull(),
      },
      relations: ['sala'],
      order: { horaInicio: 'ASC' },
    });

    const agendaHoje: AgendaItemDto[] = reservasHoje.map((r) => ({
      reservaId: r.id,
      salaNome: r.sala?.nome ?? 'Sala',
      horaInicio: r.horaInicio,
      horaFim: r.horaFim,
      finalidade: r.finalidade,
      descricao: r.descricao,
      solicitanteNome: r.solicitanteNome,
    }));

    const ocupadasAgora = new Set<string>();
    for (const r of reservasHoje) {
      if (
        salasAtivasIds.has(r.salaId) &&
        r.horaInicio <= horaAtual &&
        horaAtual < r.horaFim
      ) {
        ocupadasAgora.add(r.salaId);
      }
    }

    const rankingRaw = await this.reservaRepository
      .createQueryBuilder('r')
      .innerJoin('r.sala', 'sala', 'sala.deletedAt IS NULL')
      .select('r.salaId', 'salaId')
      .addSelect('sala.nome', 'salaNome')
      .addSelect('COUNT(r.id)', 'totalReservas')
      .where('r.deletedAt IS NULL')
      .andWhere('r.status = :status', { status: 'Confirmada' })
      .andWhere('r.data LIKE :mes', { mes: `${mesPrefix}-%` })
      .groupBy('r.salaId')
      .addGroupBy('sala.nome')
      .orderBy('totalReservas', 'DESC')
      .addOrderBy('sala.nome', 'ASC')
      .limit(5)
      .getRawMany<SalaUsoRawRow>();

    const salasMaisReservadasMes: SalaUsoDto[] = rankingRaw.map((row) => ({
      salaId: row.salaId,
      salaNome: row.salaNome,
      totalReservas: Number(row.totalReservas),
    }));

    return {
      data: dataHoje,
      totalSalasAtivas,
      totalReservasHoje: agendaHoje.length,
      salasLivresAgora: Math.max(0, totalSalasAtivas - ocupadasAgora.size),
      agendaHoje,
      salasMaisReservadasMes,
    };
  }

  private formatarDataLocal(date: Date): string {
    const ano = date.getFullYear();
    const mes = String(date.getMonth() + 1).padStart(2, '0');
    const dia = String(date.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  private formatarHoraLocal(date: Date): string {
    const hora = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${hora}:${min}`;
  }
}
