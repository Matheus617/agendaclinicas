import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { definirStatusUnidade, listarUnidades, removerUnidade } from "@/lib/conta.functions";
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

  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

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

  return (
    <div className="painel">
      <h3>Unidades cadastradas</h3>
      {erro && <div className="aviso erro">{erro}</div>}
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