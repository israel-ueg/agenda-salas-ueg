import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EntityManager, IsNull } from 'typeorm';
import * as bcrypt from 'bcrypt';
import {
  ADMIN_PERFIL_NOME,
  ReservaFinalidade,
  ReservaStatus,
  SalaRecurso,
  SalaTipo,
} from '@repo/utils';
import { Perfil } from '../../perfis/entities/perfil.entity';
import { FuncionalidadeAcao } from '../../perfis/entities/funcionalidade-acao.entity';
import { User } from '../../users/entities/user.entity';
import { Sala } from '../../salas/entities/sala.entity';
import { Reserva } from '../../reservas/entities/reserva.entity';
import { TransactionRunner } from '../../common/crud/transaction-runner';
import { RolesSyncService } from '../../perfis/roles-sync.service';

const PROFESSOR_ROLES = [
  'salas:read',
  'reservas:read',
  'reservas:create',
  'reservas:update',
] as const;

interface DemoSalaSpec {
  nome: string;
  bloco: string;
  tipo: SalaTipo;
  capacidade: number;
  recursos: SalaRecurso[];
}

const DEMO_SALAS: readonly DemoSalaSpec[] = [
  {
    nome: 'Sala 101',
    bloco: 'Bloco A',
    tipo: 'Sala de aula',
    capacidade: 40,
    recursos: ['Projetor', 'Ar-condicionado', 'Quadro branco'],
  },
  {
    nome: 'Sala 102',
    bloco: 'Bloco A',
    tipo: 'Sala de aula',
    capacidade: 40,
    recursos: ['Projetor', 'Quadro branco'],
  },
  {
    nome: 'Lab 1',
    bloco: 'Bloco B',
    tipo: 'Laboratório de informática',
    capacidade: 30,
    recursos: ['Computadores', 'Projetor', 'Ar-condicionado'],
  },
  {
    nome: 'Lab 2',
    bloco: 'Bloco B',
    tipo: 'Laboratório de informática',
    capacidade: 30,
    recursos: ['Computadores', 'Projetor', 'Ar-condicionado'],
  },
  {
    nome: 'Auditório',
    bloco: 'Bloco C',
    tipo: 'Auditório',
    capacidade: 120,
    recursos: ['Projetor', 'Ar-condicionado', 'Caixa de som', 'Acessibilidade'],
  },
  {
    nome: 'Sala de Reuniões',
    bloco: 'Bloco A',
    tipo: 'Sala de reunião',
    capacidade: 12,
    recursos: ['Projetor', 'Ar-condicionado'],
  },
];

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly rolesSyncService: RolesSyncService,
    private readonly transactionRunner: TransactionRunner,
    private readonly configService: ConfigService,
  ) {}

  public async onApplicationBootstrap(): Promise<void> {
    await this.seed();
  }

  public async seed(referencia: Date = new Date()): Promise<void> {
    const nodeEnv = this.configService.get<string>('NODE_ENV') || 'development';
    let adminPassword = this.configService.get<string>('ADMIN_PASSWORD');

    if (!adminPassword) {
      if (nodeEnv === 'production') {
        throw new Error('ADMIN_PASSWORD é obrigatória em ambiente de produção');
      }
      adminPassword = 'admin123';
    }

    const adminEmail =
      this.configService.get<string>('ADMIN_EMAIL') || 'admin@ueg.br';

    // 1. Sincronizar catálogo de roles com o banco e perfil Administrador
    await this.rolesSyncService.sync();

    // 2. Garantir usuário administrador vinculado ao perfil
    let adminUser: User | null = null;
    await this.transactionRunner.runInTransaction(async (manager) => {
      const perfilRepo = manager.getRepository(Perfil);
      const adminPerfil = await perfilRepo.findOne({
        where: { nome: ADMIN_PERFIL_NOME },
      });

      if (!adminPerfil) {
        throw new Error(
          `Perfil "${ADMIN_PERFIL_NOME}" não encontrado após sincronização de roles.`,
        );
      }

      const userRepo = manager.getRepository(User);
      const existingUser = await userRepo.findOne({
        where: { email: adminEmail },
      });

      if (!existingUser) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(adminPassword, salt);

        const newAdmin = userRepo.create({
          email: adminEmail,
          nome: 'Administrador',
          senha: hashedPassword,
          ativo: true,
          perfis: [adminPerfil],
          ultimoUsuarioId: null,
        });

        adminUser = await userRepo.save(newAdmin);
        this.logger.log(`Usuário admin (${adminEmail}) criado com sucesso.`);
      } else {
        adminUser = existingUser;
      }
    });

    // 3. Seed opcional de demonstração
    if (this.configService.get<string>('SEED_DEMO') === 'true' && adminUser) {
      await this.seedDemoData(referencia, adminUser);
    }
  }

  private async seedDemoData(referencia: Date, adminUser: User): Promise<void> {
    await this.transactionRunner.runInTransaction(async (manager) => {
      const professorPerfil = await this.garantirPerfilProfessor(manager);
      const professorUser = await this.garantirUsuarioProfessor(
        manager,
        professorPerfil,
      );
      const salasMap = await this.garantirSalasDemo(manager);
      await this.garantirReservasDemo(
        manager,
        salasMap,
        professorUser,
        adminUser,
        referencia,
      );
    });
  }

  private async garantirPerfilProfessor(
    manager: EntityManager,
  ): Promise<Perfil> {
    const perfilRepo = manager.getRepository(Perfil);
    const existing = await perfilRepo.findOne({
      where: { nome: 'Professor', deletedAt: IsNull() },
      relations: ['acoes'],
    });
    if (existing) {
      return existing;
    }

    const acaoRepo = manager.getRepository(FuncionalidadeAcao);
    const allAcoes = await acaoRepo.find({
      where: { deletedAt: IsNull() },
      relations: ['funcionalidade'],
    });

    const roleSet = new Set<string>(PROFESSOR_ROLES);
    const professorAcoes = allAcoes.filter((a) =>
      roleSet.has(`${a.funcionalidade?.nome}:${a.acao}`),
    );

    const perfil = perfilRepo.create({
      nome: 'Professor',
      ativo: true,
      sistema: false,
      acoes: professorAcoes,
      ultimoUsuarioId: null,
    });
    const saved = await perfilRepo.save(perfil);
    this.logger.log('Perfil "Professor" criado para demonstração.');
    return saved;
  }

  private async garantirUsuarioProfessor(
    manager: EntityManager,
    professorPerfil: Perfil,
  ): Promise<User> {
    const userRepo = manager.getRepository(User);
    const existing = await userRepo.findOne({
      where: { email: 'professor@ueg.br' },
    });
    if (existing) {
      return existing;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('prof123', salt);
    const user = userRepo.create({
      email: 'professor@ueg.br',
      nome: 'Prof. Ana Souza',
      senha: hashedPassword,
      ativo: true,
      perfis: [professorPerfil],
      ultimoUsuarioId: null,
    });
    const saved = await userRepo.save(user);
    this.logger.log(
      'Usuário de demonstração (professor@ueg.br) criado com sucesso.',
    );
    return saved;
  }

  private async garantirSalasDemo(
    manager: EntityManager,
  ): Promise<Map<string, Sala>> {
    const salaRepo = manager.getRepository(Sala);
    const salasMap = new Map<string, Sala>();

    for (const spec of DEMO_SALAS) {
      let sala = await salaRepo.findOne({
        where: { nome: spec.nome, bloco: spec.bloco, deletedAt: IsNull() },
      });
      if (!sala) {
        sala = await salaRepo.save(
          salaRepo.create({
            nome: spec.nome,
            bloco: spec.bloco,
            tipo: spec.tipo,
            capacidade: spec.capacidade,
            recursos: [...spec.recursos],
            observacoes: null,
            ativo: true,
            ultimoUsuarioId: null,
          }),
        );
      }
      salasMap.set(spec.nome, sala);
    }

    return salasMap;
  }

  private async garantirReservasDemo(
    manager: EntityManager,
    salasMap: Map<string, Sala>,
    professorUser: User,
    adminUser: User,
    referencia: Date,
  ): Promise<void> {
    const reservaRepo = manager.getRepository(Reserva);
    const emAndamento = this.calcularSlotEmAndamento(referencia);

    const itens: Array<{
      salaNome: string;
      data: string;
      horaInicio: string;
      horaFim: string;
      finalidade: ReservaFinalidade;
      descricao: string;
      quantidadePessoas: number;
      status: ReservaStatus;
      dono: User;
    }> = [
      {
        salaNome: 'Sala 101',
        data: this.adicionarDias(referencia, 0),
        horaInicio: emAndamento.horaInicio,
        horaFim: emAndamento.horaFim,
        finalidade: 'Aula',
        descricao: 'Aula de Programação Web II',
        quantidadePessoas: 35,
        status: 'Confirmada',
        dono: professorUser,
      },
      {
        salaNome: 'Lab 1',
        data: this.adicionarDias(referencia, 0),
        horaInicio: '10:00',
        horaFim: '12:00',
        finalidade: 'Aula prática',
        descricao: 'Oficina de Banco de Dados',
        quantidadePessoas: 28,
        status: 'Confirmada',
        dono: adminUser,
      },
      {
        salaNome: 'Sala 102',
        data: this.adicionarDias(referencia, 0),
        horaInicio: '14:00',
        horaFim: '16:00',
        finalidade: 'Prova',
        descricao: 'Prova de Engenharia de Software',
        quantidadePessoas: 38,
        status: 'Confirmada',
        dono: professorUser,
      },
      {
        salaNome: 'Lab 2',
        data: this.adicionarDias(referencia, 1),
        horaInicio: '08:00',
        horaFim: '10:00',
        finalidade: 'Aula prática',
        descricao: 'Aula prática de Redes de Computadores',
        quantidadePessoas: 25,
        status: 'Confirmada',
        dono: professorUser,
      },
      {
        salaNome: 'Auditório',
        data: this.adicionarDias(referencia, 2),
        horaInicio: '19:00',
        horaFim: '21:00',
        finalidade: 'Evento',
        descricao: 'Semana Acadêmica de Tecnologia UEG',
        quantidadePessoas: 100,
        status: 'Confirmada',
        dono: adminUser,
      },
      {
        salaNome: 'Sala de Reuniões',
        data: this.adicionarDias(referencia, 3),
        horaInicio: '09:00',
        horaFim: '11:00',
        finalidade: 'Reunião',
        descricao: 'Reunião do Colegiado do Curso',
        quantidadePessoas: 10,
        status: 'Confirmada',
        dono: adminUser,
      },
      {
        salaNome: 'Lab 1',
        data: this.adicionarDias(referencia, 4),
        horaInicio: '14:00',
        horaFim: '16:00',
        finalidade: 'Outro',
        descricao: 'Monitoria de Algoritmos',
        quantidadePessoas: 20,
        status: 'Cancelada',
        dono: professorUser,
      },
      {
        salaNome: 'Sala 101',
        data: this.adicionarDias(referencia, 5),
        horaInicio: '19:00',
        horaFim: '21:00',
        finalidade: 'Defesa de TCC',
        descricao: 'Defesa de TCC – Sistemas de Informação',
        quantidadePessoas: 30,
        status: 'Confirmada',
        dono: professorUser,
      },
    ];

    for (const item of itens) {
      const sala = salasMap.get(item.salaNome);
      if (!sala) continue;

      const existing = await reservaRepo.findOne({
        where: {
          salaId: sala.id,
          data: item.data,
          descricao: item.descricao,
          deletedAt: IsNull(),
        },
      });

      if (!existing) {
        await reservaRepo.save(
          reservaRepo.create({
            salaId: sala.id,
            solicitanteId: item.dono.id,
            solicitanteNome: item.dono.nome,
            data: item.data,
            horaInicio: item.horaInicio,
            horaFim: item.horaFim,
            finalidade: item.finalidade,
            descricao: item.descricao,
            quantidadePessoas: item.quantidadePessoas,
            status: item.status,
            ultimoUsuarioId: item.dono.id,
          }),
        );
      }
    }
  }

  private adicionarDias(base: Date, dias: number): string {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    d.setDate(d.getDate() + dias);
    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  private calcularSlotEmAndamento(referencia: Date): {
    horaInicio: string;
    horaFim: string;
  } {
    const minutosAtuais = referencia.getHours() * 60 + referencia.getMinutes();
    const inicioSlot = Math.floor(minutosAtuais / 30) * 30;

    if (inicioSlot >= 7 * 60 && inicioSlot <= 22 * 60) {
      return {
        horaInicio: this.formatarMinutos(inicioSlot),
        horaFim: this.formatarMinutos(inicioSlot + 60),
      };
    }

    if (inicioSlot === 22 * 60 + 30) {
      return {
        horaInicio: '22:30',
        horaFim: '23:00',
      };
    }

    return {
      horaInicio: '08:00',
      horaFim: '10:00',
    };
  }

  private formatarMinutos(totalMinutos: number): string {
    const h = String(Math.floor(totalMinutos / 60)).padStart(2, '0');
    const m = String(totalMinutos % 60).padStart(2, '0');
    return `${h}:${m}`;
  }
}
