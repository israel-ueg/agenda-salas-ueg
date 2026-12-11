import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  HORARIOS_RESERVA,
  RESERVA_FINALIDADES,
  RESERVA_STATUS,
} from '@repo/utils';
import type { ReservaFinalidade, ReservaStatus } from '@repo/utils';
import { createUpdateDto } from '../../common/crud/create-update-dto';
import { FormFieldMeta } from '../../common/crud/decorators/form-field-meta.decorator';

export class CreateReservaDto {
  @FormFieldMeta({
    label: 'Sala',
    inputType: 'select',
    optionsEndpoint: '/salas',
    optionsValueKey: 'id',
    optionsLabelKey: 'nome',
    entityRelationProperty: 'sala',
    entityRelationValueKey: 'id',
    order: 1,
  })
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'UUID da sala ativa a ser reservada',
    format: 'uuid',
  })
  @IsUUID('4', { message: 'Selecione uma sala válida' })
  @IsNotEmpty({ message: 'A sala é obrigatória' })
  salaId!: string;

  @FormFieldMeta({
    label: 'Data',
    inputType: 'date',
    order: 2,
  })
  @ApiProperty({
    example: '2026-12-15',
    description: 'Data da reserva no formato YYYY-MM-DD',
  })
  @IsString()
  @IsNotEmpty({ message: 'A data é obrigatória' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'A data deve estar no formato YYYY-MM-DD',
  })
  data!: string;

  @FormFieldMeta({
    label: 'Horário de início',
    inputType: 'select',
    optionsStatic: HORARIOS_RESERVA.map((h) => ({ label: h, value: h })),
    order: 3,
  })
  @ApiProperty({
    example: '08:00',
    description: 'Horário de início em blocos de 30 minutos',
    enum: HORARIOS_RESERVA,
  })
  @IsString()
  @IsNotEmpty({ message: 'O horário de início é obrigatório' })
  @IsIn(HORARIOS_RESERVA, {
    message: 'Horário de início inválido. Selecione um horário da lista.',
  })
  horaInicio!: string;

  @FormFieldMeta({
    label: 'Horário de término',
    inputType: 'select',
    optionsStatic: HORARIOS_RESERVA.map((h) => ({ label: h, value: h })),
    order: 4,
  })
  @ApiProperty({
    example: '10:00',
    description: 'Horário de término em blocos de 30 minutos',
    enum: HORARIOS_RESERVA,
  })
  @IsString()
  @IsNotEmpty({ message: 'O horário de término é obrigatório' })
  @IsIn(HORARIOS_RESERVA, {
    message: 'Horário de término inválido. Selecione um horário da lista.',
  })
  horaFim!: string;

  @FormFieldMeta({
    label: 'Finalidade',
    inputType: 'select',
    optionsStatic: RESERVA_FINALIDADES.map((f) => ({ label: f, value: f })),
    order: 5,
  })
  @ApiProperty({
    example: 'Aula',
    description: 'Finalidade da reserva',
    enum: RESERVA_FINALIDADES,
  })
  @IsString()
  @IsNotEmpty({ message: 'A finalidade é obrigatória' })
  @IsIn(RESERVA_FINALIDADES, {
    message: 'Finalidade inválida. Selecione uma opção válida.',
  })
  finalidade!: ReservaFinalidade;

  @FormFieldMeta({
    label: 'Descrição',
    inputType: 'text',
    placeholder: 'Ex: Prova de Estrutura de Dados – 3º período',
    order: 6,
  })
  @ApiProperty({
    example: 'Prova de Estrutura de Dados – 3º período',
    description: 'Descrição objetiva da atividade',
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty({ message: 'A descrição é obrigatória' })
  @MaxLength(200, {
    message: 'A descrição pode ter no máximo 200 caracteres',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  descricao!: string;

  @FormFieldMeta({
    label: 'Quantidade de pessoas',
    inputType: 'number',
    placeholder: 'Ex: 35',
    order: 7,
  })
  @ApiProperty({
    example: 35,
    description: 'Quantidade prevista de participantes',
    minimum: 1,
  })
  @IsInt({ message: 'A quantidade de pessoas deve ser um número inteiro' })
  @Min(1, { message: 'A quantidade deve ser de pelo menos 1 pessoa' })
  quantidadePessoas!: number;

  @FormFieldMeta({
    label: 'Status',
    inputType: 'select',
    optionsStatic: RESERVA_STATUS.map((s) => ({ label: s, value: s })),
    order: 8,
  })
  @ApiPropertyOptional({
    example: 'Confirmada',
    description: 'Status da reserva',
    enum: RESERVA_STATUS,
    default: 'Confirmada',
  })
  @IsOptional()
  @IsString()
  @IsIn(RESERVA_STATUS, {
    message: 'Status inválido. Selecione Confirmada ou Cancelada.',
  })
  status?: ReservaStatus;
}

export class UpdateReservaDto extends createUpdateDto(CreateReservaDto) {}
