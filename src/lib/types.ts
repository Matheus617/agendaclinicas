export type Fonte = {
  id: string;
  nome: string;
  url: string;
  aba: string;
};

export type Agendamento = {
  id: string;
  unidade: string;
  nome: string;
  telefone: string;
  idade: string;
  data: string | null;
  dataContato: string | null;
  compareceu: string;
  status: string;
};

export type SyncResposta = {
  syncedAt: string;
  agendamentos: Agendamento[];
  erros: { unidade: string; erro: string }[];
};
