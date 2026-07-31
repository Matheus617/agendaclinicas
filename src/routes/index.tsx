import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BotaoTema } from "@/components/BotaoTema";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Entrar · Painel de Agendamentos deClínicas" },
      { name: "description", content: "Acesso ao painel de controle de clientes e visitas programadas de Clínicas" },
      { property: "og:title", content: "Entrar · Painel de Agendamentos deClínicas" },
      { property: "og:description", content: "Acesso ao painel de controle de clientes e visitas programadas de Clínicas" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [aba, setAba] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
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
    setAviso("");
    setCarregando(true);
    if (aba === "criar") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) {
        setErro(error.message);
        setCarregando(false);
        return;
      }
      if (!data.session) {
        setAviso("Cadastro criado. Confirme o email enviado e depois faça login.");
        setCarregando(false);
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error) {
        setErro("Email ou senha incorretos.");
        setCarregando(false);
        return;
      }
    }
    navigate({ to: "/dashboard", replace: true });
  }

  async function entrarComGoogle() {
    setErro("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) setErro("Não foi possível iniciar o login com Google.");
  }

  if (verificando) return <div className="login-tela"><div className="subtitulo">Carregando...</div></div>;

  return (
    <div className="login-tela">
      <div className="login-card">
        <div className="logo" style={{ justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span className="bola" /> Painel de Agendamentos
          </span>
          <BotaoTema />
        </div>
        <h1>{aba === "entrar" ? "Entrar" : "Criar acesso da unidade"}</h1>
        <p>
          {aba === "entrar"
            ? "Cada unidade acessa apenas a própria agenda."
            : "Crie o acesso da sua unidade. O administrador aprova antes da liberação."}
        </p>

        <div className="filtros" style={{ marginBottom: 12 }}>
          <button type="button" className={`chip ${aba === "entrar" ? "ativo" : ""}`} onClick={() => setAba("entrar")}>Entrar</button>
          <button type="button" className={`chip ${aba === "criar" ? "ativo" : ""}`} onClick={() => setAba("criar")}>Cadastrar unidade</button>
        </div>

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
          {aviso && <div className="aviso">{aviso}</div>}

          <button type="submit" className="btn btn-primario" style={{ width: "100%", marginTop: 8 }} disabled={carregando}>
            {carregando ? "Aguarde..." : aba === "entrar" ? "Entrar" : "Criar acesso"}
          </button>
        </form>

        <button type="button" className="btn" style={{ width: "100%", marginTop: 10 }} onClick={entrarComGoogle}>
          Continuar com Google
        </button>
      </div>
    </div>
  );
}
