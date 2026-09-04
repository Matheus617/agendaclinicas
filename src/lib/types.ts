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
  especialidade_ids: string[];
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
  data_nascimento: string | null;
  observacoes: string | null;
  plano_pagamento: string | null;
  sessoes_contratadas: number;
  valor_plano: number | null;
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
  servico_id: string | null;
  vendedor: string | null;
  data: string | null;
  hora_inicio: string | null;
  hora_fim: string | null;
  etapa: Etapa;
  origem: string | null;
  valor: number | null;
  observacoes: string | null;
  pagamento: PagamentoStatus;
  forma_pagamento: string | null;
  pago_em: string | null;
};

export const PAGAMENTOS = ["pendente", "pago", "isento"] as const;
export type PagamentoStatus = (typeof PAGAMENTOS)[number];
export const PAGAMENTO_ROTULO: Record<PagamentoStatus, string> = {
  pendente: "Pagamento pendente",
  pago: "Pago",
  isento: "Isento",
};

export const ORIGENS = [
  "Instagram",
  "Facebook",
  "WhatsApp",
  "Google",
  "Indicação",
  "Passou na porta",
  "Retorno de cliente",
  "Outro",
] as const;

export const FORMAS_PAGAMENTO = [
  "Pix",
  "Dinheiro",
  "Cartão de débito",
  "Cartão de crédito",
  "Transferência",
  "Plano de sessões",
  "Outro",
] as const;

export type Servico = {
  id: string;
  nome: string;
  especialidade_id: string | null;
  duracao_min: number;
  valor: number;
  ativo: boolean;
};

export type Produto = {
  id: string;
  nome: string;
  valor: number;
  comissao_pct: number;
  ativo: boolean;
};

export type VisitaProduto = {
  id: string;
  visita_id: string;
  produto_id: string | null;
  nome: string;
  quantidade: number;
  valor_unit: number;
  comissao_pct: number;
};

export type AgendaDados = {
  unidadeId: string;
  especialidades: Especialidade[];
  salas: Sala[];
  especialistas: Especialista[];
  pacientes: Paciente[];
  visitas: Visita[];
  servicos: Servico[];
  produtos: Produto[];
  visitaProdutos: VisitaProduto[];
  perguntas: PerguntaAnamnese[];
  respostas: RespostaAnamnese[];
  relatorios: RelatorioSessao[];
  modelos: ModeloAnamnese[];
  pacienteModelos: PacienteModelo[];
  arquivos: ArquivoCliente[];
};

export type ModeloAnamnese = {
  id: string;
  nome: string;
  descricao: string | null;
  ativo: boolean;
};

export type PacienteModelo = {
  id: string;
  paciente_id: string;
  modelo_id: string;
};

export type ArquivoCliente = {
  id: string;
  paciente_id: string;
  nome: string;
  caminho: string;
  tipo: string | null;
  tamanho: number | null;
  created_at: string | null;
};

export type PerguntaAnamnese = {
  id: string;
  texto: string;
  tipo: string;
  ordem: number;
  ativo: boolean;
  modelo_id: string | null;
};

export type RespostaAnamnese = {
  id: string;
  paciente_id: string;
  pergunta_id: string;
  resposta: string;
  updated_at: string | null;
};

export type RelatorioSessao = {
  id: string;
  paciente_id: string;
  visita_id: string | null;
  especialista_id: string | null;
  data: string;
  texto: string;
  created_at: string | null;
};

export type ContaFinanceira = {
  id: string;
  nome: string;
  tipo: string;
  documento: string | null;
  contato: string | null;
  observacoes: string | null;
  ativo: boolean;
};

export type Lancamento = {
  id: string;
  tipo: "pagar" | "receber";
  conta_id: string | null;
  paciente_id: string | null;
  especialista_id?: string | null;
  descricao: string;
  categoria: string | null;
  valor: number;
  vencimento: string;
  status: "aberto" | "pago" | "cancelado";
  pago_em: string | null;
  forma_pagamento: string | null;
  observacoes: string | null;
};

export type DadosFinanceiro = {
  unidadeId: string;
  contas: ContaFinanceira[];
  lancamentos: Lancamento[];
  pacientes: { id: string; nome: string }[];
  especialistas: { id: string; nome: string }[];
};
