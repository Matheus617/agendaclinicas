import { extrairAgendamentos } from "./csv";
import { ehLinkAgenda, extrairAgendamentosDoIcs, normalizarLinkAgenda } from "./ics";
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
      if (ehLinkAgenda(agenda.calendar_id)) {
        const url = normalizarLinkAgenda(agenda.calendar_id);
        if (!url) {
          erros.push({ unidade: agenda.nome, erro: "O link da agenda Google não é válido." });
          continue;
        }
        const resp = await fetch(url, { cache: "no-store" });
        if (!resp.ok) {
          erros.push({
            unidade: agenda.nome,
            erro:
              resp.status === 404
                ? "Agenda não encontrada. Confirme se ela está pública (Tornar disponível ao público)."
                : `A agenda Google respondeu com status ${resp.status}.`,
          });
          continue;
        }
        agendamentos.push(...extrairAgendamentosDoIcs(await resp.text(), agenda.nome));
        continue;
      }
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