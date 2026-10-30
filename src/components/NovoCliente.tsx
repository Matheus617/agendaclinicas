import { useMemo, useState } from "react";
import type { Paciente } from "@/lib/types";

export function mascaraTelefone(valor: string) {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Normaliza o nome para comparar grafias diferentes (Anna/Ana, Thereza/Tereza). */
export function chaveNome(nome: string) {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((p) =>
      p
        .replace(/ph/g, "f")
        .replace(/lh/g, "l")
        .replace(/nh/g, "n")
        .replace(/ch/g, "x")
        .replace(/h/g, "")
        .replace(/y/g, "i")
        .replace(/w/g, "v")
        .replace(/k/g, "c")
        .replace(/qu/g, "c")
        .replace(/q/g, "c")
        .replace(/z/g, "s")
        .replace(/ss/g, "s")
        .replace(/(.)\1+/g, "$1"),
    )
    .filter(Boolean)
    .join(" ");
}

function digitos(v?: string | null) {
  return (v || "").replace(/\D/g, "");
}

export type Suspeita = { paciente: Paciente; motivos: string[]; forte: boolean };

/** Encontra clientes que possam ser a mesma pessoa. */
export function possiveisDuplicados(
  pacientes: Paciente[],
  novo: { id?: string; nome: string; telefone?: string; data_nascimento?: string | null; email?: string },
): Suspeita[] {
  const chave = chaveNome(novo.nome);
  const partes = chave.split(" ").filter(Boolean);
  const tel = digitos(novo.telefone).slice(-8);
  const email = (novo.email || "").trim().toLowerCase();

  const achados: Suspeita[] = [];
  for (const p of pacientes) {
    if (novo.id && p.id === novo.id) continue;
    const motivos: string[] = [];
    const chaveP = chaveNome(p.nome);
    const partesP = chaveP.split(" ").filter(Boolean);

    const mesmoNome = chaveP === chave;
    const nomeParecido =
      mesmoNome ||
      (partes[0] && partesP[0] === partes[0] && (partes.length === 1 || partesP.at(-1) === partes.at(-1)));

    if (mesmoNome) motivos.push("mesmo nome (grafia equivalente)");
    else if (nomeParecido) motivos.push("nome muito parecido");

    const telP = digitos(p.telefone).slice(-8);
    if (tel.length >= 8 && telP === tel) motivos.push("mesmo telefone");

    if (novo.data_nascimento && p.data_nascimento === novo.data_nascimento)
      motivos.push("mesma data de nascimento");

    if (email && (p.email || "").trim().toLowerCase() === email) motivos.push("mesmo e-mail");

    if (motivos.length === 0) continue;
    const forte =
      motivos.includes("mesmo telefone") ||
      motivos.includes("mesmo e-mail") ||
      (Boolean(nomeParecido) && motivos.includes("mesma data de nascimento"));
    if (forte || nomeParecido) achados.push({ paciente: p, motivos, forte });
  }
  return achados.sort((a, b) => Number(b.forte) - Number(a.forte)).slice(0, 6);
}

export function NovoCliente({
  pacientes,
  onSalvar,
  onAbrirExistente,
  titulo = "Novo cliente",
}: {
  pacientes: Paciente[];
  onSalvar: (v: {
    nome: string;
    telefone?: string;
    email?: string;
    data_nascimento?: string | null;
    observacoes?: string;
  }) => Promise<void>;
  onAbrirExistente?: (id: string) => void;
  titulo?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState({ nome: "", telefone: "", data_nascimento: "", email: "", observacoes: "" });
  const [erro, setErro] = useState("");
  const [confirmado, setConfirmado] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const suspeitas = useMemo(
    () => (form.nome.trim().length >= 3 ? possiveisDuplicados(pacientes, form) : []),
    [pacientes, form],
  );

  function limpar() {
    setForm({ nome: "", telefone: "", data_nascimento: "", email: "", observacoes: "" });
    setErro("");
    setConfirmado(false);
  }

  async function salvar() {
    const nome = form.nome.trim();
    if (nome.split(" ").filter(Boolean).length < 2)
      return setErro("Informe nome e sobrenome — ajuda a evitar cadastros repetidos.");
    const tel = form.telefone.replace(/\D/g, "");
    if (tel.length < 10 && !form.data_nascimento)
      return setErro("Para conferir se o cliente já existe, informe o telefone com DDD ou a data de nascimento.");
    if (suspeitas.length > 0 && !confirmado)
      return setErro("Confira os cadastros parecidos abaixo e marque que é realmente outra pessoa.");
    setErro("");
    setSalvando(true);
    try {
      await onSalvar({
        nome,
        telefone: form.telefone.trim(),
        email: form.email.trim(),
        data_nascimento: form.data_nascimento || null,
        observacoes: form.observacoes.trim(),
      });
      limpar();
      setAberto(false);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível cadastrar o cliente.");
    } finally {
      setSalvando(false);
    }
  }

  if (!aberto)
    return (
      <button className="btn btn-primario" data-tour="novo-cliente" onClick={() => setAberto(true)}>
        ➕ {titulo}
      </button>
    );

  return (
    <div style={{ marginTop: 10, minWidth: 0 }}>
      <div className="form-cliente" data-tour="novo-cliente-dados">
        <div className="campo">
          <label>Nome completo</label>
          <input
            className="entrada"
            placeholder="Nome e sobrenome"
            type="text"
            value={form.nome}
            onChange={(e) => { setForm({ ...form, nome: e.target.value }); setConfirmado(false); }}
          />
        </div>
        <div className="campo">
          <label>Telefone WhatsApp</label>
          <input
            className="entrada"
            inputMode="numeric"
            maxLength={16}
            value={form.telefone}
            onChange={(e) => { setForm({ ...form, telefone: mascaraTelefone(e.target.value) }); setConfirmado(false); }}
          />
        </div>
        <div className="campo">
          <label>Data de nascimento</label>
          <input
            className="entrada"
            type="date"
            value={form.data_nascimento}
            onChange={(e) => { setForm({ ...form, data_nascimento: e.target.value }); setConfirmado(false); }}
          />
        </div>
      </div>
      <div className="form-cliente">
        <div className="campo">
          <label>E-mail (opcional)</label>
          <input className="entrada" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="campo">
          <label>Observações (opcional)</label>
          <input
            className="entrada"
            value={form.observacoes}
            onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
          />
        </div>
      </div>

      {suspeitas.length > 0 && (
        <div className="aviso" style={{ marginTop: 8 }}>
          <strong>Possível cadastro repetido:</strong>
          <div className="lista" style={{ marginTop: 6 }}>
            {suspeitas.map((s) => (
              <div key={s.paciente.id} className="fonte-item">
                <div className="info">
                  <div className="nome">{s.paciente.nome}</div>
                  <div className="url">
                    {[s.paciente.telefone, s.paciente.data_nascimento, s.paciente.email]
                      .filter(Boolean)
                      .join(" · ") || "sem dados de contato"}
                    {" — "}
                    {s.motivos.join(", ")}
                  </div>
                </div>
                {onAbrirExistente && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => { onAbrirExistente(s.paciente.id); setAberto(false); limpar(); }}
                  >
                    Usar este
                  </button>
                )}
              </div>
            ))}
          </div>
          <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
            <input type="checkbox" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} />
            Conferi os dados: é realmente outra pessoa.
          </label>
        </div>
      )}

      {erro && <div className="aviso erro" style={{ marginTop: 8 }}>{erro}</div>}

      <div className="acoes-cliente">
        <button className="btn btn-fantasma" onClick={() => { setAberto(false); limpar(); }}>Cancelar</button>
        <button className="btn btn-primario" data-tour="novo-cliente-salvar" disabled={salvando} onClick={() => void salvar()}>
          {salvando ? "Salvando…" : "Cadastrar cliente"}
        </button>
      </div>
    </div>
  );
}
