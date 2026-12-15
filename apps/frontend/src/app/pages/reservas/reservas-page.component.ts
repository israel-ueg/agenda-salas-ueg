import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RESERVAS_GERENCIAR_TODAS_ROLE, ReservaDto } from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import {
  CrudPageConfig,
  GenericCrudPageComponent,
} from '../../shared/components/crud/generic-crud-page.component';
import { ReservasService } from './reservas.service';

function formatarDataBr(dataIso: string): string {
  const partes = dataIso.split('-');
  if (partes.length !== 3) {
    return dataIso;
  }
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

@Component({
  selector: 'app-reservas-page',
  standalone: true,
  imports: [GenericCrudPageComponent],
  templateUrl: './reservas-page.component.html',
  styleUrl: './reservas-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservasPageComponent {
  private readonly reservasService = inject(ReservasService);
  private readonly authService = inject(AuthService);

  private podeGerenciarReserva(row: ReservaDto): boolean {
    if (this.authService.hasRole(RESERVAS_GERENCIAR_TODAS_ROLE)) {
      return true;
    }
    const currentUser = this.authService.currentUser?.();
    return Boolean(currentUser && row.solicitanteId === currentUser.id);
  }

  readonly pageConfig: CrudPageConfig<ReservaDto> = {
    title: 'Reservas de Salas',
    subtitle: 'Consulte a agenda, reserve espaços disponíveis e gerencie seus horários.',
    entityLabel: 'Reserva',
    emptyTitle: 'Nenhuma reserva encontrada',
    resource: 'reservas',
    service: this.reservasService,
    initialSorts: [
      { field: 'data', direction: 'ASC' },
      { field: 'horaInicio', direction: 'ASC' },
    ],
    canEditRow: (row) => this.podeGerenciarReserva(row),
    canDeleteRow: (row) => this.podeGerenciarReserva(row),
    disabledRowTooltip: 'Você só pode alterar ou excluir as suas próprias reservas',
    columns: [
      {
        key: 'data',
        label: 'Data',
        sortable: true,
        type: 'text',
        formatter: (row) => formatarDataBr(row.data),
      },
      {
        key: 'horaInicio',
        label: 'Horário',
        sortable: true,
        sortField: 'horaInicio',
        type: 'text',
        formatter: (row) => `${row.horaInicio} – ${row.horaFim}`,
      },
      {
        key: 'sala',
        label: 'Sala',
        sortable: false,
        type: 'text',
        formatter: (row) => row.sala?.nome ?? '—',
      },
      {
        key: 'finalidade',
        label: 'Finalidade',
        sortable: true,
        type: 'badges',
        badgeExtractor: (row) => [
          {
            label: row.finalidade,
            variant: 'outline' as const,
          },
        ],
      },
      {
        key: 'descricao',
        label: 'Descrição',
        sortable: false,
        type: 'text',
      },
      {
        key: 'solicitanteNome',
        label: 'Solicitante',
        sortable: false,
        type: 'text',
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        type: 'badges',
        badgeExtractor: (row) => [
          {
            label: row.status,
            variant:
              row.status === 'Confirmada'
                ? ('success' as const)
                : ('secondary' as const),
          },
        ],
      },
    ],
  };
}
