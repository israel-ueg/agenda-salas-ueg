import { DataSource } from 'typeorm';
import { ERROR_CODES, RESERVAS_GERENCIAR_TODAS_ROLE } from '@repo/utils';
import { ReservasService } from './reservas.service';
import { Reserva } from './entities/reserva.entity';
import { Sala } from '../salas/entities/sala.entity';
import { TransactionRunner } from '../common/crud/transaction-runner';
import { MaskService } from '../common/crud/masking/mask.service';
import { AuthenticatedUser } from '../common/crud/crud.types';
import { BusinessException } from '../common/exceptions/business.exception';
import { PermissionsService } from '../auth/permissions/permissions.service';

async function expectAsyncBusinessError(
  promise: Promise<unknown>,
  expectedCode: string,
  expectedField?: string,
): Promise<BusinessException> {
  try {
    await promise;
    throw new Error(
      `Expected promise to throw BusinessException with code ${expectedCode}, but it resolved`,
    );
  } catch (err: unknown) {
    expect(err).toBeInstanceOf(BusinessException);
    const be = err as BusinessException;
    expect(be.code).toBe(expectedCode);
    if (expectedField) {
      expect(be.details).toEqual([
        expect.objectContaining({ field: expectedField }),
      ]);
    }
    return be;
  }
}

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function futureDate(daysAhead = 2): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return formatLocalDate(d);
}

function pastDate(daysAgo = 2): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatLocalDate(d);
}

describe('ReservasService', () => {
  let dataSource: DataSource;
  let runner: TransactionRunner;
  let maskService: MaskService;
  let permissionsServiceMock: {
    getEffectiveRoles: jest.Mock;
  };
  let service: ReservasService;

  let sala101: Sala;
  let sala102: Sala;
  let salaInativa: Sala;

  const profAna: AuthenticatedUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'ana@ueg.br',
    nome: 'Prof. Ana Souza',
  };

  const profCarlos: AuthenticatedUser = {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'carlos@ueg.br',
    nome: 'Prof. Carlos Lima',
  };

  const adminUser: AuthenticatedUser = {
    id: '33333333-3333-3333-3333-333333333333',
    email: 'admin@ueg.br',
    nome: 'Coordenação',
  };

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Sala, Reserva],
      logging: false,
    });
    await dataSource.initialize();

    runner = new TransactionRunner(dataSource);
    maskService = new MaskService();
    permissionsServiceMock = {
      getEffectiveRoles: jest.fn((userId: string) => {
        if (userId === adminUser.id) {
          return Promise.resolve(new Set([RESERVAS_GERENCIAR_TODAS_ROLE]));
        }
        return Promise.resolve(new Set<string>());
      }),
    };

    service = new ReservasService({
      runner,
      mask: maskService,
      permissions: permissionsServiceMock as unknown as PermissionsService,
    });

    const salaRepo = dataSource.getRepository(Sala);
    sala101 = await salaRepo.save(
      salaRepo.create({
        nome: 'Sala 101',
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 40,
        recursos: ['Projetor'],
        observacoes: null,
        ativo: true,
      }),
    );
    sala102 = await salaRepo.save(
      salaRepo.create({
        nome: 'Sala 102',
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 30,
        recursos: [],
        observacoes: null,
        ativo: true,
      }),
    );
    salaInativa = await salaRepo.save(
      salaRepo.create({
        nome: 'Sala 103',
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 25,
        recursos: [],
        observacoes: null,
        ativo: false,
      }),
    );
  });

  afterEach(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('should fill solicitanteId and solicitanteNome from the authenticated user on create', async () => {
    const created = await service.create(
      {
        salaId: sala101.id,
        data: futureDate(),
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Aula de Programação Web II',
        quantidadePessoas: 35,
      },
      profAna,
    );

    expect(created.solicitanteId).toBe(profAna.id);
    expect(created.solicitanteNome).toBe(profAna.nome);
    expect(created.sala).toBeDefined();
    expect(created.sala.nome).toBe('Sala 101');
  });

  it('should default status to Confirmada', async () => {
    const created = await service.create(
      {
        salaId: sala101.id,
        data: futureDate(),
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Aula inaugural',
        quantidadePessoas: 20,
      },
      profAna,
    );

    expect(created.status).toBe('Confirmada');
  });

  it('should throw RESERVA_HORARIO_INVALIDO when horaFim is not after horaInicio', async () => {
    await expectAsyncBusinessError(
      service.create(
        {
          salaId: sala101.id,
          data: futureDate(),
          horaInicio: '10:00',
          horaFim: '10:00',
          finalidade: 'Aula',
          descricao: 'Horário igual',
          quantidadePessoas: 20,
        },
        profAna,
      ),
      ERROR_CODES.RESERVA_HORARIO_INVALIDO,
      'horaFim',
    );

    await expectAsyncBusinessError(
      service.create(
        {
          salaId: sala101.id,
          data: futureDate(),
          horaInicio: '12:00',
          horaFim: '10:00',
          finalidade: 'Aula',
          descricao: 'Horário invertido',
          quantidadePessoas: 20,
        },
        profAna,
      ),
      ERROR_CODES.RESERVA_HORARIO_INVALIDO,
      'horaFim',
    );
  });

  it('should throw RESERVA_DATA_PASSADA when date and start time are in the past', async () => {
    await expectAsyncBusinessError(
      service.create(
        {
          salaId: sala101.id,
          data: pastDate(),
          horaInicio: '08:00',
          horaFim: '10:00',
          finalidade: 'Aula',
          descricao: 'Data passada',
          quantidadePessoas: 20,
        },
        profAna,
      ),
      ERROR_CODES.RESERVA_DATA_PASSADA,
      'data',
    );
  });

  it('should allow cancelling a past reserva', async () => {
    const repo = dataSource.getRepository(Reserva);
    const pastReserva = await repo.save(
      repo.create({
        salaId: sala101.id,
        solicitanteId: profAna.id,
        solicitanteNome: profAna.nome,
        data: pastDate(),
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Reserva antiga',
        quantidadePessoas: 20,
        status: 'Confirmada',
      }),
    );

    const updated = await service.update(
      pastReserva.id,
      {
        status: 'Cancelada',
        version: pastReserva.version,
      },
      profAna,
    );

    expect(updated.status).toBe('Cancelada');
  });

  it('should throw RESERVA_CONFLITO_HORARIO when time ranges overlap in the same sala and date', async () => {
    const dataAlvo = futureDate();
    await service.create(
      {
        salaId: sala101.id,
        data: dataAlvo,
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Primeira aula',
        quantidadePessoas: 30,
      },
      profAna,
    );

    const err = await expectAsyncBusinessError(
      service.create(
        {
          salaId: sala101.id,
          data: dataAlvo,
          horaInicio: '09:00',
          horaFim: '11:00',
          finalidade: 'Prova',
          descricao: 'Conflito parcial',
          quantidadePessoas: 25,
        },
        profCarlos,
      ),
      ERROR_CODES.RESERVA_CONFLITO_HORARIO,
      'horaInicio',
    );

    expect(err.message).toContain('08:00');
    expect(err.message).toContain('10:00');
    expect(err.message).toContain(profAna.nome);
  });

  it('should allow back-to-back reservas (08:00-10:00 and 10:00-12:00)', async () => {
    const dataAlvo = futureDate();
    const r1 = await service.create(
      {
        salaId: sala101.id,
        data: dataAlvo,
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Primeiro bloco',
        quantidadePessoas: 30,
      },
      profAna,
    );

    const r2 = await service.create(
      {
        salaId: sala101.id,
        data: dataAlvo,
        horaInicio: '10:00',
        horaFim: '12:00',
        finalidade: 'Aula prática',
        descricao: 'Segundo bloco',
        quantidadePessoas: 30,
      },
      profCarlos,
    );

    expect(r1.id).toBeDefined();
    expect(r2.id).toBeDefined();
  });

  it('should allow overlapping times in different salas', async () => {
    const dataAlvo = futureDate();
    await service.create(
      {
        salaId: sala101.id,
        data: dataAlvo,
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Na Sala 101',
        quantidadePessoas: 30,
      },
      profAna,
    );

    const r2 = await service.create(
      {
        salaId: sala102.id,
        data: dataAlvo,
        horaInicio: '08:30',
        horaFim: '09:30',
        finalidade: 'Reunião',
        descricao: 'Na Sala 102',
        quantidadePessoas: 15,
      },
      profCarlos,
    );

    expect(r2.salaId).toBe(sala102.id);
  });

  it('should ignore cancelled reservas when checking conflicts', async () => {
    const dataAlvo = futureDate();
    const r1 = await service.create(
      {
        salaId: sala101.id,
        data: dataAlvo,
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Será cancelada',
        quantidadePessoas: 25,
      },
      profAna,
    );

    await service.update(
      r1.id,
      { status: 'Cancelada', version: r1.version },
      profAna,
    );

    const r2 = await service.create(
      {
        salaId: sala101.id,
        data: dataAlvo,
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Prova',
        descricao: 'Substitui horário liberado',
        quantidadePessoas: 25,
      },
      profCarlos,
    );

    expect(r2.status).toBe('Confirmada');
  });

  it('should ignore the record itself when updating times', async () => {
    const dataAlvo = futureDate();
    const r1 = await service.create(
      {
        salaId: sala101.id,
        data: dataAlvo,
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Estender horário',
        quantidadePessoas: 25,
      },
      profAna,
    );

    const updated = await service.update(
      r1.id,
      {
        horaInicio: '08:30',
        horaFim: '10:30',
        version: r1.version,
      },
      profAna,
    );

    expect(updated.horaInicio).toBe('08:30');
    expect(updated.horaFim).toBe('10:30');
  });

  it('should throw RESERVA_CAPACIDADE_EXCEDIDA when quantidadePessoas exceeds sala capacidade', async () => {
    await expectAsyncBusinessError(
      service.create(
        {
          salaId: sala102.id,
          data: futureDate(),
          horaInicio: '08:00',
          horaFim: '10:00',
          finalidade: 'Evento',
          descricao: 'Mais pessoas que a sala comporta',
          quantidadePessoas: 31,
        },
        profAna,
      ),
      ERROR_CODES.RESERVA_CAPACIDADE_EXCEDIDA,
      'quantidadePessoas',
    );
  });

  it("should throw RESERVA_SEM_PERMISSAO when a user updates someone else's reserva without reservas:gerenciar-todas", async () => {
    const created = await service.create(
      {
        salaId: sala101.id,
        data: futureDate(),
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Reserva da Ana',
        quantidadePessoas: 20,
      },
      profAna,
    );

    await expectAsyncBusinessError(
      service.update(
        created.id,
        {
          descricao: 'Tentativa do Carlos',
          version: created.version,
        },
        profCarlos,
      ),
      ERROR_CODES.RESERVA_SEM_PERMISSAO,
    );

    await expectAsyncBusinessError(
      service.remove(created.id, created.version, profCarlos),
      ERROR_CODES.RESERVA_SEM_PERMISSAO,
    );
  });

  it('should allow a user with reservas:gerenciar-todas to update any reserva', async () => {
    const created = await service.create(
      {
        salaId: sala101.id,
        data: futureDate(),
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Reserva da Ana',
        quantidadePessoas: 20,
      },
      profAna,
    );

    const updated = await service.update(
      created.id,
      {
        descricao: 'Ajuste pela coordenação',
        version: created.version,
      },
      adminUser,
    );

    expect(updated.descricao).toBe('Ajuste pela coordenação');
  });

  it('should block creating reserva for inactive sala via INACTIVE_OPTION_NOT_ALLOWED', async () => {
    await expectAsyncBusinessError(
      service.create(
        {
          salaId: salaInativa.id,
          data: futureDate(),
          horaInicio: '08:00',
          horaFim: '10:00',
          finalidade: 'Aula',
          descricao: 'Sala inativa',
          quantidadePessoas: 10,
        },
        profAna,
      ),
      ERROR_CODES.INACTIVE_OPTION_NOT_ALLOWED,
      'salaId',
    );
  });

  it('should filter reservas by exact data string and load sala relation in findAll', async () => {
    const d1 = futureDate(2);
    const d2 = futureDate(3);

    await service.create(
      {
        salaId: sala101.id,
        data: d1,
        horaInicio: '14:00',
        horaFim: '16:00',
        finalidade: 'Aula',
        descricao: 'Dia 1',
        quantidadePessoas: 20,
      },
      profAna,
    );
    await service.create(
      {
        salaId: sala101.id,
        data: d2,
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Prova',
        descricao: 'Dia 2',
        quantidadePessoas: 20,
      },
      profAna,
    );

    const page = await service.findAll(
      { data: d1, sort: 'data:ASC,horaInicio:ASC' },
      profAna,
    );

    expect(page.total).toBe(1);
    expect(page.items[0].descricao).toBe('Dia 1');
    expect(page.items[0].sala.nome).toBe('Sala 101');
  });
});
