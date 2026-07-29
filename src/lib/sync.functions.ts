import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { extrairAgendamentos } from "./csv";
import type { Agendamento, SyncResposta } from "./types";

async function buscarCsv(url: string): Promise<string> {
  const sep = url.includes("?") ? "&" : "?";
  const urlBust = `${url}${sep}_=${Date.now()}`;
  const resp = await fetch(urlBust, {
    redirect: "follow",
    cache: "no-store",
    headers: {
      "User-Agent": "painel-agendamentos/1.0",
      "Cache-Control": "no-cache",
      "Pragma": "no-cache",
    },
  });
  if (!resp.ok) throw new Error(`A planilha respondeu com status ${resp.status}`);
  return resp.text();
}


export const sincronizar = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SyncResposta> => {
    const { data: fontes, error } = await context.supabase
      .from("fontes")
      .select("nome, url")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);

    const agendamentos: Agendamento[] = [];
    const erros: { unidade: string; erro: string }[] = [];

    await Promise.all(
      (fontes || []).map(async (f: { nome: string; url: string }) => {
        try {
          const csv = await buscarCsv(f.url);
          agendamentos.push(...extrairAgendamentos(csv, f.nome));
        } catch (e) {
          erros.push({
            unidade: f.nome,
            erro: e instanceof Error ? e.message : "Erro desconhecido ao ler a planilha",
          });
        }
      })
    );

    return { syncedAt: new Date().toISOString(), agendamentos, erros };
  });
