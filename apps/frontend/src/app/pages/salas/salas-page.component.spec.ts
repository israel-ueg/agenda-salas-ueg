import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { SalaDto } from '@repo/utils';
import { AuthService } from '../../core/auth/auth.service';
import { SalasService } from './salas.service';
import { SalasPageComponent } from './salas-page.component';

describe('SalasPageComponent', () => {
  let fixture: ComponentFixture<SalasPageComponent>;
  let component: SalasPageComponent;
  let salasServiceMock: {
    getMeta: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
  };

  const sampleSala: SalaDto = {
    id: 's-1',
    nome: 'Sala 101',
    bloco: 'Bloco A',
    tipo: 'Sala de aula',
    capacidade: 40,
    recursos: ['Projetor', 'Ar-condicionado'],
    observacoes: null,
    ativo: true,
    version: 1,
    createdAt: '2026-12-08T00:00:00.000Z',
    updatedAt: '2026-12-08T00:00:00.000Z',
  };

  beforeEach(async () => {
    salasServiceMock = {
      getMeta: vi.fn().mockReturnValue(
        of({
          resource: 'salas',
          filters: { resource: 'salas', fields: [] },
          createForm: { mode: 'create', fields: [] },
          updateForm: { mode: 'update', fields: [] },
        }),
      ),
      findAll: vi.fn().mockReturnValue(
        of({
          items: [sampleSala],
          total: 1,
          page: 1,
          limit: 10,
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [SalasPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            hasRole: vi.fn().mockReturnValue(true),
            isAuth: vi.fn().mockReturnValue(true),
          },
        },
        {
          provide: SalasService,
          useValue: salasServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SalasPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render generic crud page with salas config', () => {
    const config = component.pageConfig;
    expect(config.resource).toBe('salas');
    expect(config.entityLabel).toBe('Sala');

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('app-generic-crud-page')).toBeTruthy();

    const columnKeys = config.columns.map((c) => c.key);
    expect(columnKeys).toEqual([
      'nome',
      'bloco',
      'tipo',
      'capacidade',
      'recursos',
      'ativo',
    ]);
  });

  it('should format capacidade with lugares suffix, recursos as badges and status as Ativa/Inativa', () => {
    const config = component.pageConfig;

    const capCol = config.columns.find((c) => c.key === 'capacidade');
    expect(capCol?.formatter).toBeDefined();
    expect(capCol?.formatter!(sampleSala)).toBe('40 lugares');

    const recursosCol = config.columns.find((c) => c.key === 'recursos');
    expect(recursosCol?.type).toBe('badges');
    expect(recursosCol?.badgeExtractor).toBeDefined();
    expect(
      recursosCol?.badgeExtractor!(sampleSala).map((b) => b.label),
    ).toEqual(['Projetor', 'Ar-condicionado']);

    const statusCol = config.columns.find((c) => c.key === 'ativo');
    expect(statusCol?.type).toBe('boolean');
    expect(statusCol?.booleanLabels?.trueLabel).toBe('Ativa');
    expect(statusCol?.booleanLabels?.falseLabel).toBe('Inativa');
  });
});
