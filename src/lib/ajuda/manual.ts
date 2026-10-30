import { TRILHAS, type Papel } from "./tour";

export type Artigo = {
  id: string;
  categoria: string;
  titulo: string;
  descricao: string;
  quando: string;
  passos: string[];
  observacoes?: string[];
  problemas?: { problema: string; solucao: string }[];
  palavras?: string[];
  etapaTour?: string; // id da etapa do tutorial para "Mostrar na tela"
  papeis?: Papel[];
};

export const CATEGORIAS = [
  "Primeiros passos",
  "Painel inicial",
  "Agendamentos",
  "Fluxo de atendimento",
  "Clientes",
  "Cadastros da clínica",
  "Financeiro",
  "Administração",
] as const;

export const ARTIGOS: Artigo[] = [
  // ---------- Primeiros passos
  {
    id: "primeiros-passos",
    categoria: "Primeiros passos",
    titulo: "Entrar e sair da plataforma",
    descricao: "Como acessar o sistema com seu e-mail e senha e como sair com segurança.",
    quando: "No início e no fim do expediente, ou ao usar um computador compartilhado.",
    passos: [
      "Abra o endereço da plataforma no navegador.",
      "Digite seu e-mail e sua senha e clique em Entrar (ou use Continuar com Google).",
      "Você será levado ao Painel inicial.",
      "Para sair, clique em Sair, no canto superior direito de qualquer página.",
    ],
    observacoes: [
      "Cada unidade vê apenas os próprios dados. Você não verá agendas de outras clínicas.",
      "Em computadores compartilhados, sempre clique em Sair ao terminar.",
    ],
    problemas: [
      { problema: "Aparece \"Email ou senha incorretos\".", solucao: "Confira se o Caps Lock está ligado e se o e-mail está correto. Se esqueceu a senha, peça ao administrador para redefini-la." },
      { problema: "Aparece \"Aguardando aprovação\".", solucao: "O cadastro da unidade ainda precisa ser liberado pelo administrador. Clique em Verificar novamente depois." },
    ],
    palavras: ["login", "logar", "senha", "acesso", "sair", "logout", "entrar"],
  },
  {
    id: "navegar-menu",
    categoria: "Primeiros passos",
    titulo: "Navegar pelo menu principal",
    descricao: "Onde fica cada área do sistema e como trocar entre elas.",
    quando: "Sempre que precisar mudar de área: agenda, clientes, cadastros ou financeiro.",
    passos: [
      "No Painel inicial, clique em Agenda interna.",
      "Logo abaixo do título aparece o menu: Agenda do dia, Fluxo de atendimento, Portfólio de clientes, Cadastros e Financeiro.",
      "Clique no nome da área desejada.",
      "Para voltar ao Painel inicial, clique em Painel no topo da página.",
    ],
    observacoes: ["O nome da sua unidade aparece no título de todas as páginas."],
    palavras: ["menu", "abas", "navegação", "onde fica", "trocar de tela"],
    etapaTour: "menu-abas",
  },
  {
    id: "tutorial-refazer",
    categoria: "Primeiros passos",
    titulo: "Refazer o tutorial e usar a Central de Ajuda",
    descricao: "Como abrir este manual e iniciar novamente o passeio guiado.",
    quando: "Quando tiver dúvida sobre uma função ou quiser rever o tutorial.",
    passos: [
      "Clique no botão com ponto de interrogação (?) no topo de qualquer página.",
      "Use a barra de pesquisa ou escolha uma categoria à esquerda.",
      "Para rever o passeio guiado, clique em Iniciar tutorial no topo da Central de Ajuda.",
    ],
    observacoes: ["Pular o tutorial não bloqueia nada. Você pode refazê-lo quando quiser."],
    palavras: ["ajuda", "manual", "tutorial", "onboarding", "dúvida", "refazer"],
    etapaTour: "ajuda",
  },
  {
    id: "tema-escuro",
    categoria: "Primeiros passos",
    titulo: "Mudar entre tema claro e escuro",
    descricao: "Alterna as cores da tela para descansar a vista.",
    quando: "Se a tela estiver clara ou escura demais para você.",
    passos: ["Clique no botão de tema (sol/lua) no topo da página.", "A escolha fica salva neste navegador."],
    palavras: ["tema", "escuro", "claro", "cores", "modo noturno"],
  },
  // ---------- Painel
  {
    id: "painel-visao-geral",
    categoria: "Painel inicial",
    titulo: "Entender o painel inicial",
    descricao: "Mostra os números de visitas programadas e agendamentos feitos, com gráfico por dia.",
    quando: "Para ter uma visão rápida do movimento da clínica.",
    passos: [
      "Ao entrar, você já está no Painel inicial.",
      "No topo veja quantas visitas estão programadas para hoje e quantos agendamentos foram feitos hoje.",
      "Escolha o período (Hoje, Próx. 7 dias, Próx. 30 dias, Este mês ou Tudo) para atualizar números e gráfico.",
      "Clique em Atualizar para buscar as informações mais recentes.",
    ],
    observacoes: ["Os números vêm da agenda interna. Não é preciso planilha externa."],
    palavras: ["dashboard", "painel", "resumo", "números", "relatório", "gráfico", "relatórios"],
    etapaTour: "painel-resumo",
  },
  // ---------- Agendamentos
  {
    id: "agenda-ver-dia",
    categoria: "Agendamentos",
    titulo: "Ver a agenda do dia",
    descricao: "Mostra os horários do dia organizados por especialidade.",
    quando: "Para conferir quem será atendido em um dia.",
    passos: [
      "Abra Agenda interna e clique em Agenda do dia.",
      "Use ← e → para mudar o dia, ou clique em Hoje.",
      "Para ir a uma data específica, escolha no campo de data.",
      "Clique em um agendamento para ver ou editar os detalhes.",
    ],
    observacoes: [
      "A primeira coluna, Todas as agendas, reúne tudo do dia.",
      "Visitas longas ocupam todos os horários até o fim (com borda tracejada).",
    ],
    palavras: ["agenda", "calendário", "dia", "horários", "ver agendamentos"],
    etapaTour: "agenda-nav",
  },
  {
    id: "agenda-nova-visita",
    categoria: "Agendamentos",
    titulo: "Agendar uma nova visita",
    descricao: "Marca um horário para um cliente com especialista, sala e serviço.",
    quando: "Quando um cliente quer marcar um atendimento.",
    passos: [
      "Na Agenda, clique em Nova visita (ou em um horário vazio da grade).",
      "No campo Cliente, digite parte do nome para buscar e selecione o cliente.",
      "Escolha a especialidade, o especialista e a sala.",
      "Informe a data e o horário de início. O fim é preenchido com 1 hora a mais (pode ajustar).",
      "Escolha o serviço: o valor da sessão é preenchido automaticamente.",
      "Selecione a origem e, se houver, a forma de pagamento.",
      "Clique em Salvar visita.",
    ],
    observacoes: [
      "Os horários andam de meia em meia hora.",
      "Se o cliente não existe ainda, cadastre-o antes no Portfólio de clientes.",
    ],
    problemas: [
      { problema: "Aparece \"Conflito de horário\".", solucao: "O especialista ou a sala já tem visita nesse horário. Escolha outro horário, outra sala ou outro especialista." },
      { problema: "O cliente não aparece na busca.", solucao: "Confira a grafia ou cadastre o cliente em ➕ Novo cliente." },
    ],
    palavras: ["agendar", "marcar", "nova visita", "consulta", "horário", "agendamento", "sessão", "paciente"],
    etapaTour: "nova-visita",
  },
  {
    id: "agenda-editar-cancelar",
    categoria: "Agendamentos",
    titulo: "Editar, remarcar ou cancelar um agendamento",
    descricao: "Altera dados de uma visita ou marca que ela não vai acontecer.",
    quando: "Quando o cliente pede para mudar o horário ou desmarca.",
    passos: [
      "Na Agenda do dia, clique no agendamento.",
      "Para remarcar, altere a data ou o horário.",
      "Para cancelar, mude a Etapa para Perdido (ou Faltou, se o cliente não veio).",
      "Clique em Salvar visita.",
      "Para ir ao cadastro completo do cliente, clique em Abrir cadastro do cliente.",
    ],
    observacoes: ["Visitas marcadas como Perdido deixam de ocupar o horário."],
    palavras: ["cancelar", "desmarcar", "remarcar", "editar", "alterar agendamento", "faltou"],
  },
  {
    id: "agenda-automatico",
    categoria: "Agendamentos",
    titulo: "Agendar sessões em sequência (pacotes)",
    descricao: "Cria várias sessões de uma vez, semanais, quinzenais ou mensais.",
    quando: "Quando o cliente fecha um pacote de várias sessões.",
    passos: [
      "Abra Nova visita e preencha cliente, especialista e horário.",
      "Em Agendamento automático, escolha Semanal, Quinzenal ou Mensal.",
      "Informe quantas sessões criar.",
      "Se o pacote já foi pago, escolha \"Pacote quitado agora\": as sessões geradas já entram como pagas.",
      "Clique em Salvar visita.",
    ],
    observacoes: ["A última sessão do pacote recebe um destaque na agenda, lembrando de renovar."],
    palavras: ["pacote", "recorrente", "repetir", "semanal", "quinzenal", "mensal", "várias sessões"],
  },
  {
    id: "agenda-produtos",
    categoria: "Agendamentos",
    titulo: "Registrar produtos vendidos e vendedor",
    descricao: "Adiciona produtos ao atendimento e calcula a comissão do vendedor.",
    quando: "Quando um produto é vendido junto com a sessão.",
    passos: [
      "Abra a visita (nova ou existente).",
      "Na seção Produtos vendidos, escolha o produto e a quantidade.",
      "Preencha o campo Vendedor.",
      "Clique em Salvar visita.",
    ],
    observacoes: ["A comissão usa a porcentagem definida no cadastro do produto."],
    palavras: ["produto", "venda", "vendedor", "comissão", "chá", "shot"],
  },
  {
    id: "agenda-exportar-excel",
    categoria: "Agendamentos",
    titulo: "Baixar planilha para confirmar visitas",
    descricao: "Gera um arquivo Excel com os agendados de uma data.",
    quando: "Na véspera, para enviar mensagens de confirmação aos clientes.",
    passos: [
      "Na Agenda do dia, localize Exportar ao lado da data.",
      "Escolha a data desejada ou clique em Amanhã.",
      "Clique em ⬇ Excel.",
      "Abra o arquivo baixado: ele traz horário, cliente, telefone, especialidade e uma coluna Confirmado.",
    ],
    palavras: ["excel", "planilha", "exportar", "confirmar", "whatsapp", "baixar", "lista"],
    etapaTour: "agenda-export",
  },
  // ---------- Fluxo
  {
    id: "fluxo-atendimento",
    categoria: "Fluxo de atendimento",
    titulo: "Acompanhar o fluxo de atendimento",
    descricao: "Mostra as visitas em colunas, do primeiro contato ao fechamento.",
    quando: "Para acompanhar em que situação cada cliente está.",
    passos: [
      "Na Agenda, clique em Fluxo de atendimento.",
      "As colunas são: Contato, Agendado, Confirmado, Compareceu, Faltou, Fechado e Perdido.",
      "Use as setas ← e → do cartão para mover a visita de coluna.",
      "Clique no cartão para abrir os detalhes.",
    ],
    palavras: ["fluxo", "kanban", "funil", "etapa", "situação", "confirmado", "compareceu"],
    etapaTour: "aba-fluxo",
  },
  // ---------- Clientes
  {
    id: "clientes-cadastrar",
    categoria: "Clientes",
    titulo: "Cadastrar um novo cliente (paciente)",
    descricao: "Registra um cliente para poder agendar e acompanhar o histórico.",
    quando: "Quando chega um cliente que ainda não está no sistema.",
    passos: [
      "Na Agenda, clique em Portfólio de clientes (ou Cadastros).",
      "Clique em ➕ Novo cliente.",
      "Digite nome e sobrenome.",
      "Informe o Telefone WhatsApp ou a Data de nascimento (pelo menos um dos dois).",
      "Se aparecer uma lista de cadastros parecidos, confira se não é a mesma pessoa.",
      "Clique em Cadastrar cliente.",
    ],
    observacoes: [
      "O sistema compara nomes com grafias parecidas (ex.: Ana e Anna), telefone, nascimento e e-mail para evitar duplicados.",
    ],
    problemas: [
      { problema: "O sistema diz que o cliente pode já existir.", solucao: "Clique em abrir o cadastro existente. Só confirme que é outra pessoa se tiver certeza." },
    ],
    palavras: ["cadastrar paciente", "novo paciente", "novo cliente", "cadastro", "registrar", "duplicado"],
  },
  {
    id: "clientes-portfolio",
    categoria: "Clientes",
    titulo: "Consultar o histórico e editar um cliente",
    descricao: "Mostra dados, visitas, pagamentos e documentos de um cliente.",
    quando: "Para tirar dúvidas sobre um cliente ou atualizar seus dados.",
    passos: [
      "Clique em Portfólio de clientes.",
      "Na lista Clientes, busque e selecione o cliente.",
      "Veja o resumo financeiro, o plano de pagamento e o Histórico de visitas.",
      "Clique em Editar cadastro, altere os dados (telefone, nascimento, plano, sessões contratadas) e clique em Salvar cliente.",
      "Para marcar um horário, clique em Agendar visita.",
    ],
    palavras: ["histórico", "portfólio", "editar cliente", "alterar dados", "plano", "sessões"],
    etapaTour: "aba-clientes",
  },
  {
    id: "clientes-anamnese",
    categoria: "Clientes",
    titulo: "Preencher a anamnese do cliente",
    descricao: "Registra as respostas das fichas de anamnese do cliente.",
    quando: "Na primeira consulta ou quando a ficha precisa ser atualizada.",
    passos: [
      "No Portfólio de clientes, selecione o cliente.",
      "No quadro Anamnese, clique em Escolher anamneses e marque um ou mais modelos.",
      "Responda às perguntas.",
      "Clique em Salvar anamnese.",
    ],
    observacoes: ["Os modelos de anamnese são criados em Cadastros → Anamneses da clínica."],
    palavras: ["anamnese", "ficha", "questionário", "avaliação"],
  },
  {
    id: "clientes-relatorio",
    categoria: "Clientes",
    titulo: "Escrever o relatório de sessão",
    descricao: "Registra o que foi feito em cada sessão.",
    quando: "Ao final de cada atendimento.",
    passos: [
      "No Portfólio de clientes, selecione o cliente.",
      "No quadro Relatórios de sessão, escolha a data e a visita.",
      "Escreva o relatório.",
      "Clique em Adicionar relatório.",
    ],
    palavras: ["relatório", "evolução", "sessão", "prontuário", "anotação"],
  },
  {
    id: "clientes-arquivos",
    categoria: "Clientes",
    titulo: "Enviar exames e arquivos do cliente",
    descricao: "Guarda imagens e PDFs no cadastro do cliente.",
    quando: "Quando o cliente traz exames, laudos ou documentos.",
    passos: [
      "No Portfólio de clientes, selecione o cliente.",
      "No quadro Arquivos e exames, clique para escolher o arquivo.",
      "Selecione um JPG, PNG ou PDF de até 15 MB.",
    ],
    observacoes: ["Os arquivos ficam visíveis só para a sua unidade."],
    palavras: ["exame", "arquivo", "pdf", "foto", "upload", "anexar", "documento"],
  },
  {
    id: "clientes-pdf",
    categoria: "Clientes",
    titulo: "Exportar o prontuário em PDF",
    descricao: "Gera um PDF com dados, anamnese e relatórios do cliente.",
    quando: "Para imprimir ou enviar o prontuário.",
    passos: ["No Portfólio de clientes, selecione o cliente.", "Clique em Exportar PDF no topo do cadastro.", "O arquivo será baixado."],
    palavras: ["pdf", "imprimir", "prontuário", "exportar"],
  },
  {
    id: "clientes-pagamento",
    categoria: "Clientes",
    titulo: "Confirmar pagamento de uma sessão",
    descricao: "Marca que uma visita foi paga e com qual forma.",
    quando: "Quando o cliente paga uma sessão.",
    passos: [
      "Abra a visita na Agenda (ou pelo Histórico do cliente).",
      "Em Pagamento, marque como pago e escolha a forma de pagamento (no Histórico do cliente também há um botão para marcar como pago).",
      "Clique em Salvar visita.",
    ],
    observacoes: ["O valor em aberto do cliente aparece no Portfólio de clientes."],
    palavras: ["pagamento", "pago", "pagar sessão", "receber", "baixa"],
  },
  // ---------- Cadastros
  {
    id: "cadastros-especialidades",
    categoria: "Cadastros da clínica",
    titulo: "Cadastrar especialidades e salas",
    descricao: "Define as especialidades (com cor) e as salas de atendimento.",
    quando: "Ao configurar a clínica ou abrir um novo serviço/sala.",
    passos: [
      "Na Agenda, clique em Cadastros.",
      "No quadro Especialidades, digite o nome, escolha a cor e clique em Adicionar.",
      "No quadro Salas, digite o nome da sala e clique em Adicionar.",
    ],
    palavras: ["especialidade", "sala", "consultório", "configurar"],
    etapaTour: "aba-cadastros",
  },
  {
    id: "cadastros-especialistas",
    categoria: "Cadastros da clínica",
    titulo: "Cadastrar especialistas e horários",
    descricao: "Registra os profissionais, suas especialidades e dias de atendimento.",
    quando: "Quando entra um novo profissional ou muda o horário de alguém.",
    passos: [
      "Em Cadastros, vá ao quadro Especialistas e agendas.",
      "Digite o nome e o contato.",
      "No menu de especialidades, marque uma ou mais.",
      "Escolha a sala, os dias da semana, o horário de início e fim e a duração padrão.",
      "Clique em Adicionar.",
    ],
    palavras: ["especialista", "profissional", "médico", "dentista", "horário de atendimento"],
  },
  {
    id: "cadastros-servicos",
    categoria: "Cadastros da clínica",
    titulo: "Cadastrar serviços e produtos",
    descricao: "Define serviços com valor e duração, e produtos com comissão.",
    quando: "Ao criar ou mudar preços.",
    passos: [
      "Em Cadastros, vá ao quadro Serviços: informe nome, especialidade, duração e valor e clique em Adicionar.",
      "No quadro Produtos: informe nome, valor e a porcentagem de comissão e clique em Adicionar.",
    ],
    palavras: ["serviço", "produto", "preço", "valor", "comissão", "tabela"],
  },
  {
    id: "cadastros-anamnese",
    categoria: "Cadastros da clínica",
    titulo: "Criar um modelo de anamnese",
    descricao: "Cria fichas de perguntas para aplicar aos clientes.",
    quando: "Ao começar a usar fichas de anamnese ou criar uma nova.",
    passos: [
      "Em Cadastros, vá ao quadro Anamneses da clínica.",
      "Digite o nome do modelo (ex.: Fisioterapia) e clique em Criar anamnese.",
      "Adicione as perguntas do modelo.",
      "Depois vincule o modelo ao cliente em Portfólio de clientes → Escolher anamneses.",
    ],
    palavras: ["anamnese", "modelo", "perguntas", "ficha", "criar anamnese"],
  },
  // ---------- Financeiro
  {
    id: "financeiro-lancamento",
    categoria: "Financeiro",
    titulo: "Lançar uma conta a pagar ou a receber",
    descricao: "Registra valores a pagar ou a receber com vencimento.",
    quando: "Ao receber uma conta, vender um tratamento ou registrar uma despesa.",
    passos: [
      "Clique em Financeiro no menu.",
      "Clique em Novo lançamento.",
      "Escolha o Tipo (a receber ou a pagar), a descrição, o valor e o vencimento.",
      "Se quiser, vincule a uma conta/fornecedor, a um cliente da agenda ou a um especialista.",
      "Clique em Salvar.",
    ],
    palavras: ["financeiro", "conta", "pagar", "receber", "lançamento", "despesa", "receita"],
    etapaTour: "novo-lancamento",
  },
  {
    id: "financeiro-recorrencia",
    categoria: "Financeiro",
    titulo: "Criar contas que se repetem",
    descricao: "Gera várias parcelas de uma vez com vencimentos automáticos.",
    quando: "Para aluguel, salários, mensalidades e outras contas fixas.",
    passos: [
      "Em Novo lançamento, preencha os dados normalmente.",
      "Em Repetir, escolha Todo mês, A cada 15 dias ou Toda semana.",
      "Em Quantas vezes, informe o número de parcelas.",
      "Clique em Salvar.",
    ],
    palavras: ["recorrente", "repetir", "mensal", "parcela", "fixa", "aluguel"],
  },
  {
    id: "financeiro-baixa",
    categoria: "Financeiro",
    titulo: "Dar baixa em um pagamento",
    descricao: "Marca uma conta como paga ou recebida.",
    quando: "Quando o dinheiro entra ou sai.",
    passos: ["No Financeiro, encontre o lançamento na lista.", "Clique em Baixar.", "O lançamento passa a contar como pago/recebido no resumo."],
    palavras: ["baixa", "baixar", "quitar", "pago", "recebido"],
  },
  {
    id: "financeiro-contas",
    categoria: "Financeiro",
    titulo: "Cadastrar fornecedores e contas",
    descricao: "Registra quem você paga ou de quem recebe.",
    quando: "Antes de lançar contas de um fornecedor frequente.",
    passos: ["No Financeiro, vá ao quadro Contas e Clientes.", "Preencha nome, tipo e contato.", "Clique em ➕ Cadastrar."],
    palavras: ["fornecedor", "conta", "cadastrar fornecedor"],
  },
  {
    id: "financeiro-resumo",
    categoria: "Financeiro",
    titulo: "Ver o resumo financeiro do período",
    descricao: "Mostra a receber, recebido, a pagar, pago e saldo.",
    quando: "Para fechar o dia, a semana ou o mês.",
    passos: ["No Financeiro, escolha o Período no topo.", "Use o filtro para ver todos, só a receber ou só a pagar.", "Confira os totais do resumo."],
    palavras: ["saldo", "resumo", "relatório financeiro", "caixa", "fechamento", "relatórios"],
    etapaTour: "fin-periodo",
  },
  // ---------- Administração (somente master)
  {
    id: "admin-seletor-unidade",
    categoria: "Administração",
    titulo: "Trocar de unidade",
    descricao: "Permite ao administrador ver os dados de cada unidade.",
    quando: "Para acompanhar ou ajustar uma unidade específica.",
    passos: ["No topo da página, abra o seletor de unidade.", "Escolha a unidade (ou Todas as unidades no Painel).", "A escolha é mantida ao navegar entre as páginas."],
    palavras: ["unidade", "trocar unidade", "clínica", "filial"],
    etapaTour: "seletor-unidade",
    papeis: ["master"],
  },
  {
    id: "admin-unidades",
    categoria: "Administração",
    titulo: "Criar, aprovar e remover unidades",
    descricao: "Gerencia as clínicas que usam a plataforma e seus acessos.",
    quando: "Ao incluir uma nova clínica ou liberar um pedido de acesso.",
    passos: [
      "No Painel inicial, selecione Todas as unidades.",
      "No quadro Unidades cadastradas, clique em Nova unidade e informe nome, e-mail e senha do responsável.",
      "Para pedidos pendentes, clique em aprovar ou recusar.",
      "Para remover, use o botão de remover da unidade.",
    ],
    observacoes: ["Cada unidade só enxerga os próprios dados. Este quadro aparece apenas para a administração geral."],
    palavras: ["unidade", "nova unidade", "aprovar", "usuário", "acesso", "criar usuário", "gerenciar usuários"],
    etapaTour: "painel-unidades",
    papeis: ["master"],
  },
];

/** Trilha guiada de cada artigo ("Mostrar na tela"). */
export function trilhaDoArtigo(a: Artigo): string | null {
  if (TRILHAS[a.id]) return a.id;
  return a.etapaTour ? `passo:${a.etapaTour}` : null;
}

export function artigosPara(papel: Papel | undefined | null): Artigo[] {
  const p = papel ?? "unidade";
  return ARTIGOS.filter((a) => !a.papeis || a.papeis.includes(p));
}

const PARADAS = new Set([
  "como", "o", "a", "os", "as", "um", "uma", "de", "do", "da", "dos", "das", "e", "em", "no", "na",
  "para", "pra", "eu", "que", "onde", "encontro", "fazer", "faço", "faco", "quero", "posso", "meu", "minha", "se", "com", "por",
]);

export function normalizar(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function tokens(s: string): string[] {
  return normalizar(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !PARADAS.has(t))
    .map((t) => (t.length > 4 ? t.replace(/(es|s)$/, "") : t));
}

export function pesquisar(consulta: string, artigos: Artigo[]): Artigo[] {
  const q = tokens(consulta);
  if (!q.length) return [];
  const pontuados = artigos.map((a) => {
    const campos: [string, number][] = [
      [a.titulo, 6],
      [(a.palavras || []).join(" "), 4],
      [a.descricao, 3],
      [a.categoria, 2],
      [[a.quando, ...a.passos, ...(a.observacoes || [])].join(" "), 1],
    ];
    let score = 0;
    let achados = 0;
    for (const t of q) {
      let melhor = 0;
      for (const [txt, peso] of campos) {
        const ts = tokens(txt);
        if (ts.some((x) => x === t)) melhor = Math.max(melhor, peso);
        else if (ts.some((x) => x.startsWith(t) || (t.length > 4 && t.startsWith(x) && x.length > 3))) melhor = Math.max(melhor, peso * 0.6);
      }
      if (melhor > 0) achados++;
      score += melhor;
    }
    score *= achados / q.length;
    return { a, score };
  });
  return pontuados.filter((p) => p.score > 0).sort((x, y) => y.score - x.score).map((p) => p.a);
}
