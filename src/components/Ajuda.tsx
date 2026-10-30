import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { etapasPara, type EtapaTour, type Papel } from "@/lib/ajuda/tour";

type Status = "novo" | "em_andamento" | "concluido" | "pulado";
type Progresso = { status: Status; etapa: number };

// Cache entre páginas (navegação no cliente) para não piscar nem repetir leitura.
let cache: { userId: string; prog: Progresso } | null = null;
// Quando true, o usuário está avançando ativamente: podemos trocar de página.
let ativo = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

async function salvar(userId: string, prog: Progresso, extra: Record<string, string> = {}) {
  cache = { userId, prog };
  avisar();
  await supabase.from("onboarding_progresso").upsert({
    user_id: userId,
    status: prog.status,
    etapa: prog.etapa,
    updated_at: new Date().toISOString(),
    ...extra,
  });
}

/** Inicia (ou reinicia) o tutorial a partir de uma etapa. Usado pela Central de Ajuda. */
export async function iniciarTutorial(etapaId?: string, papel?: Papel | null) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  const etapas = etapasPara(papel);
  const i = Math.max(0, etapaId ? etapas.findIndex((e) => e.id === etapaId) : 0);
  ativo = true;
  await salvar(data.user.id, { status: "em_andamento", etapa: i }, { iniciado_em: new Date().toISOString() });
}

export function Ajuda({ papel }: { papel: Papel | null | undefined }) {
  const navigate = useNavigate();
  const rota = useRouterState({ select: (s) => s.location.pathname });
  const etapas = useMemo(() => etapasPara(papel), [papel]);
  const [prog, setProg] = useState<Progresso | null>(cache?.prog ?? null);
  const [userId, setUserId] = useState<string | null>(cache?.userId ?? null);

  useEffect(() => {
    const f = () => setProg(cache?.prog ?? null);
    ouvintes.add(f);
    return () => void ouvintes.delete(f);
  }, []);

  // Carrega o progresso do usuário (uma vez por sessão).
  useEffect(() => {
    let vivo = true;
    (async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id;
      if (!uid || !vivo) return;
      setUserId(uid);
      if (cache?.userId === uid) return setProg(cache.prog);
      const { data: row } = await supabase
        .from("onboarding_progresso")
        .select("status, etapa")
        .eq("user_id", uid)
        .maybeSingle();
      if (!vivo) return;
      if (!row) {
        // Novo usuário: tutorial aparece automaticamente.
        ativo = true;
        await salvar(uid, { status: "em_andamento", etapa: 0 }, { iniciado_em: new Date().toISOString() });
      } else {
        cache = { userId: uid, prog: { status: row.status as Status, etapa: row.etapa } };
        setProg(cache.prog);
      }
    })();
    return () => {
      vivo = false;
    };
  }, []);

  const emAndamento = prog?.status === "em_andamento";
  const idx = Math.min(prog?.etapa ?? 0, etapas.length - 1);
  const etapa = emAndamento ? etapas[idx] : undefined;

  // Ao avançar para uma etapa de outra página, leva o usuário até lá.
  useEffect(() => {
    if (!etapa || etapa.rota === rota || !ativo) return;
    navigate({ to: etapa.rota });
  }, [etapa, rota, navigate]);

  const ir = useCallback(
    (novo: number) => {
      if (!userId) return;
      ativo = true;
      void salvar(userId, { status: "em_andamento", etapa: Math.max(0, Math.min(novo, etapas.length - 1)) });
    },
    [userId, etapas.length],
  );

  const encerrar = useCallback(
    (status: "concluido" | "pulado") => {
      if (!userId) return;
      ativo = false;
      const agora = new Date().toISOString();
      void salvar(userId, { status, etapa: idx }, status === "concluido" ? { concluido_em: agora } : { pulado_em: agora });
    },
    [userId, idx],
  );

  const naPagina = etapa && etapa.rota === rota;

  return (
    <>
      <Link to="/ajuda" className="btn btn-fantasma btn-ajuda" data-tour="ajuda" title="Central de Ajuda" aria-label="Central de Ajuda">
        ?
      </Link>
      {emAndamento && !naPagina && !ativo && (
        <button className="tour-retomar" onClick={() => ir(idx)}>
          Continuar tutorial ({idx + 1}/{etapas.length})
        </button>
      )}
      {naPagina && etapa && (
        <Passeio
          key="passeio"
          etapa={etapa}
          indice={idx}
          total={etapas.length}
          onVoltar={() => ir(idx - 1)}
          onProximo={() => (idx >= etapas.length - 1 ? encerrar("concluido") : ir(idx + 1))}
          onPular={() => encerrar("pulado")}
          onConcluir={() => encerrar("concluido")}
          onManual={() => {
            encerrar("concluido");
            navigate({ to: "/ajuda" });
          }}
          onSaibaMais={(artigo) => {
            ativo = false;
            navigate({ to: "/ajuda", search: { artigo } as never });
          }}
        />
      )}
    </>
  );
}

type Caixa = { top: number; left: number; width: number; height: number };

function Passeio({
  etapa,
  indice,
  total,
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
  onVoltar: () => void;
  onProximo: () => void;
  onPular: () => void;
  onConcluir: () => void;
  onManual: () => void;
  onSaibaMais: (artigo: string) => void;
}) {
  const [caixa, setCaixa] = useState<Caixa | null>(null);
  const [vp, setVp] = useState({ w: 1280, h: 800 });
  const final = etapa.id === "fim";

  // Troca a aba da agenda quando a etapa pede.
  useEffect(() => {
    if (etapa.aba) window.dispatchEvent(new CustomEvent("tour-aba", { detail: etapa.aba }));
  }, [etapa]);

  useLayoutEffect(() => {
    let el: Element | null = null;
    let tentativas = 0;
    let timer: ReturnType<typeof setTimeout>;
    const medir = () => {
      setVp({ w: window.innerWidth, h: window.innerHeight });
      if (!el) return setCaixa(null);
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return setCaixa(null);
      setCaixa({ top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12 });
    };
    const procurar = () => {
      if (!etapa.alvo) return medir();
      el = document.querySelector(`[data-tour="${etapa.alvo}"]`);
      if (el) {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        setTimeout(medir, 350);
        medir();
      } else if (tentativas++ < 30) {
        timer = setTimeout(procurar, 100);
      } else medir();
    };
    procurar();
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir, true);
    };
  }, [etapa]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onPular();
      if (e.key === "ArrowRight") onProximo();
      if (e.key === "ArrowLeft" && indice > 0) onVoltar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onPular, onProximo, onVoltar, indice]);

  const movel = vp.w < 640;
  const LARG = Math.min(360, vp.w - 24);
  let estilo: React.CSSProperties;
  if (movel || !caixa) {
    estilo = movel
      ? { left: 12, right: 12, bottom: 12 }
      : { left: vp.w / 2 - 220, top: Math.max(24, vp.h / 2 - 160), width: 440 };
  } else {
    const abaixo = caixa.top + caixa.height + 14;
    const cabeAbaixo = abaixo + 230 < vp.h;
    const left = Math.min(Math.max(12, caixa.left), vp.w - LARG - 12);
    estilo = cabeAbaixo
      ? { top: abaixo, left, width: LARG }
      : { top: Math.max(12, caixa.top - 14 - 230), left, width: LARG };
  }

  return (
    <div className="tour-raiz" role="dialog" aria-modal="true" aria-labelledby="tour-titulo">
      {caixa ? (
        <div className="tour-foco" style={caixa} />
      ) : (
        <div className="tour-veu" />
      )}
      <div className="tour-cartao" style={estilo} key={etapa.id}>
        <div className="tour-topo">
          <span className="tour-passo">
            Etapa {indice + 1} de {total}
          </span>
          <button className="tour-x" onClick={onPular} aria-label="Fechar tutorial">×</button>
        </div>
        <div className="tour-barra"><span style={{ width: `${((indice + 1) / total) * 100}%` }} /></div>
        <h3 id="tour-titulo">{etapa.titulo}</h3>
        <p>{etapa.texto}</p>
        {etapa.artigo && !final && (
          <button className="tour-link" onClick={() => onSaibaMais(etapa.artigo!)}>Saiba mais no manual →</button>
        )}
        <div className="tour-acoes">
          {final ? (
            <>
              <button className="btn" onClick={onManual}>Consultar manual</button>
              <button className="btn btn-primario" onClick={onConcluir}>Começar a utilizar</button>
            </>
          ) : (
            <>
              <button className="btn btn-fantasma" onClick={onPular}>Pular tutorial</button>
              <span style={{ flex: 1 }} />
              {indice > 0 && <button className="btn" onClick={onVoltar}>Voltar</button>}
              <button className="btn btn-primario" onClick={onProximo}>Próximo passo</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
