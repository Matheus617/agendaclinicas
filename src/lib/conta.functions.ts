import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { carregarContexto, exigirMaster } from "./conta.server";
import type { Contexto, Unidade } from "./types";

export const meuContexto = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Contexto> => {
    const email = (context.claims.email as string) || "";
    return carregarContexto(context.supabase, context.userId, email);
  });

export const registrarUnidade = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { nome: string }) => input)
  .handler(async ({ data, context }): Promise<Contexto> => {
    const nome = (data.nome || "").trim();
    if (nome.length < 2) throw new Error("Informe o nome da unidade.");

    const email = (context.claims.email as string) || "";
    const atual = await carregarContexto(context.supabase, context.userId, email);
    if (atual.unidade) return atual;

    const { data: unidade, error } = await context.supabase
      .from("unidades")
      .insert({ nome, status: "pendente", criado_por: context.userId })
      .select("id, nome, status")
      .single();
    if (error) throw new Error(error.message);

    const { error: erroPerfil } = await context.supabase
      .from("perfis")
      .upsert({ user_id: context.userId, email, nome: email, unidade_id: unidade.id });
    if (erroPerfil) throw new Error(erroPerfil.message);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: context.userId, role: "unidade" }, { onConflict: "user_id,role" });

    return { ...atual, unidade: unidade as Unidade };
  });

export const listarUnidades = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Unidade[]> => {
    await exigirMaster(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("unidades")
      .select("id, nome, status, created_at, perfis:perfis (email)")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((u) => ({
      id: u.id,
      nome: u.nome,
      status: u.status as Unidade["status"],
      created_at: u.created_at,
      responsavel: (u.perfis as { email: string | null }[] | null)?.[0]?.email ?? null,
    }));
  });

export const definirStatusUnidade = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; status: "aprovada" | "recusada" | "pendente" }) => input)
  .handler(async ({ data, context }) => {
    await exigirMaster(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("unidades")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removerUnidade = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    await exigirMaster(context.supabase, context.userId);
    const { error } = await context.supabase.from("unidades").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const criarUnidadeComAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { nome: string; email: string; senha: string; copiarDeUnidadeId?: string | null }) =>
      input,
  )
  .handler(async ({ data, context }) => {
    await exigirMaster(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { provisionarUnidade } = await import("./unidades.server");
    return provisionarUnidade(supabaseAdmin, {
      nome: data.nome,
      email: data.email,
      senha: data.senha,
      copiarDeUnidadeId: data.copiarDeUnidadeId ?? null,
    });
  });