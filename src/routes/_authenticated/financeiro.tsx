import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  carregarFinanceiro,
  definirStatusLancamento,
  removerFinanceiro,
  salvarContaFinanceira,
  salvarLancamento,
} from "@/lib/financeiro.functions";
import { meuContexto, listarUnidades } from "@/lib/conta.functions";
import { lerUnidadeSalva, salvarUnidade } from "@/lib/unidadeSelecionada";
import { BotaoTema } from "@/components/BotaoTema";
import { Ajuda } from "@/components/Ajuda";
import { FORMAS_PAGAMENTO } from "@/lib/types";
import type { Contexto, DadosFinanceiro, Lancamento, Unidade } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({
    meta: [
      { title: "Financeiro da clínica · contas a pagar e a receber" },
      {
        name: "description",
        content:
          "Controle financeiro da clínica: cadastro de contas e clientes, lançamentos a pagar e a receber, com baixa de pagamentos.",
      },
      { property: "og:title", content: "Financeiro da clínica" },
      {
        property: "og:description",
        content: "Contas a pagar e a receber, pagamentos e saldo por período.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Financeiro,
});

function hojeIso() {
  return new Date().toISOString().slice(0, 10);
}
function primeiroDiaMes(iso: string) {
  return `${iso.slice(0, 7)}-01`;
}
function ultimoDiaMes(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  const fim = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return fim.toISOString().slice(0, 10);
}
function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function dataBr(iso: string) {
  return iso.split("-").reverse().join("/");
}

type FormLanc = {
  id?: string;
  tipo: "pagar" | "receber";
  conta_id: string;
  paciente_id: string;
  especialista_id: string;
  descricao: string;
  categoria: string;
  valor: string;
  vencimento: string;
  status: "aberto" | "pago" | "cancelado";
  forma_pagamento: string;
  observacoes: string;
  recorrencia: "nenhuma" | "mensal" | "semanal" | "quinzenal";
  repeticoes: string;
};

const formVazio = (tipo: "pagar" | "receber"): FormLanc => ({
  tipo,
  conta_id: "",
  paciente_id: "",
  especialista_id: "",
  descricao: "",
  categoria: "",
  valor: "",
  vencimento: hojeIso(),
  status: "aberto",
  forma_pagamento: "",
  observacoes: "",
  recorrencia: "nenhuma",
  repeticoes: "12",
});


function Financeiro() {
  const navigate = useNavigate();
  const fnCarregar = useServerFn(carregarFinanceiro);
  const fnConta = useServerFn(salvarContaFinanceira);
  const fnLanc = useServerFn(salvarLancamento);
  const fnStatus = useServerFn(definirStatusLancamento);
  const fnRemover = useServerFn(removerFinanceiro);
  const fnContexto = useServerFn(meuContexto);
  const fnUnidades = useServerFn(listarUnidades);

  const [ctx, setCtx] = useState<Contexto | null>(null);
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [unidadeSel, setUnidadeSelState] = useState(() => lerUnidadeSalva());
  const setUnidadeSel = (v: string | ((atual: string) => string)) => {
    setUnidadeSelState((atual) => {
      const novo = typeof v === "function" ? v(atual) : v;
      salvarUnidade(novo);
      return novo;
    });
  };

  const [de, setDe] = useState(primeiroDiaMes(hojeIso()));
  const [ate, setAte] = useState(ultimoDiaMes(hojeIso()));
  const [filtro, setFiltro] = useState<"todos" | "receber" | "pagar">("todos");
  const [dados, setDados] = useState<DadosFinanceiro | null>(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

  const [form, setForm] = useState<FormLanc | null>(null);
  const [salvando, setSalvando] = useState(false);

  const [novaConta, setNovaConta] = useState({ nome: "", tipo: "cliente", contato: "", documento: "" });

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      setDados(await fnCarregar({ data: { de, ate, unidadeId: unidadeSel || null } }));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar o financeiro.");
    } finally {
      setCarregando(false);
    }
  }, [ate, de, fnCarregar, unidadeSel]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    void (async () => {
      try {
        const c = await fnContexto();
        setCtx(c);
        if (c.papel === "master") {
          const us = await fnUnidades();
          setUnidades(us);
          if (us[0])
            setUnidadeSel((atual) =>
              us.some((u) => u.id === atual) ? atual : us[0].id,
            );
        }
      } catch {
        /* silencioso */
      }
    })();
  }, [fnContexto, fnUnidades]);

  const lancamentos = useMemo(() => {
    const lista = dados?.lancamentos ?? [];
    return filtro === "todos" ? lista : lista.filter((l) => l.tipo === filtro);
  }, [dados, filtro]);

  const resumo = useMemo(() => {
    const lista = dados?.lancamentos ?? [];
    const ativos = lista.filter((l) => l.status !== "cancelado");
    const soma = (t: string, s?: string) =>
      ativos
        .filter((l) => l.tipo === t && (s ? l.status === s : true))
        .reduce((acc, l) => acc + l.valor, 0);
    return {
      receber: soma("receber"),
      recebido: soma("receber", "pago"),
      pagar: soma("pagar"),
      pago: soma("pagar", "pago"),
      abertoReceber: soma("receber", "aberto"),
      abertoPagar: soma("pagar", "aberto"),
    };
  }, [dados]);

  const nomeConta = (l: Lancamento) => {
    if (l.conta_id) return dados?.contas.find((c) => c.id === l.conta_id)?.nome ?? "—";
    if (l.paciente_id) return dados?.pacientes.find((p) => p.id === l.paciente_id)?.nome ?? "—";
    if (l.especialista_id) return dados?.especialistas.find((e) => e.id === l.especialista_id)?.nome ?? "—";
    return "—";
  };

  async function sair() {
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  async function salvar() {
    if (!form) return;
    setSalvando(true);
    setErro("");
    try {
      await fnLanc({
        data: {
          id: form.id,
          tipo: form.tipo,
          conta_id: form.conta_id || null,
          paciente_id: form.paciente_id || null,
          especialista_id: form.especialista_id || null,
          descricao: form.descricao,
          categoria: form.categoria || null,
          valor: Number(String(form.valor).replace(",", ".")) || 0,
          vencimento: form.vencimento,
          status: form.status,
          forma_pagamento: form.forma_pagamento || null,
          observacoes: form.observacoes || null,
          unidadeId: unidadeSel || null,
          recorrencia: form.recorrencia,
          repeticoes: Number(form.repeticoes) || 1,

        },
      });
      setForm(null);
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o lançamento.");
    } finally {
      setSalvando(false);
    }
  }

  async function salvarConta() {
    if (novaConta.nome.trim().length < 2) return;
    try {
      await fnConta({ data: { ...novaConta, unidadeId: unidadeSel || null } });
      setNovaConta({ nome: "", tipo: "cliente", contato: "", documento: "" });
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar a conta.");
    }
  }

  return (
    <div className="container">
      <div className="topbar">
        <div>
          <div className="logo">
            <span className="bola" />{" "}
            {(ctx?.papel === "master"
              ? unidades.find((u) => u.id === unidadeSel)?.nome
              : ctx?.unidade?.nome) ?? "Financeiro da clínica"}
          </div>
          <div className="subtitulo">Contas a pagar e a receber, pagamentos e saldo do período</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {ctx?.papel === "master" && unidades.length > 0 && (
            <select value={unidadeSel} onChange={(e) => setUnidadeSel(e.target.value)} style={{ maxWidth: 220 }}>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </select>
          )}
          <Link to="/agenda" className="btn btn-fantasma">Agenda</Link>
          <Link to="/dashboard" className="btn btn-fantasma">Painel</Link>
          <BotaoTema />
          <button className="btn btn-primario" data-tour="novo-lancamento" onClick={() => setForm(formVazio("receber"))}>
            Novo lançamento
          </button>
          <Ajuda papel={ctx?.papel} />
          <button className="btn btn-fantasma" onClick={sair}>Sair</button>
        </div>
      </div>

      <div className="filtros" style={{ marginBottom: 14 }}>
        <Link to="/agenda" className="chip">Agenda do dia</Link>
        <Link to="/agenda" className="chip">Fluxo de atendimento</Link>
        <Link to="/agenda" className="chip">Portfólio de clientes</Link>
        <Link to="/agenda" className="chip">Cadastros</Link>
        <span className="chip ativo">Financeiro</span>
      </div>

      {erro && <div className="aviso erro">{erro}</div>}

      <div className="painel" style={{ marginBottom: 14 }}>
        <div className="agenda-nav" style={{ flexWrap: "wrap" }} data-tour="fin-periodo">
          <span className="rotulo-mini">Período</span>
          <input className="entrada" type="date" value={de} onChange={(e) => setDe(e.target.value)} style={{ width: 170 }} />
          <input className="entrada" type="date" value={ate} onChange={(e) => setAte(e.target.value)} style={{ width: 170 }} />
          {(["todos", "receber", "pagar"] as const).map((f) => (
            <button key={f} className={`chip ${filtro === f ? "ativo" : ""}`} onClick={() => setFiltro(f)}>
              {f === "todos" ? "Todos" : f === "receber" ? "A receber" : "A pagar"}
            </button>
          ))}
        </div>
        <div className="cartoes" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, marginTop: 12 }}>
          <ResumoItem titulo="A receber (aberto)" valor={resumo.abertoReceber} />
          <ResumoItem titulo="Recebido" valor={resumo.recebido} />
          <ResumoItem titulo="A pagar (aberto)" valor={resumo.abertoPagar} />
          <ResumoItem titulo="Pago" valor={resumo.pago} />
          <ResumoItem titulo="Saldo do período" valor={resumo.receber - resumo.pagar} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,2fr) minmax(260px,1fr)", gap: 14, alignItems: "start" }}>
        <div className="painel">
          <h3 style={{ marginTop: 0 }}>Lançamentos</h3>
          {carregando && <div className="aviso">Carregando…</div>}
          {!carregando && lancamentos.length === 0 && (
            <div className="aviso vazio">Nenhum lançamento neste período.</div>
          )}
          {lancamentos.length > 0 && (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Vencimento</th>
                    <th>Tipo</th>
                    <th>Descrição</th>
                    <th>Conta / cliente</th>
                    <th>Valor</th>
                    <th>Situação</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {lancamentos.map((l) => (
                    <tr key={l.id}>
                      <td>{dataBr(l.vencimento)}</td>
                      <td>{l.tipo === "receber" ? "A receber" : "A pagar"}</td>
                      <td>
                        {l.descricao}
                        {l.categoria ? <div className="subtitulo">{l.categoria}</div> : null}
                      </td>
                      <td>{nomeConta(l)}</td>
                      <td>{moeda(l.valor)}</td>
                      <td>
                        {l.status === "pago" ? "Pago" : l.status === "cancelado" ? "Cancelado" : "Em aberto"}
                      </td>
                      <td style={{ whiteSpace: "nowrap", display: "flex", gap: 6 }}>
                        {l.status !== "pago" && (
                          <button
                            className="btn"
                            onClick={async () => {
                              await fnStatus({ data: { id: l.id, status: "pago" } });
                              await carregar();
                            }}
                          >
                            Baixar
                          </button>
                        )}
                        <button
                          className="btn"
                          onClick={() =>
                            setForm({
                              id: l.id,
                              tipo: l.tipo,
                              conta_id: l.conta_id ?? "",
                              paciente_id: l.paciente_id ?? "",
                              especialista_id: l.especialista_id ?? "",
                              descricao: l.descricao,
                              categoria: l.categoria ?? "",
                              valor: String(l.valor),
                              vencimento: l.vencimento,
                              status: l.status,
                              forma_pagamento: l.forma_pagamento ?? "",
                              observacoes: l.observacoes ?? "",
                              recorrencia: "nenhuma",
                              repeticoes: "12",

                            })
                          }
                        >
                          Editar
                        </button>
                        <button
                          className="btn"
                          onClick={async () => {
                            if (!confirm("Remover este lançamento?")) return;
                            await fnRemover({ data: { tabela: "financeiro_lancamentos", id: l.id } });
                            await carregar();
                          }}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="painel">
          <h3 style={{ marginTop: 0 }}>Contas e clientes</h3>
          <div style={{ display: "grid", gap: 8 }}>
            <input
              className="entrada"
              placeholder="Nome (cliente, fornecedor, despesa fixa…)"
              value={novaConta.nome}
              onChange={(e) => setNovaConta({ ...novaConta, nome: e.target.value })}
            />
            <select value={novaConta.tipo} onChange={(e) => setNovaConta({ ...novaConta, tipo: e.target.value })}>
              <option value="cliente">Cliente</option>
              <option value="fornecedor">Fornecedor</option>
              <option value="outro">Outro</option>
            </select>
            <input
              className="entrada"
              placeholder="Contato (telefone/e-mail)"
              value={novaConta.contato}
              onChange={(e) => setNovaConta({ ...novaConta, contato: e.target.value })}
            />
            <input
              className="entrada"
              placeholder="CPF/CNPJ (opcional)"
              value={novaConta.documento}
              onChange={(e) => setNovaConta({ ...novaConta, documento: e.target.value })}
            />
            <button className="btn btn-primario" onClick={() => void salvarConta()}>➕ Cadastrar</button>
          </div>
          <div style={{ marginTop: 12, display: "grid", gap: 6 }}>
            {(dados?.contas ?? []).map((c) => (
              <div key={c.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                <div>
                  <strong>{c.nome}</strong>
                  <div className="subtitulo">
                    {c.tipo}
                    {c.contato ? ` · ${c.contato}` : ""}
                  </div>
                </div>
                <button
                  className="btn"
                  onClick={async () => {
                    if (!confirm("Remover esta conta?")) return;
                    await fnRemover({ data: { tabela: "financeiro_contas", id: c.id } });
                    await carregar();
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
            {(dados?.contas ?? []).length === 0 && (
              <div className="aviso vazio">Nenhuma conta cadastrada ainda.</div>
            )}
          </div>
        </div>
      </div>

      {form && (
        <div className="modal-fundo" onClick={() => setForm(null)}>
          <div className="modal" data-tour="form-lancamento" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>{form.id ? "Editar lançamento" : "Novo lançamento"}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 10 }}>
              <label>
                Tipo
                <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as "pagar" | "receber" })}>
                  <option value="receber">A receber</option>
                  <option value="pagar">A pagar</option>
                </select>
              </label>
              <label>
                Vencimento
                <input className="entrada" type="date" value={form.vencimento} onChange={(e) => setForm({ ...form, vencimento: e.target.value })} />
              </label>
              <label>
                Valor (R$)
                <input className="entrada" inputMode="decimal" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} />
              </label>
              <label style={{ gridColumn: "1 / -1" }}>
                Descrição
                <input className="entrada" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
              </label>
              <label>
                Categoria
                <input className="entrada" placeholder="Aluguel, sessões, produtos…" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} />
              </label>
              <label>
                Conta / fornecedor
                <select value={form.conta_id} onChange={(e) => setForm({ ...form, conta_id: e.target.value })}>
                  <option value="">—</option>
                  {(dados?.contas ?? []).map((c) => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </label>
              <label>
                Cliente da agenda
                <select value={form.paciente_id} onChange={(e) => setForm({ ...form, paciente_id: e.target.value })}>
                  <option value="">—</option>
                  {(dados?.pacientes ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.nome}</option>
                  ))}
                </select>
              </label>
              <label>
                Especialista
                <select value={form.especialista_id} onChange={(e) => setForm({ ...form, especialista_id: e.target.value })}>
                  <option value="">—</option>
                  {(dados?.especialistas ?? []).map((e) => (
                    <option key={e.id} value={e.id}>{e.nome}</option>
                  ))}
                </select>
              </label>
              <label>
                Forma de pagamento
                <select value={form.forma_pagamento} onChange={(e) => setForm({ ...form, forma_pagamento: e.target.value })}>
                  <option value="">—</option>
                  {FORMAS_PAGAMENTO.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </label>
              <label>
                Situação
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as FormLanc["status"] })}>
                  <option value="aberto">Em aberto</option>
                  <option value="pago">Pago</option>
                  <option value="cancelado">Cancelado</option>
                </select>
              </label>
              {!form.id && (
                <>
                  <label>
                    Repetir
                    <select
                      value={form.recorrencia}
                      onChange={(e) => setForm({ ...form, recorrencia: e.target.value as FormLanc["recorrencia"] })}
                    >
                      <option value="nenhuma">Não repetir</option>
                      <option value="mensal">Todo mês</option>
                      <option value="quinzenal">A cada 15 dias</option>
                      <option value="semanal">Toda semana</option>
                    </select>
                  </label>
                  {form.recorrencia !== "nenhuma" && (
                    <label>
                      Quantas vezes
                      <input
                        className="entrada"
                        type="number"
                        min={1}
                        max={60}
                        value={form.repeticoes}
                        onChange={(e) => setForm({ ...form, repeticoes: e.target.value })}
                      />
                    </label>
                  )}
                </>
              )}

              <label style={{ gridColumn: "1 / -1" }}>
                Observações
                <textarea value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <button className="btn" onClick={() => setForm(null)}>Cancelar</button>
              <button className="btn btn-primario" disabled={salvando} onClick={() => void salvar()}>
                {salvando ? "Salvando…" : "Salvar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ResumoItem({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <div className="painel" style={{ padding: 12 }}>
      <div className="subtitulo">{titulo}</div>
      <strong style={{ fontSize: 18 }}>{moeda(valor)}</strong>
    </div>
  );
}
