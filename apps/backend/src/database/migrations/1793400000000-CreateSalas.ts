import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSalas1793400000000 implements MigrationInterface {
  name = 'CreateSalas1793400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "salas" (
        "id" varchar PRIMARY KEY NOT NULL,
        "version" integer NOT NULL,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
        "deletedAt" datetime,
        "ultimoUsuarioId" varchar(36),
        "nome" varchar(100) NOT NULL,
        "bloco" varchar(50) NOT NULL,
        "tipo" varchar(50) NOT NULL,
        "capacidade" integer NOT NULL,
        "recursos" text NOT NULL,
        "observacoes" text,
        "ativo" boolean NOT NULL DEFAULT (1)
      )`,
    );

    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_salas_nome_bloco_ativo" ON "salas" ("nome", "bloco") WHERE "deletedAt" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_salas_nome_bloco_ativo"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "salas"`);
  }
}
