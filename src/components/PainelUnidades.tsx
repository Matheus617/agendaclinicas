import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  criarUnidadeComAdmin,
  definirStatusUnidade,
  listarUnidades,
  removerUnidade,
} from "@/lib/conta.functions";
import type { Unidade } from "@/lib/types";

const ROTULO: Record<string, string> = {
  pendente: "Aguardando aprovação",
  aprovada: "Aprovada",
  recusada: "Recusada",
};

export function PainelUnidades({ aoMudar }: { aoMudar: () => void }) {
  const fnListar = useServerFn(listarUnidades);
  const fnStatus = useServerFn(definirStatusUnidade);
  const fnRemover = useServerFn(removerUnidade);
  const fnCriar = useServerFn(criarUnidadeComAdmin);

  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [novo, setNovo] = useState({ nome: "", email: "", senha: "", copiarDe: "" });

  const carregar = useCallback(async () => {
    try {
      setUnidades(await fnListar());
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar as unidades.");
    }
  }, [fnListar]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function acao(fn: () => Promise<unknown>) {
    setErro("");
    setOcupado(true);
    try {
      await fn();
      await carregar();
      aoMudar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir a ação.");
    } finally {
      setOcupado(false);
    }
  }

  async function criar() {
    setAviso("");
    await acao(async () => {
      await fnCriar({
        data: {
          nome: novo.nome,
          email: novo.email,
          senha: novo.senha,
          copiarDeUnidadeId: novo.copiarDe || null,
        },
      });
      setNovo({ nome: "", email: "", senha: "", copiarDe: "" });
      setAviso("Unidade criada e liberada para acesso.");
    });
  }

  return (
    <div className="painel" data-tour="painel-unidades">
      <h3>Unidades cadastradas</h3>
      {erro && <div className="aviso erro">{erro}</div>}
      {aviso && <div className="aviso">{aviso}</div>}

      <details style={{ marginBottom: 12 }}>
        <summary className="btn">Nova unidade</summary>
        <div className="form-unidade">
          <div className="campo">
            <label>Nome da unidade</label>
            <input
              type="text"
              value={novo.nome}
              onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
              placeholder="Ex.: Estrela Vitta"
            />
          </div>
          <div className="campo">
            <label>E-mail do administrador</label>
            <input
              type="email"
              value={novo.email}
              onChange={(e) => setNovo({ ...novo, email: e.target.value })}
            />
          </div>
          <div className="campo">
            <label>Senha inicial</label>
            <input
              type="text"
              value={novo.senha}
              onChange={(e) => setNovo({ ...novo, senha: e.target.value })}
            />
          </div>
          <div className="campo">
            <label>Copiar base de</label>
            <select
              value={novo.copiarDe}
              onChange={(e) => setNovo({ ...novo, copiarDe: e.target.value })}
            >
              <option value="">Começar vazia</option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn btn-primario" style={{ marginTop: 10 }} disabled={ocupado} onClick={criar}>
          Criar unidade
        </button>
      </details>

      {unidades.length === 0 ? (
        <div className="aviso vazio">Nenhuma unidade cadastrada até agora.</div>
      ) : (
        <table className="tabela">
          <thead>
            <tr><th>Unidade</th><th>Responsável</th><th>Situação</th><th /></tr>
          </thead>
          <tbody>
            {unidades.map((u) => (
              <tr key={u.id}>
                <td>{u.nome}</td>
                <td>{u.responsavel || "—"}</td>
                <td>{ROTULO[u.status] || u.status}</td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  {u.status !== "aprovada" && (
                    <button
                      className="btn btn-primario"
                      disabled={ocupado}
                      onClick={() => acao(() => fnStatus({ data: { id: u.id, status: "aprovada" } }))}
                    >
                      Aprovar
                    </button>
                  )}
                  {u.status !== "recusada" && (
                    <button
                      className="btn"
                      style={{ marginLeft: 6 }}
                      disabled={ocupado}
                      onClick={() => acao(() => fnStatus({ data: { id: u.id, status: "recusada" } }))}
                    >
                      Recusar
                    </button>
                  )}
                  <button
                    className="btn btn-fantasma"
                    style={{ marginLeft: 6 }}
                    disabled={ocupado}
                    onClick={() => {
                      if (confirm(`Remover a unidade ${u.nome}?`)) acao(() => fnRemover({ data: { id: u.id } }));
                    }}
                  >
                    Remover
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}