export type Fonte = {
  id: string;
  nome: string;
  url: string;
  aba: string;
};

export type StatusUnidade = "pendente" | "aprovada" | "recusada";

export type Unidade = {
  id: string;
  nome: string;
  status: StatusUnidade;
  created_at?: string;
  responsavel?: string | null;
};

export type Contexto = {
  userId: string;
  email: string;
  papel: "master" | "unidade";
  unidade: Unidade | null;
};

export type AgendaGoogle = {
  id: string;
  calendar_id: string;
  nome: string;
};

export type CalendarioGoogle = {
  id: string;
  nome: string;
};

export type Agendamento = {
  id: string;
  unidade: string;
  nome: string;
  telefone: string;
  idade: string;
  data: string | null;
  hora?: string;
  dataContato: string | null;
  compareceu: string;
  status: string;
  origem?: "planilha" | "google";
};

export type SyncResposta = {
  syncedAt: string;
  agendamentos: Agendamento[];
  erros: { unidade: string; erro: string }[];
};

export type Especialidade = { id: string; nome: string; cor: string };

export type Sala = { id: string; nome: string; observacao: string | null };

export type Especialista = {
  id: string;
  nome: string;
  contato: string | null;
  especialidade_id: string | null;
  sala_id: string | null;
  dias_semana: number[];
  hora_inicio: string;
  hora_fim: string;
  duracao_min: number;
  ativo: boolean;
};

export type Paciente = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  idade: string | null;
  observacoes: string | null;
};

export const ETAPAS = [
  "contato",
  "agendado",
  "confirmado",
  "compareceu",
  "faltou",
  "fechado",
  "perdido",
] as const;

export type Etapa = (typeof ETAPAS)[number];

export const ETAPA_ROTULO: Record<Etapa, string> = {
  contato: "Contato",
  agendado: "Agendado",
  confirmado: "Confirmado",
  compareceu: "Compareceu",
  faltou: "Faltou",
  fechado: "Fechado",
  perdido: "Perdido",
};

export type Visita = {
  id: string;
  paciente_id: string | null;
  especialista_id: string | null;
  sala_id: string | null;
  especialidade_id: string | null;
  data: string | null;
  hora_inicio: string | null;
  hora_fim: string | null;
  etapa: Etapa;
  origem: string | null;
  valor: number | null;
  observacoes: string | null;
};

export type AgendaDados = {
  unidadeId: string;
  especialidades: Especialidade[];
  salas: Sala[];
  especialistas: Especialista[];
  pacientes: Paciente[];
  visitas: Visita[];
};
