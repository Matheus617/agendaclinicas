// Etapas do tutorial interativo. Cada etapa aponta para um elemento real
// marcado com data-tour="<alvo>" na página indicada em `rota`.
export type Papel = "master" | "unidade";
export type Rota = "/dashboard" | "/agenda" | "/financeiro" | "/ajuda";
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
  clicar?: string; // ao avançar, clica neste data-tour (demonstra a ação)
  naoClicarSe?: string; // não clica se este data-tour já estiver na tela
  ausente?: string; // texto exibido se o elemento não estiver na tela
  pai?: boolean; // destacar o bloco que contém o alvo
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

const SEM_CLIENTE =
  "Ainda não há clientes cadastrados nesta unidade. Cadastre um cliente primeiro (veja o artigo \"Cadastrar um novo cliente\").";

// Trilhas curtas: demonstram uma operação específica do manual, passo a passo.
export const TRILHAS: Record<string, { titulo: string; etapas: EtapaTour[] }> = {
  manual: {
    titulo: "Como usar a Central de Ajuda",
    etapas: [
      { id: "m-busca", rota: "/ajuda", alvo: "ajuda-busca", titulo: "Pesquise sua dúvida", texto: "Escreva o que você quer fazer, do seu jeito. Por exemplo: \"cadastrar paciente\", \"cancelar agendamento\" ou \"excel\". Os artigos mais relevantes aparecem na hora." },
      { id: "m-cats", rota: "/ajuda", alvo: "ajuda-cats", titulo: "Ou navegue por área", texto: "Os artigos estão organizados pelas áreas do sistema. Vamos abrir a área Clientes como exemplo.", clicar: "ajuda-cat-Clientes" },
      { id: "m-item", rota: "/ajuda", alvo: "ajuda-item-clientes-cadastrar", titulo: "Escolha um artigo", texto: "Cada cartão é uma operação. Vamos abrir \"Cadastrar um novo cliente\".", clicar: "ajuda-item-clientes-cadastrar" },
      { id: "m-passos", rota: "/ajuda", alvo: "ajuda-passos", titulo: "Siga o passo a passo", texto: "Cada artigo explica quando usar, os passos numerados, observações importantes e problemas comuns." },
      { id: "m-mostrar", rota: "/ajuda", alvo: "ajuda-mostrar", titulo: "Veja na tela de verdade", texto: "Clique em \"Mostrar na tela\" e o sistema leva você até a função, destacando cada botão e campo, como neste guia." },
      { id: "m-tutorial", rota: "/ajuda", alvo: "ajuda-iniciar", titulo: "Refazer o tutorial", texto: "Quando quiser rever o passeio completo pela plataforma, clique aqui. Pronto, agora você já sabe usar o manual!" },
    ],
  },
  "clientes-cadastrar": {
    titulo: "Cadastrar um novo cliente",
    etapas: [
      { id: "c1", rota: "/agenda", aba: "clientes", alvo: "aba-clientes", titulo: "1. Abra o Portfólio de clientes", texto: "Os clientes ficam na área Portfólio de clientes. Já abrimos ela para você." },
      { id: "c2", rota: "/agenda", aba: "clientes", alvo: "novo-cliente", titulo: "2. Clique em Novo cliente", texto: "Este botão abre o formulário de cadastro. Vamos clicar nele.", clicar: "novo-cliente", naoClicarSe: "novo-cliente-dados" },
      { id: "c3", rota: "/agenda", aba: "clientes", alvo: "novo-cliente-dados", titulo: "3. Preencha os dados", texto: "Digite nome e sobrenome e informe o telefone (WhatsApp) ou a data de nascimento — pelo menos um dos dois.", ausente: "Clique em ➕ Novo cliente para abrir o formulário." },
      { id: "c4", rota: "/agenda", aba: "clientes", alvo: "novo-cliente-salvar", titulo: "4. Cadastrar cliente", texto: "Clique em Cadastrar cliente. Se o sistema mostrar cadastros parecidos (ex.: Ana e Anna), confira se não é a mesma pessoa antes de confirmar.", ausente: "Clique em ➕ Novo cliente para abrir o formulário." },
    ],
  },
  "clientes-anamnese": {
    titulo: "Preencher a anamnese",
    etapas: [
      { id: "a1", rota: "/agenda", aba: "clientes", alvo: "clientes-busca", titulo: "1. Encontre o cliente", texto: "Digite o nome ou telefone do cliente para filtrar a lista." },
      { id: "a2", rota: "/agenda", aba: "clientes", alvo: "cliente-primeiro", titulo: "2. Selecione o cliente", texto: "Clique no nome do cliente. Como exemplo, vamos abrir o primeiro da lista.", clicar: "cliente-primeiro", ausente: SEM_CLIENTE },
      { id: "a3", rota: "/agenda", aba: "clientes", alvo: "painel-anamnese", titulo: "3. Quadro de anamnese", texto: "Aqui ficam as fichas aplicadas a este cliente e quantas perguntas já foram respondidas.", ausente: SEM_CLIENTE },
      { id: "a4", rota: "/agenda", aba: "clientes", alvo: "escolher-anamneses", titulo: "4. Escolha as anamneses", texto: "Clique em Escolher anamneses e marque um ou mais modelos. Os modelos são criados em Cadastros → Anamneses da clínica.", clicar: "escolher-anamneses", ausente: SEM_CLIENTE },
      { id: "a5", rota: "/agenda", aba: "clientes", alvo: "painel-anamnese", titulo: "5. Responda e salve", texto: "Marque os modelos desejados, responda às perguntas e clique em Salvar anamnese. Tudo fica no histórico do cliente.", ausente: SEM_CLIENTE },
    ],
  },
  "clientes-portfolio": {
    titulo: "Consultar o cliente",
    etapas: [
      { id: "p1", rota: "/agenda", aba: "clientes", alvo: "clientes-busca", titulo: "1. Busque o cliente", texto: "Digite o nome ou telefone para encontrar o cliente." },
      { id: "p2", rota: "/agenda", aba: "clientes", alvo: "cliente-primeiro", titulo: "2. Abra o cadastro", texto: "Clique no nome. Vamos abrir o primeiro como exemplo.", clicar: "cliente-primeiro", ausente: SEM_CLIENTE },
      { id: "p3", rota: "/agenda", aba: "clientes", alvo: "cliente-ficha", titulo: "3. Ficha do cliente", texto: "Aqui você vê os dados, o resumo de pagamentos e os botões Editar cadastro, Exportar PDF e Agendar visita.", ausente: SEM_CLIENTE },
      { id: "p4", rota: "/agenda", aba: "clientes", alvo: "cliente-historico", titulo: "4. Histórico de visitas", texto: "Todas as visitas do cliente, com situação e pagamento. Use o botão de pagamento para marcar uma sessão como paga.", ausente: SEM_CLIENTE },
    ],
  },
  "clientes-relatorio": {
    titulo: "Relatório de sessão",
    etapas: [
      { id: "r1", rota: "/agenda", aba: "clientes", alvo: "cliente-primeiro", titulo: "1. Selecione o cliente", texto: "Clique no nome do cliente. Vamos abrir o primeiro como exemplo.", clicar: "cliente-primeiro", ausente: SEM_CLIENTE },
      { id: "r2", rota: "/agenda", aba: "clientes", alvo: "painel-relatorios", pai: true, titulo: "2. Escreva o relatório", texto: "Escolha a data e a visita, escreva o que foi feito na sessão e clique em Adicionar relatório.", ausente: SEM_CLIENTE },
    ],
  },
  "clientes-arquivos": {
    titulo: "Enviar exames",
    etapas: [
      { id: "f1", rota: "/agenda", aba: "clientes", alvo: "cliente-primeiro", titulo: "1. Selecione o cliente", texto: "Clique no nome do cliente. Vamos abrir o primeiro como exemplo.", clicar: "cliente-primeiro", ausente: SEM_CLIENTE },
      { id: "f2", rota: "/agenda", aba: "clientes", alvo: "painel-arquivos", pai: true, titulo: "2. Envie o arquivo", texto: "Escolha um JPG, PNG ou PDF de até 15 MB. O arquivo fica guardado no cadastro do cliente.", ausente: SEM_CLIENTE },
    ],
  },
  "clientes-pdf": {
    titulo: "Exportar PDF",
    etapas: [
      { id: "d1", rota: "/agenda", aba: "clientes", alvo: "cliente-primeiro", titulo: "1. Selecione o cliente", texto: "Clique no nome do cliente. Vamos abrir o primeiro como exemplo.", clicar: "cliente-primeiro", ausente: SEM_CLIENTE },
      { id: "d2", rota: "/agenda", aba: "clientes", alvo: "cliente-ficha", titulo: "2. Exportar PDF", texto: "No topo da ficha, clique em Exportar PDF. O prontuário é baixado com dados, anamnese e relatórios.", ausente: SEM_CLIENTE },
    ],
  },
  "agenda-nova-visita": {
    titulo: "Agendar uma visita",
    etapas: [
      { id: "v1", rota: "/agenda", aba: "agenda", alvo: "nova-visita", titulo: "1. Clique em Nova visita", texto: "Este botão abre a janela de agendamento. Vamos abri-la.", clicar: "nova-visita", naoClicarSe: "modal-visita" },
      { id: "v2", rota: "/agenda", aba: "agenda", alvo: "modal-visita", titulo: "2. Preencha o agendamento", texto: "Busque o cliente digitando o nome, escolha especialidade, especialista e sala, a data e o horário de início (o fim vem com 1 hora a mais) e o serviço.", ausente: "Clique em Nova visita para abrir a janela." },
      { id: "v3", rota: "/agenda", aba: "agenda", alvo: "salvar-visita", titulo: "3. Salvar visita", texto: "Confira e clique em Salvar visita. Se o horário estiver ocupado, o sistema avisa o conflito.", ausente: "Clique em Nova visita para abrir a janela." },
    ],
  },
  "financeiro-recorrencia": {
    titulo: "Conta recorrente",
    etapas: [
      { id: "fr1", rota: "/financeiro", alvo: "novo-lancamento", titulo: "1. Novo lançamento", texto: "Clique em Novo lançamento. Vamos abrir para você.", clicar: "novo-lancamento", naoClicarSe: "form-lancamento" },
      { id: "fr2", rota: "/financeiro", alvo: "form-lancamento", titulo: "2. Preencha e escolha Repetir", texto: "Preencha tipo, descrição, valor e vencimento. Em Repetir, escolha Todo mês, A cada 15 dias ou Toda semana e informe Quantas vezes. Depois clique em Salvar.", ausente: "Clique em Novo lançamento para abrir o formulário." },
    ],
  },
};
TRILHAS["financeiro-lancamento"] = TRILHAS["financeiro-recorrencia"];

/** Etapas de uma trilha. "principal" = tutorial completo; "passo:<id>" = uma etapa do tutorial. */
export function etapasPara(papel: Papel | undefined | null, trilha = "principal"): EtapaTour[] {
  const p = papel ?? "unidade";
  const ok = (e: EtapaTour) => !e.papeis || e.papeis.includes(p);
  if (trilha === "principal") return ETAPAS_TOUR.filter(ok);
  if (trilha.startsWith("passo:")) return ETAPAS_TOUR.filter((e) => e.id === trilha.slice(6) && ok(e));
  return (TRILHAS[trilha]?.etapas ?? []).filter(ok);
}
