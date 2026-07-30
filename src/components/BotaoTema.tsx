import { useEffect, useState } from "react";

type Tema = "claro" | "escuro";
const CHAVE = "painel-tema";

function aplicar(tema: Tema) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", tema === "escuro");
}

export function BotaoTema() {
  const [tema, setTema] = useState<Tema | null>(null);

  useEffect(() => {
    const salvo = localStorage.getItem(CHAVE) as Tema | null;
    const inicial: Tema =
      salvo ??
      (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "escuro" : "claro");
    setTema(inicial);
    aplicar(inicial);
  }, []);

  function alternar() {
    const proximo: Tema = tema === "escuro" ? "claro" : "escuro";
    setTema(proximo);
    aplicar(proximo);
    localStorage.setItem(CHAVE, proximo);
  }

  return (
    <button
      type="button"
      className="btn btn-fantasma"
      onClick={alternar}
      aria-label={tema === "escuro" ? "Ativar tema claro" : "Ativar tema escuro"}
      title={tema === "escuro" ? "Tema claro" : "Tema escuro"}
      style={{ minWidth: 40 }}
    >
      {tema === "escuro" ? "☀" : "☾"}
    </button>
  );
}