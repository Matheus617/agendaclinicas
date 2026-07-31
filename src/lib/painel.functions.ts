import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { carregarContexto, unidadesVisiveis } from "./conta.server";
import { ETAPA_ROTULO, type Agendamento, type Etapa, type SyncResposta } from "./types";

type LinhaVisita = {
  id: string;
  unidade_id: string;
  data: string | null;
  hora_inicio: string | null;
  etapa: Etapa;
  created_at: string;
  pacientes: { nome: string | null; telefone: string | null; idade: string | null } | null;
  unidades: { nome: string | null } | null;
};

/** Carrega as visitas internas do sistema (sem planilhas externas). */
export const carregarPainel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input?: { unidadeId?: string | null }) => input ?? {})
  .handler(async ({ data: entrada, context }): Promise<SyncResposta> => {
    const ctx = await carregarContexto(context.supabase, context.userId, "");
    const ids = await unidadesVisiveis(context.supabase, ctx, entrada?.unidadeId ?? null);
    if (ids.length === 0) {
      return { syncedAt: new Date().toISOString(), agendamentos: [], erros: [] };
    }

    const { data, error } = await context.supabase
      .from("visitas")
      .select(
        "id, unidade_id, data, hora_inicio, etapa, created_at, pacientes:paciente_id (nome, telefone, idade), unidades:unidade_id (nome)",
      )
      .in("unidade_id", ids)
      .order("data", { ascending: true });
    if (error) throw new Error(error.message);

    const agendamentos: Agendamento[] = ((data || []) as unknown as LinhaVisita[]).map((v) => {
      const etapa = (v.etapa || "contato") as Etapa;
      const compareceu =
        etapa === "compareceu" || etapa === "fechado" ? "Sim" : etapa === "faltou" ? "Não" : "";
      return {
        id: v.id,
        unidade: v.unidades?.nome || "Unidade",
        nome: v.pacientes?.nome || "Sem nome",
        telefone: v.pacientes?.telefone || "",
        idade: v.pacientes?.idade || "",
        data: v.data,
        hora: v.hora_inicio || "",
        dataContato: v.created_at ? v.created_at.slice(0, 10) : null,
        compareceu,
        status: etapa === "fechado" ? "Convertido" : ETAPA_ROTULO[etapa] || "",
      };
    });

    return { syncedAt: new Date().toISOString(), agendamentos, erros: [] };
  });
