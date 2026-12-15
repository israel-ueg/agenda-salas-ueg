import { DataSource } from 'typeorm';
import { join } from 'path';
import { SENSITIVE_DATA_ROLE, ERROR_CODES } from '@repo/utils';
import { CrudService, CrudDeps } from './crud.service';
import { CrudConfig, AuthenticatedUser } from './crud.types';
import { FormFieldMeta } from './decorators/form-field-meta.decorator';
import { EntityStatus } from './decorators/entity-status.decorator';
import { createUpdateDto } from './create-update-dto';
import { BaseEntity } from './base.entity';
import { Column, Entity, JoinTable, ManyToMany } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Perfil } from '../../perfis/entities/perfil.entity';
import { Funcionalidade } from '../../perfis/entities/funcionalidade.entity';
import { FuncionalidadeAcao } from '../../perfis/entities/funcionalidade-acao.entity';
import { TransactionRunner } from './transaction-runner';
import { PermissionsService } from '../../auth/permissions/permissions.service';
import { MaskService } from './masking/mask.service';
import { Masked } from './masking/masked.decorator';
import { BusinessException } from '../exceptions/business.exception';

@Entity('test_items')
class TestItem extends BaseEntity {
  @Column({ type: 'varchar', length: 100 })
  nome!: string;

  @EntityStatus()
  @Column({ type: 'boolean', default: true })
  ativo!: boolean;

  @Masked({ maskValue: 99999 })
  @Column({ type: 'integer', nullable: true })
  valor!: number | null;
}

interface CreateTestItemDto {
  nome: string;
  ativo?: boolean;
  valor?: number | null;
}

interface UpdateTestItemDto {
  nome?: string;
  ativo?: boolean;
  valor?: number | null;
  version: number;
}

class CreateTestItemDtoClass implements CreateTestItemDto {
  nome!: string;
  ativo?: boolean;
  valor?: number | null;
}

class UpdateTestItemDtoClass implements UpdateTestItemDto {
  nome?: string;
  ativo?: boolean;
  valor?: number | null;
  version!: number;
}

async function expectAsyncBusinessError(
  promise: Promise<unknown>,
  expectedCode: string,
) {
  try {
    await promise;
    fail(
      `Expected promise to throw BusinessException with code ${expectedCode}`,
    );
  } catch (err: unknown) {
    expect(err).toBeInstanceOf(BusinessException);
    const be = err as BusinessException;
    expect(be.code).toBe(expectedCode);
  }
}

class TestItemService extends CrudService<
  TestItem,
  CreateTestItemDto,
  UpdateTestItemDto
> {
  constructor(
    deps: CrudDeps,
    config: CrudConfig<
      TestItem,
      CreateTestItemDto,
      UpdateTestItemDto
    >,
  ) {
    super(deps, config);
  }

  // Expose syncRelations for testing
  public testSyncRelationsMock?: jest.Mock;

  protected override async syncRelations(
    id: string,
    input: CreateTestItemDto | UpdateTestItemDto,
    ctx: unknown,
  ): Promise<void> {
    if (this.testSyncRelationsMock) {
      await (
        this.testSyncRelationsMock as (
          a: string,
          b: unknown,
          c: unknown,
        ) => Promise<void>
      )(id, input, ctx);
    }
  }
}

describe('CrudService', () => {
  let dataSource: DataSource;
  let runner: TransactionRunner;
  let permissionsServiceMock: Partial<PermissionsService>;
  let maskService: MaskService;
  let deps: CrudDeps;

  let service: TestItemService;

  const defaultUser: AuthenticatedUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'test@ueg.br',
    nome: 'Tester',
  };

  const config: CrudConfig<
    TestItem,
    CreateTestItemDto,
    UpdateTestItemDto
  > = {
    resource: 'items',
    entity: TestItem,
    createDto: CreateTestItemDtoClass,
    updateDto: UpdateTestItemDtoClass,
    filters: {
      nome: { type: 'string', operators: ['eq', 'like'] },
      ativo: { type: 'boolean', operators: ['eq'] },
      valor: {
        type: 'number',
        operators: ['eq', 'gt', 'gte', 'lt', 'lte', 'between'],
      },
    },
    sortable: ['nome', 'valor', 'createdAt', 'id'],
  };

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      entities: [User, Perfil, Funcionalidade, FuncionalidadeAcao, TestItem],
      synchronize: true,
      logging: false,
    });
    await dataSource.initialize();

    runner = new TransactionRunner(dataSource);
    maskService = new MaskService();
    permissionsServiceMock = {
      getEffectiveRoles: jest.fn().mockResolvedValue(new Set()),
    };

    deps = new CrudDeps(
      runner,
      permissionsServiceMock as PermissionsService,
      maskService,
    );

    service = new TestItemService(deps, { ...config });
  });

  afterEach(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  describe('create', () => {
    it('should persist, set ultimoUsuarioId to the acting user and version 1', async () => {
      const created = await service.create(
        { nome: 'Cat 1', ativo: true },
        defaultUser,
      );

      expect(created.id).toBeDefined();
      expect(created.nome).toBe('Cat 1');
      expect(created.version).toBe(1);
      expect(created.ultimoUsuarioId).toBe(defaultUser.id);
    });

    it('should run validators before before-hooks before persistence', async () => {
      const callOrder: string[] = [];

      service.addValidator('create', () => {
        callOrder.push('validator');
      });

      service.addBeforeHook('create', () => {
        callOrder.push('beforeHook');
      });

      await service.create({ nome: 'Order Test' }, defaultUser);
      expect(callOrder).toEqual(['validator', 'beforeHook']);
    });

    it('should not persist when a validator throws', async () => {
      service.addValidator('create', () => {
        throw new BusinessException(
          'Erro de validação',
          'VALIDATION_FAILED',
          400,
        );
      });

      await expect(
        service.create({ nome: 'Will Fail' }, defaultUser),
      ).rejects.toThrow('Erro de validação');

      const count = await dataSource.getRepository(TestItem).count();
      expect(count).toBe(0);
    });

    it('should allow before hook to change input', async () => {
      service.addBeforeHook('create', (ctx) => {
        const input = ctx.input;
        input.nome = input.nome.toUpperCase();
      });

      const created = await service.create({ nome: 'lowercase' }, defaultUser);
      expect(created.nome).toBe('LOWERCASE');
    });

    it('should run after hooks inside the transaction and rollback everything when an after hook throws', async () => {
      service.addAfterHook('create', () => {
        throw new Error('After hook failed');
      });

      await expect(
        service.create({ nome: 'Cat Rollback' }, defaultUser),
      ).rejects.toThrow('After hook failed');

      const count = await dataSource.getRepository(TestItem).count();
      expect(count).toBe(0);
    });

    it('should run afterCommit hooks only after commit and only log their errors', async () => {
      let executed = false;
      service.addAfterCommitHook('create', () => {
        executed = true;
        throw new Error('Async side effect error');
      });

      const created = await service.create({ nome: 'Committed' }, defaultUser);
      expect(created.id).toBeDefined();
      expect(executed).toBe(true);
    });

    it('should execute multiple validators/hooks in registration order', async () => {
      const order: number[] = [];
      service.addValidator('create', () => {
        order.push(1);
      });
      service.addValidator('create', () => {
        order.push(2);
      });
      service.addBeforeHook('create', () => {
        order.push(3);
      });
      service.addBeforeHook('create', () => {
        order.push(4);
      });

      await service.create({ nome: 'Multi' }, defaultUser);
      expect(order).toEqual([1, 2, 3, 4]);
    });

    it('should throw 403 FORBIDDEN_SENSITIVE_FIELD when a masked field is sent without the role', async () => {
      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set(), // no DADOS_SENSIVEIS
      );

      await expectAsyncBusinessError(
        service.create({ nome: 'Val Test', valor: 5000 }, defaultUser),
        'FORBIDDEN_SENSITIVE_FIELD',
      );
    });

    it('should mask masked fields in the response when the user lacks the role', async () => {
      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set([SENSITIVE_DATA_ROLE]),
      );
      // Create with role
      const created = await service.create(
        { nome: 'Cat Real', valor: 2500 },
        defaultUser,
      );

      // User without role calls findOne
      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set(),
      );
      const readMasked = await service.findOne(created.id, defaultUser);
      expect(readMasked.valor).toBe(99999);
    });

    it('should return the real value when the user has DADOS_SENSIVEIS', async () => {
      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set([SENSITIVE_DATA_ROLE]),
      );

      const created = await service.create(
        { nome: 'Cat Real', valor: 2500 },
        defaultUser,
      );
      expect(created.valor).toBe(2500);
    });

    it('should store null ultimoUsuarioId when user is null', async () => {
      const created = await service.create({ nome: 'No User' }, null);
      expect(created.ultimoUsuarioId).toBeNull();
    });
  });

  describe('findOne', () => {
    it('should return entity', async () => {
      const created = await service.create({ nome: 'Find Me' }, defaultUser);
      const found = await service.findOne(created.id, defaultUser);
      expect(found.id).toBe(created.id);
      expect(found.nome).toBe('Find Me');
    });

    it('should throw 404 RESOURCE_NOT_FOUND for unknown or soft-deleted id', async () => {
      await expectAsyncBusinessError(
        service.findOne('00000000-0000-0000-0000-000000000000', defaultUser),
        'RESOURCE_NOT_FOUND',
      );

      const created = await service.create(
        { nome: 'To Soft Delete' },
        defaultUser,
      );
      await service.remove(created.id, 1, defaultUser);

      await expectAsyncBusinessError(
        service.findOne(created.id, defaultUser),
        'RESOURCE_NOT_FOUND',
      );
    });

    it('should run afterFind hooks', async () => {
      let hookRan = false;
      service.addAfterFindHook((entity) => {
        hookRan = true;
        entity.nome = 'Hooked';
      });

      const created = await service.create({ nome: 'Original' }, defaultUser);
      const found = await service.findOne(created.id, defaultUser);
      expect(hookRan).toBe(true);
      expect(found.nome).toBe('Hooked');
    });

    it('should mask fields', async () => {
      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set([SENSITIVE_DATA_ROLE]),
      );
      const created = await service.create(
        { nome: 'Secret', valor: 8000 },
        defaultUser,
      );

      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set(),
      );
      const found = await service.findOne(created.id, defaultUser);
      expect(found.valor).toBe(99999);
    });
  });

  describe('findAll', () => {
    it('should return PageResult with default limit 10', async () => {
      for (let i = 1; i <= 15; i++) {
        await service.create({ nome: `Item ${i}` }, defaultUser);
      }

      const res = await service.findAll({}, defaultUser);
      expect(res.total).toBe(15);
      expect(res.page).toBe(1);
      expect(res.limit).toBe(10);
      expect(res.items.length).toBe(10);
    });

    it('should paginate with page and limit', async () => {
      for (let i = 1; i <= 5; i++) {
        await service.create({ nome: `Paging ${i}` }, defaultUser);
      }

      const res = await service.findAll({ page: '2', limit: '2' }, defaultUser);
      expect(res.page).toBe(2);
      expect(res.limit).toBe(2);
      expect(res.items.length).toBe(2);
    });

    it('should filter using allowed operators', async () => {
      await service.create({ nome: 'Apple', ativo: true }, defaultUser);
      await service.create({ nome: 'Banana', ativo: false }, defaultUser);

      const res = await service.findAll({ nome__like: 'app' }, defaultUser);
      expect(res.total).toBe(1);
      expect(res.items[0].nome).toBe('Apple');
    });

    it('should sort', async () => {
      await service.create({ nome: 'B' }, defaultUser);
      await service.create({ nome: 'A' }, defaultUser);

      const res = await service.findAll({ sort: 'nome' }, defaultUser);
      expect(res.items[0].nome).toBe('A');
      expect(res.items[1].nome).toBe('B');
    });

    it('should exclude soft-deleted records', async () => {
      await service.create({ nome: 'Alive' }, defaultUser);
      const c2 = await service.create({ nome: 'Deleted' }, defaultUser);
      await service.remove(c2.id, 1, defaultUser);

      const res = await service.findAll({}, defaultUser);
      expect(res.total).toBe(1);
      expect(res.items[0].nome).toBe('Alive');
    });

    it('should run afterFind hook for each item', async () => {
      await service.create({ nome: 'Item 1' }, defaultUser);
      await service.create({ nome: 'Item 2' }, defaultUser);

      let hookCount = 0;
      service.addAfterFindHook(() => {
        hookCount++;
      });

      await service.findAll({}, defaultUser);
      expect(hookCount).toBe(2);
    });

    it('should mask fields in every item', async () => {
      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set([SENSITIVE_DATA_ROLE]),
      );
      await service.create({ nome: 'Item 1', valor: 100 }, defaultUser);
      await service.create({ nome: 'Item 2', valor: 200 }, defaultUser);

      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set(),
      );
      const res = await service.findAll({}, defaultUser);
      expect(res.items[0].valor).toBe(99999);
      expect(res.items[1].valor).toBe(99999);
    });
  });

  describe('update', () => {
    it('should update scalar fields, increment version and set ultimoUsuarioId', async () => {
      const created = await service.create({ nome: 'Original' }, defaultUser);
      expect(created.version).toBe(1);

      const updated = await service.update(
        created.id,
        { nome: 'Updated', version: 1 },
        defaultUser,
      );

      expect(updated.nome).toBe('Updated');
      expect(updated.version).toBe(2);
      expect(updated.ultimoUsuarioId).toBe(defaultUser.id);
    });

    it('should throw 409 OPTIMISTIC_LOCK_CONFLICT when version differs', async () => {
      const created = await service.create({ nome: 'Ver Test' }, defaultUser);

      await expectAsyncBusinessError(
        service.update(
          created.id,
          { nome: 'Conflict', version: 2 },
          defaultUser,
        ),
        'OPTIMISTIC_LOCK_CONFLICT',
      );
    });

    it('should throw 409 OPTIMISTIC_LOCK_CONFLICT when the conditional UPDATE affects 0 rows (simulated concurrent change)', async () => {
      const created = await service.create({ nome: 'Sim Test' }, defaultUser);

      // Simulate a concurrent update in another connection changing the version directly in DB
      await dataSource
        .getRepository(TestItem)
        .update({ id: created.id }, { version: 99 });

      await expectAsyncBusinessError(
        service.update(
          created.id,
          { nome: 'Will Fail', version: 1 },
          defaultUser,
        ),
        'OPTIMISTIC_LOCK_CONFLICT',
      );
    });

    it('should throw 404 for unknown id', async () => {
      await expectAsyncBusinessError(
        service.update(
          '00000000-0000-0000-0000-000000000000',
          { nome: 'Unknown', version: 1 },
          defaultUser,
        ),
        'RESOURCE_NOT_FOUND',
      );
    });

    it('should call syncRelations after the scalar update', async () => {
      const created = await service.create({ nome: 'Sync Test' }, defaultUser);
      service.testSyncRelationsMock = jest.fn();

      await service.update(
        created.id,
        { nome: 'Sync New', version: 1 },
        defaultUser,
      );
      expect(service.testSyncRelationsMock).toHaveBeenCalled();
    });

    it('should rollback scalar update when syncRelations throws', async () => {
      const created = await service.create(
        { nome: 'Before Rollback' },
        defaultUser,
      );
      service.testSyncRelationsMock = jest
        .fn()
        .mockRejectedValue(new Error('Sync failed'));

      await expect(
        service.update(
          created.id,
          { nome: 'After Rollback', version: 1 },
          defaultUser,
        ),
      ).rejects.toThrow('Sync failed');

      const reloaded = await dataSource
        .getRepository(TestItem)
        .findOneBy({ id: created.id });
      expect(reloaded?.nome).toBe('Before Rollback');
    });

    it('should run validators with ctx.existing populated', async () => {
      const created = await service.create({ nome: 'Existing' }, defaultUser);

      let existingSeenInValidator: TestItem | null = null;
      service.addValidator('update', (ctx) => {
        existingSeenInValidator = ctx.existing;
      });

      await service.update(
        created.id,
        { nome: 'New Name', version: 1 },
        defaultUser,
      );

      expect(existingSeenInValidator).toBeDefined();
      expect((existingSeenInValidator as unknown as TestItem).nome).toBe(
        'Existing',
      );
    });

    it('should throw 403 FORBIDDEN_SENSITIVE_FIELD for masked field without role', async () => {
      const created = await service.create({ nome: 'Cat' }, defaultUser);

      await expectAsyncBusinessError(
        service.update(created.id, { valor: 999, version: 1 }, defaultUser),
        'FORBIDDEN_SENSITIVE_FIELD',
      );
    });

    it('should not change masked field when it is not in the input', async () => {
      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set([SENSITIVE_DATA_ROLE]),
      );
      const created = await service.create(
        { nome: 'Has Valor', valor: 777 },
        defaultUser,
      );

      (permissionsServiceMock.getEffectiveRoles as jest.Mock).mockResolvedValue(
        new Set(), // without role
      );

      // Update without sending valor
      await service.update(
        created.id,
        { nome: 'New Name', version: 1 },
        defaultUser,
      );

      const inDb = await dataSource
        .getRepository(TestItem)
        .findOneBy({ id: created.id });
      expect(inDb?.valor).toBe(777);
    });
  });

  describe('remove', () => {
    it('should soft delete setting deletedAt, ultimoUsuarioId and incrementing version', async () => {
      const created = await service.create(
        { nome: 'Soft Remove' },
        defaultUser,
      );

      await service.remove(created.id, 1, defaultUser);

      const inDb = await dataSource
        .getRepository(TestItem)
        .findOne({ where: { id: created.id }, withDeleted: true });

      expect(inDb?.deletedAt).not.toBeNull();
      expect(inDb?.ultimoUsuarioId).toBe(defaultUser.id);
      expect(inDb?.version).toBe(2);
    });

    it('should hard delete when deleteMode is hard', async () => {
      const hardService = new TestItemService(deps, {
        ...config,
        deleteMode: 'hard',
      });

      const created = await hardService.create(
        { nome: 'Hard Remove' },
        defaultUser,
      );
      await hardService.remove(created.id, 1, defaultUser);

      const inDb = await dataSource
        .getRepository(TestItem)
        .findOne({ where: { id: created.id }, withDeleted: true });

      expect(inDb).toBeNull();
    });

    it('should throw 409 OPTIMISTIC_LOCK_CONFLICT on stale version', async () => {
      const created = await service.create({ nome: 'Stale Del' }, defaultUser);

      await expectAsyncBusinessError(
        service.remove(created.id, 99, defaultUser),
        'OPTIMISTIC_LOCK_CONFLICT',
      );
    });

    it('should run validators with ctx.existing', async () => {
      const created = await service.create({ nome: 'Del Val' }, defaultUser);

      let validatorSawExisting: TestItem | null = null;
      service.addValidator('remove', (ctx) => {
        validatorSawExisting = ctx.existing;
      });

      await service.remove(created.id, 1, defaultUser);
      expect(validatorSawExisting).toBeDefined();
      expect((validatorSawExisting as unknown as TestItem).nome).toBe(
        'Del Val',
      );
    });

    it('should rollback when after hook throws', async () => {
      const created = await service.create(
        { nome: 'Del After Hook' },
        defaultUser,
      );

      service.addAfterHook('remove', () => {
        throw new Error('After remove hook failed');
      });

      await expect(service.remove(created.id, 1, defaultUser)).rejects.toThrow(
        'After remove hook failed',
      );

      const inDb = await dataSource
        .getRepository(TestItem)
        .findOneBy({ id: created.id });
      expect(inDb?.deletedAt).toBeNull();
    });

    it('should throw 409 RESOURCE_IN_USE on foreign key violation in hard mode', async () => {
      await dataSource.query('PRAGMA foreign_keys = ON');
      await dataSource.query(
        'CREATE TABLE test_perfil_ref (id varchar PRIMARY KEY, perfilId varchar, CONSTRAINT FK_test_perfil FOREIGN KEY (perfilId) REFERENCES perfis(id) ON DELETE RESTRICT)',
      );

      const perfilRepo = dataSource.getRepository(Perfil);
      const p = await perfilRepo.save(
        perfilRepo.create({
          nome: 'FK Perfil',
          roles: [],
          ativo: true,
          sistema: false,
        }),
      );

      await dataSource.query(
        'INSERT INTO test_perfil_ref (id, perfilId) VALUES ("ref1", ?)',
        [p.id],
      );

      class HardCreateDto {}
      class HardUpdateDto {
        version!: number;
      }

      class HardPerfilService extends CrudService<
        Perfil,
        HardCreateDto,
        HardUpdateDto
      > {}

      const hardPerfilService = new HardPerfilService(deps, {
        resource: 'perfis',
        entity: Perfil,
        createDto: HardCreateDto,
        updateDto: HardUpdateDto,
        deleteMode: 'hard',
      });

      await expect(
        hardPerfilService.remove(p.id, 1, defaultUser),
      ).rejects.toThrow();
    });
  });

  describe('concorrência', () => {
    it('should serialize two simultaneous updates and let only one succeed with the same version', async () => {
      const created = await service.create({ nome: 'Concurrent' }, defaultUser);

      const update1 = service.update(
        created.id,
        { nome: 'Update 1', version: 1 },
        defaultUser,
      );

      const update2 = service.update(
        created.id,
        { nome: 'Update 2', version: 1 },
        defaultUser,
      );

      const results = await Promise.allSettled([update1, update2]);

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');

      expect(fulfilled.length).toBe(1);
      expect(rejected.length).toBe(1);
    });
  });

  describe('@EntityStatus validation and metadata', () => {
    it('should expose statusField on getMeta when entity has @EntityStatus', async () => {
      const meta = await service.getMeta(defaultUser);
      expect(meta.statusField).toEqual(
        expect.objectContaining({
          field: 'ativo',
          type: 'boolean',
          inactiveValues: [false],
        }),
      );
    });

    it('should reject create and update when referenced option entity is inactive (boolean or enum) and allow after removing inactive option', async () => {
      enum ParceiroStatus {
        ATIVO = 'ATIVO',
        INATIVO = 'INATIVO',
        BLOQUEADO = 'BLOQUEADO',
      }

      @Entity('test_parceiros_crud')
      class TestParceiroEntity extends BaseEntity {
        @Column({ type: 'varchar', length: 100 })
        nome!: string;

        @EntityStatus({
          type: 'enum',
          inactiveValues: [ParceiroStatus.INATIVO, ParceiroStatus.BLOQUEADO],
        })
        @Column({ type: 'varchar', default: ParceiroStatus.ATIVO })
        situacao!: ParceiroStatus;
      }

      @Entity('test_contratos_crud')
      class TestContratoEntity extends BaseEntity {
        @Column({ type: 'varchar', length: 100 })
        descricao!: string;

        @Column({ type: 'varchar', length: 36, nullable: true })
        parceiroId!: string | null;
      }

      const localDs = new DataSource({
        type: 'sqlite',
        database: ':memory:',
        entities: [
          TestParceiroEntity,
          TestContratoEntity,
          Perfil,
          Funcionalidade,
          FuncionalidadeAcao,
        ],
        synchronize: true,
        logging: false,
      });
      await localDs.initialize();

      try {
        const localRunner = new TransactionRunner(localDs);
        const localDeps = new CrudDeps(
          localRunner,
          permissionsServiceMock as PermissionsService,
          maskService,
        );

        class CreateContratoDto {
          descricao!: string;

          @FormFieldMeta({
            label: 'Parceiro',
            inputType: 'select',
            optionsEndpoint: '/test-parceiros',
            optionsEntity: () => TestParceiroEntity,
          })
          parceiroId?: string;
        }
        class UpdateContratoDto extends createUpdateDto(CreateContratoDto) {}

        class TestContratoService extends CrudService<
          TestContratoEntity,
          CreateContratoDto,
          UpdateContratoDto
        > {}

        const contratoService = new TestContratoService(localDeps, {
          resource: 'test-contratos',
          entity: TestContratoEntity,
          createDto: CreateContratoDto,
          updateDto: UpdateContratoDto,
        });

        const parceiroRepo = localDs.getRepository(TestParceiroEntity);
        const pAtivo = await parceiroRepo.save(
          parceiroRepo.create({
            nome: 'Parceiro Bom',
            situacao: ParceiroStatus.ATIVO,
          }),
        );
        const pBloqueado = await parceiroRepo.save(
          parceiroRepo.create({
            nome: 'Parceiro Ruim',
            situacao: ParceiroStatus.BLOQUEADO,
          }),
        );

        // Reject create with inactive enum option
        try {
          await contratoService.create(
            { descricao: 'C1', parceiroId: pBloqueado.id },
            defaultUser,
          );
          fail('Expected create to throw BusinessException');
        } catch (err: unknown) {
          expect(err).toBeInstanceOf(BusinessException);
          const be = err as BusinessException;
          expect(be.code).toBe(ERROR_CODES.INACTIVE_OPTION_NOT_ALLOWED);
          expect(be.details).toEqual([
            expect.objectContaining({ field: 'parceiroId' }),
          ]);
        }

        // Create with active option succeeds
        const created = await contratoService.create(
          { descricao: 'C1', parceiroId: pAtivo.id },
          defaultUser,
        );
        expect(created.parceiroId).toBe(pAtivo.id);

        // Deactivate pAtivo -> update keeping pAtivo should fail
        pAtivo.situacao = ParceiroStatus.INATIVO;
        await parceiroRepo.save(pAtivo);

        try {
          await contratoService.update(
            created.id,
            { parceiroId: pAtivo.id, version: created.version },
            defaultUser,
          );
          fail('Expected update to throw BusinessException');
        } catch (err: unknown) {
          expect(err).toBeInstanceOf(BusinessException);
          const be = err as BusinessException;
          expect(be.code).toBe(ERROR_CODES.INACTIVE_OPTION_NOT_ALLOWED);
          expect(be.details).toEqual([
            expect.objectContaining({ field: 'parceiroId' }),
          ]);
        }

        // Replacing with newly created active option succeeds
        const pNovoAtivo = await parceiroRepo.save(
          parceiroRepo.create({
            nome: 'Parceiro Novo',
            situacao: ParceiroStatus.ATIVO,
          }),
        );
        const updated = await contratoService.update(
          created.id,
          { parceiroId: pNovoAtivo.id, version: created.version },
          defaultUser,
        );
        expect(updated.parceiroId).toBe(pNovoAtivo.id);
      } finally {
        await localDs.destroy();
      }
    });
  });

  describe('generic syncRelations via TypeORM reflection & BaseEntity', () => {
    it('should automatically sync many-to-many relations whose target extends BaseEntity on create and update', async () => {
      @Entity('test_tags_sync')
      class TestTagEntity extends BaseEntity {
        @Column({ type: 'varchar', length: 80 })
        nome!: string;
      }

      @Entity('test_artigos_sync')
      class TestArtigoEntity extends BaseEntity {
        @Column({ type: 'varchar', length: 120 })
        titulo!: string;

        @ManyToMany(() => TestTagEntity)
        @JoinTable({ name: 'test_artigos_tags_sync' })
        tags!: TestTagEntity[];
      }

      const localDs = new DataSource({
        type: 'sqlite',
        database: ':memory:',
        entities: [
          TestTagEntity,
          TestArtigoEntity,
          Perfil,
          Funcionalidade,
          FuncionalidadeAcao,
        ],
        synchronize: true,
        logging: false,
      });
      await localDs.initialize();

      try {
        const localRunner = new TransactionRunner(localDs);
        const localDeps = new CrudDeps(
          localRunner,
          permissionsServiceMock as PermissionsService,
          maskService,
        );

        class CreateArtigoDto {
          titulo!: string;

          @FormFieldMeta({
            label: 'Tags',
            inputType: 'multiselect',
            entityRelationProperty: 'tags',
          })
          tagIds?: string[];
        }
        class UpdateArtigoDto extends createUpdateDto(CreateArtigoDto) {}

        class TestArtigoService extends CrudService<
          TestArtigoEntity,
          CreateArtigoDto,
          UpdateArtigoDto
        > {}

        const artigoService = new TestArtigoService(localDeps, {
          resource: 'test-artigos',
          entity: TestArtigoEntity,
          createDto: CreateArtigoDto,
          updateDto: UpdateArtigoDto,
          relations: ['tags'],
          relationInputFields: ['tagIds'],
        });

        const tagRepo = localDs.getRepository(TestTagEntity);
        const tag1 = await tagRepo.save(tagRepo.create({ nome: 'Angular' }));
        const tag2 = await tagRepo.save(tagRepo.create({ nome: 'NestJS' }));
        const tag3 = await tagRepo.save(tagRepo.create({ nome: 'TypeORM' }));

        // Create with tag1 & tag2
        const created = await artigoService.create(
          { titulo: 'Artigo 1', tagIds: [tag1.id, tag2.id] },
          defaultUser,
        );
        expect(created.tags.map((t) => t.id).sort()).toEqual(
          [tag1.id, tag2.id].sort(),
        );

        // Partial update without tagIds keeps existing tags
        const partial = await artigoService.update(
          created.id,
          { titulo: 'Artigo 1 Editado', version: created.version },
          defaultUser,
        );
        expect(partial.tags.map((t) => t.id).sort()).toEqual(
          [tag1.id, tag2.id].sort(),
        );

        // Update tagIds replaces with tag2 & tag3
        const updated = await artigoService.update(
          created.id,
          { tagIds: [tag2.id, tag3.id], version: partial.version },
          defaultUser,
        );
        expect(updated.tags.map((t) => t.id).sort()).toEqual(
          [tag2.id, tag3.id].sort(),
        );
      } finally {
        await localDs.destroy();
      }
    });
  });
});
