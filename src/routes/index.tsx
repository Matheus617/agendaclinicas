import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Entrar · Painel de Agendamentos" },
      { name: "description", content: "Acesso ao painel de controle de clientes e visitas programadas." },
      { property: "og:title", content: "Entrar · Painel de Agendamentos" },
      { property: "og:description", content: "Acesso ao painel de controle de clientes e visitas programadas." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        navigate({ to: "/dashboard", replace: true });
      } else {
        setVerificando(false);
      }
    });
  }, [navigate]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) {
      setErro("Email ou senha incorretos.");
      setCarregando(false);
      return;
    }
    navigate({ to: "/dashboard", replace: true });
  }

  if (verificando) return <div className="login-tela"><div className="subtitulo">Carregando...</div></div>;

  return (
    <div className="login-tela">
      <div className="login-card">
        <div className="logo"><span className="bola" /> Painel de Agendamentos</div>
        <h1>Entrar</h1>
        <p>Acesso restrito. Faça login para continuar.</p>

        <form onSubmit={entrar}>
          <div className="campo">
            <label>Email</label>
            <input type="text" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus placeholder="voce@exemplo.com" />
          </div>
          <div className="campo">
            <label>Senha</label>
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="••••••••" />
          </div>

          {erro && <div className="aviso erro">{erro}</div>}

          <button type="submit" className="btn btn-primario" style={{ width: "100%", marginTop: 8 }} disabled={carregando}>
            {carregando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
