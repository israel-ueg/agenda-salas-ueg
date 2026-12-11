import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import type { ReservaFinalidade, ReservaStatus } from '@repo/utils';
import { BaseEntity } from '../../common/crud/base.entity';
import { Sala } from '../../salas/entities/sala.entity';

@Entity('reservas')
@Index('IDX_reservas_sala_data', ['salaId', 'data'])
export class Reserva extends BaseEntity {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Identificador UUID da sala reservada',
  })
  @Column({ type: 'varchar', length: 36 })
  salaId!: string;

  @ApiProperty({
    description: 'Dados da sala vinculada à reserva',
    type: () => Sala,
  })
  @ManyToOne(() => Sala, { eager: false })
  @JoinColumn({ name: 'salaId' })
  sala!: Sala;

  @ApiProperty({
    example: '11111111-1111-1111-1111-111111111111',
    description: 'Identificador do usuário solicitante',
  })
  @Column({ type: 'varchar', length: 36 })
  solicitanteId!: string;

  @ApiProperty({
    example: 'Prof. Ana Souza',
    description: 'Nome do usuário solicitante no momento da reserva',
  })
  @Column({ type: 'varchar', length: 150 })
  solicitanteNome!: string;

  @ApiProperty({
    example: '2026-12-15',
    description: 'Data da reserva no formato YYYY-MM-DD',
  })
  @Column({ type: 'varchar', length: 10 })
  data!: string;

  @ApiProperty({
    example: '08:00',
    description: 'Horário de início (HH:mm)',
  })
  @Column({ type: 'varchar', length: 5 })
  horaInicio!: string;

  @ApiProperty({
    example: '10:00',
    description: 'Horário de término (HH:mm)',
  })
  @Column({ type: 'varchar', length: 5 })
  horaFim!: string;

  @ApiProperty({
    example: 'Aula',
    description: 'Finalidade da reserva',
  })
  @Column({ type: 'varchar', length: 50 })
  finalidade!: ReservaFinalidade;

  @ApiProperty({
    example: 'Prova de Estrutura de Dados – 3º período',
    description: 'Descrição da atividade da reserva',
  })
  @Column({ type: 'varchar', length: 200 })
  descricao!: string;

  @ApiProperty({
    example: 35,
    description: 'Quantidade estimada de pessoas',
  })
  @Column({ type: 'integer' })
  quantidadePessoas!: number;

  @ApiProperty({
    example: 'Confirmada',
    description: 'Status atual da reserva',
    default: 'Confirmada',
  })
  @Column({ type: 'varchar', length: 20, default: 'Confirmada' })
  status!: ReservaStatus;
}
