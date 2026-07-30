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
