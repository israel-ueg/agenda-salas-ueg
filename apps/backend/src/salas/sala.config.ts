import { SALA_TIPOS } from '@repo/utils';
import { CrudConfig } from '../common/crud/crud.types';
import { Sala } from './entities/sala.entity';
import { CreateSalaDto, UpdateSalaDto } from './dto/sala.dto';

export const salaCrudConfig: CrudConfig<Sala, CreateSalaDto, UpdateSalaDto> = {
  resource: 'salas',
  entity: Sala,
  createDto: CreateSalaDto,
  updateDto: UpdateSalaDto,
  deleteMode: 'soft',
  sortable: [
    'nome',
    'bloco',
    'tipo',
    'capacidade',
    'ativo',
    'createdAt',
    'updatedAt',
  ],
  filters: {
    nome: {
      type: 'string',
      label: 'Nome',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      operators: ['eq', 'like'],
    },
    bloco: {
      type: 'string',
      label: 'Bloco',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      operators: ['eq', 'like'],
    },
    tipo: {
      type: 'string',
      label: 'Tipo',
      controlType: 'select',
      options: SALA_TIPOS.map((t) => ({ label: t, value: t })),
      defaultOperator: 'eq',
      quickFilter: true,
      operators: ['eq', 'in'],
    },
    capacidade: {
      type: 'number',
      label: 'Capacidade',
      controlType: 'number',
      defaultOperator: 'gte',
      quickFilter: false,
      operators: ['eq', 'gt', 'gte', 'lt', 'lte', 'between'],
    },
    ativo: {
      type: 'boolean',
      label: 'Status',
      controlType: 'boolean',
      defaultOperator: 'eq',
      quickFilter: true,
      operators: ['eq'],
    },
  },
};

export const SALA_CRUD_CONFIG = salaCrudConfig;
