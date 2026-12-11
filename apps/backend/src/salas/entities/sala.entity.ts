import { Entity, Column, Index } from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { SalaRecurso, SalaTipo } from '@repo/utils';
import { BaseEntity } from '../../common/crud/base.entity';
import { EntityStatus } from '../../common/crud/decorators/entity-status.decorator';

@Entity('salas')
@Index('IDX_salas_nome_bloco_ativo', ['nome', 'bloco'], {
  unique: true,
  where: '"deletedAt" IS NULL',
})
export class Sala extends BaseEntity {
  @ApiProperty({
    example: 'Sala 101',
    description: 'Nome identificador da sala ou laboratório',
  })
  @Column({ type: 'varchar', length: 100 })
  nome!: string;

  @ApiProperty({
    example: 'Bloco A',
    description: 'Bloco ou prédio onde a sala está localizada',
  })
  @Column({ type: 'varchar', length: 50 })
  bloco!: string;

  @ApiProperty({
    example: 'Sala de aula',
    description: 'Tipo do espaço físico',
  })
  @Column({ type: 'varchar', length: 50 })
  tipo!: SalaTipo;

  @ApiProperty({
    example: 40,
    description: 'Capacidade máxima de pessoas',
  })
  @Column({ type: 'integer' })
  capacidade!: number;

  @ApiProperty({
    example: ['Projetor', 'Ar-condicionado'],
    description: 'Lista de recursos disponíveis na sala',
    type: [String],
  })
  @Column({ type: 'simple-json' })
  recursos!: SalaRecurso[];

  @ApiPropertyOptional({
    example: 'Possui bancada para notebooks',
    description: 'Observações adicionais sobre a sala',
    nullable: true,
  })
  @Column({ type: 'text', nullable: true })
  observacoes!: string | null;

  @ApiProperty({
    example: true,
    description: 'Indica se a sala está ativa e disponível para reservas',
    default: true,
  })
  @EntityStatus()
  @Column({ type: 'boolean', default: true })
  ativo!: boolean;
}
