import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Fonte } from "./types";

export const listarFontes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Fonte[]> => {
    const { data, error } = await context.supabase
      .from("fontes")
      .select("id, nome, url, aba")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as Fonte[];
  });

export const adicionarFonte = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { nome: string; url: string; aba: string }) => input)
  .handler(async ({ data, context }): Promise<Fonte> => {
    const nome = (data.nome || "").trim();
    const url = (data.url || "").trim();
    const aba = (data.aba || "").trim();
    if (!nome || !url) throw new Error("Informe pelo menos o nome e o link CSV.");
    if (!/output=csv/i.test(url) && !/\.csv/i.test(url)) {
      throw new Error("O link não parece ser um CSV publicado (esperado algo com output=csv).");
    }
    const { data: row, error } = await context.supabase
      .from("fontes")
      .insert({ user_id: context.userId, nome, url, aba })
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
