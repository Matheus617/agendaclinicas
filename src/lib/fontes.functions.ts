import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { carregarContexto, unidadesVisiveis } from "./conta.server";
import type { Fonte } from "./types";

export const listarFontes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input?: { unidadeId?: string | null }) => input ?? {})
  .handler(async ({ data: entrada, context }): Promise<Fonte[]> => {
    const ctx = await carregarContexto(context.supabase, context.userId, "");
    const ids = await unidadesVisiveis(context.supabase, ctx, entrada?.unidadeId ?? null);
    if (ids.length === 0) return [];
    const { data, error } = await context.supabase
      .from("fontes")
      .select("id, nome, url, aba")
      .in("unidade_id", ids)
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as Fonte[];
  });

export const adicionarFonte = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { nome: string; url: string; aba: string; unidadeId?: string | null }) => input)
  .handler(async ({ data, context }): Promise<Fonte> => {
    const nome = (data.nome || "").trim();
    const url = (data.url || "").trim();
    const aba = (data.aba || "").trim();
    if (!nome || !url) throw new Error("Informe pelo menos o nome e o link CSV.");
    const { ehLinkGoogleCalendar } = await import("./ics");
    if (ehLinkGoogleCalendar(url)) {
      throw new Error(
        'Esse é um link do Google Agenda, não de planilha. Cadastre-o no painel "Agenda Google" logo abaixo.',
      );
    }
    if (!/output=csv/i.test(url) && !/\.csv/i.test(url)) {
      throw new Error("O link não parece ser um CSV publicado (esperado algo com output=csv).");
    }
    const ctx = await carregarContexto(context.supabase, context.userId, "");
    const unidadeId = ctx.papel === "master" ? (data.unidadeId ?? ctx.unidade?.id) : ctx.unidade?.id;
    if (!unidadeId) throw new Error("Selecione a unidade antes de cadastrar a planilha.");
    const { data: row, error } = await context.supabase
      .from("fontes")
      .insert({ user_id: context.userId, nome, url, aba, unidade_id: unidadeId })
      .select("id, nome, url, aba")
      .single();
    if (error) throw new Error(error.message);
    return row as Fonte;
  });

export const removerFonte = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("fontes").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
