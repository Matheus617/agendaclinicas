// Etapas do tutorial interativo. Cada etapa aponta para um elemento real
// marcado com data-tour="<alvo>" na página indicada em `rota`.
export type Papel = "master" | "unidade";
export type Rota = "/dashboard" | "/agenda" | "/financeiro";
export type AbaAgenda = "agenda" | "fluxo" | "clientes" | "cadastros";

export type EtapaTour = {
  id: string;
  rota: Rota;
  alvo?: string; // sem alvo = cartão centralizado
  aba?: AbaAgenda;
  titulo: string;
  texto: string;
  artigo?: string; // id do artigo no manual ("Saiba mais")
  papeis?: Papel[]; // ausente = todos
};

export const ETAPAS_TOUR: EtapaTour[] = [
  {
    id: "boas-vindas",
    rota: "/dashboard",
    titulo: "Boas-vindas à plataforma",
    texto:
      "Aqui você organiza a agenda da clínica, os clientes, os atendimentos e o financeiro em um só lugar. Vamos fazer um passeio rápido pelas principais funções. Leva cerca de 2 minutos.",
    artigo: "primeiros-passos",
  },
  {
    id: "painel-resumo",
    rota: "/dashboard",
    alvo: "painel-resumo",
    titulo: "Conhecendo o painel inicial",
    texto:
      "Este é o seu painel principal. Aqui você vê, logo de cara, quantas visitas estão programadas para hoje e quantos agendamentos foram feitos.",
    artigo: "painel-visao-geral",
  },
  {
    id: "painel-filtros",
    rota: "/dashboard",
    alvo: "painel-filtros",
    titulo: "Escolha o período",
    texto: "Use estes botões para ver os números de hoje, dos próximos dias, do mês ou de todo o período.",
    artigo: "painel-visao-geral",
  },
  {
    id: "seletor-unidade",
    rota: "/dashboard",
    alvo: "seletor-unidade",
    titulo: "Trocar de unidade",
    texto:
      "Como administrador, você pode ver todas as unidades juntas ou escolher uma unidade específica. A escolha fica salva enquanto você navega.",
    artigo: "admin-seletor-unidade",
    papeis: ["master"],
  },
  {
    id: "painel-unidades",
    rota: "/dashboard",
    alvo: "painel-unidades",
    titulo: "Unidades cadastradas",
    texto: "Aqui você cria novas unidades, aprova ou recusa pedidos de acesso e remove unidades.",
    artigo: "admin-unidades",
    papeis: ["master"],
  },
  {
    id: "ir-agenda",
    rota: "/dashboard",
    alvo: "ir-agenda",
    titulo: "Acessar a agenda",
    texto: "Este botão leva para a agenda da clínica, onde acontece o trabalho do dia a dia. Vamos até lá.",
    artigo: "agenda-ver-dia",
  },
  {
    id: "menu-abas",
    rota: "/agenda",
    alvo: "menu-abas",
    aba: "agenda",
    titulo: "Menu principal",
    texto:
      "Este é o menu da plataforma: Agenda do dia, Fluxo de atendimento, Portfólio de clientes, Cadastros e Financeiro. Clique em cada um para trocar de área.",
    artigo: "navegar-menu",
  },
  {
    id: "agenda-nav",
    rota: "/agenda",
    alvo: "agenda-nav",
    aba: "agenda",
    titulo: "Agenda do dia",
    texto:
      "Use as setas e o botão Hoje para mudar o dia, ou escolha uma data no calendário. Abaixo aparecem os horários organizados por especialidade.",
    artigo: "agenda-ver-dia",
  },
  {
    id: "agenda-export",
    rota: "/agenda",
    alvo: "agenda-export",
    aba: "agenda",
    titulo: "Planilha para confirmar visitas",
    texto:
      "Escolha uma data (ou clique em Amanhã) e baixe uma planilha Excel com nome, telefone, horário e especialidade, para confirmar a vinda dos clientes.",
    artigo: "agenda-exportar-excel",
  },
  {
    id: "nova-visita",
    rota: "/agenda",
    alvo: "nova-visita",
    aba: "agenda",
    titulo: "Agendar uma visita",
    texto:
      "Clique em Nova visita para marcar um horário: escolha o cliente, a especialidade, o especialista, o horário e o serviço. Você também pode clicar direto num horário vazio da grade.",
    artigo: "agenda-nova-visita",
  },
  {
    id: "aba-fluxo",
    rota: "/agenda",
    alvo: "aba-fluxo",
    aba: "fluxo",
    titulo: "Fluxo de atendimento",
    texto:
      "Aqui as visitas aparecem em colunas: Contato, Agendado, Confirmado, Compareceu, Faltou, Fechado e Perdido. Use as setas de cada cartão para mudar a situação.",
    artigo: "fluxo-atendimento",
  },
  {
    id: "aba-clientes",
    rota: "/agenda",
    alvo: "aba-clientes",
    aba: "clientes",
    titulo: "Portfólio de clientes",
    texto:
      "Escolha um cliente para ver o histórico de visitas, pagamentos, anamneses, arquivos de exames e relatórios de sessão. Também é aqui que você cadastra novos clientes.",
    artigo: "clientes-portfolio",
  },
  {
    id: "aba-cadastros",
    rota: "/agenda",
    alvo: "aba-cadastros",
    aba: "cadastros",
    titulo: "Cadastros da clínica",
    texto:
      "Em Cadastros você configura especialidades, salas, especialistas e seus horários, serviços, produtos e os modelos de anamnese.",
    artigo: "cadastros-especialistas",
  },
  {
    id: "ir-financeiro",
    rota: "/agenda",
    alvo: "ir-financeiro",
    aba: "agenda",
    titulo: "Financeiro",
    texto: "Este botão abre o controle de contas a pagar e a receber. Vamos até lá.",
    artigo: "financeiro-lancamento",
  },
  {
    id: "fin-periodo",
    rota: "/financeiro",
    alvo: "fin-periodo",
    titulo: "Resumo do período",
    texto: "Escolha o período e veja quanto há a receber, recebido, a pagar, pago e o saldo.",
    artigo: "financeiro-resumo",
  },
  {
    id: "novo-lancamento",
    rota: "/financeiro",
    alvo: "novo-lancamento",
    titulo: "Lançar contas",
    texto:
      "Clique aqui para lançar uma conta a pagar ou a receber. Você pode vincular a um cliente ou especialista e repetir todo mês, a cada 15 dias ou toda semana.",
    artigo: "financeiro-lancamento",
  },
  {
    id: "ajuda",
    rota: "/financeiro",
    alvo: "ajuda",
    titulo: "Central de Ajuda",
    texto:
      "Sempre que tiver dúvida, clique no ponto de interrogação. Lá está o Manual de Utilização com pesquisa e a opção de refazer este tutorial.",
    artigo: "tutorial-refazer",
  },
  {
    id: "fim",
    rota: "/financeiro",
    titulo: "Pronto!",
    texto:
      "Pronto! Você já conhece os principais recursos da plataforma. Agora pode começar a utilizá-la. Sempre que precisar, consulte o Manual de Utilização para encontrar orientações sobre qualquer funcionalidade.",
  },
];

export function etapasPara(papel: Papel | undefined | null): EtapaTour[] {
  const p = papel ?? "unidade";
  return ETAPAS_TOUR.filter((e) => !e.papeis || e.papeis.includes(p));
}
