import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  carregarAgendaFn,
  confirmarPagamento,
  moverEtapa,
  removerRegistro,
  salvarEspecialidade,
  salvarEspecialista,
  salvarPaciente,
  salvarSala,
  salvarVisita,
  salvarServico,
  salvarProduto,
  salvarPerguntaAnamnese,
  salvarAnamnese,
  salvarRelatorioSessao,
  salvarModeloAnamnese,
  vincularModelosPaciente,
  registrarArquivoCliente,
  abrirArquivoCliente,
  removerArquivoCliente,
} from "@/lib/agenda.functions";
import { NovoCliente } from "@/components/NovoCliente";
import { exportarProntuarioPdf } from "@/lib/pdfCliente";
import { exportarAgendaExcel } from "@/lib/exportarAgenda";
import { meuContexto, listarUnidades } from "@/lib/conta.functions";
import { lerUnidadeSalva, salvarUnidade } from "@/lib/unidadeSelecionada";
import type { Contexto, Unidade } from "@/lib/types";
import {
  ETAPAS,
  ETAPA_ROTULO,
  PAGAMENTOS,
  PAGAMENTO_ROTULO,
  ORIGENS,
  FORMAS_PAGAMENTO,
  type AgendaDados,
  type Etapa,
  type Paciente,
  type PagamentoStatus,
  type Visita,
} from "@/lib/types";
import { BotaoTema } from "@/components/BotaoTema";
import { Ajuda } from "@/components/Ajuda";

export const Route = createFileRoute("/_authenticated/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda da clínica · Salas e especialistas" },
      {
        name: "description",
        content:
          "Agende visitas, acompanhe o fluxo do contato ao fechamento e gerencie salas, especialidades e especialistas.",
      },
      { property: "og:title", content: "Agenda da clínica · Salas e especialistas" },
      {
        property: "og:description",
        content: "Agendamento interno com controle de salas, especialistas e funil de atendimento.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Agenda,
});

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const PASSO = 30;

function hojeIso() {
  const d = new Date();
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}
function somarDias(iso: string, n: number) {
  const [a, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}
function somarMeses(iso: string, n: number) {
  const [a, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1 + n, 1));
  const ultimo = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  dt.setUTCDate(Math.min(d, ultimo));
  return dt.toISOString().slice(0, 10);
}

const RECORRENCIAS = {
  semanal: { rotulo: "Semanal", passo: (iso: string, i: number) => somarDias(iso, 7 * i) },
  quinzenal: { rotulo: "A cada duas semanas", passo: (iso: string, i: number) => somarDias(iso, 14 * i) },
  mensal: { rotulo: "Mensal", passo: (iso: string, i: number) => somarMeses(iso, i) },
} as const;
type Recorrencia = keyof typeof RECORRENCIAS;
function diaSemana(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}
function dataLonga(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return `${DIAS[diaSemana(iso)]} · ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${a}`;
}
function paraMin(h: string) {
  const [a, b] = h.split(":").map(Number);
  return a * 60 + (b || 0);
}
function paraHora(min: number) {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

function mascaraWhatsapp(valor: string) {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function valorLista(lista: readonly string[], valor: string) {
  if (!valor) return "";
  return lista.includes(valor) ? valor : "Outro";
}

function totalProdutos(itens: { quantidade: number; valor_unit: number }[]) {
  return itens.reduce((s, i) => s + i.quantidade * i.valor_unit, 0);
}

function comissaoProdutos(itens: { quantidade: number; valor_unit: number; comissao_pct: number }[]) {
  return itens.reduce((s, i) => s + (i.quantidade * i.valor_unit * i.comissao_pct) / 100, 0);
}

type Cobranca = "pacote" | "primeira" | "sessao";
const COBRANCAS: { valor: Cobranca; rotulo: string; ajuda: string }[] = [
  { valor: "pacote", rotulo: "Pacote quitado agora (todas as sessões pagas)", ajuda: "Todas as sessões geradas já entram como pagas." },
  { valor: "primeira", rotulo: "Entrada paga hoje (demais em aberto)", ajuda: "Apenas a primeira sessão fica paga; as próximas ficam pendentes." },
  { valor: "sessao", rotulo: "Pagamento sessão a sessão (tudo em aberto)", ajuda: "Nenhuma sessão é quitada agora; dê baixa a cada atendimento." },
];

type ItemVenda = {
  produto_id: string;
  nome: string;
  quantidade: number;
  valor_unit: number;
  comissao_pct: number;
};

type FormVisita = {
  id?: string;
  paciente_id: string;
  buscaCliente: string;
  nomeNovo: string;
  telefoneNovo: string;
  nascNovo: string;
  especialista_id: string;
  sala_id: string;
  especialidade_id: string;
  servico_id: string;
  vendedor: string;
  produtos: ItemVenda[];
  data: string;
  hora_inicio: string;
  hora_fim: string;
  etapa: Etapa;
  origem: string;
  valor: string;
  observacoes: string;
  pagamento: PagamentoStatus;
  forma_pagamento: string;
  recorrencia: "" | Recorrencia;
  sessoes: string;
  cobranca: Cobranca;
};

const VAZIO: FormVisita = {
  paciente_id: "",
  buscaCliente: "",
  nomeNovo: "",
  telefoneNovo: "",
  nascNovo: "",
  especialista_id: "",
  sala_id: "",
  especialidade_id: "",
  servico_id: "",
  vendedor: "",
  produtos: [],
  data: "",
  hora_inicio: "",
  hora_fim: "",
  etapa: "agendado",
  origem: "",
  valor: "",
  observacoes: "",
  pagamento: "pendente",
  forma_pagamento: "",
  recorrencia: "",
  sessoes: "1",
  cobranca: "pacote",
};

function Agenda() {
  const navigate = useNavigate();
  const fnCarregar = useServerFn(carregarAgendaFn);
  const fnVisita = useServerFn(salvarVisita);
  const fnEtapa = useServerFn(moverEtapa);
  const fnRemover = useServerFn(removerRegistro);
  const fnEspecialidade = useServerFn(salvarEspecialidade);
  const fnSala = useServerFn(salvarSala);
  const fnEspecialista = useServerFn(salvarEspecialista);
  const fnPaciente = useServerFn(salvarPaciente);
  const fnServico = useServerFn(salvarServico);
  const fnProduto = useServerFn(salvarProduto);
  const fnPagamento = useServerFn(confirmarPagamento);
  const fnPergunta = useServerFn(salvarPerguntaAnamnese);
  const fnAnamnese = useServerFn(salvarAnamnese);
  const fnRelatorio = useServerFn(salvarRelatorioSessao);
  const fnModelo = useServerFn(salvarModeloAnamnese);
  const fnVincularModelos = useServerFn(vincularModelosPaciente);
  const fnRegistrarArquivo = useServerFn(registrarArquivoCliente);
  const fnAbrirArquivo = useServerFn(abrirArquivoCliente);
  const fnRemoverArquivo = useServerFn(removerArquivoCliente);
  const fnContexto = useServerFn(meuContexto);
  const fnUnidades = useServerFn(listarUnidades);

  const [ctx, setCtx] = useState<Contexto | null>(null);
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [unidadeSel, setUnidadeSelState] = useState<string>(() => lerUnidadeSalva());
  const setUnidadeSel = (v: string | ((atual: string) => string)) => {
    setUnidadeSelState((atual) => {
      const novo = typeof v === "function" ? v(atual) : v;
      salvarUnidade(novo);
      return novo;
    });
  };

  const [aba, setAba] = useState<"agenda" | "fluxo" | "clientes" | "cadastros">("agenda");
  useEffect(() => {
    const f = (e: Event) => setAba((e as CustomEvent).detail);
    window.addEventListener("tour-aba", f);
    return () => window.removeEventListener("tour-aba", f);
  }, []);
  const [focoCliente, setFocoCliente] = useState<string | null>(null);
  const [dia, setDia] = useState(hojeIso());
  const [dataExport, setDataExport] = useState(() => somarDias(hojeIso(), 1));
  const [dados, setDados] = useState<AgendaDados | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [form, setForm] = useState<FormVisita | null>(null);
  const [erroForm, setErroForm] = useState("");
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      const de = somarDias(dia, -60);
      const ate = somarDias(dia, 120);
      setDados(await fnCarregar({ data: { de, ate, unidadeId: unidadeSel || null } }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a agenda.");
    } finally {
      setCarregando(false);
    }
  }, [dia, fnCarregar, unidadeSel]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    void (async () => {
      try {
        const c = await fnContexto();
        setCtx(c);
        if (c.papel === "master") {
          const lista = await fnUnidades();
          const aprovadas = lista.filter((u) => u.status === "aprovada");
          setUnidades(aprovadas);
          setUnidadeSel((atual) =>
            aprovadas.some((u) => u.id === atual)
              ? atual
              : c.unidade?.id || aprovadas[0]?.id || "",
          );
        }
      } catch {
        setCtx(null);
      }
    })();
  }, [fnContexto, fnUnidades]);

  const especialistas = useMemo(
    () => (dados?.especialistas || []).filter((e) => e.ativo),
    [dados],
  );
  const doDia = useMemo(
    () => especialistas.filter((e) => e.dias_semana.includes(diaSemana(dia))),
    [especialistas, dia],
  );
  const visitasDoDia = useMemo(
    () => (dados?.visitas || []).filter((v) => v.data === dia && v.hora_inicio),
    [dados, dia],
  );

  const colunas = useMemo(() => {
    const base = doDia.length ? doDia : especialistas;
    const atende = (e: (typeof base)[number], espId: string) =>
      (e.especialidade_ids?.length ? e.especialidade_ids : [e.especialidade_id]).includes(espId);
    const cols = (dados?.especialidades || []).map((esp) => {
      const profs = base.filter((e) => atende(e, esp.id));
      return {
        id: esp.id,
        nome: esp.nome,
        cor: esp.cor,
        profissionais: profs.map((p) => p.nome),
        hora_inicio: profs.length ? profs.map((p) => p.hora_inicio).sort()[0] : "08:00",
        hora_fim: profs.length ? profs.map((p) => p.hora_fim).sort().slice(-1)[0] : "20:00",
        duracao_min: profs.length ? Math.min(...profs.map((p) => p.duracao_min)) : 30,
      };
    });
    if (visitasDoDia.some((v) => !v.especialidade_id)) {
      cols.push({
        id: "",
        nome: "Sem especialidade",
        cor: "var(--acento)",
        profissionais: [],
        hora_inicio: "08:00",
        hora_fim: "20:00",
        duracao_min: 30,
      });
    }
    return cols;
  }, [dados, doDia, especialistas, visitasDoDia]);

  const slots = useMemo(() => {
    if (!colunas.length) return [] as number[];
    const ini = Math.min(...colunas.map((c) => paraMin(c.hora_inicio)));
    const fim = Math.max(...colunas.map((c) => paraMin(c.hora_fim)));
    const out: number[] = [];
    for (let m = ini; m < fim; m += PASSO) out.push(m);
    return out;
  }, [colunas]);

  const nomePaciente = useCallback(
    (id: string | null) => dados?.pacientes.find((p) => p.id === id)?.nome || "Sem cliente",
    [dados],
  );
  const semProxima = useCallback(
    (v: Visita) => {
      if (!v.paciente_id || !v.data) return false;
      return !(dados?.visitas || []).some(
        (o) =>
          o.id !== v.id &&
          o.paciente_id === v.paciente_id &&
          o.data &&
          o.data > v.data! &&
          o.etapa !== "perdido" &&
          o.etapa !== "faltou",
      );
    },
    [dados],
  );
  const corEspecialidade = useCallback(
    (id: string | null) => dados?.especialidades.find((e) => e.id === id)?.cor || "var(--acento)",
    [dados],
  );

  function abrirNova(prefill: Partial<FormVisita>) {
    setErroForm("");
    setForm({ ...VAZIO, data: dia, ...prefill });
  }

  function abrirEdicao(v: Visita) {
    setErroForm("");
    setForm({
      id: v.id,
      paciente_id: v.paciente_id || "",
      buscaCliente: "",
      nomeNovo: "",
      telefoneNovo: "",
      nascNovo: "",
      especialista_id: v.especialista_id || "",
      sala_id: v.sala_id || "",
      especialidade_id: v.especialidade_id || "",
      servico_id: v.servico_id || "",
      vendedor: v.vendedor || "",
      produtos: (dados?.visitaProdutos || [])
        .filter((i) => i.visita_id === v.id)
        .map((i) => ({
          produto_id: i.produto_id || "",
          nome: i.nome,
          quantidade: i.quantidade,
          valor_unit: Number(i.valor_unit) || 0,
          comissao_pct: Number(i.comissao_pct) || 0,
        })),
      data: v.data || "",
      hora_inicio: v.hora_inicio || "",
      hora_fim: v.hora_fim || "",
      etapa: v.etapa,
      origem: v.origem || "",
      valor: v.valor != null ? String(v.valor) : "",
      observacoes: v.observacoes || "",
      pagamento: v.pagamento || "pendente",
      forma_pagamento: v.forma_pagamento || "",
      recorrencia: "",
      sessoes: "1",
      cobranca: "pacote",
    });
  }

  async function salvarForm(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const nomeNovo = form.nomeNovo.trim();
    const telefoneNovo = form.telefoneNovo.trim();
    const nascNovo = form.nascNovo.trim();
    const valor = form.valor.trim();
    const observacoes = form.observacoes.trim();
    if (!form.paciente_id) {
      if (nomeNovo.length < 2) return setErroForm("Informe o nome do cliente.");
      if (telefoneNovo.replace(/\D/g, "").length < 10)
        return setErroForm("Informe o telefone WhatsApp com DDD.");
      if (!nascNovo) return setErroForm("Informe a data de nascimento.");
    }
    if (!form.especialidade_id && !form.especialista_id && !form.sala_id)
      return setErroForm("Escolha ao menos uma especialidade, especialista ou sala.");
    if (!form.data) return setErroForm("Informe a data da visita.");
    if (!form.hora_inicio) return setErroForm("Informe o horário de início.");
    const horaFim = form.hora_fim || paraHora(paraMin(form.hora_inicio) + 60);
    if (horaFim <= form.hora_inicio)
      return setErroForm("O horário final deve ser maior que o inicial.");
    if (!valor || Number.isNaN(Number(valor))) return setErroForm("Informe um valor válido.");
    const repetir = !form.id && form.recorrencia !== "";
    const qtd = repetir ? Math.max(1, Math.min(60, Number(form.sessoes) || 1)) : 1;
    if (repetir && (!form.sessoes || Number.isNaN(Number(form.sessoes)) || Number(form.sessoes) < 1))
      return setErroForm("Informe a quantidade de sessões adquiridas.");
    setSalvando(true);
    setErroForm("");
    try {
      let pacienteId = form.paciente_id || null;
      if (!pacienteId && qtd > 1) {
        const novo = await fnPaciente({
          data: {
            nome: nomeNovo,
            telefone: telefoneNovo,
            data_nascimento: nascNovo || null,
            unidadeId: unidadeSel || null,
          },
        });
        pacienteId = novo.id;
      }
      const passo = repetir ? RECORRENCIAS[form.recorrencia as Recorrencia].passo : null;
      for (let i = 0; i < qtd; i++) {
        const dataSessao = passo ? passo(form.data, i) : form.data;
        let pagamentoSessao = form.pagamento;
        if (repetir && form.pagamento === "pago") {
          if (form.cobranca === "sessao") pagamentoSessao = "pendente";
          else if (form.cobranca === "primeira" && i > 0) pagamentoSessao = "pendente";
        }
        await fnVisita({
          data: {
            id: i === 0 ? form.id : undefined,
            paciente_id: pacienteId,
            pacienteNovo:
              pacienteId || i > 0
                ? null
                : { nome: nomeNovo, telefone: telefoneNovo, data_nascimento: nascNovo || null },
            especialista_id: form.especialista_id || null,
            sala_id: form.sala_id || null,
            especialidade_id: form.especialidade_id || null,
            servico_id: form.servico_id || null,
            vendedor: form.vendedor.trim() || null,
            produtos: form.produtos.map((p) => ({
              produto_id: p.produto_id || null,
              nome: p.nome,
              quantidade: p.quantidade,
              valor_unit: p.valor_unit,
              comissao_pct: p.comissao_pct,
            })),
            data: dataSessao || null,
            hora_inicio: form.hora_inicio || null,
            hora_fim: horaFim || null,
            etapa: form.etapa,
            origem: form.origem.trim() || null,
            valor: Number(valor),
            observacoes,
            pagamento: pagamentoSessao,
            forma_pagamento: form.forma_pagamento.trim() || null,
            unidadeId: unidadeSel || null,
          },
        });
      }
      setForm(null);
      await carregar();
    } catch (err) {
      setErroForm(err instanceof Error ? err.message : "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }

  async function mover(v: Visita, etapa: Etapa) {
    await fnEtapa({ data: { id: v.id, etapa } });
    await carregar();
  }

  async function excluir(
    tabela:
      | "visitas"
      | "pacientes"
      | "salas"
      | "especialistas"
      | "especialidades"
      | "servicos"
      | "produtos"
      | "anamnese_perguntas"
      | "anamnese_modelos"
      | "relatorios_sessao",
    id: string,
  ) {
    if (!confirm("Remover este registro?")) return;
    await fnRemover({ data: { tabela, id } });
    await carregar();
  }

  async function sair() {
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="container">
      <div className="topbar">
        <div>
          <div className="logo">
            <span className="bola" />{" "}
            {(ctx?.papel === "master"
              ? unidades.find((u) => u.id === unidadeSel)?.nome
              : ctx?.unidade?.nome) ?? "Agenda da clínica"}
          </div>
          <div className="subtitulo">
            {ctx?.papel === "master"
              ? `Administração geral · ${unidades.find((u) => u.id === unidadeSel)?.nome ?? "selecione a unidade"}`
              : ctx?.unidade?.nome
                ? `${ctx.unidade.nome} · do primeiro contato ao fechamento`
                : "Do primeiro contato ao fechamento, com salas e especialistas"}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {ctx?.papel === "master" && unidades.length > 0 && (
            <select
              value={unidadeSel}
              onChange={(e) => setUnidadeSel(e.target.value)}
              style={{ maxWidth: 220 }}
            >
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </select>
          )}
          <Link to="/dashboard" className="btn btn-fantasma">Painel</Link>
          <BotaoTema />
          <button className="btn btn-primario" data-tour="nova-visita" onClick={() => abrirNova({})}>Nova visita</button>
          <Ajuda papel={ctx?.papel} />
          <button className="btn btn-fantasma" onClick={sair}>Sair</button>
        </div>
      </div>

      {erro && <div className="aviso erro">{erro}</div>}

      <div className="filtros" style={{ marginBottom: 14 }} data-tour="menu-abas">
        {(["agenda", "fluxo", "clientes", "cadastros"] as const).map((a) => (
          <button key={a} data-tour={`aba-${a}`} className={`chip ${aba === a ? "ativo" : ""}`} onClick={() => setAba(a)}>
            {a === "agenda"
              ? "Agenda do dia"
              : a === "fluxo"
                ? "Fluxo de atendimento"
                : a === "clientes"
                  ? "Portfólio de clientes"
                  : "Cadastros"}
          </button>
        ))}
        <Link to="/financeiro" className="chip" data-tour="ir-financeiro">Financeiro</Link>
      </div>


      {aba === "agenda" && (
        <div className="painel">
          <div className="agenda-nav" data-tour="agenda-nav">
            <button className="btn" onClick={() => setDia(somarDias(dia, -1))}>←</button>
            <button className="btn" onClick={() => setDia(hojeIso())}>Hoje</button>
            <button className="btn" onClick={() => setDia(somarDias(dia, 1))}>→</button>
            <input className="entrada" type="date" value={dia} onChange={(e) => setDia(e.target.value)} style={{ width: 170 }} />
            <span className="grupo-export" data-tour="agenda-export">
              <label className="rotulo-mini">Exportar</label>
              <input
                className="entrada"
                type="date"
                value={dataExport}
                onChange={(e) => setDataExport(e.target.value)}
                style={{ width: 160 }}
                title="Escolha a data da planilha de confirmação"
              />
              <button className="btn" onClick={() => setDataExport(somarDias(hojeIso(), 1))} title="Usar amanhã">Amanhã</button>
              <button
                className="btn"
                title="Baixar planilha com nome, telefone, horário e especialidade para confirmar as visitas"
                onClick={() => {
                  if (!dados) return;
                  exportarAgendaExcel({
                    data: dataExport,
                    visitas: dados.visitas,
                    pacientes: dados.pacientes,
                    especialidades: dados.especialidades,
                    especialistas: dados.especialistas,
                  });
                }}
              >
                ⬇ Excel
              </button>
            </span>
            <strong style={{ marginLeft: "auto" }}>{dataLonga(dia)}</strong>
          </div>

          {carregando && <div className="aviso vazio">Carregando agenda…</div>}
          {!carregando && colunas.length === 0 && (
            <div className="aviso vazio">
              Cadastre ao menos uma especialidade em “Cadastros” para abrir a grade de horários.
            </div>
          )}

          {!carregando && colunas.length > 0 && (
            <div className="grade-wrap">
              <div
                className="grade"
                style={{ gridTemplateColumns: `70px minmax(200px, 1fr) repeat(${colunas.length}, minmax(180px, 1fr))` }}
              >
                <div className="grade-cab" />
                <div className="grade-cab">
                  <strong>Todas as agendas</strong>
                  <span>Resumo do dia · {visitasDoDia.length} visita(s)</span>
                </div>
                {colunas.map((c) => (
                  <div key={c.id || "sem"} className="grade-cab">
                    <strong>{c.nome}</strong>
                    <span>
                      {c.profissionais.length
                        ? c.profissionais.join(", ")
                        : "sem especialista vinculado"}
                    </span>
                  </div>
                ))}

                {slots.map((m) => (
                  <div key={m} style={{ display: "contents" }}>
                    <div className="grade-hora">{paraHora(m)}</div>
                    {(() => {
                      const passoSlot = slots.length > 1 ? slots[1] - slots[0] : PASSO;
                      const noSlot = visitasDoDia.filter((x) => {
                        const ini = paraMin(x.hora_inicio!);
                        return ini >= m && ini < m + passoSlot;
                      });
                      return (
                        <div className="grade-celula resumo">
                          {noSlot.length === 0 ? (
                            <span className="resumo-vazio">—</span>
                          ) : (
                            noSlot.map((v) => (
                              <button
                                key={"res" + v.id}
                                type="button"
                                className="resumo-item"
                                style={{ borderLeftColor: corEspecialidade(v.especialidade_id) }}
                                onClick={() => abrirEdicao(v)}
                              >
                                <strong>{nomePaciente(v.paciente_id)}</strong>
                                <span>
                                  {v.hora_inicio}–{v.hora_fim}
                                  {" · "}
                                  {dados?.especialidades.find((e) => e.id === v.especialidade_id)?.nome ||
                                    "Sem especialidade"}
                                </span>
                                <span>
                                  {dados?.especialistas.find((e) => e.id === v.especialista_id)?.nome || "Sem especialista"}
                                  {" · "}
                                  {dados?.salas.find((s) => s.id === v.sala_id)?.nome || "sem sala"}
                                </span>
                              </button>
                            ))
                          )}
                        </div>
                      );
                    })()}
                    {colunas.map((c) => {
                      const dentro = m >= paraMin(c.hora_inicio) && m < paraMin(c.hora_fim);
                      const passoSlot = slots.length > 1 ? slots[1] - slots[0] : PASSO;
                      const naColuna = visitasDoDia.filter((x) => {
                        if ((x.especialidade_id || "") !== c.id || !x.hora_inicio) return false;
                        const ini = paraMin(x.hora_inicio);
                        return ini >= m && ini < m + passoSlot;
                      });
                      const atravessa = visitasDoDia.filter((x) => {
                        if ((x.especialidade_id || "") !== c.id || !x.hora_inicio || !x.hora_fim) return false;
                        const ini = paraMin(x.hora_inicio);
                        const fim = paraMin(x.hora_fim);
                        return ini < m && fim > m;
                      });
                      if (naColuna.length > 0) {
                        return (
                          <div key={(c.id || "sem") + m} className="grade-celula ocupada inicio multi">
                            {naColuna.map((v) => {
                              const ultima = semProxima(v);
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  className={`grade-item ${ultima ? "ultima" : ""}`}
                                  title={ultima ? "Sem próximas visitas agendadas — ofereça um novo pacote" : undefined}
                                  style={{ borderLeftColor: c.cor }}
                                  onClick={() => abrirEdicao(v)}
                                >
                                  <strong>{nomePaciente(v.paciente_id)}</strong>
                                  <span>
                                    {v.hora_inicio}–{v.hora_fim} · {ETAPA_ROTULO[v.etapa]}
                                  </span>
                                  <span>
                                    {dados?.especialistas.find((e) => e.id === v.especialista_id)?.nome ||
                                      "Sem especialista"}
                                  </span>
                                  {ultima && <span className="selo-ultima">Última sessão · ofertar pacote</span>}
                                </button>
                              );
                            })}
                            {dentro && (
                              <button
                                type="button"
                                className="grade-add"
                                onClick={() =>
                                  abrirNova({
                                    especialidade_id: c.id,
                                    hora_inicio: paraHora(m),
                                    hora_fim: paraHora(m + c.duracao_min),
                                  })
                                }
                              >
                                + encaixar
                              </button>
                            )}
                          </div>
                        );
                      }
                      if (atravessa.length > 0) {
                        return (
                          <div key={(c.id || "sem") + m} className="grade-celula ocupada continua multi">
                            {atravessa.map((v) => (
                              <button
                                key={"c" + v.id}
                                type="button"
                                className="grade-item cont"
                                style={{ borderLeftColor: c.cor }}
                                onClick={() => abrirEdicao(v)}
                              >
                                <span>
                                  {nomePaciente(v.paciente_id)} · até {v.hora_fim}
                                </span>
                              </button>
                            ))}
                            {dentro && (
                              <button
                                type="button"
                                className="grade-add"
                                onClick={() =>
                                  abrirNova({
                                    especialidade_id: c.id,
                                    hora_inicio: paraHora(m),
                                    hora_fim: paraHora(m + c.duracao_min),
                                  })
                                }
                              >
                                + encaixar
                              </button>
                            )}
                          </div>
                        );
                      }
                      return (
                        <button
                          key={(c.id || "sem") + m}
                          className={`grade-celula ${dentro ? "" : "fora"}`}
                          disabled={!dentro}
                          onClick={() =>
                            abrirNova({
                              especialidade_id: c.id,
                              hora_inicio: paraHora(m),
                              hora_fim: paraHora(m + c.duracao_min),
                            })
                          }
                        >
                          {dentro ? <span className="mais">+</span> : null}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {aba === "fluxo" && dados && (
        <div className="kanban">
          {ETAPAS.map((etapa) => {
            const cards = dados.visitas.filter((v) => v.etapa === etapa);
            return (
              <div key={etapa} className="kanban-col">
                <h4>
                  {ETAPA_ROTULO[etapa]} <span>{cards.length}</span>
                </h4>
                {cards.length === 0 && <div className="kanban-vazio">—</div>}
                {cards.map((v) => {
                  const i = ETAPAS.indexOf(etapa);
                  return (
                    <div key={v.id} className="kanban-card" style={{ borderLeftColor: corEspecialidade(v.especialidade_id) }}>
                      <button className="kanban-nome" onClick={() => abrirEdicao(v)}>
                        {nomePaciente(v.paciente_id)}
                      </button>
                      <span className="kanban-meta">
                        {v.data ? `${v.data.split("-").reverse().join("/")}` : "sem data"}
                        {v.hora_inicio ? ` · ${v.hora_inicio}` : ""}
                      </span>
                      <span className="kanban-meta">
                        {dados.especialistas.find((e) => e.id === v.especialista_id)?.nome || "sem especialista"}
                      </span>
                      <div className="kanban-acoes">
                        <button className="btn btn-fantasma" disabled={i === 0} onClick={() => mover(v, ETAPAS[i - 1])}>←</button>
                        <button
                          className="btn btn-fantasma"
                          disabled={i === ETAPAS.length - 1}
                          onClick={() => mover(v, ETAPAS[i + 1])}
                        >
                          →
                        </button>
                        <button className="btn btn-perigo" onClick={() => excluir("visitas", v.id)}>Excluir</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {aba === "clientes" && dados && (
        <Clientes
          dados={dados}
          pacienteFoco={focoCliente}
          onSalvarCliente={async (v) => {
            await fnPaciente({ data: { ...v, unidadeId: unidadeSel || null } });
            await carregar();
          }}
          onPagamento={async (v) => {
            await fnPagamento({ data: v });
            await carregar();
          }}
          onAgendar={(pacienteId) => {
            setAba("agenda");
            abrirNova({ paciente_id: pacienteId });
          }}
          onAbrirVisita={abrirEdicao}
          onAnamnese={async (v) => { await fnAnamnese({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onRelatorio={async (v) => { await fnRelatorio({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onVincularModelos={async (v) => { await fnVincularModelos({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onArquivoEnviado={async (v) => { await fnRegistrarArquivo({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onAbrirArquivo={async (caminho) => (await fnAbrirArquivo({ data: { caminho } })).url}
          onRemoverArquivo={async (v) => { await fnRemoverArquivo({ data: v }); await carregar(); }}
          onExcluir={excluir}
        />
      )}

      {aba === "cadastros" && dados && (
        <Cadastros
          dados={dados}
          onEspecialidade={async (v) => { await fnEspecialidade({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onSala={async (v) => { await fnSala({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onSalvarCliente={async (v) => {
            await fnPaciente({ data: { ...v, unidadeId: unidadeSel || null } });
            await carregar();
          }}
          onServico={async (v) => { await fnServico({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onProduto={async (v) => { await fnProduto({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onEspecialista={async (v) => { await fnEspecialista({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onModelo={async (v) => {
            const r = await fnModelo({ data: { ...v, unidadeId: unidadeSel || null } });
            await carregar();
            return r;
          }}
          onPergunta={async (v) => { await fnPergunta({ data: { ...v, unidadeId: unidadeSel || null } }); await carregar(); }}
          onExcluir={excluir}
        />
      )}

      {form && dados && (
        <div className="modal-fundo" onClick={() => setForm(null)}>
          <form className="modal" data-tour="modal-visita" onClick={(e) => e.stopPropagation()} onSubmit={salvarForm}>
            <h3>{form.id ? "Editar visita" : "Nova visita"}</h3>

            <div className="campo">
              <label>Cliente</label>
              <input
                className="entrada"
                placeholder="Buscar cliente por nome ou telefone…"
                value={form.buscaCliente}
                onChange={(e) => setForm({ ...form, buscaCliente: e.target.value })}
                style={{ marginBottom: 6 }}
              />
              <select
                className="entrada"
                value={form.paciente_id}
                onChange={(e) => setForm({ ...form, paciente_id: e.target.value })}
              >
                <option value="">➕ Novo cliente</option>
                {dados.pacientes
                  .filter((p) => {
                    const b = form.buscaCliente.trim().toLowerCase();
                    if (!b) return true;
                    if (p.id === form.paciente_id) return true;
                    return (
                      p.nome.toLowerCase().includes(b) ||
                      (p.telefone || "").replace(/\D/g, "").includes(b.replace(/\D/g, "") || "\u0000")
                    );
                  })
                  .map((p) => (
                    <option key={p.id} value={p.id}>{p.nome}{p.telefone ? ` · ${p.telefone}` : ""}</option>
                  ))}
              </select>
            </div>

            {!form.paciente_id && (
              <div className="form-linha">
                <div className="campo">
                  <label>Nome</label>
                  <input className="entrada" value={form.nomeNovo} onChange={(e) => setForm({ ...form, nomeNovo: e.target.value })} />
                </div>
                <div className="campo">
                  <label>Telefone WhatsApp</label>
                  <input
                    className="entrada"
                    type="tel"
                    inputMode="numeric"
                    maxLength={16}
                    placeholder="(11) 91234-5678"
                    value={form.telefoneNovo}
                    onChange={(e) => setForm({ ...form, telefoneNovo: mascaraWhatsapp(e.target.value) })}
                  />
                </div>
                <div className="campo">
                  <label>Data de nascimento</label>
                  <input
                    className="entrada"
                    type="date"
                    value={form.nascNovo}
                    onChange={(e) => setForm({ ...form, nascNovo: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="form-linha">
              <div className="campo">
                <label>Especialidade</label>
                <select className="entrada" value={form.especialidade_id} onChange={(e) => setForm({ ...form, especialidade_id: e.target.value })}>
                  <option value="">—</option>
                  {dados.especialidades.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                </select>
              </div>
              <div className="campo">
                <label>Especialista</label>
                <select
                  className="entrada"
                  value={form.especialista_id}
                  onChange={(e) => {
                    const esp = dados.especialistas.find((x) => x.id === e.target.value);
                    setForm({
                      ...form,
                      especialista_id: e.target.value,
                      sala_id: esp?.sala_id || form.sala_id,
                      especialidade_id: esp?.especialidade_id || form.especialidade_id,
                    });
                  }}
                >
                  <option value="">—</option>
                  {dados.especialistas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                </select>
              </div>
              <div className="campo">
                <label>Sala</label>
                <select className="entrada" value={form.sala_id} onChange={(e) => setForm({ ...form, sala_id: e.target.value })}>
                  <option value="">—</option>
                  {dados.salas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                </select>
              </div>
            </div>

            <div className="form-linha">
              <div className="campo">
                <label>Data</label>
                <input className="entrada" type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
              </div>
              <div className="campo">
                <label>Início</label>
                <input
                  className="entrada"
                  type="time"
                  value={form.hora_inicio}
                  onChange={(e) => {
                    const inicio = e.target.value;
                    const manterFim =
                      form.hora_fim &&
                      form.hora_inicio &&
                      paraMin(form.hora_fim) - paraMin(form.hora_inicio) !== 60;
                    setForm({
                      ...form,
                      hora_inicio: inicio,
                      hora_fim: !inicio
                        ? form.hora_fim
                        : manterFim
                          ? form.hora_fim
                          : paraHora(paraMin(inicio) + 60),
                    });
                  }}
                />
              </div>
              <div className="campo">
                <label>Fim (1h automático)</label>
                <input className="entrada" type="time" value={form.hora_fim} onChange={(e) => setForm({ ...form, hora_fim: e.target.value })} />
              </div>
            </div>

            <div className="form-linha">
              <div className="campo">
                <label>Etapa</label>
                <select className="entrada" value={form.etapa} onChange={(e) => setForm({ ...form, etapa: e.target.value as Etapa })}>
                  {ETAPAS.map((x) => <option key={x} value={x}>{ETAPA_ROTULO[x]}</option>)}
                </select>
              </div>
              <div className="campo">
                <label>Origem do contato</label>
                <select
                  className="entrada"
                  value={valorLista(ORIGENS, form.origem)}
                  onChange={(e) => setForm({ ...form, origem: e.target.value })}
                >
                  <option value="">—</option>
                  {ORIGENS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                {valorLista(ORIGENS, form.origem) === "Outro" && (
                  <input
                    className="entrada"
                    style={{ marginTop: 6 }}
                    placeholder="Qual a origem?"
                    value={form.origem === "Outro" ? "" : form.origem}
                    onChange={(e) => setForm({ ...form, origem: e.target.value || "Outro" })}
                  />
                )}
              </div>
              <div className="campo">
                <label>Vendedor (comissão)</label>
                <input
                  className="entrada"
                  list="lista-vendedores"
                  placeholder="Quem vendeu os produtos"
                  value={form.vendedor}
                  onChange={(e) => setForm({ ...form, vendedor: e.target.value })}
                />
                <datalist id="lista-vendedores">
                  {dados.especialistas.map((e) => <option key={e.id} value={e.nome} />)}
                </datalist>
              </div>
            </div>

            <div className="campo">
              <label>Observações</label>
              <textarea className="entrada" rows={2} value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
            </div>

            <div className="form-linha">
              <div className="campo">
                <label>Serviço</label>
                <select
                  className="entrada"
                  value={form.servico_id}
                  onChange={(e) => {
                    const s = dados.servicos.find((x) => x.id === e.target.value);
                    setForm({
                      ...form,
                      servico_id: e.target.value,
                      valor: s ? String(s.valor) : form.valor,
                      especialidade_id: s?.especialidade_id || form.especialidade_id,
                      hora_fim:
                        s && form.hora_inicio
                          ? paraHora(paraMin(form.hora_inicio) + (s.duracao_min || 60))
                          : form.hora_fim,
                    });
                  }}
                >
                  <option value="">— serviço avulso</option>
                  {dados.servicos.filter((s) => s.ativo).map((s) => (
                    <option key={s.id} value={s.id}>{s.nome} · {moeda(Number(s.valor) || 0)}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label>Valor por sessão (R$)</label>
                <input className="entrada" inputMode="decimal" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} />
              </div>
              <div className="campo">
                <label>Pagamento</label>
                <select
                  className="entrada"
                  value={form.pagamento}
                  onChange={(e) => setForm({ ...form, pagamento: e.target.value as PagamentoStatus })}
                >
                  {PAGAMENTOS.map((p) => (
                    <option key={p} value={p}>{PAGAMENTO_ROTULO[p]}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label>Forma de pagamento</label>
                <select
                  className="entrada"
                  value={valorLista(FORMAS_PAGAMENTO, form.forma_pagamento)}
                  onChange={(e) => setForm({ ...form, forma_pagamento: e.target.value })}
                >
                  <option value="">—</option>
                  {FORMAS_PAGAMENTO.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                {valorLista(FORMAS_PAGAMENTO, form.forma_pagamento) === "Outro" && (
                  <input
                    className="entrada"
                    style={{ marginTop: 6 }}
                    placeholder="Qual a forma?"
                    value={form.forma_pagamento === "Outro" ? "" : form.forma_pagamento}
                    onChange={(e) => setForm({ ...form, forma_pagamento: e.target.value || "Outro" })}
                  />
                )}
              </div>
            </div>

            <div className="campo">
              <label>Produtos vendidos (venda casada)</label>
              <div className="form-linha" style={{ gridTemplateColumns: "1fr auto" }}>
                <select
                  className="entrada"
                  value=""
                  onChange={(e) => {
                    const p = dados.produtos.find((x) => x.id === e.target.value);
                    if (!p) return;
                    setForm({
                      ...form,
                      produtos: [
                        ...form.produtos,
                        {
                          produto_id: p.id,
                          nome: p.nome,
                          quantidade: 1,
                          valor_unit: Number(p.valor) || 0,
                          comissao_pct: Number(p.comissao_pct) || 10,
                        },
                      ],
                    });
                  }}
                >
                  <option value="">➕ Adicionar produto…</option>
                  {dados.produtos.filter((p) => p.ativo).map((p) => (
                    <option key={p.id} value={p.id}>{p.nome} · {moeda(Number(p.valor) || 0)}</option>
                  ))}
                </select>
                <div className="entrada" style={{ display: "flex", alignItems: "center", fontSize: 12 }}>
                  Produtos {moeda(totalProdutos(form.produtos))} · comissão {moeda(comissaoProdutos(form.produtos))}
                </div>
              </div>
              {form.produtos.map((item, i) => (
                <div key={i} className="form-linha" style={{ gridTemplateColumns: "1fr 80px 110px 90px auto", marginTop: 6 }}>
                  <input
                    className="entrada"
                    value={item.nome}
                    onChange={(e) => setForm({ ...form, produtos: form.produtos.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)) })}
                  />
                  <input
                    className="entrada"
                    inputMode="numeric"
                    value={item.quantidade}
                    onChange={(e) => setForm({ ...form, produtos: form.produtos.map((x, j) => (j === i ? { ...x, quantidade: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) } : x)) })}
                  />
                  <input
                    className="entrada"
                    inputMode="decimal"
                    value={item.valor_unit}
                    onChange={(e) => setForm({ ...form, produtos: form.produtos.map((x, j) => (j === i ? { ...x, valor_unit: Number(e.target.value.replace(",", ".")) || 0 } : x)) })}
                  />
                  <input
                    className="entrada"
                    inputMode="decimal"
                    title="Comissão %"
                    value={item.comissao_pct}
                    onChange={(e) => setForm({ ...form, produtos: form.produtos.map((x, j) => (j === i ? { ...x, comissao_pct: Number(e.target.value.replace(",", ".")) || 0 } : x)) })}
                  />
                  <button type="button" className="btn btn-perigo" onClick={() => setForm({ ...form, produtos: form.produtos.filter((_, j) => j !== i) })}>
                    Remover
                  </button>
                </div>
              ))}
            </div>

            {!form.id && (
              <div className="form-linha">
                <div className="campo">
                  <label>Agendamento automático</label>
                  <select
                    className="entrada"
                    value={form.recorrencia}
                    onChange={(e) => setForm({ ...form, recorrencia: e.target.value as "" | Recorrencia })}
                  >
                    <option value="">Somente esta sessão</option>
                    {(Object.keys(RECORRENCIAS) as Recorrencia[]).map((r) => (
                      <option key={r} value={r}>{RECORRENCIAS[r].rotulo}</option>
                    ))}
                  </select>
                </div>
                <div className="campo">
                  <label>Sessões adquiridas</label>
                  <input
                    className="entrada"
                    inputMode="numeric"
                    disabled={!form.recorrencia}
                    value={form.sessoes}
                    onChange={(e) => setForm({ ...form, sessoes: e.target.value.replace(/\D/g, "") })}
                  />
                </div>
                <div className="campo">
                  <label>Resumo</label>
                  <div className="entrada" style={{ display: "flex", alignItems: "center", fontSize: 12 }}>
                    {form.recorrencia
                      ? `${Math.max(1, Number(form.sessoes) || 1)} sessões ${RECORRENCIAS[form.recorrencia as Recorrencia].rotulo.toLowerCase()} a partir de ${form.data ? form.data.split("-").reverse().join("/") : "—"} · total R$ ${(Math.max(1, Number(form.sessoes) || 1) * (Number(form.valor.replace(",", ".")) || 0)).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`
                      : "Uma única visita"}
                  </div>
                </div>
              </div>
            )}

            {!form.id && form.recorrencia !== "" && form.pagamento === "pago" && (
              <div className="campo">
                <label>Como o pacote foi pago</label>
                <select
                  className="entrada"
                  value={form.cobranca}
                  onChange={(e) => setForm({ ...form, cobranca: e.target.value as Cobranca })}
                >
                  {COBRANCAS.map((c) => (
                    <option key={c.valor} value={c.valor}>{c.rotulo}</option>
                  ))}
                </select>
                <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>
                  {COBRANCAS.find((c) => c.valor === form.cobranca)?.ajuda}
                </div>
              </div>
            )}

            {erroForm && <div className="aviso erro">{erroForm}</div>}

            {form.paciente_id && (
              <HistoricoCliente
                dados={dados}
                pacienteId={form.paciente_id}
                visitaAtualId={form.id}
                onEditar={(v) => abrirEdicao(v)}
              />
            )}

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
              {form.id && (
                <button type="button" className="btn btn-perigo" onClick={() => { const id = form.id!; setForm(null); void excluir("visitas", id); }}>
                  Excluir
                </button>
              )}
              {form.id && form.paciente_id && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    const pid = form.paciente_id!;
                    setForm(null);
                    setFocoCliente(pid);
                    setAba("clientes");
                  }}
                >
                  Abrir cadastro do cliente
                </button>
              )}
              {form.id && form.paciente_id && (
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    abrirNova({
                      paciente_id: form.paciente_id,
                      especialista_id: form.especialista_id,
                      sala_id: form.sala_id,
                      especialidade_id: form.especialidade_id,
                    })
                  }
                >
                  Nova visita para este cliente
                </button>
              )}
              <button type="button" className="btn btn-fantasma" onClick={() => setForm(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primario" data-tour="salvar-visita" disabled={salvando}>
                {salvando ? "Salvando…" : "Salvar visita"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

type FormCliente = {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  data_nascimento: string;
  observacoes: string;
  plano_pagamento: string;
  sessoes_contratadas: string;
  valor_plano: string;
};

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function idadeAnos(nascimento?: string | null): number | null {
  if (!nascimento) return null;
  const d = new Date(`${nascimento}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const hoje = new Date();
  let anos = hoje.getFullYear() - d.getFullYear();
  const m = hoje.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < d.getDate())) anos--;
  return anos >= 0 && anos < 130 ? anos : null;
}

function dataBr(valor?: string | null) {
  if (!valor) return "";
  const [a, m, d] = valor.split("-");
  return d ? `${d}/${m}/${a}` : valor;
}

function resumoIdade(p: { data_nascimento?: string | null; idade?: string | null }) {
  const anos = idadeAnos(p.data_nascimento);
  if (anos != null) return `${dataBr(p.data_nascimento)} (${anos} anos)`;
  return p.idade ? `${p.idade} anos` : "";
}

function HistoricoCliente({
  dados,
  pacienteId,
  visitaAtualId,
  onEditar,
}: {
  dados: AgendaDados;
  pacienteId: string;
  visitaAtualId?: string;
  onEditar?: (v: Visita) => void;
}) {
  const cliente = dados.pacientes.find((p) => p.id === pacienteId);
  const historico = useMemo(
    () =>
      dados.visitas
        .filter((v) => v.paciente_id === pacienteId)
        .sort((a, b) => `${b.data || ""}${b.hora_inicio || ""}`.localeCompare(`${a.data || ""}${a.hora_inicio || ""}`)),
    [dados.visitas, pacienteId],
  );
  if (!cliente) return null;

  const total = historico.reduce((s, v) => s + (v.valor || 0), 0);
  const pago = historico.filter((v) => v.pagamento === "pago").reduce((s, v) => s + (v.valor || 0), 0);
  const pendente = historico
    .filter((v) => v.pagamento !== "pago" && v.pagamento !== "isento")
    .reduce((s, v) => s + (v.valor || 0), 0);
  const realizadas = historico.filter((v) => v.etapa === "compareceu" || v.etapa === "fechado").length;
  const futuras = historico.filter((v) => v.data && v.data >= hojeIso()).length;
  const ultima = historico.find((v) => v.data && v.data < hojeIso());

  return (
    <details style={{ marginTop: 14, borderTop: "1px solid var(--borda)", paddingTop: 12 }}>
      <summary style={{ cursor: "pointer", fontWeight: 600 }}>
        Histórico de {cliente.nome} · {historico.length} visita{historico.length === 1 ? "" : "s"} · em aberto {moeda(pendente)}
      </summary>
      <div className="cartoes" style={{ marginTop: 10 }}>
        <div className="cartao"><span>Visitas</span><strong>{historico.length}</strong></div>
        <div className="cartao"><span>Realizadas</span><strong>{realizadas}{cliente.sessoes_contratadas ? ` / ${cliente.sessoes_contratadas}` : ""}</strong></div>
        <div className="cartao"><span>Próximas</span><strong>{futuras}</strong></div>
        <div className="cartao"><span>Pago</span><strong>{moeda(pago)}</strong></div>
        <div className="cartao"><span>Em aberto</span><strong>{moeda(pendente)}</strong></div>
        <div className="cartao"><span>Total</span><strong>{moeda(total)}</strong></div>
      </div>
      <div className="subtitulo" style={{ marginTop: 8 }}>
        Plano: {cliente.plano_pagamento || "não informado"}
        {cliente.valor_plano != null ? ` · ${moeda(cliente.valor_plano)}` : ""}
        {ultima?.data ? ` · última visita em ${ultima.data.split("-").reverse().join("/")}` : ""}
      </div>
      <div className="subtitulo" style={{ marginTop: 6, fontSize: 12 }}>
        Clique em "Editar" em qualquer sessão para corrigir valor, pagamento ou etapa.
      </div>
      <div className="lista" style={{ marginTop: 8, maxHeight: 200, overflowY: "auto" }}>
        {historico.map((v) => (
          <div key={v.id} className={`fonte-item${v.id === visitaAtualId ? " ativo" : ""}`}>
            <div className="info">
              <div className="nome">
                {v.data ? v.data.split("-").reverse().join("/") : "sem data"}
                {v.hora_inicio ? ` · ${v.hora_inicio}` : ""} · {ETAPA_ROTULO[v.etapa]}
                {v.id === visitaAtualId ? " · esta visita" : ""}
              </div>
              <div className="url">
                {dados.especialistas.find((e) => e.id === v.especialista_id)?.nome || "sem especialista"}
                {" · "}
                {v.valor != null ? moeda(v.valor) : "sem valor"}
                {" · "}
                {PAGAMENTO_ROTULO[v.pagamento || "pendente"]}
                {v.forma_pagamento ? ` (${v.forma_pagamento})` : ""}
                {v.pago_em ? ` · pago em ${new Date(v.pago_em).toLocaleDateString("pt-BR")}` : ""}
              </div>
            </div>
            {onEditar && v.id !== visitaAtualId && (
              <button type="button" className="btn btn-fantasma" onClick={() => onEditar(v)}>
                Editar
              </button>
            )}
          </div>
        ))}
        {historico.length === 0 && <div className="aviso vazio">Nenhuma visita registrada para este cliente.</div>}
      </div>
    </details>
  );
}

function deCliente(p: Paciente): FormCliente {
  return {
    id: p.id,
    nome: p.nome,
    telefone: p.telefone || "",
    email: p.email || "",
    data_nascimento: p.data_nascimento || "",
    observacoes: p.observacoes || "",
    plano_pagamento: p.plano_pagamento || "",
    sessoes_contratadas: String(p.sessoes_contratadas ?? 0),
    valor_plano: p.valor_plano != null ? String(p.valor_plano) : "",
  };
}

function Clientes({
  dados,
  pacienteFoco,
  onSalvarCliente,
  onPagamento,
  onAgendar,
  onAbrirVisita,
  onAnamnese,
  onRelatorio,
  onVincularModelos,
  onArquivoEnviado,
  onAbrirArquivo,
  onRemoverArquivo,
  onExcluir,
}: {
  dados: AgendaDados;
  pacienteFoco?: string | null;
  onSalvarCliente: (v: {
    id?: string;
    nome: string;
    telefone?: string;
    email?: string;
    data_nascimento?: string | null;
    observacoes?: string;
    plano_pagamento?: string | null;
    sessoes_contratadas?: number | null;
    valor_plano?: number | null;
  }) => Promise<void>;
  onPagamento: (v: { id: string; pagamento: PagamentoStatus; forma_pagamento?: string | null }) => Promise<void>;
  onAgendar: (pacienteId: string) => void;
  onAbrirVisita: (v: Visita) => void;
  onAnamnese: (v: { paciente_id: string; respostas: { pergunta_id: string; resposta: string }[] }) => Promise<void>;
  onRelatorio: (v: {
    id?: string;
    paciente_id: string;
    visita_id?: string | null;
    especialista_id?: string | null;
    data: string;
    texto: string;
  }) => Promise<void>;
  onVincularModelos: (v: { paciente_id: string; modelo_ids: string[] }) => Promise<void>;
  onArquivoEnviado: (v: {
    paciente_id: string;
    nome: string;
    caminho: string;
    tipo?: string | null;
    tamanho?: number | null;
  }) => Promise<void>;
  onAbrirArquivo: (caminho: string) => Promise<string>;
  onRemoverArquivo: (v: { id: string; caminho: string }) => Promise<void>;
  onExcluir: (t: "anamnese_perguntas" | "anamnese_modelos" | "relatorios_sessao", id: string) => void;
}) {
  const [busca, setBusca] = useState("");
  const [selId, setSelId] = useState<string | null>(dados.pacientes[0]?.id ?? null);

  useEffect(() => {
    if (pacienteFoco) setSelId(pacienteFoco);
  }, [pacienteFoco]);
  const [form, setForm] = useState<FormCliente | null>(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const lista = useMemo(() => {
    const t = busca.trim().toLowerCase();
    if (!t) return dados.pacientes;
    return dados.pacientes.filter(
      (p) => p.nome.toLowerCase().includes(t) || (p.telefone || "").includes(t),
    );
  }, [dados.pacientes, busca]);

  const cliente = dados.pacientes.find((p) => p.id === selId) || null;
  const historico = useMemo(
    () =>
      dados.visitas
        .filter((v) => v.paciente_id === selId)
        .sort((a, b) => (b.data || "").localeCompare(a.data || "")),
    [dados.visitas, selId],
  );

  const total = historico.reduce((s, v) => s + (v.valor || 0), 0);
  const pago = historico.filter((v) => v.pagamento === "pago").reduce((s, v) => s + (v.valor || 0), 0);
  const pendente = historico
    .filter((v) => v.pagamento === "pendente")
    .reduce((s, v) => s + (v.valor || 0), 0);
  const realizadas = historico.filter((v) => v.etapa === "compareceu" || v.etapa === "fechado").length;

  async function salvar() {
    if (!form) return;
    const nome = form.nome.trim();
    if (nome.length < 2) return setErro("Informe o nome do cliente.");
    setErro("");
    setSalvando(true);
    try {
      await onSalvarCliente({
        id: form.id,
        nome,
        telefone: form.telefone.trim(),
        email: form.email.trim(),
        data_nascimento: form.data_nascimento || null,
        observacoes: form.observacoes.trim(),
        plano_pagamento: form.plano_pagamento.trim() || null,
        sessoes_contratadas: Number(form.sessoes_contratadas) || 0,
        valor_plano: form.valor_plano.trim() ? Number(form.valor_plano) : null,
      });
      setForm(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o cliente.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="grid-2" style={{ gridTemplateColumns: "minmax(220px, 300px) 1fr", alignItems: "start" }}>
      <div className="painel">
        <h3>Clientes</h3>
        <input
          data-tour="clientes-busca"
          className="entrada"
          placeholder="Buscar por nome ou telefone"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <div style={{ marginTop: 10 }}>
          <NovoCliente
            pacientes={dados.pacientes}
            onSalvar={onSalvarCliente}
            onAbrirExistente={(id) => { setSelId(id); setForm(null); }}
          />
        </div>
        <div className="lista" style={{ marginTop: 10 }} data-tour="clientes-lista">
          {lista.map((p, i) => (
            <button
              key={p.id}
              data-tour={i === 0 ? "cliente-primeiro" : undefined}
              className={`fonte-item ${p.id === selId ? "ativo" : ""}`}
              style={{ width: "100%", textAlign: "left", cursor: "pointer" }}
              onClick={() => { setSelId(p.id); setForm(null); }}
            >
              <div className="info">
                <div className="nome">{p.nome}</div>
                <div className="url">{p.telefone || "sem telefone"}</div>
              </div>
            </button>
          ))}
          {lista.length === 0 && <div className="aviso vazio">Nenhum cliente encontrado.</div>}
        </div>
      </div>

      {!cliente && <div className="painel"><div className="aviso vazio">Escolha um cliente para ver o portfólio.</div></div>}

      {cliente && (
        <div style={{ display: "grid", gap: 14 }}>
          <div className="painel" data-tour="cliente-ficha">
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <div>
                <h3 style={{ margin: 0 }}>{cliente.nome}</h3>
                <div className="subtitulo">
                  {cliente.telefone || "sem telefone"}
                  {resumoIdade(cliente) ? ` · ${resumoIdade(cliente)}` : ""}
                  {cliente.email ? ` · ${cliente.email}` : ""}
                </div>
              </div>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                <button className="btn" onClick={() => { setErro(""); setForm(deCliente(cliente)); }}>
                  Editar cadastro
                </button>
                <button className="btn" onClick={() => exportarProntuarioPdf(dados, cliente.id)}>
                  Exportar PDF
                </button>
                <button className="btn btn-primario" onClick={() => onAgendar(cliente.id)}>Agendar visita</button>
              </div>
            </div>

            <div className="cartoes" style={{ marginTop: 12 }}>
              <div className="cartao"><span>Visitas</span><strong>{historico.length}</strong></div>
              <div className="cartao"><span>Sessões realizadas</span><strong>{realizadas}{cliente.sessoes_contratadas ? ` / ${cliente.sessoes_contratadas}` : ""}</strong></div>
              <div className="cartao"><span>Total</span><strong>{moeda(total)}</strong></div>
              <div className="cartao"><span>Pago</span><strong>{moeda(pago)}</strong></div>
              <div className="cartao"><span>Em aberto</span><strong>{moeda(pendente)}</strong></div>
            </div>

            <div style={{ marginTop: 12, display: "grid", gap: 4 }}>
              <div><strong>Plano de pagamento:</strong> {cliente.plano_pagamento || "não informado"}
                {cliente.valor_plano != null ? ` · ${moeda(cliente.valor_plano)}` : ""}</div>
              <div><strong>Observações:</strong> {cliente.observacoes || "—"}</div>
            </div>
          </div>

          {form && (
            <div className="painel">
              <h3>Editar cliente</h3>
              <div className="form-linha">
                <div className="campo"><label>Nome</label><input className="entrada" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
                <div className="campo"><label>Telefone WhatsApp</label><input className="entrada" inputMode="numeric" maxLength={16} value={form.telefone} onChange={(e) => setForm({ ...form, telefone: mascaraWhatsapp(e.target.value) })} /></div>
                <div className="campo"><label>Data de nascimento</label><input className="entrada" type="date" value={form.data_nascimento} onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })} /></div>
              </div>
              <div className="form-linha">
                <div className="campo"><label>E-mail</label><input className="entrada" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="campo"><label>Plano de pagamento</label><input className="entrada" placeholder="Pacote mensal, avulso, convênio…" value={form.plano_pagamento} onChange={(e) => setForm({ ...form, plano_pagamento: e.target.value })} /></div>
                <div className="campo"><label>Sessões contratadas</label><input className="entrada" inputMode="numeric" value={form.sessoes_contratadas} onChange={(e) => setForm({ ...form, sessoes_contratadas: e.target.value.replace(/\D/g, "") })} /></div>
              </div>
              <div className="form-linha">
                <div className="campo"><label>Valor do plano (R$)</label><input className="entrada" inputMode="decimal" value={form.valor_plano} onChange={(e) => setForm({ ...form, valor_plano: e.target.value })} /></div>
              </div>
              <div className="campo">
                <label>Observações</label>
                <textarea className="entrada" rows={3} value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
              </div>
              {erro && <div className="aviso erro">{erro}</div>}
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 10 }}>
                <button className="btn btn-fantasma" onClick={() => setForm(null)}>Cancelar</button>
                <button className="btn btn-primario" disabled={salvando} onClick={() => void salvar()}>
                  {salvando ? "Salvando…" : "Salvar cliente"}
                </button>
              </div>
            </div>
          )}

          <PainelAnamnese
            dados={dados}
            pacienteId={cliente.id}
            onAnamnese={onAnamnese}
            onVincularModelos={onVincularModelos}
          />

          <PainelArquivos
            dados={dados}
            pacienteId={cliente.id}
            onArquivoEnviado={onArquivoEnviado}
            onAbrirArquivo={onAbrirArquivo}
            onRemoverArquivo={onRemoverArquivo}
          />

          <PainelRelatorios
            dados={dados}
            pacienteId={cliente.id}
            onRelatorio={onRelatorio}
            onExcluir={onExcluir}
          />

          <div className="painel" data-tour="cliente-historico">
            <h3>Histórico de visitas</h3>
            <div className="lista">
              {historico.map((v) => (
                <div key={v.id} className="fonte-item">
                  <div className="info">
                    <div className="nome">
                      {v.data ? v.data.split("-").reverse().join("/") : "sem data"}
                      {v.hora_inicio ? ` · ${v.hora_inicio}` : ""} · {ETAPA_ROTULO[v.etapa]}
                    </div>
                    <div className="url">
                      {dados.especialistas.find((e) => e.id === v.especialista_id)?.nome || "sem especialista"}
                      {" · "}
                      {dados.especialidades.find((e) => e.id === v.especialidade_id)?.nome || "sem especialidade"}
                      {" · "}
                      {v.valor != null ? moeda(v.valor) : "sem valor"}
                      {" · "}
                      {PAGAMENTO_ROTULO[v.pagamento || "pendente"]}
                      {v.forma_pagamento ? ` (${v.forma_pagamento})` : ""}
                      {v.observacoes ? ` · ${v.observacoes}` : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {v.pagamento !== "pago" ? (
                      <button className="btn btn-primario" onClick={() => void onPagamento({ id: v.id, pagamento: "pago", forma_pagamento: v.forma_pagamento })}>
                        Confirmar pagamento
                      </button>
                    ) : (
                      <button className="btn" onClick={() => void onPagamento({ id: v.id, pagamento: "pendente", forma_pagamento: v.forma_pagamento })}>
                        Reabrir
                      </button>
                    )}
                    <button className="btn" onClick={() => onAbrirVisita(v)}>Abrir</button>
                  </div>
                </div>
              ))}
              {historico.length === 0 && <div className="aviso vazio">Nenhuma visita registrada para este cliente.</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Cadastros({
  dados,
  onEspecialidade,
  onSala,
  onSalvarCliente,
  onServico,
  onProduto,
  onEspecialista,
  onModelo,
  onPergunta,
  onExcluir,
}: {
  dados: AgendaDados;
  onEspecialidade: (v: { id?: string; nome: string; cor: string }) => Promise<void>;
  onSala: (v: { nome: string; observacao?: string }) => Promise<void>;
  onSalvarCliente: (v: {
    nome: string;
    telefone?: string;
    email?: string;
    data_nascimento?: string | null;
    observacoes?: string;
  }) => Promise<void>;
  onServico: (v: { id?: string; nome: string; especialidade_id?: string | null; duracao_min?: number; valor?: number }) => Promise<void>;
  onProduto: (v: { id?: string; nome: string; valor?: number; comissao_pct?: number }) => Promise<void>;
  onEspecialista: (v: {
    id?: string;
    nome: string;
    contato?: string;
    especialidade_id?: string | null;
    especialidade_ids?: string[];
    sala_id?: string | null;
    dias_semana: number[];
    hora_inicio: string;
    hora_fim: string;
    duracao_min: number;
  }) => Promise<void>;
  onModelo: (v: { id?: string; nome: string; descricao?: string | null }) => Promise<{ id: string }>;
  onPergunta: (v: { id?: string; texto: string; ordem?: number; modelo_id?: string | null }) => Promise<void>;
  onExcluir: (
    t:
      | "visitas"
      | "pacientes"
      | "salas"
      | "especialistas"
      | "especialidades"
      | "servicos"
      | "produtos"
      | "anamnese_modelos"
      | "anamnese_perguntas",
    id: string,
  ) => void;
}) {
  const [espId, setEspId] = useState<string | null>(null);
  const [espNome, setEspNome] = useState("");
  const [espCor, setEspCor] = useState("#0f8a86");
  const [salaNome, setSalaNome] = useState("");
  const [salaObs, setSalaObs] = useState("");
  const [serv, setServ] = useState({ id: "", nome: "", especialidade_id: "", duracao_min: "60", valor: "" });
  const [prod, setProd] = useState({ id: "", nome: "", valor: "", comissao_pct: "10" });
  const [proId, setProId] = useState<string | null>(null);
  const [pro, setPro] = useState({
    nome: "",
    contato: "",
    especialidades: [] as string[],
    sala_id: "",
    dias: [1, 2, 3, 4, 5],
    hora_inicio: "08:00",
    hora_fim: "18:00",
    duracao_min: 30,
  });
  const [erro, setErro] = useState("");

  async function tentar(fn: () => Promise<void>) {
    setErro("");
    try { await fn(); } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao salvar."); }
  }

  return (
    <>
      {erro && <div className="aviso erro">{erro}</div>}
      <div className="painel" style={{ marginBottom: 14 }}>
        <h3>Clientes</h3>
        <div className="subtitulo">
          Antes de cadastrar, o sistema confere nome (mesmo com grafias diferentes), telefone, data de
          nascimento e e-mail para evitar clientes repetidos.
        </div>
        <NovoCliente pacientes={dados.pacientes} onSalvar={onSalvarCliente} />
      </div>
      <div className="grid-2">
        <div className="painel">
          <h3>Especialidades</h3>
          <div className="form-linha" style={{ gridTemplateColumns: "1fr 90px auto" }}>
            <div className="campo"><label>Nome</label><input className="entrada" value={espNome} onChange={(e) => setEspNome(e.target.value)} /></div>
            <div className="campo"><label>Cor</label><input className="entrada" type="color" value={espCor} onChange={(e) => setEspCor(e.target.value)} /></div>
            <div className="campo"><label>&nbsp;</label>
              <button className="btn btn-primario" onClick={() => tentar(async () => { await onEspecialidade({ id: espId || undefined, nome: espNome, cor: espCor }); setEspId(null); setEspNome(""); setEspCor("#0f8a86"); })}>{espId ? "Salvar" : "Adicionar"}</button>
            </div>
            {espId && (
              <div className="campo"><label>&nbsp;</label>
                <button className="btn" onClick={() => { setEspId(null); setEspNome(""); setEspCor("#0f8a86"); }}>Cancelar</button>
              </div>
            )}
          </div>
          <div className="lista">
            {dados.especialidades.map((e) => (
              <div key={e.id} className="fonte-item">
                <div className="info" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="ponto-cor" style={{ background: e.cor }} />
                  <span className="nome">{e.nome}</span>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn" onClick={() => { setEspId(e.id); setEspNome(e.nome); setEspCor(e.cor); }}>Editar</button>
                  <button className="btn btn-perigo" onClick={() => onExcluir("especialidades", e.id)}>Remover</button>
                </div>
              </div>
            ))}
            {dados.especialidades.length === 0 && <div className="aviso vazio">Nenhuma especialidade.</div>}
          </div>
        </div>

        <div className="painel">
          <h3>Salas</h3>
          <div className="form-linha" style={{ gridTemplateColumns: "1fr 1fr auto" }}>
            <div className="campo"><label>Nome</label><input className="entrada" value={salaNome} onChange={(e) => setSalaNome(e.target.value)} /></div>
            <div className="campo"><label>Observação</label><input className="entrada" value={salaObs} onChange={(e) => setSalaObs(e.target.value)} /></div>
            <div className="campo"><label>&nbsp;</label>
              <button className="btn btn-primario" onClick={() => tentar(async () => { await onSala({ nome: salaNome, observacao: salaObs }); setSalaNome(""); setSalaObs(""); })}>Adicionar</button>
            </div>
          </div>
          <div className="lista">
            {dados.salas.map((s) => (
              <div key={s.id} className="fonte-item">
                <div className="info"><div className="nome">{s.nome}</div><div className="url">{s.observacao || ""}</div></div>
                <button className="btn btn-perigo" onClick={() => onExcluir("salas", s.id)}>Remover</button>
              </div>
            ))}
            {dados.salas.length === 0 && <div className="aviso vazio">Nenhuma sala.</div>}
          </div>
        </div>
      </div>

      <div className="painel">
        <h3>Especialistas e agendas</h3>
        <div className="form-linha">
          <div className="campo"><label>Nome</label><input className="entrada" value={pro.nome} onChange={(e) => setPro({ ...pro, nome: e.target.value })} /></div>
          <div className="campo"><label>Contato</label><input className="entrada" value={pro.contato} onChange={(e) => setPro({ ...pro, contato: e.target.value })} /></div>
          <div className="campo">
            <label>Especialidades</label>
            <details className="menu-multi">
              <summary className="entrada">
                {pro.especialidades.length === 0
                  ? "Selecionar especialidades"
                  : dados.especialidades
                      .filter((x) => pro.especialidades.includes(x.id))
                      .map((x) => x.nome)
                      .join(", ")}
              </summary>
              <div className="menu-multi-lista">
                {dados.especialidades.map((x) => (
                  <label key={x.id} className="menu-multi-item">
                    <input
                      type="checkbox"
                      checked={pro.especialidades.includes(x.id)}
                      onChange={() =>
                        setPro({
                          ...pro,
                          especialidades: pro.especialidades.includes(x.id)
                            ? pro.especialidades.filter((y) => y !== x.id)
                            : [...pro.especialidades, x.id],
                        })
                      }
                    />
                    <span>{x.nome}</span>
                  </label>
                ))}
                {dados.especialidades.length === 0 && <span className="url">Cadastre uma especialidade primeiro.</span>}
              </div>
            </details>
          </div>
          <div className="campo">
            <label>Sala padrão</label>
            <select className="entrada" value={pro.sala_id} onChange={(e) => setPro({ ...pro, sala_id: e.target.value })}>
              <option value="">—</option>
              {dados.salas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
          </div>
        </div>
        <div className="form-linha" style={{ gridTemplateColumns: "1fr 120px 120px 120px auto" }}>
          <div className="campo">
            <label>Dias de atendimento</label>
            <div className="dias">
              {DIAS.map((d, i) => (
                <button
                  key={d}
                  type="button"
                  className={`chip ${pro.dias.includes(i) ? "ativo" : ""}`}
                  onClick={() => setPro({ ...pro, dias: pro.dias.includes(i) ? pro.dias.filter((x) => x !== i) : [...pro.dias, i].sort() })}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="campo"><label>Início</label><input className="entrada" type="time" value={pro.hora_inicio} onChange={(e) => setPro({ ...pro, hora_inicio: e.target.value })} /></div>
          <div className="campo"><label>Fim</label><input className="entrada" type="time" value={pro.hora_fim} onChange={(e) => setPro({ ...pro, hora_fim: e.target.value })} /></div>
          <div className="campo"><label>Consulta (min)</label><input className="entrada" type="number" min={10} step={5} value={pro.duracao_min} onChange={(e) => setPro({ ...pro, duracao_min: Number(e.target.value) })} /></div>
          <div className="campo"><label>&nbsp;</label>
            <button className="btn btn-primario" onClick={() => tentar(async () => {
              await onEspecialista({
                id: proId || undefined,
                nome: pro.nome,
                contato: pro.contato,
                especialidade_id: pro.especialidades[0] || null,
                especialidade_ids: pro.especialidades,
                sala_id: pro.sala_id || null,
                dias_semana: pro.dias,
                hora_inicio: pro.hora_inicio,
                hora_fim: pro.hora_fim,
                duracao_min: pro.duracao_min,
              });
              setProId(null);
              setPro({ ...pro, nome: "", contato: "" });
            })}>{proId ? "Salvar" : "Adicionar"}</button>
          </div>
          {proId && (
            <div className="campo"><label>&nbsp;</label>
              <button className="btn" onClick={() => { setProId(null); setPro({ ...pro, nome: "", contato: "" }); }}>Cancelar</button>
            </div>
          )}
        </div>
        <div className="lista">
          {dados.especialistas.map((p) => (
            <div key={p.id} className="fonte-item">
              <div className="info">
                <div className="nome">{p.nome}</div>
                <div className="url">
                  {(p.especialidade_ids?.length ? p.especialidade_ids : [p.especialidade_id])
                    .map((id) => dados.especialidades.find((x) => x.id === id)?.nome)
                    .filter(Boolean)
                    .join(", ") || "sem especialidade"} ·{" "}
                  {dados.salas.find((x) => x.id === p.sala_id)?.nome || "sem sala"} ·{" "}
                  {p.dias_semana.map((d) => DIAS[d]).join(", ")} · {p.hora_inicio}–{p.hora_fim} · {p.duracao_min}min
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn" onClick={() => {
                  setProId(p.id);
                  setPro({
                    nome: p.nome,
                    contato: p.contato || "",
                    especialidades: (p.especialidade_ids?.length
                      ? p.especialidade_ids
                      : p.especialidade_id
                        ? [p.especialidade_id]
                        : []),
                    sala_id: p.sala_id || "",
                    dias: p.dias_semana,
                    hora_inicio: p.hora_inicio,
                    hora_fim: p.hora_fim,
                    duracao_min: p.duracao_min,
                  });
                }}>Editar</button>
                <button className="btn btn-perigo" onClick={() => onExcluir("especialistas", p.id)}>Remover</button>
              </div>
            </div>
          ))}
          {dados.especialistas.length === 0 && <div className="aviso vazio">Nenhum especialista cadastrado.</div>}
        </div>
      </div>

      <CadastroAnamneses dados={dados} onModelo={onModelo} onPergunta={onPergunta} onExcluir={onExcluir} />

      <div style={{ display: "flex", flexDirection: "column", gap: 14, margin: "14px 0" }}>
        <div className="painel">
          <h3>Serviços</h3>
          <div className="form-linha" style={{ gridTemplateColumns: "1fr 1fr 110px 140px auto" }}>
            <div className="campo"><label>Nome</label><input className="entrada" value={serv.nome} onChange={(e) => setServ({ ...serv, nome: e.target.value })} /></div>
            <div className="campo">
              <label>Especialidade</label>
              <select className="entrada" value={serv.especialidade_id} onChange={(e) => setServ({ ...serv, especialidade_id: e.target.value })}>
                <option value="">—</option>
                {dados.especialidades.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
              </select>
            </div>
            <div className="campo"><label>Min</label><input className="entrada" inputMode="numeric" value={serv.duracao_min} onChange={(e) => setServ({ ...serv, duracao_min: e.target.value.replace(/\D/g, "") })} /></div>
            <div className="campo"><label>Valor (R$)</label><input className="entrada" inputMode="decimal" value={serv.valor} onChange={(e) => setServ({ ...serv, valor: e.target.value })} /></div>
            <div className="campo"><label>&nbsp;</label>
              <button className="btn btn-primario" onClick={() => tentar(async () => {
                await onServico({
                  id: serv.id || undefined,
                  nome: serv.nome,
                  especialidade_id: serv.especialidade_id || null,
                  duracao_min: Number(serv.duracao_min) || 60,
                  valor: Number(serv.valor.replace(",", ".")) || 0,
                });
                setServ({ id: "", nome: "", especialidade_id: "", duracao_min: "60", valor: "" });
              })}>{serv.id ? "Salvar" : "Adicionar"}</button>
            </div>
          </div>
          <div className="lista">
            {dados.servicos.map((s) => (
              <div key={s.id} className="fonte-item">
                <div className="info">
                  <div className="nome">{s.nome}</div>
                  <div className="url">
                    {dados.especialidades.find((x) => x.id === s.especialidade_id)?.nome || "sem especialidade"} · {s.duracao_min}min · {moeda(Number(s.valor) || 0)}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn" onClick={() => setServ({ id: s.id, nome: s.nome, especialidade_id: s.especialidade_id || "", duracao_min: String(s.duracao_min), valor: String(s.valor) })}>Editar</button>
                  <button className="btn btn-perigo" onClick={() => onExcluir("servicos", s.id)}>Remover</button>
                </div>
              </div>
            ))}
            {dados.servicos.length === 0 && <div className="aviso vazio">Nenhum serviço cadastrado.</div>}
          </div>
        </div>

        <div className="painel">
          <h3>Produtos</h3>
          <div className="form-linha" style={{ gridTemplateColumns: "1fr 160px 140px auto" }}>
            <div className="campo"><label>Nome</label><input className="entrada" value={prod.nome} onChange={(e) => setProd({ ...prod, nome: e.target.value })} /></div>
            <div className="campo"><label>Valor (R$)</label><input className="entrada" inputMode="decimal" value={prod.valor} onChange={(e) => setProd({ ...prod, valor: e.target.value })} /></div>
            <div className="campo"><label>Comissão %</label><input className="entrada" inputMode="decimal" value={prod.comissao_pct} onChange={(e) => setProd({ ...prod, comissao_pct: e.target.value })} /></div>
            <div className="campo"><label>&nbsp;</label>
              <button className="btn btn-primario" onClick={() => tentar(async () => {
                await onProduto({
                  id: prod.id || undefined,
                  nome: prod.nome,
                  valor: Number(prod.valor.replace(",", ".")) || 0,
                  comissao_pct: Number(prod.comissao_pct.replace(",", ".")) || 10,
                });
                setProd({ id: "", nome: "", valor: "", comissao_pct: "10" });
              })}>{prod.id ? "Salvar" : "Adicionar"}</button>
            </div>
          </div>
          <div className="lista">
            {dados.produtos.map((p) => (
              <div key={p.id} className="fonte-item">
                <div className="info">
                  <div className="nome">{p.nome}</div>
                  <div className="url">{moeda(Number(p.valor) || 0)} · comissão {Number(p.comissao_pct)}%</div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn" onClick={() => setProd({ id: p.id, nome: p.nome, valor: String(p.valor), comissao_pct: String(p.comissao_pct) })}>Editar</button>
                  <button className="btn btn-perigo" onClick={() => onExcluir("produtos", p.id)}>Remover</button>
                </div>
              </div>
            ))}
            {dados.produtos.length === 0 && <div className="aviso vazio">Nenhum produto cadastrado.</div>}
          </div>
        </div>
      </div>

      <div className="painel">
        <h3>Clientes</h3>
        <div className="lista">
          {dados.pacientes.map((p) => (
            <div key={p.id} className="fonte-item">
              <div className="info">
                <div className="nome">{p.nome}</div>
                <div className="url">{[p.telefone, resumoIdade(p), p.email].filter(Boolean).join(" · ")}</div>
              </div>
              <button className="btn btn-perigo" onClick={() => onExcluir("pacientes", p.id)}>Remover</button>
            </div>
          ))}
          {dados.pacientes.length === 0 && <div className="aviso vazio">Nenhum cliente cadastrado ainda.</div>}
        </div>
      </div>
    </>
  );
}

function CadastroAnamneses({
  dados,
  onModelo,
  onPergunta,
  onExcluir,
}: {
  dados: AgendaDados;
  onModelo: (v: { id?: string; nome: string; descricao?: string | null }) => Promise<{ id: string }>;
  onPergunta: (v: { id?: string; texto: string; ordem?: number; modelo_id?: string | null }) => Promise<void>;
  onExcluir: (t: "anamnese_modelos" | "anamnese_perguntas", id: string) => void;
}) {
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [nova, setNova] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");

  async function tentar(fn: () => Promise<void>) {
    setErro("");
    try { await fn(); } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao salvar."); }
  }

  const perguntasDe = (modeloId: string) =>
    dados.perguntas.filter((p) => p.modelo_id === modeloId).sort((a, b) => a.ordem - b.ordem);
  const semModelo = dados.perguntas.filter((p) => !p.modelo_id);

  return (
    <div className="painel">
      <h3>Anamneses da clínica</h3>
      <div className="subtitulo" style={{ marginBottom: 10 }}>
        Crie modelos de anamnese (ex.: fisioterapia, acupuntura) com suas perguntas. No portfólio você escolhe
        qual ou quais aplicar a cada cliente.
      </div>
      {erro && <div className="aviso erro">{erro}</div>}
      <div className="form-linha" style={{ gridTemplateColumns: "1fr 1fr auto auto" }}>
        <div className="campo"><label>Nome da anamnese</label>
          <input className="entrada" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Anamnese de fisioterapia" />
        </div>
        <div className="campo"><label>Descrição</label>
          <input className="entrada" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </div>
        <div className="campo"><label>&nbsp;</label>
          <button className="btn btn-primario" onClick={() => tentar(async () => {
            await onModelo({ id: editId || undefined, nome, descricao });
            setEditId(null); setNome(""); setDescricao("");
          })}>{editId ? "Salvar" : "Adicionar"}</button>
        </div>
        {editId && (
          <div className="campo"><label>&nbsp;</label>
            <button className="btn" onClick={() => { setEditId(null); setNome(""); setDescricao(""); }}>Cancelar</button>
          </div>
        )}
      </div>

      <div className="lista" style={{ marginTop: 10 }}>
        {dados.modelos.map((m) => {
          const perguntas = perguntasDe(m.id);
          return (
            <div key={m.id} style={{ border: "1px solid var(--borda)", borderRadius: 10, padding: 10 }}>
              <div className="fonte-item" style={{ border: 0, padding: 0 }}>
                <div className="info">
                  <div className="nome">{m.nome}</div>
                  <div className="url">{m.descricao || "sem descrição"} · {perguntas.length} pergunta(s)</div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn" onClick={() => setAberto(aberto === m.id ? null : m.id)}>
                    {aberto === m.id ? "Fechar perguntas" : "Perguntas"}
                  </button>
                  <button className="btn" onClick={() => { setEditId(m.id); setNome(m.nome); setDescricao(m.descricao || ""); }}>Editar</button>
                  <button className="btn btn-perigo" onClick={() => onExcluir("anamnese_modelos", m.id)}>Remover</button>
                </div>
              </div>

              {aberto === m.id && (
                <div style={{ marginTop: 10, borderTop: "1px solid var(--borda)", paddingTop: 10 }}>
                  <div className="lista">
                    {perguntas.map((p) => (
                      <div key={p.id} className="fonte-item">
                        <div className="info">
                          <input
                            className="entrada"
                            defaultValue={p.texto}
                            onBlur={(e) => {
                              const texto = e.target.value.trim();
                              if (texto && texto !== p.texto)
                                void onPergunta({ id: p.id, texto, ordem: p.ordem, modelo_id: m.id });
                            }}
                          />
                        </div>
                        <button className="btn btn-perigo" onClick={() => onExcluir("anamnese_perguntas", p.id)}>Remover</button>
                      </div>
                    ))}
                    {perguntas.length === 0 && <div className="aviso vazio">Nenhuma pergunta neste modelo.</div>}
                  </div>
                  <div className="form-linha" style={{ gridTemplateColumns: "1fr auto", marginTop: 10 }}>
                    <div className="campo">
                      <label>Nova pergunta</label>
                      <input
                        className="entrada"
                        placeholder="Ex.: Queixa principal / histórico de dores"
                        value={nova[m.id] || ""}
                        onChange={(e) => setNova({ ...nova, [m.id]: e.target.value })}
                      />
                    </div>
                    <div className="campo"><label>&nbsp;</label>
                      <button className="btn btn-primario" onClick={() => tentar(async () => {
                        await onPergunta({ texto: nova[m.id] || "", ordem: perguntas.length, modelo_id: m.id });
                        setNova({ ...nova, [m.id]: "" });
                      })}>Adicionar</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {dados.modelos.length === 0 && <div className="aviso vazio">Crie a primeira anamnese da clínica.</div>}
      </div>

      {semModelo.length > 0 && (
        <div className="aviso" style={{ marginTop: 10 }}>
          {semModelo.length} pergunta(s) antigas não estão em nenhum modelo. Crie um modelo e recadastre-as, ou remova-as.
        </div>
      )}
    </div>
  );
}
function PainelAnamnese({
  dados,
  pacienteId,
  onAnamnese,
  onVincularModelos,
}: {
  dados: AgendaDados;
  pacienteId: string;
  onAnamnese: (v: { paciente_id: string; respostas: { pergunta_id: string; resposta: string }[] }) => Promise<void>;
  onVincularModelos: (v: { paciente_id: string; modelo_ids: string[] }) => Promise<void>;
}) {
  const vinculados = useMemo(
    () => dados.pacienteModelos.filter((m) => m.paciente_id === pacienteId).map((m) => m.modelo_id),
    [dados.pacienteModelos, pacienteId],
  );
  const modelosAtivos = dados.modelos.filter((m) => m.ativo);
  const perguntas = useMemo(
    () =>
      dados.perguntas
        .filter((p) => p.ativo && p.modelo_id && vinculados.includes(p.modelo_id))
        .sort((a, b) => a.ordem - b.ordem),
    [dados.perguntas, vinculados],
  );
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [editando, setEditando] = useState(false);
  const [sel, setSel] = useState<string[]>(vinculados);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => { setSel(vinculados); }, [vinculados]);

  useEffect(() => {
    const mapa: Record<string, string> = {};
    for (const p of perguntas) {
      mapa[p.id] =
        dados.respostas.find((r) => r.paciente_id === pacienteId && r.pergunta_id === p.id)?.resposta || "";
    }
    setRespostas(mapa);
  }, [dados.respostas, perguntas, pacienteId]);

  async function salvar() {
    setErro("");
    setSalvando(true);
    try {
      await onAnamnese({
        paciente_id: pacienteId,
        respostas: perguntas.map((p) => ({ pergunta_id: p.id, resposta: respostas[p.id] || "" })),
      });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar a anamnese.");
    } finally {
      setSalvando(false);
    }
  }

  async function aplicar() {
    setErro("");
    try {
      await onVincularModelos({ paciente_id: pacienteId, modelo_ids: sel });
      setEditando(false);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível vincular as anamneses.");
    }
  }

  const preenchidas = perguntas.filter((p) => (respostas[p.id] || "").trim()).length;
  const porModelo = modelosAtivos.filter((m) => vinculados.includes(m.id));

  return (
    <div className="painel" data-tour="painel-anamnese">
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <h3 style={{ margin: 0 }}>Anamnese</h3>
        <span className="subtitulo">
          {porModelo.length
            ? `${porModelo.map((m) => m.nome).join(", ")} · ${preenchidas} de ${perguntas.length} respondidas`
            : "nenhuma anamnese aplicada a este cliente"}
        </span>
        <button className="btn btn-fantasma" data-tour="escolher-anamneses" aria-expanded={editando} style={{ marginLeft: "auto" }} onClick={() => setEditando(!editando)}>
          {editando ? "Fechar" : "Escolher anamneses"}
        </button>
      </div>

      {editando && (
        <div style={{ marginTop: 10, borderTop: "1px solid var(--borda)", paddingTop: 10 }}>
          <div className="subtitulo" style={{ marginBottom: 8 }}>
            Selecione uma ou mais anamneses cadastradas em Cadastros → Anamneses da clínica.
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            {modelosAtivos.map((m) => (
              <label key={m.id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={sel.includes(m.id)}
                  onChange={(e) =>
                    setSel(e.target.checked ? [...sel, m.id] : sel.filter((x) => x !== m.id))
                  }
                />
                <span>{m.nome}</span>
                <span className="subtitulo">{m.descricao || ""}</span>
              </label>
            ))}
            {modelosAtivos.length === 0 && (
              <div className="aviso vazio">Nenhuma anamnese cadastrada. Crie em Cadastros.</div>
            )}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
            <button className="btn btn-primario" onClick={() => void aplicar()}>Aplicar anamneses</button>
          </div>
        </div>
      )}

      {perguntas.length > 0 && (
        <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
          {porModelo.map((m) => (
            <div key={m.id} style={{ display: "grid", gap: 10 }}>
              <strong>{m.nome}</strong>
              {perguntas
                .filter((p) => p.modelo_id === m.id)
                .map((p) => (
                  <div className="campo" key={p.id}>
                    <label>{p.texto}</label>
                    <textarea
                      className="entrada"
                      rows={2}
                      value={respostas[p.id] || ""}
                      onChange={(e) => setRespostas({ ...respostas, [p.id]: e.target.value })}
                    />
                  </div>
                ))}
            </div>
          ))}
          {erro && <div className="aviso erro">{erro}</div>}
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button className="btn btn-primario" disabled={salvando} onClick={() => void salvar()}>
              {salvando ? "Salvando…" : "Salvar anamnese"}
            </button>
          </div>
        </div>
      )}
      {erro && perguntas.length === 0 && <div className="aviso erro">{erro}</div>}
    </div>
  );
}

function PainelArquivos({
  dados,
  pacienteId,
  onArquivoEnviado,
  onAbrirArquivo,
  onRemoverArquivo,
}: {
  dados: AgendaDados;
  pacienteId: string;
  onArquivoEnviado: (v: {
    paciente_id: string;
    nome: string;
    caminho: string;
    tipo?: string | null;
    tamanho?: number | null;
  }) => Promise<void>;
  onAbrirArquivo: (caminho: string) => Promise<string>;
  onRemoverArquivo: (v: { id: string; caminho: string }) => Promise<void>;
}) {
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const arquivos = dados.arquivos.filter((a) => a.paciente_id === pacienteId);

  async function enviar(lista: FileList | null) {
    if (!lista || lista.length === 0) return;
    setErro("");
    setEnviando(true);
    try {
      for (const arquivo of Array.from(lista)) {
        const permitido = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];
        if (!permitido.includes(arquivo.type)) {
          setErro("Envie apenas arquivos JPG, PNG ou PDF.");
          continue;
        }
        if (arquivo.size > 15 * 1024 * 1024) {
          setErro("Cada arquivo deve ter no máximo 15 MB.");
          continue;
        }
        const ext = arquivo.name.split(".").pop() || "bin";
        const caminho = `${dados.unidadeId}/${pacienteId}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage
          .from("arquivos-clientes")
          .upload(caminho, arquivo, { contentType: arquivo.type });
        if (error) throw new Error(error.message);
        await onArquivoEnviado({
          paciente_id: pacienteId,
          nome: arquivo.name,
          caminho,
          tipo: arquivo.type,
          tamanho: arquivo.size,
        });
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar o arquivo.");
    } finally {
      setEnviando(false);
    }
  }

  async function abrir(caminho: string) {
    try {
      const url = await onAbrirArquivo(caminho);
      window.open(url, "_blank", "noopener");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível abrir o arquivo.");
    }
  }

  return (
    <div className="painel">
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <h3 style={{ margin: 0 }} data-tour="painel-arquivos">Arquivos e exames</h3>
        <span className="subtitulo">JPG, PNG ou PDF · até 15 MB por arquivo</span>
        <label className="btn btn-primario" style={{ marginLeft: "auto", cursor: "pointer" }}>
          {enviando ? "Enviando…" : "Enviar arquivo"}
          <input
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            multiple
            style={{ display: "none" }}
            disabled={enviando}
            onChange={(e) => { void enviar(e.target.files); e.target.value = ""; }}
          />
        </label>
      </div>
      {erro && <div className="aviso erro" style={{ marginTop: 8 }}>{erro}</div>}
      <div className="lista" style={{ marginTop: 10 }}>
        {arquivos.map((a) => (
          <div key={a.id} className="fonte-item">
            <div className="info">
              <div className="nome">{a.nome}</div>
              <div className="url">
                {(a.tipo || "arquivo")} · {Math.round((a.tamanho || 0) / 1024)} KB
                {a.created_at ? ` · ${new Date(a.created_at).toLocaleDateString("pt-BR")}` : ""}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" onClick={() => void abrir(a.caminho)}>Abrir</button>
              <button className="btn btn-perigo" onClick={() => void onRemoverArquivo({ id: a.id, caminho: a.caminho })}>
                Remover
              </button>
            </div>
          </div>
        ))}
        {arquivos.length === 0 && <div className="aviso vazio">Nenhum arquivo enviado para este cliente.</div>}
      </div>
    </div>
  );
}

function PainelRelatorios({
  dados,
  pacienteId,
  onRelatorio,
  onExcluir,
}: {
  dados: AgendaDados;
  pacienteId: string;
  onRelatorio: (v: {
    id?: string;
    paciente_id: string;
    visita_id?: string | null;
    especialista_id?: string | null;
    data: string;
    texto: string;
  }) => Promise<void>;
  onExcluir: (t: "anamnese_perguntas" | "relatorios_sessao", id: string) => void;
}) {
  const visitas = useMemo(
    () =>
      dados.visitas
        .filter((v) => v.paciente_id === pacienteId)
        .sort((a, b) => (b.data || "").localeCompare(a.data || "")),
    [dados.visitas, pacienteId],
  );
  const relatorios = useMemo(
    () =>
      dados.relatorios
        .filter((r) => r.paciente_id === pacienteId)
        .sort((a, b) => b.data.localeCompare(a.data)),
    [dados.relatorios, pacienteId],
  );

  const vazio = { id: undefined as string | undefined, visita_id: "", especialista_id: "", data: hojeIso(), texto: "" };
  const [form, setForm] = useState(vazio);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => setForm(vazio), [pacienteId]);

  async function salvar() {
    setErro("");
    setSalvando(true);
    try {
      await onRelatorio({
        id: form.id,
        paciente_id: pacienteId,
        visita_id: form.visita_id || null,
        especialista_id: form.especialista_id || null,
        data: form.data,
        texto: form.texto,
      });
      setForm(vazio);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o relatório.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="painel">
      <h3 data-tour="painel-relatorios">Relatórios de sessão</h3>
      <div className="subtitulo">Registro descritivo do profissional, sessão a sessão.</div>

      <div className="form-linha" style={{ marginTop: 10 }}>
        <div className="campo">
          <label>Data</label>
          <input className="entrada" type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
        </div>
        <div className="campo">
          <label>Profissional</label>
          <select className="entrada" value={form.especialista_id} onChange={(e) => setForm({ ...form, especialista_id: e.target.value })}>
            <option value="">Não informado</option>
            {dados.especialistas.map((e) => (
              <option key={e.id} value={e.id}>{e.nome}</option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label>Sessão</label>
          <select
            className="entrada"
            value={form.visita_id}
            onChange={(e) => {
              const v = visitas.find((x) => x.id === e.target.value);
              setForm({
                ...form,
                visita_id: e.target.value,
                data: v?.data || form.data,
                especialista_id: v?.especialista_id || form.especialista_id,
              });
            }}
          >
            <option value="">Sem vínculo</option>
            {visitas.map((v) => (
              <option key={v.id} value={v.id}>
                {v.data ? v.data.split("-").reverse().join("/") : "sem data"}
                {v.hora_inicio ? ` ${v.hora_inicio}` : ""} · {ETAPA_ROTULO[v.etapa]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="campo">
        <label>Relatório</label>
        <textarea
          className="entrada"
          rows={4}
          placeholder="Evolução, condutas, orientações…"
          value={form.texto}
          onChange={(e) => setForm({ ...form, texto: e.target.value })}
        />
      </div>
      {erro && <div className="aviso erro">{erro}</div>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        {form.id && <button className="btn btn-fantasma" onClick={() => setForm(vazio)}>Cancelar edição</button>}
        <button className="btn btn-primario" disabled={salvando} onClick={() => void salvar()}>
          {salvando ? "Salvando…" : form.id ? "Salvar alterações" : "Adicionar relatório"}
        </button>
      </div>

      <div className="lista" style={{ marginTop: 12 }}>
        {relatorios.map((r) => (
          <div key={r.id} className="fonte-item">
            <div className="info">
              <div className="nome">
                {r.data.split("-").reverse().join("/")} ·{" "}
                {dados.especialistas.find((e) => e.id === r.especialista_id)?.nome || "profissional não informado"}
              </div>
              <div className="url" style={{ whiteSpace: "pre-wrap" }}>{r.texto}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn"
                onClick={() =>
                  setForm({
                    id: r.id,
                    visita_id: r.visita_id || "",
                    especialista_id: r.especialista_id || "",
                    data: r.data,
                    texto: r.texto,
                  })
                }
              >
                Editar
              </button>
              <button className="btn btn-perigo" onClick={() => onExcluir("relatorios_sessao", r.id)}>Remover</button>
            </div>
          </div>
        ))}
        {relatorios.length === 0 && <div className="aviso vazio">Nenhum relatório registrado para este cliente.</div>}
      </div>
    </div>
  );
}
