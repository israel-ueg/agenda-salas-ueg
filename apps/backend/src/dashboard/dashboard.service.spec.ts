import { DataSource } from 'typeorm';
import { Sala } from '../salas/entities/sala.entity';
import { Reserva } from '../reservas/entities/reserva.entity';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let dataSource: DataSource;
  let service: DashboardService;

  const refDate = new Date(2026, 11, 15, 9, 30, 0); // 2026-12-15 09:30 local
  const hojeStr = '2026-12-15';

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Sala, Reserva],
      logging: false,
    });
    await dataSource.initialize();

    service = new DashboardService(
      dataSource.getRepository(Sala),
      dataSource.getRepository(Reserva),
    );
  });

  afterEach(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  async function criarSala(nome: string, ativo = true): Promise<Sala> {
    const repo = dataSource.getRepository(Sala);
    return repo.save(
      repo.create({
        nome,
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 40,
        recursos: [],
        observacoes: null,
        ativo,
      }),
    );
  }

  async function criarReserva(params: {
    salaId: string;
    data: string;
    horaInicio: string;
    horaFim: string;
    status?: 'Confirmada' | 'Cancelada';
    descricao?: string;
    deleted?: boolean;
  }): Promise<Reserva> {
    const repo = dataSource.getRepository(Reserva);
    const saved = await repo.save(
      repo.create({
        salaId: params.salaId,
        solicitanteId: 'u-1',
        solicitanteNome: 'Prof. Ana Souza',
        data: params.data,
        horaInicio: params.horaInicio,
        horaFim: params.horaFim,
        finalidade: 'Aula',
        descricao: params.descricao ?? 'Aula regular',
        quantidadePessoas: 30,
        status: params.status ?? 'Confirmada',
      }),
    );

    if (params.deleted) {
      await repo.softRemove(saved);
    }

    return saved;
  }

  it('should count active salas', async () => {
    await criarSala('Sala 101', true);
    await criarSala('Sala 102', true);
    await criarSala('Sala Inativa', false);
    const paraExcluir = await criarSala('Sala Excluída', true);
    await dataSource.getRepository(Sala).softRemove(paraExcluir);

    const resumo = await service.obterResumo(refDate);

    expect(resumo.data).toBe(hojeStr);
    expect(resumo.totalSalasAtivas).toBe(2);
  });

  it('should list only confirmed reservas of today ordered by horaInicio', async () => {
    const sala101 = await criarSala('Sala 101', true);
    const sala102 = await criarSala('Sala 102', true);

    await criarReserva({
      salaId: sala102.id,
      data: hojeStr,
      horaInicio: '14:00',
      horaFim: '16:00',
      descricao: 'Tarde',
    });
    await criarReserva({
      salaId: sala101.id,
      data: hojeStr,
      horaInicio: '08:00',
      horaFim: '10:00',
      descricao: 'Manhã',
    });
    await criarReserva({
      salaId: sala101.id,
      data: hojeStr,
      horaInicio: '10:00',
      horaFim: '12:00',
      status: 'Cancelada',
      descricao: 'Cancelada',
    });
    await criarReserva({
      salaId: sala101.id,
      data: '2026-12-16',
      horaInicio: '08:00',
      horaFim: '10:00',
      descricao: 'Amanhã',
    });
    await criarReserva({
      salaId: sala101.id,
      data: hojeStr,
      horaInicio: '18:00',
      horaFim: '20:00',
      descricao: 'Excluída',
      deleted: true,
    });

    const resumo = await service.obterResumo(refDate);

    expect(resumo.totalReservasHoje).toBe(2);
    expect(resumo.agendaHoje).toHaveLength(2);
    expect(resumo.agendaHoje.map((a) => a.horaInicio)).toEqual([
      '08:00',
      '14:00',
    ]);
    expect(resumo.agendaHoje[0].salaNome).toBe('Sala 101');
    expect(resumo.agendaHoje[1].salaNome).toBe('Sala 102');
  });

  it('should count salas free right now', async () => {
    const sala1 = await criarSala('Sala 1', true);
    const sala2 = await criarSala('Sala 2', true);
    const sala3 = await criarSala('Sala 3', true);
    await criarSala('Sala Inativa', false);

    // Ocupada agora (09:30 está dentro de 08:00 <= 09:30 < 10:00)
    await criarReserva({
      salaId: sala1.id,
      data: hojeStr,
      horaInicio: '08:00',
      horaFim: '10:00',
      status: 'Confirmada',
    });
    // Cancelada agora -> não ocupa
    await criarReserva({
      salaId: sala2.id,
      data: hojeStr,
      horaInicio: '09:00',
      horaFim: '11:00',
      status: 'Cancelada',
    });
    // Terminou às 09:30 -> não ocupa (horaInicio <= agora < horaFim)
    await criarReserva({
      salaId: sala3.id,
      data: hojeStr,
      horaInicio: '07:30',
      horaFim: '09:30',
      status: 'Confirmada',
    });

    const resumo = await service.obterResumo(refDate);

    expect(resumo.totalSalasAtivas).toBe(3);
    expect(resumo.salasLivresAgora).toBe(2);
  });

  it('should return the top 5 most reserved salas of the current month', async () => {
    const salas: Sala[] = [];
    for (let i = 1; i <= 6; i++) {
      salas.push(await criarSala(`Sala ${i}`, true));
    }

    // Sala 6: 6 reservas no mês corrente
    for (let j = 0; j < 6; j++) {
      await criarReserva({
        salaId: salas[5].id,
        data: `2026-12-${String(10 + j).padStart(2, '0')}`,
        horaInicio: '08:00',
        horaFim: '09:00',
      });
    }
    // Sala 2: 4 reservas confirmadas + 1 cancelada + 1 em mês anterior
    for (let j = 0; j < 4; j++) {
      await criarReserva({
        salaId: salas[1].id,
        data: `2026-12-${String(10 + j).padStart(2, '0')}`,
        horaInicio: '10:00',
        horaFim: '11:00',
      });
    }
    await criarReserva({
      salaId: salas[1].id,
      data: '2026-12-20',
      horaInicio: '14:00',
      horaFim: '15:00',
      status: 'Cancelada',
    });
    await criarReserva({
      salaId: salas[1].id,
      data: '2026-11-20',
      horaInicio: '14:00',
      horaFim: '15:00',
    });
    // Salas 3, 4, 5: 3, 2, 1 reservas
    for (let j = 0; j < 3; j++) {
      await criarReserva({
        salaId: salas[2].id,
        data: `2026-12-${String(10 + j).padStart(2, '0')}`,
        horaInicio: '11:00',
        horaFim: '12:00',
      });
    }
    for (let j = 0; j < 2; j++) {
      await criarReserva({
        salaId: salas[3].id,
        data: `2026-12-${String(10 + j).padStart(2, '0')}`,
        horaInicio: '13:00',
        horaFim: '14:00',
      });
    }
    await criarReserva({
      salaId: salas[4].id,
      data: '2026-12-10',
      horaInicio: '15:00',
      horaFim: '16:00',
    });
    // Sala 1: nenhuma reserva confirmada no mês corrente

    const resumo = await service.obterResumo(refDate);

    expect(resumo.salasMaisReservadasMes).toHaveLength(5);
    expect(resumo.salasMaisReservadasMes).toEqual([
      { salaId: salas[5].id, salaNome: 'Sala 6', totalReservas: 6 },
      { salaId: salas[1].id, salaNome: 'Sala 2', totalReservas: 4 },
      { salaId: salas[2].id, salaNome: 'Sala 3', totalReservas: 3 },
      { salaId: salas[3].id, salaNome: 'Sala 4', totalReservas: 2 },
      { salaId: salas[4].id, salaNome: 'Sala 5', totalReservas: 1 },
    ]);
  });
});
