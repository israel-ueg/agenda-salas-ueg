import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SALA_RECURSOS, SALA_TIPOS } from '@repo/utils';
import type { SalaRecurso, SalaTipo } from '@repo/utils';
import { createUpdateDto } from '../../common/crud/create-update-dto';
import { FormFieldMeta } from '../../common/crud/decorators/form-field-meta.decorator';

export class CreateSalaDto {
  @FormFieldMeta({
    label: 'Nome',
    inputType: 'text',
    placeholder: 'Ex: Sala 101',
    order: 1,
  })
  @ApiProperty({
    example: 'Sala 101',
    description: 'Nome da sala ou laboratório (único por bloco)',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  nome!: string;

  @FormFieldMeta({
    label: 'Bloco',
    inputType: 'text',
    placeholder: 'Ex: Bloco A',
    order: 2,
  })
  @ApiProperty({
    example: 'Bloco A',
    description: 'Bloco onde a sala está localizada',
    maxLength: 50,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  bloco!: string;

  @FormFieldMeta({
    label: 'Tipo',
    inputType: 'select',
    optionsStatic: SALA_TIPOS.map((t) => ({ label: t, value: t })),
    order: 3,
  })
  @ApiProperty({
    example: 'Sala de aula',
    description: 'Tipo da sala',
    enum: SALA_TIPOS,
  })
  @IsString()
  @IsNotEmpty()
  @IsIn(SALA_TIPOS, {
    message: 'Tipo de sala inválido. Selecione uma opção válida.',
  })
  tipo!: SalaTipo;

  @FormFieldMeta({
    label: 'Capacidade',
    inputType: 'number',
    placeholder: 'Ex: 40',
    order: 4,
  })
  @ApiProperty({
    example: 40,
    description: 'Capacidade máxima de ocupação da sala',
    minimum: 1,
    maximum: 500,
  })
  @IsInt()
  @Min(1, { message: 'A capacidade deve ser de pelo menos 1 lugar' })
  @Max(500, { message: 'A capacidade máxima permitida é de 500 lugares' })
  capacidade!: number;

  @FormFieldMeta({
    label: 'Recursos',
    inputType: 'multiselect',
    optionsStatic: SALA_RECURSOS.map((r) => ({ label: r, value: r })),
    order: 5,
  })
  @ApiPropertyOptional({
    example: ['Projetor', 'Ar-condicionado'],
    description: 'Recursos disponíveis na sala',
    type: [String],
    enum: SALA_RECURSOS,
  })
  @IsOptional()
  @IsArray()
  @IsIn(SALA_RECURSOS, {
    each: true,
    message: 'Recurso inválido. Selecione opções válidas da lista.',
  })
  recursos?: SalaRecurso[];

  @FormFieldMeta({
    label: 'Observações',
    inputType: 'text',
    placeholder: 'Ex: Possui acesso por rampa no térreo',
    order: 6,
  })
  @ApiPropertyOptional({
    example: 'Possui acesso por rampa no térreo',
    description: 'Observações adicionais sobre o espaço',
    maxLength: 500,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
  })
  observacoes?: string | null;

  @FormFieldMeta({
    label: 'Sala Ativa',
    inputType: 'boolean',
    order: 7,
  })
  @ApiPropertyOptional({
    example: true,
    description: 'Indica se a sala está ativa para novas reservas',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}

export class UpdateSalaDto extends createUpdateDto(CreateSalaDto) {}
