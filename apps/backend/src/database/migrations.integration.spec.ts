import { DataSource } from 'typeorm';
import { join } from 'path';
import { User } from '../users/entities/user.entity';
import { Perfil } from '../perfis/entities/perfil.entity';
import { Funcionalidade } from '../perfis/entities/funcionalidade.entity';
import { FuncionalidadeAcao } from '../perfis/entities/funcionalidade-acao.entity';
import { Sala } from '../salas/entities/sala.entity';
import { Reserva } from '../reservas/entities/reserva.entity';

describe('Database Migrations Integration', () => {
  let dataSource: DataSource;

  beforeEach(async () => {
    dataSource = new DataSource({
      type: 'sqlite',
      database: ':memory:',
      entities: [
        User,
        Perfil,
        Funcionalidade,
        FuncionalidadeAcao,
        Sala,
        Reserva,
      ],
      migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
      synchronize: false,
      migrationsRun: false,
      logging: false,
    });
    await dataSource.initialize();
  });

  afterEach(async () => {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('should apply all migrations on an empty in-memory database', async () => {
    const executedMigrations = await dataSource.runMigrations();
    expect(executedMigrations.length).toBe(6);
    expect(executedMigrations[0].name).toContain('InitialSchema');
    expect(executedMigrations[1].name).toContain(
      'CreateFuncionalidadesAndAcoes',
    );
    expect(executedMigrations[2].name).toContain(
      'CreateFilmesAndFilmesCategorias',
    );
    expect(executedMigrations[3].name).toContain('CreateSalas');
    expect(executedMigrations[4].name).toContain('CreateReservas');
    expect(executedMigrations[5].name).toContain(
      'CleanupFilmesCategoriasAndSalaBloco',
    );
  });

  it('should keep active tables without legacy filmes, categorias, or salas.bloco', async () => {
    await dataSource.runMigrations();
    const queryRunner = dataSource.createQueryRunner();

    const tables = [
      'users',
      'perfis',
      'users_perfis',
      'funcionalidades',
      'funcionalidades_acoes',
      'perfis_funcionalidades_acoes',
      'salas',
      'reservas',
    ];
    for (const table of tables) {
      const tableExists = await queryRunner.hasTable(table);
      expect(tableExists).toBe(true);
    }

    for (const legacyTable of ['categorias', 'filmes', 'filmes_categorias']) {
      expect(await queryRunner.hasTable(legacyTable)).toBe(false);
    }

    for (const table of [
      'users',
      'perfis',
      'funcionalidades',
      'funcionalidades_acoes',
      'salas',
      'reservas',
    ]) {
      const columns = await queryRunner.getTable(table);
      expect(columns?.findColumnByName('id')).toBeDefined();
      expect(columns?.findColumnByName('version')).toBeDefined();
      expect(columns?.findColumnByName('createdAt')).toBeDefined();
      expect(columns?.findColumnByName('updatedAt')).toBeDefined();
      expect(columns?.findColumnByName('deletedAt')).toBeDefined();
      expect(columns?.findColumnByName('ultimoUsuarioId')).toBeDefined();
    }

    const salasTable = await queryRunner.getTable('salas');
    expect(salasTable?.findColumnByName('nome')).toBeDefined();
    expect(salasTable?.findColumnByName('bloco')).toBeUndefined();

    const perfilTable = await queryRunner.getTable('perfis');
    expect(perfilTable?.findColumnByName('roles')).toBeUndefined();

    await queryRunner.release();
  });

  it('should revert all migrations cleanly', async () => {
    await dataSource.runMigrations();
    await dataSource.undoLastMigration(); // Undo CleanupFilmesCategoriasAndSalaBloco
    await dataSource.undoLastMigration(); // Undo CreateReservas
    await dataSource.undoLastMigration(); // Undo CreateSalas
    await dataSource.undoLastMigration(); // Undo CreateFilmesAndFilmesCategorias
    await dataSource.undoLastMigration(); // Undo CreateFuncionalidadesAndAcoes
    await dataSource.undoLastMigration(); // Undo InitialSchema

    const queryRunner = dataSource.createQueryRunner();
    const tables = [
      'users',
      'perfis',
      'categorias',
      'users_perfis',
      'funcionalidades',
      'funcionalidades_acoes',
      'perfis_funcionalidades_acoes',
      'filmes',
      'filmes_categorias',
      'salas',
      'reservas',
    ];
    for (const table of tables) {
      const tableExists = await queryRunner.hasTable(table);
      expect(tableExists).toBe(false);
    }
    await queryRunner.release();
  });

  it('should reject two active funcionalidades with the same nome, but allow reusing after soft-delete', async () => {
    await dataSource.runMigrations();
    const repo = dataSource.getRepository(Funcionalidade);

    const f1 = repo.create({ nome: 'salas' });
    await repo.save(f1);

    const f2 = repo.create({ nome: 'salas' });
    await expect(repo.save(f2)).rejects.toThrow();

    await repo.softRemove(f1);

    const f3 = repo.create({ nome: 'salas' });
    const saved = await repo.save(f3);
    expect(saved.id).toBeDefined();
    expect(saved.id).not.toBe(f1.id);
  });

  it('should reject duplicate active (funcionalidadeId, acao), but allow after soft-delete with new ID', async () => {
    await dataSource.runMigrations();
    const funcRepo = dataSource.getRepository(Funcionalidade);
    const acaoRepo = dataSource.getRepository(FuncionalidadeAcao);

    const func = await funcRepo.save(funcRepo.create({ nome: 'salas' }));

    const a1 = await acaoRepo.save(
      acaoRepo.create({ funcionalidadeId: func.id, acao: 'create' }),
    );

    const a2 = acaoRepo.create({ funcionalidadeId: func.id, acao: 'create' });
    await expect(acaoRepo.save(a2)).rejects.toThrow();

    await acaoRepo.softRemove(a1);

    const a3 = acaoRepo.create({ funcionalidadeId: func.id, acao: 'create' });
    const saved = await acaoRepo.save(a3);
    expect(saved.id).toBeDefined();
    expect(saved.id).not.toBe(a1.id);
  });

  it('should reject duplicate active nome on salas, but allow reusing after soft-delete', async () => {
    await dataSource.runMigrations();
    const repo = dataSource.getRepository(Sala);

    const s1 = repo.create({
      nome: 'Sala 101',
      tipo: 'Sala de aula',
      capacidade: 40,
      recursos: ['Projetor'],
      observacoes: null,
      ativo: true,
    });
    await repo.save(s1);

    const s2 = repo.create({
      nome: 'Sala 101',
      tipo: 'Sala de aula',
      capacidade: 35,
      recursos: [],
      observacoes: null,
      ativo: true,
    });
    await expect(repo.save(s2)).rejects.toThrow();

    await repo.softRemove(s1);

    const s3 = repo.create({
      nome: 'Sala 101',
      tipo: 'Sala de aula',
      capacidade: 35,
      recursos: [],
      observacoes: null,
      ativo: true,
    });
    const saved = await repo.save(s3);
    expect(saved.id).toBeDefined();
    expect(saved.id).not.toBe(s1.id);
  });
});
