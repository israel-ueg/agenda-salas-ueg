import { DataSource } from 'typeorm';
import { ERROR_CODES } from '@repo/utils';
import { SalasService } from './salas.service';
import { Sala } from './entities/sala.entity';
import { TransactionRunner } from '../common/crud/transaction-runner';
import { MaskService } from '../common/crud/masking/mask.service';
import { AuthenticatedUser } from '../common/crud/crud.types';
import { BusinessException } from '../common/exceptions/business.exception';
import { PermissionsService } from '../auth/permissions/permissions.service';

async function expectAsyncBusinessError(
  promise: Promise<unknown>,
  expectedCode: string,
  expectedField?: string,
) {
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
  }
}

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

describe('SalasService', () => {
  let dataSource: DataSource;
  let runner: TransactionRunner;
  let maskService: MaskService;
  let permissionsServiceMock: {
    getEffectiveRoles: jest.Mock;
  };
  let service: SalasService;

  const defaultUser: AuthenticatedUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'admin@ueg.br',
    nome: 'Admin',
  };

  async function ensureReservasTable(): Promise<void> {
    await dataSource.query(`
      CREATE TABLE IF NOT EXISTS "reservas" (
        "id" varchar PRIMARY KEY NOT NULL,
        "salaId" varchar(36) NOT NULL,
        "data" varchar(10) NOT NULL,
        "status" varchar(20) NOT NULL,
        "deletedAt" datetime
      )
    `);
  }

  async function insertReservaRow(params: {
    id: string;
    salaId: string;
    data: string;
    status: string;
    deletedAt?: string | null;
  }): Promise<void> {
    await dataSource.query(
      `INSERT INTO "reservas" ("id", "salaId", "data", "status", "deletedAt") VALUES (?, ?, ?, ?, ?)`,
      [
        params.id,
        params.salaId,
        params.data,
        params.status,
        params.deletedAt ?? null,
      ],
    );
  }

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      synchronize: true,
      entities: [Sala],
      logging: false,
    });
    await dataSource.initialize();

    runner = new TransactionRunner(dataSource);
    maskService = new MaskService();
    permissionsServiceMock = {
      getEffectiveRoles: jest.fn().mockResolvedValue(new Set()),
    };

    service = new SalasService({
      runner,
      mask: maskService,
      permissions: permissionsServiceMock as unknown as PermissionsService,
    });
  });

  afterEach(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('should create a sala with default ativo true', async () => {
    const created = await service.create(
      {
        nome: 'Sala 101',
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 40,
      },
      defaultUser,
    );

    expect(created.id).toBeDefined();
    expect(created.nome).toBe('Sala 101');
    expect(created.bloco).toBe('Bloco A');
    expect(created.tipo).toBe('Sala de aula');
    expect(created.capacidade).toBe(40);
    expect(created.recursos).toEqual([]);
    expect(created.observacoes).toBeNull();
    expect(created.ativo).toBe(true);
    expect(created.version).toBe(1);
  });

  it('should list salas via findAll with filters and sorting', async () => {
    await service.create(
      {
        nome: 'Sala 101',
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 40,
        recursos: ['Projetor'],
      },
      defaultUser,
    );
    await service.create(
      {
        nome: 'Lab 1',
        bloco: 'Bloco B',
        tipo: 'Laboratório de informática',
        capacidade: 30,
        recursos: ['Computadores', 'Projetor'],
      },
      defaultUser,
    );

    const page = await service.findAll(
      { bloco__like: 'Bloco B', sort: 'nome:ASC' },
      defaultUser,
    );

    expect(page.total).toBe(1);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].nome).toBe('Lab 1');
  });

  it('should throw SALA_NOME_EXISTS when nome and bloco already exist (case-insensitive)', async () => {
    await service.create(
      {
        nome: 'Sala 101',
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 40,
      },
      defaultUser,
    );

    await expectAsyncBusinessError(
      service.create(
        {
          nome: 'sala 101',
          bloco: 'bloco a',
          tipo: 'Sala de aula',
          capacidade: 35,
        },
        defaultUser,
      ),
      ERROR_CODES.SALA_NOME_EXISTS,
      'nome',
    );
  });

  it('should allow same nome in a different bloco', async () => {
    await service.create(
      {
        nome: 'Sala 101',
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 40,
      },
      defaultUser,
    );

    const second = await service.create(
      {
        nome: 'Sala 101',
        bloco: 'Bloco B',
        tipo: 'Sala de aula',
        capacidade: 40,
      },
      defaultUser,
    );

    expect(second.id).toBeDefined();
    expect(second.bloco).toBe('Bloco B');
  });

  it('should ignore the record itself when updating nome', async () => {
    const created = await service.create(
      {
        nome: 'Sala 101',
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 40,
      },
      defaultUser,
    );

    const updated = await service.update(
      created.id,
      {
        nome: 'Sala 101',
        capacidade: 45,
        version: created.version,
      },
      defaultUser,
    );

    expect(updated.capacidade).toBe(45);
    expect(updated.version).toBe(2);
  });

  it('should throw SALA_COM_RESERVAS_FUTURAS when inactivating a sala with future confirmed reservas', async () => {
    const sala = await service.create(
      {
        nome: 'Lab 1',
        bloco: 'Bloco B',
        tipo: 'Laboratório de informática',
        capacidade: 30,
      },
      defaultUser,
    );

    await ensureReservasTable();
    await insertReservaRow({
      id: 'res-future-1',
      salaId: sala.id,
      data: addDays(1),
      status: 'Confirmada',
    });

    await expectAsyncBusinessError(
      service.update(
        sala.id,
        { ativo: false, version: sala.version },
        defaultUser,
      ),
      ERROR_CODES.SALA_COM_RESERVAS_FUTURAS,
      'ativo',
    );
  });

  it('should throw SALA_COM_RESERVAS_FUTURAS when removing a sala with future confirmed reservas', async () => {
    const sala = await service.create(
      {
        nome: 'Auditório',
        bloco: 'Bloco C',
        tipo: 'Auditório',
        capacidade: 120,
      },
      defaultUser,
    );

    await ensureReservasTable();
    await insertReservaRow({
      id: 'res-future-2',
      salaId: sala.id,
      data: addDays(0),
      status: 'Confirmada',
    });

    await expectAsyncBusinessError(
      service.remove(sala.id, sala.version, defaultUser),
      ERROR_CODES.SALA_COM_RESERVAS_FUTURAS,
      'ativo',
    );
  });

  it('should allow inactivating a sala with only past or cancelled reservas', async () => {
    const sala = await service.create(
      {
        nome: 'Sala 102',
        bloco: 'Bloco A',
        tipo: 'Sala de aula',
        capacidade: 40,
      },
      defaultUser,
    );

    await ensureReservasTable();
    await insertReservaRow({
      id: 'res-past',
      salaId: sala.id,
      data: addDays(-1),
      status: 'Confirmada',
    });
    await insertReservaRow({
      id: 'res-cancelled',
      salaId: sala.id,
      data: addDays(2),
      status: 'Cancelada',
    });
    await insertReservaRow({
      id: 'res-deleted',
      salaId: sala.id,
      data: addDays(3),
      status: 'Confirmada',
      deletedAt: new Date().toISOString(),
    });

    const updated = await service.update(
      sala.id,
      { ativo: false, version: sala.version },
      defaultUser,
    );

    expect(updated.ativo).toBe(false);
  });
});
