import { MigrationInterface, QueryRunner } from 'typeorm';

export class CleanupFilmesCategoriasAndSalaBloco1794000000000
  implements MigrationInterface
{
  name = 'CleanupFilmesCategoriasAndSalaBloco1794000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Limpar registros órfãos de permissões legadas (filmes, categorias, cinemas)
    await queryRunner.query(
      `DELETE FROM "perfis_funcionalidades_acoes"
       WHERE "funcionalidade_acao_id" IN (
         SELECT fa."id"
         FROM "funcionalidades_acoes" fa
         INNER JOIN "funcionalidades" f ON f."id" = fa."funcionalidadeId"
         WHERE LOWER(f."nome") IN ('filmes', 'categorias', 'cinemas')
       )`,
    );
    await queryRunner.query(
      `DELETE FROM "funcionalidades_acoes"
       WHERE "funcionalidadeId" IN (
         SELECT "id" FROM "funcionalidades"
         WHERE LOWER("nome") IN ('filmes', 'categorias', 'cinemas')
       )`,
    );
    await queryRunner.query(
      `DELETE FROM "funcionalidades"
       WHERE LOWER("nome") IN ('filmes', 'categorias', 'cinemas')`,
    );

    // 2. Remover tabelas legadas de filmes e categorias
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_filmes_categorias_categoria_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_filmes_categorias_filme_id"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "filmes_categorias"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_filmes_titulo_ano_ativo"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "filmes"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_categorias_nome_ativo"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "categorias"`);

    // 3. Remover coluna "bloco" e atualizar índice único da tabela "salas"
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_salas_nome_bloco_ativo"`,
    );
    const salasTable = await queryRunner.getTable('salas');
    if (salasTable?.findColumnByName('bloco')) {
      await queryRunner.query(`ALTER TABLE "salas" DROP COLUMN "bloco"`);
    }
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_salas_nome_ativo" ON "salas" ("nome") WHERE "deletedAt" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_salas_nome_ativo"`);
    const salasTable = await queryRunner.getTable('salas');
    if (salasTable && !salasTable.findColumnByName('bloco')) {
      await queryRunner.query(
        `ALTER TABLE "salas" ADD COLUMN "bloco" varchar(50) NOT NULL DEFAULT ('')`,
      );
    }
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_salas_nome_bloco_ativo" ON "salas" ("nome", "bloco") WHERE "deletedAt" IS NULL`,
    );

    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "categorias" ("id" varchar PRIMARY KEY NOT NULL, "version" integer NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')), "deletedAt" datetime, "ultimoUsuarioId" varchar(36), "nome" varchar(100) NOT NULL, "ativo" boolean NOT NULL DEFAULT (1), "valor" integer)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_categorias_nome_ativo" ON "categorias" ("nome") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "filmes" ("id" varchar PRIMARY KEY NOT NULL, "version" integer NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')), "deletedAt" datetime, "ultimoUsuarioId" varchar(36), "titulo" varchar(200) NOT NULL, "ano" integer NOT NULL, "diretor" varchar(150) NOT NULL, "duracao" integer NOT NULL, "sinopse" text NOT NULL, "generos" text NOT NULL, "ativo" boolean NOT NULL DEFAULT (1))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_filmes_titulo_ano_ativo" ON "filmes" ("titulo", "ano") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "filmes_categorias" ("filme_id" varchar NOT NULL, "categoria_id" varchar NOT NULL, CONSTRAINT "FK_filmes_categorias_filme" FOREIGN KEY ("filme_id") REFERENCES "filmes" ("id") ON DELETE CASCADE ON UPDATE CASCADE, CONSTRAINT "FK_filmes_categorias_categoria" FOREIGN KEY ("categoria_id") REFERENCES "categorias" ("id") ON DELETE CASCADE ON UPDATE CASCADE, PRIMARY KEY ("filme_id", "categoria_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_filmes_categorias_filme_id" ON "filmes_categorias" ("filme_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_filmes_categorias_categoria_id" ON "filmes_categorias" ("categoria_id")`,
    );
  }
}
