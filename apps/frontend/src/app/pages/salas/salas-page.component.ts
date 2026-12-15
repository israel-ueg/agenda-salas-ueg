import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SalaDto } from '@repo/utils';
import {
  CrudPageConfig,
  GenericCrudPageComponent,
} from '../../shared/components/crud/generic-crud-page.component';
import { SalasService } from './salas.service';

@Component({
  selector: 'app-salas-page',
  standalone: true,
  imports: [GenericCrudPageComponent],
  templateUrl: './salas-page.component.html',
  styleUrl: './salas-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalasPageComponent {
  private readonly salasService = inject(SalasService);

  readonly pageConfig: CrudPageConfig<SalaDto> = {
    title: 'Salas e Laboratórios',
    subtitle: 'Gerencie as salas de aula, laboratórios e auditórios do campus.',
    entityLabel: 'Sala',
    emptyTitle: 'Nenhuma sala encontrada',
    resource: 'salas',
    service: this.salasService,
    columns: [
      {
        key: 'nome',
        label: 'Nome',
        sortable: true,
        type: 'text',
      },
      {
        key: 'bloco',
        label: 'Bloco',
        sortable: true,
        type: 'text',
      },
      {
        key: 'tipo',
        label: 'Tipo',
        sortable: true,
        type: 'text',
      },
      {
        key: 'capacidade',
        label: 'Capacidade',
        sortable: true,
        type: 'text',
        formatter: (row) =>
          row.capacidade === 1 ? '1 lugar' : `${row.capacidade} lugares`,
      },
      {
        key: 'recursos',
        label: 'Recursos',
        sortable: false,
        type: 'badges',
        badgeExtractor: (row) =>
          (row.recursos ?? []).map((r) => ({
            label: r,
            variant: 'outline' as const,
          })),
      },
      {
        key: 'ativo',
        label: 'Status',
        sortable: true,
        type: 'boolean',
        booleanLabels: {
          trueLabel: 'Ativa',
          falseLabel: 'Inativa',
          trueVariant: 'success',
          falseVariant: 'secondary',
        },
      },
    ],
  };
}
