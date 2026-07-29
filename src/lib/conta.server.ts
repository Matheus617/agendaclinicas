import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Contexto, Unidade } from "./types";

type Cliente = SupabaseClient<Database>;

export async function carregarContexto(
  supabase: Cliente,
  userId: string,
  email: string,
): Promise<Contexto> {
  const { data: papeis } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const papel = (papeis || []).some((p) => p.role === "master") ? "master" : "unidade";

  const { data: perfil } = await supabase
    .from("perfis")
    .select("unidade_id, unidades:unidade_id (id, nome, status)")
    .eq("user_id", userId)
    .maybeSingle();

  const u = (perfil as { unidades?: Unidade | null } | null)?.unidades ?? null;
  return { userId, email, papel, unidade: u ? { id: u.id, nome: u.nome, status: u.status } : null };
}

export async function exigirMaster(supabase: Cliente, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (!(data || []).some((p) => p.role === "master")) {
    throw new Error("Acesso restrito ao administrador principal.");
  }
}

export async function unidadesVisiveis(
  supabase: Cliente,
  ctx: Contexto,
  unidadeId?: string | null,
): Promise<string[]> {
  if (ctx.papel === "master") {
    if (unidadeId) return [unidadeId];
    const { data } = await supabase.from("unidades").select("id").eq("status", "aprovada");
    return (data || []).map((u) => u.id);
  }
  if (!ctx.unidade || ctx.unidade.status !== "aprovada") return [];
  return [ctx.unidade.id];
}