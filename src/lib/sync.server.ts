import { extrairAgendamentos } from "./csv";
import { buscarAgendamentosDoCalendario, CONECTOR } from "./google.server";
import { getConnectionKeyForUser } from "@/server/appUserConnections.server";
import type { Agendamento } from "./types";

export async function buscarCsv(url: string): Promise<string> {
  const sep = url.includes("?") ? "&" : "?";
  const urlBust = `${url}${sep}_=${Date.now()}`;
  const resp = await fetch(urlBust, {
    redirect: "follow",
    cache: "no-store",
    headers: {
      "User-Agent": "painel-agendamentos/1.0",
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
    },
  });
  if (!resp.ok) throw new Error(`A planilha respondeu com status ${resp.status}`);
  return resp.text();
}

export async function agendamentosDePlanilhas(
  fontes: { nome: string; url: string }[],
  agendamentos: Agendamento[],
  erros: { unidade: string; erro: string }[],
) {
  await Promise.all(
    fontes.map(async (f) => {
      try {
        const csv = await buscarCsv(f.url);
        agendamentos.push(...extrairAgendamentos(csv, f.nome));
      } catch (e) {
        erros.push({
          unidade: f.nome,
          erro: e instanceof Error ? e.message : "Erro desconhecido ao ler a planilha",
        });
      }
    }),
  );
}

export async function agendamentosDoGoogle(
  agendas: { calendar_id: string; nome: string; user_id: string }[],
  agendamentos: Agendamento[],
  erros: { unidade: string; erro: string }[],
) {
  const chaves = new Map<string, string | null>();
  for (const agenda of agendas) {
    try {
      if (!chaves.has(agenda.user_id)) {
        chaves.set(agenda.user_id, await getConnectionKeyForUser(agenda.user_id, CONECTOR));
      }
      const chave = chaves.get(agenda.user_id);
      if (!chave) {
        erros.push({ unidade: agenda.nome, erro: "Conta Google desconectada. Conecte novamente." });
        continue;
      }
      agendamentos.push(
        ...(await buscarAgendamentosDoCalendario(chave, agenda.calendar_id, agenda.nome)),
      );
    } catch (e) {
      erros.push({
        unidade: agenda.nome,
        erro: e instanceof Error ? e.message : "Erro desconhecido ao ler a agenda Google",
      });
    }
  }
}