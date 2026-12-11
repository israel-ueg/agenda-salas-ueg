import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { DashboardResumoDto } from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardService } from '../../core/dashboard/dashboard.service';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let dashboardServiceMock: {
    getResumo: ReturnType<typeof vi.fn>;
  };
  let hasReservasRead: boolean;

  const sampleResumo: DashboardResumoDto = {
    data: '2026-12-15',
    totalSalasAtivas: 6,
    totalReservasHoje: 2,
    salasLivresAgora: 4,
    agendaHoje: [
      {
        reservaId: 'r-1',
        salaNome: 'Sala 101',
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula',
        descricao: 'Programação Web II',
        solicitanteNome: 'Prof. Ana Souza',
      },
      {
        reservaId: 'r-2',
        salaNome: 'Lab 1',
        horaInicio: '14:00',
        horaFim: '16:00',
        finalidade: 'Aula prática',
        descricao: 'Banco de Dados',
        solicitanteNome: 'Prof. Carlos Lima',
      },
    ],
    salasMaisReservadasMes: [
      { salaId: 's-1', salaNome: 'Sala 101', totalReservas: 10 },
      { salaId: 's-2', salaNome: 'Lab 1', totalReservas: 5 },
    ],
  };

  beforeEach(async () => {
    hasReservasRead = true;
    dashboardServiceMock = {
      getResumo: vi.fn().mockReturnValue(of(sampleResumo)),
    };

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            currentUser: () => ({
              id: 'u-1',
              nome: 'Prof. Ana Souza',
              email: 'professor@ueg.br',
            }),
            hasRole: (role: string) =>
              role === 'reservas:read' ? hasReservasRead : true,
          },
        },
        {
          provide: DashboardService,
          useValue: dashboardServiceMock,
        },
      ],
    }).compileComponents();
  });

  it('should render greeting, summary cards, agenda de hoje, top 5 ranking bars and Nova reserva link', () => {
    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Prof. Ana Souza');
    expect(host.textContent).toContain('Reservas hoje');
    expect(host.textContent).toContain('Salas livres agora');
    expect(host.textContent).toContain('Salas ativas');
    expect(host.textContent).toContain('Sala 101');
    expect(host.textContent).toContain('08:00 – 10:00');
    expect(host.textContent).toContain('Programação Web II');
    expect(host.textContent).toContain('10 reservas');
    expect(host.textContent).toContain('5 reservas');

    const novaReservaLink = host.querySelector(
      '[data-testid="dashboard-nova-reserva"]',
    ) as HTMLAnchorElement;
    expect(novaReservaLink).toBeTruthy();
    expect(novaReservaLink.getAttribute('href')).toBe('/reservas');
  });

  it('should render loading state while request is pending', () => {
    const pending$ = new Subject<DashboardResumoDto>();
    dashboardServiceMock.getResumo.mockReturnValue(pending$.asObservable());

    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(
      host.querySelector('[data-testid="dashboard-loading"]'),
    ).not.toBeNull();
  });

  it('should render error state and retry when clicking Tentar novamente', () => {
    dashboardServiceMock.getResumo.mockReturnValueOnce(
      throwError(() => new Error('Network error')),
    );

    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const errorBox = host.querySelector('[data-testid="dashboard-error"]');
    expect(errorBox).not.toBeNull();

    dashboardServiceMock.getResumo.mockReturnValueOnce(of(sampleResumo));
    const retryBtn = host.querySelector(
      '[data-testid="dashboard-retry"]',
    ) as HTMLButtonElement;
    retryBtn.click();
    fixture.detectChanges();

    expect(host.querySelector('[data-testid="dashboard-error"]')).toBeNull();
    expect(host.textContent).toContain('Programação Web II');
  });

  it('should render empty state when agendaHoje and ranking are empty', () => {
    dashboardServiceMock.getResumo.mockReturnValue(
      of({
        data: '2026-12-15',
        totalSalasAtivas: 6,
        totalReservasHoje: 0,
        salasLivresAgora: 6,
        agendaHoje: [],
        salasMaisReservadasMes: [],
      }),
    );

    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Nenhuma reserva para hoje');
    expect(host.textContent).toContain('Nenhuma reserva registrada neste mês');
  });
});
