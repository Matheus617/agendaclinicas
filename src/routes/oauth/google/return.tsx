import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { concluirConexaoGoogle } from "@/lib/google.functions";

export const Route = createFileRoute("/oauth/google/return")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Conectando Google Agenda" },
      { name: "description", content: "Finalizando a conexão da sua conta Google com o painel." },
      { property: "og:title", content: "Conectando Google Agenda" },
      { property: "og:description", content: "Finalizando a conexão da sua conta Google com o painel." },
    ],
  }),
  component: RetornoOAuth,
});

const CONECTOR = "google_calendar";

function RetornoOAuth() {
  const [mensagem, setMensagem] = useState("Concluindo conexão...");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const avisar = (type: "appUserConnectorOAuthComplete" | "appUserConnectorOAuthFailed") => {
      window.opener?.postMessage({ type, connectorId: CONECTOR }, window.location.origin);
      window.close();
    };
    if (params.get("success") !== "true") {
      setMensagem(params.get("error") ?? "A autorização não foi concluída.");
      avisar("appUserConnectorOAuthFailed");
      return;
    }
    const code = params.get("code");
    if (!code) {
      if (params.get("offline_access_allowed") === "false") {
        avisar("appUserConnectorOAuthComplete");
        return;
      }
      setMensagem("A autorização terminou sem código de troca.");
      avisar("appUserConnectorOAuthFailed");
      return;
    }
    void concluirConexaoGoogle({ data: { code } })
      .then(() => avisar("appUserConnectorOAuthComplete"))
      .catch(() => {
        setMensagem("Não foi possível concluir a conexão.");
        avisar("appUserConnectorOAuthFailed");
      });
  }, []);

  return (
    <div className="login-tela">
      <div className="login-card">
        <div className="subtitulo">{mensagem}</div>
      </div>
    </div>
  );
}