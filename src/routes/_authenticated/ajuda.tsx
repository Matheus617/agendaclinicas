import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { meuContexto } from "@/lib/conta.functions";
import type { Contexto } from "@/lib/types";
import { ARTIGOS, CATEGORIAS, artigosPara, pesquisar, trilhaDoArtigo, type Artigo } from "@/lib/ajuda/manual";
import { Ajuda, iniciarTrilha } from "@/components/Ajuda";
import { BotaoTema } from "@/components/BotaoTema";

export const Route = createFileRoute("/_authenticated/ajuda")({
  validateSearch: (s: Record<string, unknown>): { artigo?: string } => ({
    artigo: typeof s.artigo === "string" ? s.artigo : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Central de Ajuda · Manual de Utilização" },
      { name: "description", content: "Manual de utilização da plataforma de agendamentos: passo a passo de cada funcionalidade, com pesquisa." },
      { property: "og:title", content: "Central de Ajuda · Manual de Utilização" },
      { property: "og:description", content: "Passo a passo de cada funcionalidade da plataforma, com pesquisa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CentralAjuda,
});

function CentralAjuda() {
  const { artigo: artigoId } = Route.useSearch();
  const navigate = useNavigate();
  const fnCtx = useServerFn(meuContexto);
  const [ctx, setCtx] = useState<Contexto | null>(null);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState<string>("Primeiros passos");

  useEffect(() => {
    fnCtx().then(setCtx).catch(() => setCtx(null));
  }, [fnCtx]);

  const artigos = useMemo(() => artigosPara(ctx?.papel), [ctx?.papel]);
  const atual = artigos.find((a) => a.id === artigoId) ?? null;
  const resultados = useMemo(() => pesquisar(busca, artigos), [busca, artigos]);
  const categorias = CATEGORIAS.filter((c) => artigos.some((a) => a.categoria === c));

  useEffect(() => {
    if (atual) setCategoria(atual.categoria);
  }, [atual]);

  const abrir = (id: string) => {
    setBusca("");
    navigate({ to: "/ajuda", search: { artigo: id } });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const listaCategoria = artigos.filter((a) => a.categoria === categoria);

  return (
    <div className="container">
      <div className="topbar">
        <div>
          <div className="logo"><span className="bola" /> Central de Ajuda</div>
          <div className="subtitulo">Manual de utilização · encontre o passo a passo de cada função</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <Link to="/dashboard" className="btn btn-fantasma">Painel</Link>
          <Link to="/agenda" className="btn btn-fantasma">Agenda</Link>
          <BotaoTema />
          <button className="btn btn-primario" data-tour="ajuda-iniciar" onClick={() => void iniciarTrilha("principal")}>
            Iniciar tutorial
          </button>
          <Ajuda papel={ctx?.papel} />
        </div>
      </div>

      <div className="ajuda-busca" data-tour="ajuda-busca">
        <input
          className="entrada"
          type="search"
          placeholder="Pesquise o que deseja fazer. Ex.: como cadastrar um paciente?"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          aria-label="Pesquisar no manual"
          autoFocus
        />
      </div>

      {busca.trim() ? (
        <div className="painel">
          <h3>{resultados.length ? `${resultados.length} resultado(s) para "${busca}"` : `Nada encontrado para "${busca}"`}</h3>
          {!resultados.length && (
            <p className="subtitulo">Tente outras palavras, como "agendar", "cliente", "pagamento" ou "excel".</p>
          )}
          <div className="ajuda-lista">
            {resultados.slice(0, 12).map((a) => (
              <CartaoArtigo key={a.id} a={a} onAbrir={abrir} />
            ))}
          </div>
        </div>
      ) : (
        <div className="ajuda-grade">
          <nav className="painel ajuda-cats" aria-label="Categorias" data-tour="ajuda-cats">
            {categorias.map((c) => (
              <button
                key={c}
                data-tour={`ajuda-cat-${c}`}
                className={`ajuda-cat ${c === categoria ? "ativo" : ""}`}
                onClick={() => {
                  setCategoria(c);
                  navigate({ to: "/ajuda", search: {} });
                }}
              >
                {c}
                <span>{artigos.filter((a) => a.categoria === c).length}</span>
              </button>
            ))}
          </nav>
          <div>
            {atual ? (
              <ArtigoView a={atual} papel={ctx?.papel} onAbrir={abrir} />
            ) : (
              <div className="painel">
                <h3>{categoria}</h3>
                <div className="ajuda-lista">
                  {listaCategoria.map((a) => (
                    <CartaoArtigo key={a.id} a={a} onAbrir={abrir} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CartaoArtigo({ a, onAbrir }: { a: Artigo; onAbrir: (id: string) => void }) {
  return (
    <button className="ajuda-item" data-tour={`ajuda-item-${a.id}`} onClick={() => onAbrir(a.id)}>
      <span className="ajuda-item-cat">{a.categoria}</span>
      <strong>{a.titulo}</strong>
      <span>{a.descricao}</span>
    </button>
  );
}

function ArtigoView({ a, papel, onAbrir }: { a: Artigo; papel: Contexto["papel"] | undefined; onAbrir: (id: string) => void }) {
  const relacionados = ARTIGOS.filter((x) => x.categoria === a.categoria && x.id !== a.id && (!x.papeis || x.papeis.includes(papel ?? "unidade")));
  return (
    <article className="painel ajuda-artigo">
      <span className="ajuda-item-cat">{a.categoria}</span>
      <h2>{a.titulo}</h2>
      <p className="ajuda-desc">{a.descricao}</p>

      <h4>Quando utilizar</h4>
      <p>{a.quando}</p>

      <h4>Passo a passo</h4>
      <ol className="ajuda-passos" data-tour="ajuda-passos">
        {a.passos.map((p, i) => (
          <li key={i}><span>{i + 1}</span>{p}</li>
        ))}
      </ol>

      {trilhaDoArtigo(a) && (
        <div className="ajuda-visual">
          <div>
            <strong>Referência visual</strong>
            <p>O sistema leva você até a função e mostra, passo a passo, cada botão e campo na tela real.</p>
          </div>
          <button className="btn btn-primario" data-tour="ajuda-mostrar" onClick={() => void iniciarTrilha(trilhaDoArtigo(a)!)}>
            Mostrar na tela
          </button>
        </div>
      )}

      {!!a.observacoes?.length && (
        <>
          <h4>Observações importantes</h4>
          <ul className="ajuda-obs">{a.observacoes.map((o, i) => <li key={i}>{o}</li>)}</ul>
        </>
      )}

      {!!a.problemas?.length && (
        <>
          <h4>Problemas comuns</h4>
          {a.problemas.map((p, i) => (
            <details key={i} className="ajuda-prob">
              <summary>{p.problema}</summary>
              <p>{p.solucao}</p>
            </details>
          ))}
        </>
      )}

      {!!relacionados.length && (
        <>
          <h4>Veja também</h4>
          <div className="filtros">
            {relacionados.map((r) => (
              <button key={r.id} className="chip" onClick={() => onAbrir(r.id)}>{r.titulo}</button>
            ))}
          </div>
        </>
      )}
    </article>
  );
}
