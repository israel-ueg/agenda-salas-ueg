import { RESERVA_FINALIDADES, RESERVA_STATUS } from '@repo/utils';
import { CrudConfig } from '../common/crud/crud.types';
import { Reserva } from './entities/reserva.entity';
import { CreateReservaDto, UpdateReservaDto } from './dto/reserva.dto';

export const reservaCrudConfig: CrudConfig<
  Reserva,
  CreateReservaDto,
  UpdateReservaDto
> = {
  resource: 'reservas',
  entity: Reserva,
  createDto: CreateReservaDto,
  updateDto: UpdateReservaDto,
  deleteMode: 'soft',
  relations: ['sala'],
  sortable: [
    'data',
    'horaInicio',
    'horaFim',
    'finalidade',
    'status',
    'quantidadePessoas',
    'createdAt',
    'updatedAt',
  ],
  filters: {
    data: {
      type: 'string',
      label: 'Data',
      controlType: 'date',
      defaultOperator: 'eq',
      quickFilter: true,
      operators: ['eq', 'gte', 'lte', 'between'],
    },
    salaId: {
      type: 'uuid',
      label: 'Sala',
      controlType: 'select',
      optionsEndpoint: '/salas',
      optionsValueKey: 'id',
      optionsLabelKey: 'nome',
      defaultOperator: 'eq',
      quickFilter: true,
      operators: ['eq', 'in'],
    },
    status: {
      type: 'string',
      label: 'Status',
      controlType: 'select',
      options: RESERVA_STATUS.map((s) => ({ label: s, value: s })),
      defaultOperator: 'eq',
      quickFilter: true,
      operators: ['eq', 'in'],
    },
    finalidade: {
      type: 'string',
      label: 'Finalidade',
      controlType: 'select',
      options: RESERVA_FINALIDADES.map((f) => ({ label: f, value: f })),
      defaultOperator: 'eq',
      quickFilter: false,
      operators: ['eq', 'in'],
    },
  },
};

export const RESERVA_CRUD_CONFIG = reservaCrudConfig;
