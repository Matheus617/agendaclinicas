import type { Agendamento } from "./types";
import { icsDataHora } from "./horas";

/**
 * Converte um link de agenda Google (ICS público, link de incorporação
 * ou o próprio ID da agenda) na URL .ics que pode ser lida pelo servidor.
 */
function decodificarCid(cid: string): string | null {
  try {
    const base = cid.replace(/-/g, "+").replace(/_/g, "/");
    const pad = base + "=".repeat((4 - (base.length % 4)) % 4);
    const bin =
      typeof atob === "function"
        ? atob(pad)
        : Buffer.from(pad, "base64").toString("binary");
    const texto = decodeURIComponent(
      Array.from(bin, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join(""),
    ).trim();
    return /^[^\s@]+@[^\s@]+$/.test(texto) ? texto : null;
  } catch {
    return null;
  }
}

function icsDeId(id: string): string {
  return `https://calendar.google.com/calendar/ical/${encodeURIComponent(id)}/public/basic.ics`;
}

export function normalizarLinkAgenda(valor: string): string | null {
  const bruto = (valor || "").trim();
  if (!bruto) return null;

  if (/^https?:\/\//i.test(bruto)) {
    if (/\.ics(\?|$)/i.test(bruto)) return bruto;
    try {
      const url = new URL(bruto);
      const src = url.searchParams.get("src");
      if (src) return icsDeId(src);
      const cid = url.searchParams.get("cid");
      if (cid) {
        const id = decodificarCid(cid);
        if (id) return icsDeId(id);
      }
      const emCaminho = url.pathname.match(/\/calendar\/(?:ical|embed)\/([^/]+)/i);
      if (emCaminho) return icsDeId(decodeURIComponent(emCaminho[1]));
    } catch {
      return null;
    }
    return null;
  }

  // ID da agenda (ex: nome@group.calendar.google.com ou email)
  if (bruto.includes("@")) {
    return icsDeId(bruto);
  }
  return null;
}

/** Detecta links do Google Agenda colados por engano no campo de planilha CSV. */
export function ehLinkGoogleCalendar(valor: string): boolean {
  return /calendar\.google\.com/i.test(valor || "") || /@group\.calendar\.google\.com/i.test(valor || "");
}

export function ehLinkAgenda(valor: string): boolean {
  return /^https?:\/\//i.test(valor.trim()) || valor.trim().includes("@");
}

function desdobrarLinhas(texto: string): string[] {
  const linhas = texto.replace(/\r\n/g, "\n").split("\n");
  const saida: string[] = [];
  for (const linha of linhas) {
    if ((linha.startsWith(" ") || linha.startsWith("\t")) && saida.length > 0) {
      saida[saida.length - 1] += linha.slice(1);
    } else {
      saida.push(linha);
    }
  }
  return saida;
}

function desescapar(valor: string): string {
  return valor
    .replace(/\\n/gi, " ")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\")
    .trim();
}

function dataIso(valor: string): string | null {
  const m = valor.match(/(\d{4})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

function extrairTelefone(texto: string): string {
  const m = texto.match(/(\+?\d[\d\s().-]{7,})/);
  return m ? m[1].trim() : "";
}

function extrairIdade(texto: string): string {
  const m = texto.match(/idade\s*[:=]?\s*(\d{1,3})/i);
  return m ? m[1] : "";
}

const TITULOS_GENERICOS = new Set([
  "busy",
  "ocupado",
  "ocupada",
  "occupied",
  "reservado",
  "private",
  "privado",
  "sem título",
  "(sem título)",
]);

/** Escolhe o título mais específico do evento; feeds só de "livre/ocupado" trazem "Busy". */
export function tituloEvento(
  resumo?: string | null,
  descricao?: string | null,
  local?: string | null,
): string {
  const limpo = (resumo || "").trim();
  if (limpo && !TITULOS_GENERICOS.has(limpo.toLowerCase())) return limpo;

  const alt = (descricao || "").trim().split(/\r?\n/).map((l) => l.trim()).find(Boolean);
  if (alt) return alt.length > 80 ? `${alt.slice(0, 77)}...` : alt;

  const localLimpo = (local || "").trim();
  if (localLimpo) return localLimpo;

  return limpo || "(sem título)";
}

export function extrairAgendamentosDoIcs(ics: string, unidade: string): Agendamento[] {
  const linhas = desdobrarLinhas(ics);
  const agendamentos: Agendamento[] = [];
  let atual: Record<string, string> | null = null;

  for (const linha of linhas) {
    if (linha.startsWith("BEGIN:VEVENT")) {
      atual = {};
      continue;
    }
    if (linha.startsWith("END:VEVENT")) {
      if (atual) {
        const resumo = desescapar(atual.SUMMARY || "");
        const descricao = desescapar(atual.DESCRIPTION || "");
        const local = desescapar(atual.LOCATION || "");
        const texto = `${resumo} ${descricao}`;
        const { data, hora } = icsDataHora(atual.DTSTART || "");
        if (data) {
          agendamentos.push({
            id: `ics:${unidade}:${atual.UID || `${data}-${resumo}`}`,
            unidade,
            nome: tituloEvento(resumo, descricao, local),
            telefone: extrairTelefone(texto),
            idade: extrairIdade(texto),
            data,
            hora,
            dataContato: dataIso(atual.CREATED || atual.DTSTAMP || ""),
            compareceu: "",
            status: (atual.STATUS || "") === "CANCELLED" ? "Cancelado" : "",
            origem: "google",
          });
        }
      }
      atual = null;
      continue;
    }
    if (!atual) continue;
    const idx = linha.indexOf(":");
    if (idx < 0) continue;
    const chave = linha.slice(0, idx).split(";")[0].toUpperCase();
    atual[chave] = linha.slice(idx + 1);
  }

  return agendamentos;
}