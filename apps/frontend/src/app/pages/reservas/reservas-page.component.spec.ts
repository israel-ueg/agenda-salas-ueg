import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { RESERVAS_GERENCIAR_TODAS_ROLE, ReservaDto } from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { ReservasService } from './reservas.service';
import { ReservasPageComponent } from './reservas-page.component';

describe('ReservasPageComponent', () => {
  let fixture: ComponentFixture<ReservasPageComponent>;
  let component: ReservasPageComponent;
  let reservasServiceMock: {
    getMeta: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
  };
  let grantedRoles: Set<string>;
  let currentUserId: string;

  const sampleReserva: ReservaDto = {
    id: 'r-1',
    salaId: 's-1',
    sala: {
      id: 's-1',
      nome: 'Sala 101',
      bloco: 'Bloco A',
      capacidade: 40,
    },
    solicitanteId: 'u-1',
    solicitanteNome: 'Prof. Ana Souza',
    data: '2026-12-15',
    horaInicio: '08:00',
    horaFim: '10:00',
    finalidade: 'Aula',
    descricao: 'Aula de Programação Web II',
    quantidadePessoas: 35,
    status: 'Confirmada',
    version: 1,
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
  };

  beforeEach(async () => {
    grantedRoles = new Set([
      'reservas:read',
      'reservas:create',
      'reservas:update',
      'reservas:delete',
    ]);
    currentUserId = 'u-1';

    reservasServiceMock = {
      getMeta: vi.fn().mockReturnValue(
        of({
          resource: 'reservas',
          filters: { resource: 'reservas', fields: [] },
          createForm: { mode: 'create', fields: [] },
          updateForm: { mode: 'update', fields: [] },
        }),
      ),
      findAll: vi.fn().mockReturnValue(
        of({
          items: [sampleReserva],
          total: 1,
          page: 1,
          limit: 10,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [ReservasPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            hasRole: (role: string) => grantedRoles.has(role),
            isAuth: () => true,
            currentUser: () => ({
              id: currentUserId,
              nome: 'Prof. Ana Souza',
              email: 'ana@ueg.br',
            }),
          },
        },
        {
          provide: ReservasService,
          useValue: reservasServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ReservasPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should configure GenericCrudPageComponent with reservas columns and default ascending sort by data and horaInicio', () => {
    const config = component.pageConfig;
    expect(config.resource).toBe('reservas');
    expect(config.entityLabel).toBe('Reserva');
    expect(config.initialSorts).toEqual([
      { field: 'data', direction: 'ASC' },
      { field: 'horaInicio', direction: 'ASC' },
    ]);

    expect(reservasServiceMock.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        sorts: [
          { field: 'data', direction: 'ASC' },
          { field: 'horaInicio', direction: 'ASC' },
        ],
      }),
    );

    const keys = config.columns.map((c) => c.key);
    expect(keys).toEqual([
      'data',
      'horaInicio',
      'sala',
      'finalidade',
      'descricao',
      'solicitanteNome',
      'status',
    ]);
  });

  it('should format data as dd/MM/yyyy without timezone shift, horario range, sala name, and badges for finalidade and status', () => {
    const config = component.pageConfig;

    const dataCol = config.columns.find((c) => c.key === 'data');
    expect(dataCol?.type).toBe('text');
    expect(dataCol?.formatter!(sampleReserva)).toBe('15/12/2026');

    const horarioCol = config.columns.find((c) => c.key === 'horaInicio');
    expect(horarioCol?.formatter!(sampleReserva)).toBe('08:00 – 10:00');

    const salaCol = config.columns.find((c) => c.key === 'sala');
    expect(salaCol?.formatter!(sampleReserva)).toBe('Sala 101');

    const finCol = config.columns.find((c) => c.key === 'finalidade');
    expect(finCol?.type).toBe('badges');
    expect(finCol?.badgeExtractor!(sampleReserva)).toEqual([
      { label: 'Aula', variant: 'outline' },
    ]);

    const statusCol = config.columns.find((c) => c.key === 'status');
    expect(statusCol?.type).toBe('badges');
    expect(statusCol?.badgeExtractor!(sampleReserva)).toEqual([
      { label: 'Confirmada', variant: 'success' },
    ]);
    expect(
      statusCol?.badgeExtractor!({
        ...sampleReserva,
        status: 'Cancelada',
      }),
    ).toEqual([{ label: 'Cancelada', variant: 'secondary' }]);
  });

  it('should allow editing/deleting only own reservas unless user has reservas:gerenciar-todas', () => {
    const config = component.pageConfig;

    expect(config.canEditRow!(sampleReserva)).toBe(true);
    expect(config.canDeleteRow!(sampleReserva)).toBe(true);

    const outraReserva: ReservaDto = {
      ...sampleReserva,
      id: 'r-2',
      solicitanteId: 'u-outro',
    };
    expect(config.canEditRow!(outraReserva)).toBe(false);
    expect(config.canDeleteRow!(outraReserva)).toBe(false);

    grantedRoles.add(RESERVAS_GERENCIAR_TODAS_ROLE);
    expect(config.canEditRow!(outraReserva)).toBe(true);
    expect(config.canDeleteRow!(outraReserva)).toBe(true);
  });
});
