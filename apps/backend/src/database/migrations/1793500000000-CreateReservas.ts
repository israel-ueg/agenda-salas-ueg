import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReservas1793500000000 implements MigrationInterface {
  name = 'CreateReservas1793500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reservas" (
        "id" varchar PRIMARY KEY NOT NULL,
        "version" integer NOT NULL,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
        "deletedAt" datetime,
        "ultimoUsuarioId" varchar(36),
        "salaId" varchar(36) NOT NULL,
        "solicitanteId" varchar(36) NOT NULL,
        "solicitanteNome" varchar(150) NOT NULL,
        "data" varchar(10) NOT NULL,
        "horaInicio" varchar(5) NOT NULL,
        "horaFim" varchar(5) NOT NULL,
        "finalidade" varchar(50) NOT NULL,
        "descricao" varchar(200) NOT NULL,
        "quantidadePessoas" integer NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT ('Confirmada'),
        CONSTRAINT "FK_reservas_sala" FOREIGN KEY ("salaId") REFERENCES "salas" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
      )`,
    );

    await queryRunner.query(
      `CREATE INDEX "IDX_reservas_sala_data" ON "reservas" ("salaId", "data")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_reservas_sala_data"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "reservas"`);
  }
}
