import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { waitForOAuthCompletion } from "@/lib/appUserConnectorClient";
import {
  conectarGoogleAgenda,
  desconectarGoogle,
  listarCalendariosGoogle,
  removerAgendaGoogle,
  salvarAgendaGoogle,
  statusGoogle,
} from "@/lib/google.functions";
import type { AgendaGoogle, CalendarioGoogle } from "@/lib/types";

const CONECTOR = "google_calendar";

export function PainelGoogle({ aoMudar }: { aoMudar: () => void }) {
  const fnStatus = useServerFn(statusGoogle);
  const fnConectar = useServerFn(conectarGoogleAgenda);
  const fnDesconectar = useServerFn(desconectarGoogle);
  const fnCalendarios = useServerFn(listarCalendariosGoogle);
  const fnSalvar = useServerFn(salvarAgendaGoogle);
  const fnRemover = useServerFn(removerAgendaGoogle);

  const [conectado, setConectado] = useState(false);
  const [disponivel, setDisponivel] = useState(true);
  const [agendas, setAgendas] = useState<AgendaGoogle[]>([]);
  const [calendarios, setCalendarios] = useState<CalendarioGoogle[]>([]);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const s = await fnStatus();
      setConectado(s.conectado);
      setDisponivel(s.disponivel);
      setAgendas(s.agendas);
      if (s.conectado) {
        setCalendarios(await fnCalendarios());
      } else {
        setCalendarios([]);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao verificar a conexão Google.");
    }
  }, [fnStatus, fnCalendarios]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function conectar() {
    setErro("");
    const popup = window.open("", "google-oauth", "width=600,height=720");
    if (!popup) {
      setErro("O navegador bloqueou a janela. Libere pop-ups e tente de novo.");
      return;
    }
    setOcupado(true);
    try {
      const { authorizationUrl } = await fnConectar();
      const conclusao = waitForOAuthCompletion(popup, CONECTOR);
      popup.location.href = authorizationUrl;
      await conclusao;
      await carregar();
      aoMudar();
    } catch (e) {
      popup.close();
      setErro(e instanceof Error ? e.message : "Não foi possível conectar ao Google.");
    } finally {
      setOcupado(false);
    }
  }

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

  const usadas = new Set(agendas.map((a) => a.calendar_id));

  return (
    <div className="painel">
      <h3>Agenda Google</h3>
      {!disponivel ? (
        <div className="aviso vazio">
          A integração com o Google Agenda ainda não foi liberada para este projeto.
        </div>
      ) : (
        <>
          {erro && <div className="aviso erro">{erro}</div>}
          {!conectado ? (
            <>
              <p className="subtitulo" style={{ marginTop: 0 }}>
                Conecte a conta Google da unidade para trazer os eventos da agenda direto para o painel.
              </p>
              <button className="btn btn-primario" onClick={conectar} disabled={ocupado}>
                {ocupado ? "Conectando..." : "Conectar conta Google"}
              </button>
            </>
          ) : (
            <>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                <button className="btn" onClick={conectar} disabled={ocupado}>Reconectar</button>
                <button
                  className="btn btn-fantasma"
                  onClick={() => acao(() => fnDesconectar())}
                  disabled={ocupado}
                >
                  Desconectar
                </button>
              </div>

              {agendas.length > 0 && (
                <table className="tabela">
                  <thead><tr><th>Agenda usada no painel</th><th /></tr></thead>
                  <tbody>
                    {agendas.map((a) => (
                      <tr key={a.id}>
                        <td>{a.nome}</td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            className="btn btn-fantasma"
                            disabled={ocupado}
                            onClick={() => acao(() => fnRemover({ data: { id: a.id } }))}
                          >
                            Remover
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <div className="campo" style={{ marginTop: 12 }}>
                <label>Adicionar agenda</label>
                <select
                  disabled={ocupado}
                  value=""
                  onChange={(e) => {
                    const cal = calendarios.find((c) => c.id === e.target.value);
                    if (cal) acao(() => fnSalvar({ data: { calendarId: cal.id, nome: cal.nome } }));
                  }}
                >
                  <option value="">Selecione uma agenda...</option>
                  {calendarios
                    .filter((c) => !usadas.has(c.id))
                    .map((c) => (
                      <option key={c.id} value={c.id}>{c.nome}</option>
                    ))}
                </select>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}