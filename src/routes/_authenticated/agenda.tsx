import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useState } from "react";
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
} from "@/lib/agenda.functions";
import {
  ETAPAS,
  ETAPA_ROTULO,
  PAGAMENTOS,
  PAGAMENTO_ROTULO,
  type AgendaDados,
  type Etapa,
  type Paciente,
  type PagamentoStatus,
  type Visita,
} from "@/lib/types";
import { BotaoTema } from "@/components/BotaoTema";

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

type FormVisita = {
  id?: string;
  paciente_id: string;
  nomeNovo: string;
  telefoneNovo: string;
  idadeNovo: string;
  especialista_id: string;
  sala_id: string;
  especialidade_id: string;
  data: string;
  hora_inicio: string;
  hora_fim: string;
  etapa: Etapa;
  origem: string;
  valor: string;
  observacoes: string;
  pagamento: PagamentoStatus;
  forma_pagamento: string;
};

const VAZIO: FormVisita = {
  paciente_id: "",
  nomeNovo: "",
  telefoneNovo: "",
  idadeNovo: "",
  especialista_id: "",
  sala_id: "",
  especialidade_id: "",
  data: "",
  hora_inicio: "",
  hora_fim: "",
  etapa: "agendado",
  origem: "",
  valor: "",
  observacoes: "",
  pagamento: "pendente",
  forma_pagamento: "",
};

function Agenda() {
  const fnCarregar = useServerFn(carregarAgendaFn);
  const fnVisita = useServerFn(salvarVisita);
  const fnEtapa = useServerFn(moverEtapa);
  const fnRemover = useServerFn(removerRegistro);
  const fnEspecialidade = useServerFn(salvarEspecialidade);
  const fnSala = useServerFn(salvarSala);
  const fnEspecialista = useServerFn(salvarEspecialista);
  const fnPaciente = useServerFn(salvarPaciente);
  const fnPagamento = useServerFn(confirmarPagamento);

  const [aba, setAba] = useState<"agenda" | "fluxo" | "clientes" | "cadastros">("agenda");
  const [dia, setDia] = useState(hojeIso());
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
      setDados(await fnCarregar({ data: { de, ate } }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a agenda.");
    } finally {
      setCarregando(false);
    }
  }, [dia, fnCarregar]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const especialistas = useMemo(
    () => (dados?.especialistas || []).filter((e) => e.ativo),
    [dados],
  );
  const doDia = useMemo(
    () => especialistas.filter((e) => e.dias_semana.includes(diaSemana(dia))),
    [especialistas, dia],
  );
  const colunas = doDia.length ? doDia : especialistas;

  const visitasDoDia = useMemo(
    () => (dados?.visitas || []).filter((v) => v.data === dia && v.hora_inicio),
    [dados, dia],
  );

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
      nomeNovo: "",
      telefoneNovo: "",
      idadeNovo: "",
      especialista_id: v.especialista_id || "",
      sala_id: v.sala_id || "",
      especialidade_id: v.especialidade_id || "",
      data: v.data || "",
      hora_inicio: v.hora_inicio || "",
      hora_fim: v.hora_fim || "",
      etapa: v.etapa,
      origem: v.origem || "",
      valor: v.valor != null ? String(v.valor) : "",
      observacoes: v.observacoes || "",
      pagamento: v.pagamento || "pendente",
      forma_pagamento: v.forma_pagamento || "",
    });
  }

  async function salvarForm(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const nomeNovo = form.nomeNovo.trim();
    const telefoneNovo = form.telefoneNovo.trim();
    const idadeNovo = form.idadeNovo.trim();
    const valor = form.valor.trim();
    const observacoes = form.observacoes.trim();
    if (!form.paciente_id) {
      if (nomeNovo.length < 2) return setErroForm("Informe o nome do cliente.");
      if (telefoneNovo.replace(/\D/g, "").length < 10)
        return setErroForm("Informe o telefone WhatsApp com DDD.");
      if (!idadeNovo) return setErroForm("Informe a idade.");
    }
    if (!form.especialidade_id && !form.especialista_id && !form.sala_id)
      return setErroForm("Escolha ao menos uma especialidade, especialista ou sala.");
    if (!form.data) return setErroForm("Informe a data da visita.");
    if (!form.hora_inicio || !form.hora_fim) return setErroForm("Informe o horário de início e fim.");
    if (form.hora_fim <= form.hora_inicio)
      return setErroForm("O horário final deve ser maior que o inicial.");
    if (!valor || Number.isNaN(Number(valor))) return setErroForm("Informe um valor válido.");
    setSalvando(true);
    setErroForm("");
    try {
      await fnVisita({
        data: {
          id: form.id,
          paciente_id: form.paciente_id || null,
          pacienteNovo: form.paciente_id
            ? null
            : { nome: nomeNovo, telefone: telefoneNovo, idade: idadeNovo },
          especialista_id: form.especialista_id || null,
          sala_id: form.sala_id || null,
          especialidade_id: form.especialidade_id || null,
          data: form.data || null,
          hora_inicio: form.hora_inicio || null,
          hora_fim: form.hora_fim || null,
          etapa: form.etapa,
          origem: form.origem.trim() || null,
          valor: Number(valor),
          observacoes,
          pagamento: form.pagamento,
          forma_pagamento: form.forma_pagamento.trim() || null,
        },
      });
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

  async function excluir(tabela: "visitas" | "pacientes" | "salas" | "especialistas" | "especialidades", id: string) {
    if (!confirm("Remover este registro?")) return;
    await fnRemover({ data: { tabela, id } });
    await carregar();
  }

  return (
    <div className="container">
      <div className="topbar">
        <div>
          <div className="logo"><span className="bola" /> Agenda da clínica</div>
          <div className="subtitulo">Do primeiro contato ao fechamento, com salas e especialistas</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Link to="/dashboard" className="btn btn-fantasma">Painel</Link>
          <BotaoTema />
          <button className="btn btn-primario" onClick={() => abrirNova({})}>Nova visita</button>
        </div>
      </div>

      {erro && <div className="aviso erro">{erro}</div>}

      <div className="filtros" style={{ marginBottom: 14 }}>
        {(["agenda", "fluxo", "clientes", "cadastros"] as const).map((a) => (
          <button key={a} className={`chip ${aba === a ? "ativo" : ""}`} onClick={() => setAba(a)}>
            {a === "agenda"
              ? "Agenda do dia"
              : a === "fluxo"
                ? "Fluxo de atendimento"
                : a === "clientes"
                  ? "Portfólio de clientes"
                  : "Cadastro de especialidades e especialistas"}
          </button>
        ))}
      </div>

      {aba === "agenda" && (
        <div className="painel">
          <div className="agenda-nav">
            <button className="btn" onClick={() => setDia(somarDias(dia, -1))}>←</button>
            <button className="btn" onClick={() => setDia(hojeIso())}>Hoje</button>
            <button className="btn" onClick={() => setDia(somarDias(dia, 1))}>→</button>
            <input className="entrada" type="date" value={dia} onChange={(e) => setDia(e.target.value)} style={{ width: 170 }} />
            <strong style={{ marginLeft: "auto" }}>{dataLonga(dia)}</strong>
          </div>

          {carregando && <div className="aviso vazio">Carregando agenda…</div>}
          {!carregando && colunas.length === 0 && (
            <div className="aviso vazio">
              Cadastre ao menos um especialista em “Salas e especialistas” para abrir a grade de horários.
            </div>
          )}

          {!carregando && colunas.length > 0 && (
            <div className="grade-wrap">
              <div
                className="grade"
                style={{ gridTemplateColumns: `70px repeat(${colunas.length}, minmax(180px, 1fr))` }}
              >
                <div className="grade-cab" />
                {colunas.map((c) => (
                  <div key={c.id} className="grade-cab">
                    <strong>{c.nome}</strong>
                    <span>
                      {dados?.especialidades.find((e) => e.id === c.especialidade_id)?.nome || "Sem especialidade"}
                      {" · "}
                      {dados?.salas.find((s) => s.id === c.sala_id)?.nome || "sem sala"}
                    </span>
                  </div>
                ))}

                {slots.map((m) => (
                  <div key={m} style={{ display: "contents" }}>
                    <div className="grade-hora">{paraHora(m)}</div>
                    {colunas.map((c) => {
                      const dentro = m >= paraMin(c.hora_inicio) && m < paraMin(c.hora_fim);
                      const v = visitasDoDia.find(
                        (x) =>
                          x.especialista_id === c.id &&
                          x.hora_inicio &&
                          paraMin(x.hora_inicio) <= m &&
                          m < paraMin(x.hora_fim || x.hora_inicio),
                      );
                      if (v) {
                        const inicio = paraMin(v.hora_inicio!) === m;
                        return (
                          <button
                            key={c.id + m}
                            className={`grade-celula ocupada ${inicio ? "inicio" : "cont"}`}
                            style={{ borderLeftColor: corEspecialidade(v.especialidade_id) }}
                            onClick={() => abrirEdicao(v)}
                          >
                            {inicio && (
                              <>
                                <strong>{nomePaciente(v.paciente_id)}</strong>
                                <span>
                                  {v.hora_inicio}–{v.hora_fim} · {ETAPA_ROTULO[v.etapa]}
                                </span>
                              </>
                            )}
                          </button>
                        );
                      }
                      return (
                        <button
                          key={c.id + m}
                          className={`grade-celula ${dentro ? "" : "fora"}`}
                          disabled={!dentro}
                          onClick={() =>
                            abrirNova({
                              especialista_id: c.id,
                              sala_id: c.sala_id || "",
                              especialidade_id: c.especialidade_id || "",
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
          onSalvarCliente={async (v) => {
            await fnPaciente({ data: v });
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
        />
      )}

      {aba === "cadastros" && dados && (
        <Cadastros
          dados={dados}
          onEspecialidade={async (v) => { await fnEspecialidade({ data: v }); await carregar(); }}
          onSala={async (v) => { await fnSala({ data: v }); await carregar(); }}
          onEspecialista={async (v) => { await fnEspecialista({ data: v }); await carregar(); }}
          onExcluir={excluir}
        />
      )}

      {form && dados && (
        <div className="modal-fundo" onClick={() => setForm(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={salvarForm}>
            <h3>{form.id ? "Editar visita" : "Nova visita"}</h3>

            <div className="campo">
              <label>Cliente</label>
              <select
                className="entrada"
                value={form.paciente_id}
                onChange={(e) => setForm({ ...form, paciente_id: e.target.value })}
              >
                <option value="">➕ Novo cliente</option>
                {dados.pacientes.map((p) => (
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
                  <label>Idade</label>
                  <input className="entrada" value={form.idadeNovo} onChange={(e) => setForm({ ...form, idadeNovo: e.target.value })} />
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
                <input className="entrada" type="time" value={form.hora_inicio} onChange={(e) => setForm({ ...form, hora_inicio: e.target.value })} />
              </div>
              <div className="campo">
                <label>Fim</label>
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
                <input className="entrada" placeholder="Instagram, indicação…" value={form.origem} onChange={(e) => setForm({ ...form, origem: e.target.value })} />
              </div>
              <div className="campo">
                <label>Valor (R$)</label>
                <input className="entrada" inputMode="decimal" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} />
              </div>
            </div>

            <div className="campo">
              <label>Observações</label>
              <textarea className="entrada" rows={2} value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
            </div>

            <div className="form-linha">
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
                <input
                  className="entrada"
                  placeholder="Pix, cartão, plano de sessões…"
                  value={form.forma_pagamento}
                  onChange={(e) => setForm({ ...form, forma_pagamento: e.target.value })}
                />
              </div>
            </div>

            {erroForm && <div className="aviso erro">{erroForm}</div>}

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
              {form.id && (
                <button type="button" className="btn btn-perigo" onClick={() => { const id = form.id!; setForm(null); void excluir("visitas", id); }}>
                  Excluir
                </button>
              )}
              <button type="button" className="btn btn-fantasma" onClick={() => setForm(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primario" disabled={salvando}>
                {salvando ? "Salvando…" : "Salvar visita"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Cadastros({
  dados,
  onEspecialidade,
  onSala,
  onEspecialista,
  onExcluir,
}: {
  dados: AgendaDados;
  onEspecialidade: (v: { id?: string; nome: string; cor: string }) => Promise<void>;
  onSala: (v: { nome: string; observacao?: string }) => Promise<void>;
  onEspecialista: (v: {
    id?: string;
    nome: string;
    contato?: string;
    especialidade_id?: string | null;
    sala_id?: string | null;
    dias_semana: number[];
    hora_inicio: string;
    hora_fim: string;
    duracao_min: number;
  }) => Promise<void>;
  onExcluir: (t: "visitas" | "pacientes" | "salas" | "especialistas" | "especialidades", id: string) => void;
}) {
  const [espId, setEspId] = useState<string | null>(null);
  const [espNome, setEspNome] = useState("");
  const [espCor, setEspCor] = useState("#0f8a86");
  const [salaNome, setSalaNome] = useState("");
  const [salaObs, setSalaObs] = useState("");
  const [proId, setProId] = useState<string | null>(null);
  const [pro, setPro] = useState({
    nome: "",
    contato: "",
    especialidade_id: "",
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
            <label>Especialidade</label>
            <select className="entrada" value={pro.especialidade_id} onChange={(e) => setPro({ ...pro, especialidade_id: e.target.value })}>
              <option value="">—</option>
              {dados.especialidades.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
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
                especialidade_id: pro.especialidade_id || null,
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
                  {dados.especialidades.find((x) => x.id === p.especialidade_id)?.nome || "sem especialidade"} ·{" "}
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
                    especialidade_id: p.especialidade_id || "",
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

      <div className="painel">
        <h3>Clientes</h3>
        <div className="lista">
          {dados.pacientes.map((p) => (
            <div key={p.id} className="fonte-item">
              <div className="info">
                <div className="nome">{p.nome}</div>
                <div className="url">{[p.telefone, p.idade ? `${p.idade} anos` : "", p.email].filter(Boolean).join(" · ")}</div>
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