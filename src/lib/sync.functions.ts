import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { carregarContexto, unidadesVisiveis } from "./conta.server";
import type { Agendamento, SyncResposta } from "./types";

export const sincronizar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input?: { unidadeId?: string | null }) => input ?? {})
  .handler(async ({ data: entrada, context }): Promise<SyncResposta> => {
    const { agendamentosDePlanilhas, agendamentosDoGoogle } = await import("./sync.server");

    const ctx = await carregarContexto(context.supabase, context.userId, "");
    const ids = await unidadesVisiveis(context.supabase, ctx, entrada?.unidadeId ?? null);
    const agendamentos: Agendamento[] = [];
    const erros: { unidade: string; erro: string }[] = [];
    if (ids.length === 0) {
      return { syncedAt: new Date().toISOString(), agendamentos, erros };
    }

    const [{ data: fontes, error }, { data: agendas }] = await Promise.all([
      context.supabase
        .from("fontes")
        .select("nome, url")
        .in("unidade_id", ids)
        .order("created_at", { ascending: true }),
      context.supabase
        .from("google_agendas")
        .select("calendar_id, nome, user_id")
        .in("unidade_id", ids),
    ]);
    if (error) throw new Error(error.message);

    await Promise.all([
      agendamentosDePlanilhas((fontes || []) as { nome: string; url: string }[], agendamentos, erros),
      agendamentosDoGoogle(
        (agendas || []) as { calendar_id: string; nome: string; user_id: string }[],
        agendamentos,
        erros,
      ),
    ]);

    return { syncedAt: new Date().toISOString(), agendamentos, erros };
  });
