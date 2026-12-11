import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardResumoDto } from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardService } from '../../core/dashboard/dashboard.service';
import { BadgeComponent } from '../../shared/components/ui/badge.component';
import { ButtonComponent } from '../../shared/components/ui/button.component';
import {
  CardComponent,
  CardContentComponent,
  CardHeaderComponent,
  CardTitleComponent,
} from '../../shared/components/ui/card.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    ButtonComponent,
    BadgeComponent,
    CardComponent,
    CardHeaderComponent,
    CardTitleComponent,
    CardContentComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  readonly authService = inject(AuthService);

  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly resumo = signal<DashboardResumoDto | null>(null);

  readonly canReadReservas = computed(() =>
    this.authService.hasRole('reservas:read'),
  );

  readonly dataFormatada = computed(() => {
    const raw = this.resumo()?.data;
    if (!raw) return '';
    const partes = raw.split('-');
    if (partes.length !== 3) return raw;
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  });

  readonly maxReservasMes = computed(() => {
    const lista = this.resumo()?.salasMaisReservadasMes ?? [];
    if (lista.length === 0) return 1;
    return Math.max(1, ...lista.map((item) => item.totalReservas));
  });

  ngOnInit(): void {
    if (this.canReadReservas()) {
      this.carregarResumo();
    }
  }

  carregarResumo(): void {
    this.loading.set(true);
    this.error.set(null);

    this.dashboardService.getResumo().subscribe({
      next: (dados) => {
        this.resumo.set(dados);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(
          'Não foi possível carregar o resumo de reservas no momento.',
        );
        this.loading.set(false);
      },
    });
  }

  calcularPorcentagemBarra(totalReservas: number): number {
    return Math.round((totalReservas / this.maxReservasMes()) * 100);
  }
}
