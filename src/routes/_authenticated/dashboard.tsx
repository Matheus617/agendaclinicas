import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import type { Agendamento, Fonte, SyncResposta } from "@/lib/types";
import {
  filtrarPorPeriodo,
  contarHoje,
  janela7,
  mediaPorDia,
  seriePorDia,
  formatarDataBR,
  intervaloDoPeriodo,
  isoParaData,
  type Periodo,
  type Modo,
} from "@/lib/dates";
import { listarFontes, adicionarFonte, removerFonte } from "@/lib/fontes.functions";
import { salvarAgendaGoogle } from "@/lib/google.functions";
import { ehLinkGoogleCalendar, normalizarLinkAgenda } from "@/lib/ics";
import { sincronizar } from "@/lib/sync.functions";
import { meuContexto, registrarUnidade, listarUnidades } from "@/lib/conta.functions";
import { PainelGoogle } from "@/components/PainelGoogle";
import { PainelUnidades } from "@/components/PainelUnidades";
import { BotaoTema } from "@/components/BotaoTema";
import type { Contexto, Unidade } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Painel · Agendamentos" },
      { name: "description", content: "Painel de controle de clientes e visitas programadas." },
    ],
  }),
  component: Dashboard,
});

const FILTROS: Record<Modo, { chave: Periodo; rotulo: string }[]> = {
  visitas: [
    { chave: "hoje", rotulo: "Hoje" },
    { chave: "7dias", rotulo: "Próx. 7 dias" },
    { chave: "30dias", rotulo: "Próx. 30 dias" },
    { chave: "mes", rotulo: "Este mês" },
    { chave: "tudo", rotulo: "Tudo" },
  ],
  agendamentos: [
    { chave: "hoje", rotulo: "Hoje" },
    { chave: "7dias", rotulo: "Últimos 7 dias" },
    { chave: "30dias", rotulo: "Últimos 30 dias" },
    { chave: "mes", rotulo: "Este mês" },
    { chave: "tudo", rotulo: "Tudo" },
  ],
};

const TEXTOS: Record<Modo, { hojeRotulo: string; janelaRotulo: string; graficoTitulo: string }> = {
  visitas: {
    hojeRotulo: "Visitas hoje",
    janelaRotulo: "Próximos 7 dias",
    graficoTitulo: "Visitas por dia",
  },
  agendamentos: {
    hojeRotulo: "Agendados hoje",
    janelaRotulo: "Últimos 7 dias",
    graficoTitulo: "Agendamentos por dia (dia do contato)",
  },
};

const INTERVALO_MS = 5 * 60 * 1000;

function Dashboard() {
  const navigate = useNavigate();
  const fnListar = useServerFn(listarFontes);
  const fnAdd = useServerFn(adicionarFonte);
  const fnAgenda = useServerFn(salvarAgendaGoogle);
  const fnRem = useServerFn(removerFonte);
  const fnSync = useServerFn(sincronizar);
  const fnContexto = useServerFn(meuContexto);
  const fnRegistrar = useServerFn(registrarUnidade);
  const fnUnidades = useServerFn(listarUnidades);

  const [ctx, setCtx] = useState<Contexto | null>(null);
  const [unidadesMaster, setUnidadesMaster] = useState<Unidade[]>([]);
  const [unidadeSel, setUnidadeSel] = useState<string>("");
  const [nomeNovaUnidade, setNomeNovaUnidade] = useState("");
  const [erroUnidade, setErroUnidade] = useState("");

  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [erros, setErros] = useState<{ unidade: string; erro: string }[]>([]);
  const [modo, setModo] = useState<Modo>("agendamentos");
  const [periodo, setPeriodo] = useState<Periodo>("hoje");
  const [carregando, setCarregando] = useState(false);
  const [ultimaSync, setUltimaSync] = useState("");

  const [nome, setNome] = useState("");
  const [url, setUrl] = useState("");
  const [aba, setAba] = useState("");
  const [erroForm, setErroForm] = useState("");
  const [salvando, setSalvando] = useState(false);

  const [exportarAberto, setExportarAberto] = useState(false);
  const [expDe, setExpDe] = useState("");
  const [expAte, setExpAte] = useState("");
  const [expUnidade, setExpUnidade] = useState<string>("__todas__");

  const unidadesDisponiveis = useMemo(() => {
    const s = new Set<string>();
    for (const a of agendamentos) if (a.unidade) s.add(a.unidade);
    return Array.from(s).sort();
  }, [agendamentos]);

  function exportarExcel() {
    const de = expDe ? isoParaData(expDe) : null;
    const ate = expAte ? isoParaData(expAte) : null;
    if (ate) ate.setHours(23, 59, 59, 999);
    const filtrados = agendamentos.filter((a) => {
      if (expUnidade !== "__todas__" && a.unidade !== expUnidade) return false;
      const d = isoParaData(a.data);
      if (!d) return false;
      if (de && d < de) return false;
      if (ate && d > ate) return false;
      return true;
    }).sort((a, b) => (a.data || "") < (b.data || "") ? -1 : 1);

    if (filtrados.length === 0) {
      alert("Nenhuma visita encontrada nos filtros selecionados.");
      return;
    }

    const linhas = filtrados.map((a) => ({
      "Visita programada": formatarDataBR(a.data),
      "Horário": a.hora || "",
      "Nome": a.nome,
      "Idade": a.idade,
      "Telefone": a.telefone,
      "Unidade": a.unidade,
    }));
    const ws = XLSX.utils.json_to_sheet(linhas);
    ws["!cols"] = [{ wch: 20 }, { wch: 32 }, { wch: 14 }, { wch: 16 }, { wch: 20 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Visitas");
    const sufixoUnidade = expUnidade === "__todas__" ? "geral" : expUnidade.replace(/[^\w-]+/g, "_");
    const sufixoData = [expDe || "inicio", expAte || "fim"].join("_a_");
    XLSX.writeFile(wb, `visitas_${sufixoUnidade}_${sufixoData}.xlsx`);
    setExportarAberto(false);
  }

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const carregarFontes = useCallback(async () => {
    const dados = await fnListar({ data: { unidadeId: unidadeSel || null } });
    setFontes(dados);
  }, [fnListar, unidadeSel]);

  const sincronizarAgora = useCallback(async () => {
    setCarregando(true);
    try {
      const dados: SyncResposta = await fnSync({ data: { unidadeId: unidadeSel || null } });
      setAgendamentos(dados.agendamentos || []);
      setErros(dados.erros || []);
      setUltimaSync(new Date(dados.syncedAt).toLocaleTimeString("pt-BR"));
    } catch {
      // silencioso
    } finally {
      setCarregando(false);
    }
  }, [fnSync, unidadeSel]);

  const atualizarTudo = useCallback(async () => {
    await carregarFontes();
    await sincronizarAgora();
  }, [carregarFontes, sincronizarAgora]);

  useEffect(() => {
    atualizarTudo();
    timerRef.current = setInterval(sincronizarAgora, INTERVALO_MS);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [atualizarTudo, sincronizarAgora]);

  const carregarContexto = useCallback(async () => {
    const c = await fnContexto();
    setCtx(c);
    if (c.papel === "master") {
      try {
        setUnidadesMaster(await fnUnidades());
      } catch {
        setUnidadesMaster([]);
      }
    }
  }, [fnContexto, fnUnidades]);

  useEffect(() => {
    void carregarContexto();
  }, [carregarContexto]);

  async function criarUnidade(e: React.FormEvent) {
    e.preventDefault();
    setErroUnidade("");
    try {
      await fnRegistrar({ data: { nome: nomeNovaUnidade } });
      setNomeNovaUnidade("");
      await carregarContexto();
    } catch (err) {
      setErroUnidade(err instanceof Error ? err.message : "Não foi possível enviar o cadastro.");
    }
  }

  async function adicionarUnidade(e: React.FormEvent) {
    e.preventDefault();
    setErroForm("");
    setSalvando(true);
    try {
      if (ehLinkGoogleCalendar(url)) {
        if (!normalizarLinkAgenda(url)) {
          throw new Error(
            "Não consegui ler esse link do Google Agenda. Use o link público .ics ou o endereço algo@group.calendar.google.com.",
          );
        }
        await fnAgenda({
          data: { calendarId: url, nome: nome || "Agenda Google", unidadeId: unidadeSel || null },
        });
      } else {
        await fnAdd({ data: { nome, url, aba, unidadeId: unidadeSel || null } });
      }
      setNome(""); setUrl(""); setAba("");
      await atualizarTudo();
    } catch (e) {
      setErroForm(e instanceof Error ? e.message : "Não foi possível cadastrar.");
    } finally {
      setSalvando(false);
    }
  }

  async function removerUnidade(id: string) {
    await fnRem({ data: { id } });
    await atualizarTudo();
  }

  async function sair() {
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  const filtros = FILTROS[modo];
  const textos = TEXTOS[modo];

  const filtrados = useMemo(() => filtrarPorPeriodo(agendamentos, periodo, modo), [agendamentos, periodo, modo]);
  const totalPeriodo = filtrados.length;
  const visitasHoje = useMemo(() => contarHoje(agendamentos, "visitas"), [agendamentos]);
  const agendadosHoje = useMemo(() => contarHoje(agendamentos, "agendamentos"), [agendamentos]);
  const totalHoje = modo === "visitas" ? visitasHoje : agendadosHoje;
  const total7 = useMemo(() => janela7(agendamentos, modo), [agendamentos, modo]);
  const media = useMemo(() => mediaPorDia(agendamentos, periodo, modo), [agendamentos, periodo, modo]);
  const serie = useMemo(() => seriePorDia(agendamentos, periodo, modo), [agendamentos, periodo, modo]);
  const maxSerie = Math.max(1, ...serie.map((s) => s.qtd));
  const matriculas = useMemo(
    () => {
      // Clientes convertidos dentro do período, respeitando a direção do modo selecionado.
      const base = filtrarPorPeriodo(agendamentos, periodo, modo);
      return base.filter((a) => /\b(sim|ativ|matric|convert)\b/i.test(a.status.trim())).length;
    },
    [agendamentos, periodo, modo],
  );
  const compareceram = useMemo(
    () => {
      // Compareceram: presença (coluna L) no período, olhando pelo dia da visita
      // e respeitando a direção do filtro (futuro no modo Visitas, retroativo em Agendamentos).
      const { inicio, fim } = intervaloDoPeriodo(periodo, modo);
      return agendamentos.filter((a) => {
        if (!/^(sim|s|x|ok|1|true|presente|comparec)/i.test(a.compareceu.trim())) return false;
        const d = isoParaData(a.data);
        if (!d) return false;
        if (inicio && d < inicio) return false;
        if (fim && d > fim) return false;
        return true;
      }).length;
    },
    [agendamentos, periodo, modo],
  );


  const porUnidade = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const a of filtrados) mapa.set(a.unidade, (mapa.get(a.unidade) || 0) + 1);
    return Array.from(mapa.entries())
      .map(([unidade, qtd]) => ({ unidade, qtd }))
      .sort((a, b) => b.qtd - a.qtd);
  }, [filtrados]);
  const maxUnidade = Math.max(1, ...porUnidade.map((u) => u.qtd));

  const recentes = useMemo(() => {
    // Lista mostra apenas visitas de hoje até 14 dias à frente.
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    const fim = new Date(inicio);
    fim.setDate(fim.getDate() + 14);
    const p = (n: number) => n.toString().padStart(2, "0");
    const iso = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const hoje = iso(inicio);
    const limite = iso(fim);
    return agendamentos
      .filter((a) => a.data && a.data >= hoje && a.data <= limite)
      .sort((a, b) =>
        `${a.data}${a.hora || "99:99"}` < `${b.data}${b.hora || "99:99"}` ? -1 : 1,
      );
  }, [agendamentos]);

  const semUnidade = ctx && ctx.papel !== "master" && !ctx.unidade;
  const naoAprovada = ctx && ctx.papel !== "master" && ctx.unidade && ctx.unidade.status !== "aprovada";

  if (semUnidade || naoAprovada) {
    return (
      <div className="login-tela">
        <div className="login-card">
          <div className="logo"><span className="bola" /> Painel de Agendamentos</div>
          {semUnidade ? (
            <>
              <h1>Cadastrar unidade</h1>
              <p>Informe o nome da sua unidade. O administrador precisa aprovar antes do acesso.</p>
              <form onSubmit={criarUnidade}>
                <div className="campo">
                  <label>Nome da unidade</label>
                  <input
                    type="text"
                    value={nomeNovaUnidade}
                    onChange={(e) => setNomeNovaUnidade(e.target.value)}
                    placeholder="Ex: Unidade Centro"
                    autoFocus
                  />
                </div>
                {erroUnidade && <div className="aviso erro">{erroUnidade}</div>}
                <button type="submit" className="btn btn-primario" style={{ width: "100%", marginTop: 8 }}>
                  Enviar cadastro
                </button>
              </form>
            </>
          ) : (
            <>
              <h1>{ctx?.unidade?.status === "recusada" ? "Cadastro recusado" : "Aguardando aprovação"}</h1>
              <p>
                {ctx?.unidade?.status === "recusada"
                  ? `O cadastro da unidade ${ctx?.unidade?.nome} foi recusado. Fale com o administrador.`
                  : `A unidade ${ctx?.unidade?.nome} está aguardando a liberação do administrador.`}
              </p>
              <button className="btn" onClick={() => carregarContexto()}>Verificar novamente</button>
            </>
          )}
          <button className="btn btn-fantasma" style={{ width: "100%", marginTop: 10 }} onClick={sair}>Sair</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="topbar">
        <div>
          <div className="logo"><span className="bola" /> Painel de Agendamentos</div>
          <div className="subtitulo">
            {ctx?.papel === "master"
              ? "Administração geral · todas as unidades"
              : `${ctx?.unidade?.nome ?? "Sua unidade"} · Visitas programadas`}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {ctx?.papel === "master" && (
            <select
              value={unidadeSel}
              onChange={(e) => setUnidadeSel(e.target.value)}
              style={{ maxWidth: 220 }}
            >
              <option value="">Todas as unidades</option>
              {unidadesMaster
                .filter((u) => u.status === "aprovada")
                .map((u) => (
                  <option key={u.id} value={u.id}>{u.nome}</option>
                ))}
            </select>
          )}
          <Link to="/agenda" className="btn btn-primario">Agenda interna</Link>
          <span className="status-sync">
            {carregando ? "Atualizando..." : ultimaSync ? `Atualizado às ${ultimaSync}` : ""}
          </span>
          <button className="btn" onClick={sincronizarAgora} disabled={carregando}>
            {carregando ? "..." : "Atualizar"}
          </button>
          <BotaoTema />
          <button className="btn btn-fantasma" onClick={sair}>Sair</button>
        </div>
      </div>

      {erros.length > 0 && (
        <div className="aviso erro">
          Não consegui ler {erros.length} planilha(s):
          <ul style={{ margin: "6px 0 0 18px" }}>
            {erros.map((e, i) => (<li key={i}><strong>{e.unidade}:</strong> {e.erro}</li>))}
          </ul>
        </div>
      )}

      <div className="resumo-hoje">
        <div className="resumo-item">
          <span className="resumo-num">{visitasHoje}</span>
          <span className="resumo-txt">visita(s) programada(s) hoje</span>
        </div>
        <div className="resumo-sep" />
        <div className="resumo-item">
          <span className="resumo-num">{agendadosHoje}</span>
          <span className="resumo-txt">agendamento(s) feito(s) hoje</span>
        </div>
      </div>

      <div className="modos">
        <button className={`modo ${modo === "agendamentos" ? "ativo" : ""}`} onClick={() => setModo("agendamentos")}>
          <span className="modo-titulo">Agendamentos feitos</span>
          <span className="modo-sub">produtividade de quem agenda · Data de Contato</span>
        </button>
        <button className={`modo ${modo === "visitas" ? "ativo" : ""}`} onClick={() => setModo("visitas")}>
          <span className="modo-titulo">Visitas programadas</span>
          <span className="modo-sub">quem vem nos visitar · Data que virá</span>
        </button>
      </div>

      <div className="filtros">
        {filtros.map((f) => (
          <button key={f.chave} className={`chip ${periodo === f.chave ? "ativo" : ""}`} onClick={() => setPeriodo(f.chave)}>
            {f.rotulo}
          </button>
        ))}
      </div>

      {modo === "agendamentos" ? (
        <>
          <div className="kpis">
            <div className="kpi suave"><div className="rotulo">Total agendados no período</div><div className="num">{totalPeriodo}</div></div>
            <div className="kpi"><div className="rotulo">Agendados nos últimos 7 dias</div><div className="num">{total7}</div></div>
            <div className="kpi"><div className="rotulo">Agendados hoje</div><div className="num">{totalHoje}</div></div>
          </div>
          <div className="kpis">
            <div className="kpi">
              <div className="rotulo">Agendados que compareceram no período</div>
              <div className="num">{compareceram}</div>
            </div>
            <div className="kpi">
              <div className="rotulo">Clientes convertidos no período</div>
              <div className="num">{matriculas}</div>
            </div>
            <div className="kpi suave"><div className="rotulo">Média agendamentos por dia</div><div className="num">{media}</div></div>
          </div>
        </>
      ) : (
        <>
          <div className="kpis">
            <div className="kpi suave"><div className="rotulo">Total de visitas no período</div><div className="num">{totalPeriodo}</div></div>
            <div className="kpi">
              <div className="rotulo">Compareceram no período</div>
              <div className="num">{compareceram}</div>
            </div>
            <div className="kpi">
              <div className="rotulo">Clientes convertidos no período</div>
              <div className="num">{matriculas}</div>
            </div>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="rotulo">Visitas próximos 7 dias</div><div className="num">{total7}</div></div>
            <div className="kpi"><div className="rotulo">Visitas hoje</div><div className="num">{totalHoje}</div></div>
            <div className="kpi suave"><div className="rotulo">Média de visitas por dia</div><div className="num">{media}</div></div>
          </div>
        </>
      )}

      <div className="grid-2">
        <div className="painel">
          <h3>{textos.graficoTitulo}</h3>
          {serie.length === 0 ? (
            <div className="aviso vazio">Sem registros no período selecionado.</div>
          ) : (
            <div className="grafico">
              {serie.map((s, i) => (
                <div key={i} className="barra-col">
                  <span className="barra-valor">{s.qtd}</span>
                  <div className="barra" style={{ height: `${(s.qtd / maxSerie) * 100}%` }} />
                  <span className="barra-label">{s.rotulo}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="painel">
          <h3>Por unidade</h3>
          {porUnidade.length === 0 ? (
            <div className="aviso vazio">Nenhuma unidade com dados.</div>
          ) : (
            porUnidade.map((u) => (
              <div key={u.unidade} className="dist-item">
                <div className="dist-topo">
                  <span>{u.unidade}</span>
                  <span className="qtd">{u.qtd}</span>
                </div>
                <div className="dist-trilho">
                  <div className="dist-preenchido" style={{ width: `${(u.qtd / maxUnidade) * 100}%` }} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="painel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>Visitas do dia / próximas</h3>
          <button className="btn btn-primario" onClick={() => setExportarAberto(true)}>
            Exportar Excel
          </button>
        </div>

        {exportarAberto && (
          <div
            onClick={() => setExportarAberto(false)}
            style={{ position: "fixed", inset: 0, background: "color-mix(in srgb, var(--texto) 45%, transparent)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16 }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ background: "var(--card)", border: "1px solid var(--borda)", borderRadius: 12, padding: 20, width: "100%", maxWidth: 460, color: "var(--texto)", boxShadow: "var(--sombra)" }}
            >
              <h3 style={{ marginTop: 0, marginBottom: 14 }}>Exportar visitas para Excel</h3>
              <div style={{ display: "grid", gap: 12 }}>
                <div className="campo">
                  <label>Unidade</label>
                  <select value={expUnidade} onChange={(e) => setExpUnidade(e.target.value)}>
                    <option value="__todas__">Todas as unidades (geral)</option>
                    {unidadesDisponiveis.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div className="campo">
                    <label>Data de (visita)</label>
                    <input type="date" value={expDe} onChange={(e) => setExpDe(e.target.value)} />
                  </div>
                  <div className="campo">
                    <label>Data até (visita)</label>
                    <input type="date" value={expAte} onChange={(e) => setExpAte(e.target.value)} />
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "var(--texto-fraco)" }}>
                  Dica: para exportar um único dia, preencha "de" e "até" com a mesma data. Deixe em branco para não limitar.
                </div>
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 6 }}>
                  <button className="btn btn-fantasma" onClick={() => setExportarAberto(false)}>Cancelar</button>
                  <button className="btn btn-primario" onClick={exportarExcel}>Baixar .xlsx</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {recentes.length === 0 ? (
          <div className="aviso vazio">Nada para mostrar neste período.</div>
        ) : (
          <div className="tabela-wrap">
            <table>
              <thead>
                <tr>
                  <th>Visita programada</th>
                  <th>Horário</th>
                  <th>Contato (agendado em)</th>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>Idade</th>
                  <th>Unidade</th>
                  <th>Compareceu</th>
                </tr>
              </thead>
              <tbody>
                {recentes.map((a) => {
                  const compareceu = a.compareceu.trim();
                  const ehSim = /^(sim|s|x|ok|1|true|comparec)/i.test(compareceu);
                  return (
                    <tr key={a.id}>
                      <td>{formatarDataBR(a.data)}</td>
                      <td>{a.hora || "—"}</td>
                      <td>{formatarDataBR(a.dataContato)}</td>
                      <td>{a.nome}</td>
                      <td>{a.telefone || "—"}</td>
                      <td>{a.idade || "—"}</td>
                      <td>{a.unidade}</td>
                      <td>{compareceu ? <span className={`pill ${ehSim ? "sim" : ""}`}>{compareceu}</span> : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="painel">
        <h3>Planilhas (fontes CSV)</h3>
        <form onSubmit={adicionarUnidade} className="form-linha">
          <div className="campo">
            <label>Nome da unidade</label>
            <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Unidade Centro" />
          </div>
          <div className="campo">
            <label>Link CSV publicado</label>
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://docs.google.com/.../pub?...&output=csv" />
          </div>
          <div className="campo">
            <label>Nome da aba</label>
            <input type="text" value={aba} onChange={(e) => setAba(e.target.value)} placeholder="Ex: Agendamentos" />
          </div>
          <button type="submit" className="btn btn-primario" disabled={salvando}>
            {salvando ? "Salvando..." : "Adicionar"}
          </button>
        </form>
        {erroForm && <div className="aviso erro">{erroForm}</div>}

        <div className="lista-fontes">
          {fontes.length === 0 ? (
            <div className="aviso vazio">
              Nenhuma unidade cadastrada ainda. Adicione o link CSV publicado de cada planilha acima.
            </div>
          ) : (
            fontes.map((f) => (
              <div key={f.id} className="fonte-item">
                <div className="info">
                  <div className="nome">
                    {f.nome} {f.aba && <span style={{ color: "var(--texto-fraco)", fontWeight: 400 }}>· aba: {f.aba}</span>}
                  </div>
                  <div className="url">{f.url}</div>
                </div>
                <button className="btn btn-perigo" onClick={() => removerUnidade(f.id)}>Remover</button>
              </div>
            ))
          )}
        </div>
      </div>

      <PainelGoogle aoMudar={sincronizarAgora} />
      {ctx?.papel === "master" && <PainelUnidades aoMudar={carregarContexto} />}
    </div>
  );
}
