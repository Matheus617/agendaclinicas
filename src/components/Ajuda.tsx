import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { etapasPara, type EtapaTour, type Papel, type Rota } from "@/lib/ajuda/tour";

type Status = "novo" | "em_andamento" | "concluido" | "pulado";
type Progresso = { status: Status; etapa: number; manual_visto: boolean };
type Estado = {
  userId: string | null;
  prog: Progresso | null;
  extra: { trilha: string; etapa: number } | null; // trilhas curtas do manual (não persistem etapa)
  ativo: boolean; // usuário está avançando: pode trocar de página
  saindo: Rota | null; // transição entre páginas em andamento
};

// Estado global (sobrevive à troca de página no cliente).
let estado: Estado = { userId: null, prog: null, extra: null, ativo: false, saindo: null };
const ouvintes = new Set<() => void>();
function setEstado(p: Partial<Estado>) {
  estado = { ...estado, ...p };
  ouvintes.forEach((f) => f());
}
const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};
const useEstado = () => useSyncExternalStore(assinar, () => estado, () => estado);

async function persistir(prog: Progresso, extra: Record<string, string> = {}) {
  setEstado({ prog });
  if (!estado.userId) return;
  await supabase.from("onboarding_progresso").upsert({
    user_id: estado.userId,
    status: prog.status,
    etapa: prog.etapa,
    manual_visto: prog.manual_visto,
    updated_at: new Date().toISOString(),
    ...extra,
  });
}

async function garantirUsuario() {
  if (estado.userId) return estado.userId;
  const { data } = await supabase.auth.getUser();
  if (data.user) setEstado({ userId: data.user.id });
  return data.user?.id ?? null;
}

/** Inicia o tutorial completo ("principal") ou uma trilha curta do manual. */
export async function iniciarTrilha(trilha: string) {
  if (!(await garantirUsuario())) return;
  if (trilha === "principal") {
    const base = estado.prog ?? { status: "novo" as Status, etapa: 0, manual_visto: false };
    setEstado({ extra: null, ativo: true });
    await persistir({ ...base, status: "em_andamento", etapa: 0 }, { iniciado_em: new Date().toISOString() });
  } else {
    setEstado({ extra: { trilha, etapa: 0 }, ativo: true });
  }
}

const NOME_PAGINA: Record<Rota, string> = {
  "/dashboard": "Painel inicial",
  "/agenda": "Agenda",
  "/financeiro": "Financeiro",
  "/ajuda": "Central de Ajuda",
};

export function Ajuda({ papel }: { papel: Papel | null | undefined }) {
  const navigate = useNavigate();
  const rota = useRouterState({ select: (s) => s.location.pathname });
  const st = useEstado();

  // Carrega o progresso do usuário uma vez por sessão.
  useEffect(() => {
    let vivo = true;
    (async () => {
      const uid = await garantirUsuario();
      if (!uid || !vivo || estado.prog) return;
      const { data: row } = await supabase
        .from("onboarding_progresso")
        .select("status, etapa, manual_visto")
        .eq("user_id", uid)
        .maybeSingle();
      if (!vivo || estado.prog) return;
      if (!row) {
        setEstado({ ativo: true });
        await persistir({ status: "em_andamento", etapa: 0, manual_visto: false }, { iniciado_em: new Date().toISOString() });
      } else setEstado({ prog: { status: row.status as Status, etapa: row.etapa, manual_visto: row.manual_visto } });
    })();
    return () => {
      vivo = false;
    };
  }, []);

  const trilha = st.extra ? st.extra.trilha : st.prog?.status === "em_andamento" ? "principal" : null;
  const etapas = useMemo(() => (trilha ? etapasPara(papel, trilha) : []), [papel, trilha]);
  const idx = Math.min(st.extra ? st.extra.etapa : (st.prog?.etapa ?? 0), Math.max(0, etapas.length - 1));
  const etapa = trilha ? etapas[idx] : undefined;

  // Primeira visita à Central de Ajuda: guia rápido de como usá-la.
  useEffect(() => {
    if (rota !== "/ajuda" || !st.prog || st.prog.manual_visto || trilha || !papel) return;
    void persistir({ ...st.prog, manual_visto: true });
    setEstado({ extra: { trilha: "manual", etapa: 0 }, ativo: true });
  }, [rota, st.prog, trilha, papel]);

  // Etapa em outra página: transição suave e navegação.
  useEffect(() => {
    if (!etapa || etapa.rota === rota || !st.ativo) {
      if (etapa?.rota === rota && st.saindo) {
        const t = setTimeout(() => setEstado({ saindo: null }), 250);
        return () => clearTimeout(t);
      }
      return;
    }
    setEstado({ saindo: etapa.rota });
    const t = setTimeout(() => {
      if (etapa.rota === "/ajuda") navigate({ to: "/ajuda", search: {} as never });
      else navigate({ to: etapa.rota });
    }, 550);
    return () => clearTimeout(t);
  }, [etapa, rota, st.ativo, st.saindo, navigate]);

  const ir = useCallback(
    (novo: number) => {
      const n = Math.max(0, Math.min(novo, etapas.length - 1));
      if (estado.extra) setEstado({ extra: { ...estado.extra, etapa: n }, ativo: true });
      else if (estado.prog) {
        setEstado({ ativo: true });
        void persistir({ ...estado.prog, status: "em_andamento", etapa: n });
      }
    },
    [etapas.length],
  );

  const encerrar = useCallback(
    (status: "concluido" | "pulado") => {
      if (estado.extra) return setEstado({ extra: null, ativo: false, saindo: null });
      if (!estado.prog) return;
      setEstado({ ativo: false, saindo: null });
      const agora = new Date().toISOString();
      void persistir({ ...estado.prog, status, etapa: idx }, status === "concluido" ? { concluido_em: agora } : { pulado_em: agora });
    },
    [idx],
  );

  const naPagina = !!etapa && etapa.rota === rota;
  const mostrarTransicao = !!etapa && st.ativo && (etapa.rota !== rota || !!st.saindo);

  return (
    <>
      <Link to="/ajuda" className="btn btn-fantasma btn-ajuda" data-tour="ajuda" title="Central de Ajuda" aria-label="Central de Ajuda">
        ?
      </Link>
      {trilha === "principal" && !naPagina && !st.ativo && (
        <button className="tour-retomar" onClick={() => ir(idx)}>
          Continuar tutorial ({idx + 1}/{etapas.length})
        </button>
      )}
      {mostrarTransicao && etapa && etapa.rota !== rota && (
        <div className="tour-raiz">
          <div className="tour-veu" />
          <div className="tour-transicao">
            <span className="tour-spinner" />
            Abrindo {NOME_PAGINA[etapa.rota]}…
          </div>
        </div>
      )}
      {naPagina && etapa && (
        <Passeio
          etapa={etapa}
          indice={idx}
          total={etapas.length}
          curta={trilha !== "principal"}
          onVoltar={() => ir(idx - 1)}
          onProximo={() => (idx >= etapas.length - 1 ? encerrar("concluido") : ir(idx + 1))}
          onPular={() => encerrar("pulado")}
          onConcluir={() => encerrar("concluido")}
          onManual={() => {
            encerrar("concluido");
            navigate({ to: "/ajuda", search: {} as never });
          }}
          onSaibaMais={(artigo) => {
            setEstado({ ativo: false });
            navigate({ to: "/ajuda", search: { artigo } as never });
          }}
        />
      )}
    </>
  );
}

type Caixa = { top: number; left: number; width: number; height: number };
const achar = (id: string) => document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
function pulsar(el: HTMLElement) {
  el.classList.add("tour-clique");
  setTimeout(() => el.classList.remove("tour-clique"), 600);
}

function Passeio({
  etapa,
  indice,
  total,
  curta,
  onVoltar,
  onProximo,
  onPular,
  onConcluir,
  onManual,
  onSaibaMais,
}: {
  etapa: EtapaTour;
  indice: number;
  total: number;
  curta: boolean;
  onVoltar: () => void;
  onProximo: () => void;
  onPular: () => void;
  onConcluir: () => void;
  onManual: () => void;
  onSaibaMais: (artigo: string) => void;
}) {
  // Começa no centro da tela: ao chegar de outra página o destaque "voa" até o alvo.
  const [caixa, setCaixa] = useState<Caixa | null>(() =>
    typeof window === "undefined" ? null : { top: window.innerHeight / 2, left: window.innerWidth / 2, width: 0, height: 0 },
  );
  const [faltando, setFaltando] = useState(false);
  const [vp, setVp] = useState(() => ({ w: typeof window === "undefined" ? 1280 : window.innerWidth, h: typeof window === "undefined" ? 800 : window.innerHeight }));
  const [ocupado, setOcupado] = useState(false);
  const cartaoRef = useRef<HTMLDivElement>(null);
  const [altCartao, setAltCartao] = useState(220);
  const final = !curta && etapa.id === "fim";
  const ultimaCurta = curta && indice === total - 1;

  // Acompanha o alvo a cada quadro: posição sempre correta, mesmo com rolagem,
  // troca de aba, janelas abrindo ou conteúdo carregando.
  useEffect(() => {
    let vivo = true;
    let raf = 0;
    let rolou = false;
    const inicio = performance.now();
    setFaltando(false);

    const trocarAba = () => {
      if (!etapa.aba) return Promise.resolve();
      const chip = achar(`aba-${etapa.aba}`);
      if (chip && !chip.classList.contains("ativo")) {
        pulsar(chip);
        return new Promise<void>((r) =>
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent("tour-aba", { detail: etapa.aba }));
            r();
          }, 380),
        );
      }
      return Promise.resolve();
    };

    const loop = () => {
      if (!vivo) return;
      setVp((v) => (v.w === window.innerWidth && v.h === window.innerHeight ? v : { w: window.innerWidth, h: window.innerHeight }));
      let el = etapa.alvo ? achar(etapa.alvo) : null;
      if (el && etapa.pai && el.parentElement) el = el.parentElement;
      const r = el?.getBoundingClientRect();
      if (el && r && (r.width > 0 || r.height > 0)) {
        if (!rolou) {
          rolou = true;
          const fora = r.top < 70 || r.bottom > window.innerHeight - 40;
          if (fora) el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? "start" : "center", behavior: "smooth" });
        }
        const nova = { top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12 };
        setCaixa((c) =>
          c && Math.abs(c.top - nova.top) < 0.5 && Math.abs(c.left - nova.left) < 0.5 && Math.abs(c.width - nova.width) < 0.5 && Math.abs(c.height - nova.height) < 0.5
            ? c
            : nova,
        );
        setFaltando(false);
      } else if (!etapa.alvo || performance.now() - inicio > 1500) {
        setCaixa(null);
        if (etapa.alvo) setFaltando(true);
      }
      raf = requestAnimationFrame(loop);
    };
    void trocarAba().then(() => {
      if (vivo) raf = requestAnimationFrame(loop);
    });
    return () => {
      vivo = false;
      cancelAnimationFrame(raf);
    };
  }, [etapa]);

  useEffect(() => {
    if (cartaoRef.current) setAltCartao(cartaoRef.current.offsetHeight);
  });

  const avancar = useCallback(() => {
    if (ocupado) return;
    const alvo = etapa.clicar ? achar(etapa.clicar) : null;
    const jaAberto =
      (etapa.naoClicarSe && achar(etapa.naoClicarSe)) || alvo?.getAttribute("aria-expanded") === "true";
    if (!alvo || jaAberto) return onProximo();
    setOcupado(true);
    pulsar(alvo);
    setTimeout(() => {
      alvo.click();
      setTimeout(() => {
        setOcupado(false);
        onProximo();
      }, 250);
    }, 350);
  }, [etapa, onProximo, ocupado]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onPular();
      if (e.key === "ArrowRight") avancar();
      if (e.key === "ArrowLeft" && indice > 0) onVoltar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onPular, avancar, onVoltar, indice]);

  const movel = vp.w < 640;
  const LARG = Math.min(370, vp.w - 24);
  const temFoco = !!caixa && caixa.width > 0;
  let estilo: React.CSSProperties;
  if (movel) estilo = { left: 12, right: 12, bottom: 12 };
  else if (!temFoco) estilo = { left: vp.w / 2 - 220, top: Math.max(24, vp.h / 2 - altCartao / 2), width: 440 };
  else {
    const c = caixa!;
    const grande = c.height > vp.h * 0.45 || c.width > vp.w * 0.75;
    const abaixo = c.top + c.height + 14;
    const acima = c.top - 14 - altCartao;
    const left = Math.min(Math.max(12, c.left), vp.w - LARG - 12);
    if (!grande && abaixo + altCartao < vp.h - 12) estilo = { top: abaixo, left, width: LARG };
    else if (!grande && acima > 12) estilo = { top: acima, left, width: LARG };
    else estilo = { right: 20, bottom: 20, width: LARG };
  }

  return (
    <div className="tour-raiz" role="dialog" aria-modal="true" aria-labelledby="tour-titulo">
      {temFoco ? <div className="tour-foco" style={caixa!} /> : <div className="tour-veu" />}
      <div className="tour-cartao" style={estilo} ref={cartaoRef}>
        <div key={etapa.id} className="tour-conteudo">
          <div className="tour-topo">
            <span className="tour-passo">
              {curta ? "Passo" : "Etapa"} {indice + 1} de {total}
            </span>
            <button className="tour-x" onClick={onPular} aria-label="Fechar tutorial">×</button>
          </div>
          <div className="tour-barra"><span style={{ width: `${((indice + 1) / total) * 100}%` }} /></div>
          <h3 id="tour-titulo">{etapa.titulo}</h3>
          <p>{etapa.texto}</p>
          {faltando && etapa.ausente && <div className="aviso" style={{ marginBottom: 10 }}>{etapa.ausente}</div>}
          {etapa.artigo && !final && !curta && (
            <button className="tour-link" onClick={() => onSaibaMais(etapa.artigo!)}>Saiba mais no manual →</button>
          )}
        </div>
        <div className="tour-acoes">
          {final ? (
            <>
              <button className="btn" onClick={onManual}>Consultar manual</button>
              <button className="btn btn-primario" onClick={onConcluir}>Começar a utilizar</button>
            </>
          ) : ultimaCurta ? (
            <>
              {indice > 0 && <button className="btn" onClick={onVoltar}>Voltar</button>}
              <span style={{ flex: 1 }} />
              {etapa.rota !== "/ajuda" && <button className="btn" onClick={onManual}>Voltar ao manual</button>}
              <button className="btn btn-primario" onClick={onConcluir}>Concluir</button>
            </>
          ) : (
            <>
              <button className="btn btn-fantasma" onClick={onPular}>{curta ? "Fechar" : "Pular tutorial"}</button>
              <span style={{ flex: 1 }} />
              {indice > 0 && <button className="btn" onClick={onVoltar}>Voltar</button>}
              <button className="btn btn-primario" onClick={avancar} disabled={ocupado}>Próximo passo</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
