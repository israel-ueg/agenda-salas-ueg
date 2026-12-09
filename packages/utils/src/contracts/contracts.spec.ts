import {
  PAGE_DEFAULT_LIMIT,
  PAGE_MAX_LIMIT,
  SENSITIVE_DATA_ROLE,
  MASK_DEFAULT_NUMERIC,
  ROLE_FORMAT,
  ERROR_CODES,
  FILTER_OPERATORS,
  FilterOperator,
  SearchFilterConfigDto,
  SmartFilterFieldMeta,
  MasterDetailFilterConfig,
  CrudFormSchemaDto,
  CrudFormFieldSchema,
  CrudResourceMetaDto,
  EntityStatusFieldMeta,
  FuncionalidadeAcaoDto,
  FuncionalidadeGroupDto,
  RolesSyncResultDto,
  FILME_GENEROS,
  FilmeDto,
  SALA_TIPOS,
  SALA_RECURSOS,
  RESERVA_FINALIDADES,
  RESERVA_STATUS,
  HORARIOS_RESERVA,
  RESERVAS_GERENCIAR_TODAS_ROLE,
  SalaDto,
  ReservaDto,
  DashboardResumoDto,
} from "../index";

describe("Contracts", () => {
  it("should export PAGE_DEFAULT_LIMIT as 10 and PAGE_MAX_LIMIT as 5000", () => {
    expect(PAGE_DEFAULT_LIMIT).toBe(10);
    expect(PAGE_MAX_LIMIT).toBe(5000);
  });

  it("should export SENSITIVE_DATA_ROLE as global:dados-sensiveis and match ROLE_FORMAT", () => {
    expect(SENSITIVE_DATA_ROLE).toBe("global:dados-sensiveis");
    expect(ROLE_FORMAT.test(SENSITIVE_DATA_ROLE)).toBe(true);
  });

  it("should export MASK_DEFAULT_NUMERIC as 99999", () => {
    expect(MASK_DEFAULT_NUMERIC).toBe(99999);
  });

  it('ROLE_FORMAT should accept "categorias:create" and "users:reset-password"', () => {
    expect(ROLE_FORMAT.test("categorias:create")).toBe(true);
    expect(ROLE_FORMAT.test("users:reset-password")).toBe(true);
  });

  it('ROLE_FORMAT should reject "Categorias:create", "categorias", "categorias:", ":read"', () => {
    expect(ROLE_FORMAT.test("Categorias:create")).toBe(false);
    expect(ROLE_FORMAT.test("categorias")).toBe(false);
    expect(ROLE_FORMAT.test("categorias:")).toBe(false);
    expect(ROLE_FORMAT.test(":read")).toBe(false);
  });

  it("ERROR_CODES should contain every code listed in spec section 6.4", () => {
    const expectedCodes = [
      "VALIDATION_ERROR",
      "QUERY_PARAM_INVALID",
      "QUERY_FIELD_NOT_ALLOWED",
      "UNAUTHORIZED",
      "FORBIDDEN",
      "FORBIDDEN_SENSITIVE_FIELD",
      "RESOURCE_NOT_FOUND",
      "OPTIMISTIC_LOCK_CONFLICT",
      "RESOURCE_CONFLICT",
      "RESOURCE_IN_USE",
      "INTERNAL_ERROR",
      "CATEGORIA_NOME_EXISTS",
      "PERFIL_NOME_EXISTS",
      "PERFIL_ROLE_INVALID",
      "PERFIL_SISTEMA_PROTEGIDO",
      "PERFIL_IN_USE",
      "USER_EMAIL_EXISTS",
      "USER_PERFIL_INVALID",
      "USER_LAST_ADMIN",
      "USER_NOT_FOUND",
    ];

    for (const code of expectedCodes) {
      expect(ERROR_CODES).toHaveProperty(code, code);
    }
  });

  it("should export FILTER_OPERATORS containing eq, ne, like, gt, gte, lt, lte, in, between", () => {
    const expectedOperators: FilterOperator[] = [
      "eq",
      "ne",
      "like",
      "gt",
      "gte",
      "lt",
      "lte",
      "in",
      "between",
    ];
    expect(FILTER_OPERATORS).toEqual(expectedOperators);
  });

  it("should validate structure of SearchFilterConfigDto, SmartFilterFieldMeta and MasterDetailFilterConfig", () => {
    const masterDetail: MasterDetailFilterConfig = {
      parentField: "perfilId",
      parentLabel: "Perfil",
      parentEndpoint: "/perfis",
      parentValueKey: "id",
      parentLabelKey: "nome",
      childEndpoint: "/roles",
      parentParamName: "perfilId",
      childValueKey: "code",
      childLabelKey: "label",
    };

    const fieldMeta: SmartFilterFieldMeta = {
      field: "nome",
      label: "Nome",
      type: "string",
      controlType: "text",
      operators: ["eq", "like"],
      defaultOperator: "like",
      quickFilter: true,
      placeholder: "Buscar por nome...",
      options: [{ label: "Ativo", value: true }],
      optionsEndpoint: "/perfis",
      optionsValueKey: "id",
      optionsLabelKey: "nome",
      masterDetail,
      requiredRole: "DADOS_SENSIVEIS",
    };

    const config: SearchFilterConfigDto = {
      resource: "users",
      fields: [fieldMeta],
    };

    expect(config.resource).toBe("users");
    expect(config.fields).toHaveLength(1);
    expect(config.fields[0].masterDetail?.parentField).toBe("perfilId");
  });

  it("should validate structure of CrudFormSchemaDto, CrudFormFieldSchema and CrudResourceMetaDto", () => {
    const formField: CrudFormFieldSchema = {
      name: "nome",
      label: "Nome Completo",
      inputType: "text",
      required: true,
      defaultValue: "",
      placeholder: "Digite o nome",
      description: "Nome do usuário",
      order: 1,
      hidden: false,
      readOnly: false,
      masked: false,
      omitOnSubmit: false,
      requiredRole: "DADOS_SENSIVEIS",
      validations: [
        { type: "required", message: "Nome é obrigatório" },
        { type: "maxLength", value: 100, message: "Máximo 100 caracteres" },
      ],
      options: [{ label: "Opção 1", value: "1" }],
      optionsEndpoint: "/perfis",
      optionsValueKey: "id",
      optionsLabelKey: "nome",
      entityRelationProperty: "perfis",
      entityRelationValueKey: "id",
    };

    const createForm: CrudFormSchemaDto = {
      mode: "create",
      fields: [formField],
    };

    const updateForm: CrudFormSchemaDto = {
      mode: "update",
      fields: [
        formField,
        {
          name: "version",
          label: "Version",
          inputType: "hidden",
          required: true,
          order: 99,
          hidden: true,
          readOnly: false,
          validations: [{ type: "required" }, { type: "int" }],
        },
      ],
    };

    const meta: CrudResourceMetaDto = {
      resource: "users",
      filters: {
        resource: "users",
        fields: [],
      },
      createForm,
      updateForm,
    };

    expect(meta.resource).toBe("users");
    expect(meta.createForm.mode).toBe("create");
    expect(meta.updateForm.mode).toBe("update");
    expect(meta.updateForm.fields).toHaveLength(2);
  });

  it("should validate structure of FuncionalidadeAcaoDto, FuncionalidadeGroupDto and RolesSyncResultDto", () => {
    const acao: FuncionalidadeAcaoDto = {
      id: "123e4567-e89b-12d3-a456-426614174000",
      acao: "create",
      role: "categorias:create",
    };

    const group: FuncionalidadeGroupDto = {
      id: "123e4567-e89b-12d3-a456-426614174001",
      nome: "categorias",
      acoes: [acao],
    };

    const syncResult: RolesSyncResultDto = {
      addedActions: 2,
      removedActions: 1,
      totalActiveActions: 15,
    };

    expect(group.nome).toBe("categorias");
    expect(group.acoes[0].role).toBe("categorias:create");
    expect(syncResult.totalActiveActions).toBe(15);
  });

  it("should export FILME_GENEROS with predefined movie genres and validate FilmeDto shape", () => {
    expect(FILME_GENEROS).toContain("Ação");
    expect(FILME_GENEROS).toContain("Drama");
    expect(FILME_GENEROS).toContain("Ficção Científica");
    expect(FILME_GENEROS.length).toBe(13);

    const filme: FilmeDto = {
      id: "123e4567-e89b-12d3-a456-426614174000",
      titulo: "Interestelar",
      ano: 2014,
      diretor: "Christopher Nolan",
      duracao: 169,
      sinopse:
        "<p>Uma equipe de exploradores viaja através de um buraco de minhoca no espaço.</p>",
      generos: ["Ficção Científica", "Drama"],
      ativo: true,
      categorias: [
        {
          id: "123e4567-e89b-12d3-a456-426614174001",
          nome: "Sci-Fi",
          ativo: true,
          valor: null,
          version: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ultimoUsuarioId: null,
        },
      ],
      categoriaIds: ["123e4567-e89b-12d3-a456-426614174001"],
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ultimoUsuarioId: null,
    };

    expect(filme.titulo).toBe("Interestelar");
    expect(filme.categoriaIds).toEqual([
      "123e4567-e89b-12d3-a456-426614174001",
    ]);
    expect(filme.generos).toEqual(["Ficção Científica", "Drama"]);
  });

  it("should include CATEGORIA_IN_USE, FILME_TITULO_ANO_EXISTS and FILME_CATEGORIA_INVALID in ERROR_CODES", () => {
    expect(ERROR_CODES.CATEGORIA_IN_USE).toBe("CATEGORIA_IN_USE");
    expect(ERROR_CODES.FILME_TITULO_ANO_EXISTS).toBe("FILME_TITULO_ANO_EXISTS");
    expect(ERROR_CODES.FILME_CATEGORIA_INVALID).toBe("FILME_CATEGORIA_INVALID");
  });

  it("should support richtext as a valid FormInputType in CrudFormFieldSchema", () => {
    const field: CrudFormFieldSchema = {
      name: "sinopse",
      label: "Sinopse",
      inputType: "richtext",
      required: true,
      order: 7,
      hidden: false,
      readOnly: false,
      validations: [{ type: "required" }],
    };

    expect(field.inputType).toBe("richtext");
  });

  it("should support EntityStatusFieldMeta in CrudFormFieldSchema and CrudResourceMetaDto and INACTIVE_OPTION_NOT_ALLOWED in ERROR_CODES", () => {
    expect(ERROR_CODES.INACTIVE_OPTION_NOT_ALLOWED).toBe(
      "INACTIVE_OPTION_NOT_ALLOWED",
    );

    const boolStatus: EntityStatusFieldMeta = {
      field: "ativo",
      type: "boolean",
      inactiveValues: [false],
      inactiveLabel: "Inativo",
    };

    const enumStatus: EntityStatusFieldMeta = {
      field: "situacao",
      type: "enum",
      inactiveValues: ["INATIVO", "BLOQUEADO"],
    };

    const field: CrudFormFieldSchema = {
      name: "categoriaIds",
      label: "Categorias",
      inputType: "multiselect",
      required: true,
      order: 2,
      hidden: false,
      readOnly: false,
      validations: [{ type: "required" }],
      optionsEndpoint: "/categorias",
      optionsStatusField: boolStatus,
    };

    const meta: CrudResourceMetaDto = {
      resource: "parceiros",
      filters: { resource: "parceiros", fields: [] },
      createForm: { mode: "create", fields: [field] },
      updateForm: { mode: "update", fields: [field] },
      statusField: enumStatus,
    };

    expect(field.optionsStatusField?.inactiveValues).toEqual([false]);
    expect(meta.statusField?.inactiveValues).toEqual(["INATIVO", "BLOQUEADO"]);
  });

  it("should export SALA_TIPOS, SALA_RECURSOS, RESERVA_FINALIDADES and RESERVA_STATUS", () => {
    expect(SALA_TIPOS).toEqual([
      "Sala de aula",
      "Laboratório de informática",
      "Laboratório",
      "Auditório",
      "Sala de reunião",
    ]);
    expect(SALA_RECURSOS).toEqual([
      "Projetor",
      "Ar-condicionado",
      "Computadores",
      "Quadro branco",
      "Caixa de som",
      "Acessibilidade",
    ]);
    expect(RESERVA_FINALIDADES).toEqual([
      "Aula",
      "Aula prática",
      "Prova",
      "Reunião",
      "Evento",
      "Defesa de TCC",
      "Outro",
    ]);
    expect(RESERVA_STATUS).toEqual(["Confirmada", "Cancelada"]);
  });

  it("should export HORARIOS_RESERVA from 07:00 to 23:00 in 30 minute steps (33 items, ascending)", () => {
    expect(HORARIOS_RESERVA).toHaveLength(33);
    expect(HORARIOS_RESERVA[0]).toBe("07:00");
    expect(HORARIOS_RESERVA[1]).toBe("07:30");
    expect(HORARIOS_RESERVA[HORARIOS_RESERVA.length - 1]).toBe("23:00");

    for (let i = 1; i < HORARIOS_RESERVA.length; i++) {
      expect(HORARIOS_RESERVA[i] > HORARIOS_RESERVA[i - 1]).toBe(true);
      expect(/^\d{2}:(00|30)$/.test(HORARIOS_RESERVA[i])).toBe(true);
    }
  });

  it("should include all reservation error codes in ERROR_CODES", () => {
    expect(ERROR_CODES.SALA_NOME_EXISTS).toBe("SALA_NOME_EXISTS");
    expect(ERROR_CODES.SALA_COM_RESERVAS_FUTURAS).toBe(
      "SALA_COM_RESERVAS_FUTURAS",
    );
    expect(ERROR_CODES.RESERVA_HORARIO_INVALIDO).toBe(
      "RESERVA_HORARIO_INVALIDO",
    );
    expect(ERROR_CODES.RESERVA_DATA_PASSADA).toBe("RESERVA_DATA_PASSADA");
    expect(ERROR_CODES.RESERVA_CONFLITO_HORARIO).toBe(
      "RESERVA_CONFLITO_HORARIO",
    );
    expect(ERROR_CODES.RESERVA_CAPACIDADE_EXCEDIDA).toBe(
      "RESERVA_CAPACIDADE_EXCEDIDA",
    );
    expect(ERROR_CODES.RESERVA_SEM_PERMISSAO).toBe("RESERVA_SEM_PERMISSAO");
  });

  it("should export a valid reservas:gerenciar-todas role matching ROLE_FORMAT", () => {
    expect(RESERVAS_GERENCIAR_TODAS_ROLE).toBe("reservas:gerenciar-todas");
    expect(ROLE_FORMAT.test(RESERVAS_GERENCIAR_TODAS_ROLE)).toBe(true);
  });

  it("should validate shapes of SalaDto, ReservaDto and DashboardResumoDto", () => {
    const sala: SalaDto = {
      id: "sala-1",
      nome: "Sala 101",
      bloco: "Bloco A",
      tipo: "Sala de aula",
      capacidade: 40,
      recursos: ["Projetor", "Ar-condicionado"],
      observacoes: null,
      ativo: true,
      version: 1,
      createdAt: "2026-12-08T00:00:00.000Z",
      updatedAt: "2026-12-08T00:00:00.000Z",
    };

    const reserva: ReservaDto = {
      id: "res-1",
      salaId: sala.id,
      sala: {
        id: sala.id,
        nome: sala.nome,
        bloco: sala.bloco,
        capacidade: sala.capacidade,
      },
      solicitanteId: "user-1",
      solicitanteNome: "Prof. Ana Souza",
      data: "2026-12-10",
      horaInicio: "08:00",
      horaFim: "10:00",
      finalidade: "Aula",
      descricao: "Aula de Programação Web II",
      quantidadePessoas: 35,
      status: "Confirmada",
      version: 1,
      createdAt: "2026-12-08T00:00:00.000Z",
      updatedAt: "2026-12-08T00:00:00.000Z",
    };

    const resumo: DashboardResumoDto = {
      data: "2026-12-10",
      totalSalasAtivas: 6,
      totalReservasHoje: 3,
      salasLivresAgora: 4,
      agendaHoje: [
        {
          reservaId: reserva.id,
          salaNome: sala.nome,
          horaInicio: reserva.horaInicio,
          horaFim: reserva.horaFim,
          finalidade: reserva.finalidade,
          descricao: reserva.descricao,
          solicitanteNome: reserva.solicitanteNome,
        },
      ],
      salasMaisReservadasMes: [
        {
          salaId: sala.id,
          salaNome: sala.nome,
          totalReservas: 5,
        },
      ],
    };

    expect(resumo.agendaHoje[0].salaNome).toBe("Sala 101");
    expect(resumo.salasMaisReservadasMes[0].totalReservas).toBe(5);
  });
});
