import { callAsAppUser } from "@/integrations/lovable/appUserConnector";
import type { Agendamento, CalendarioGoogle } from "./types";
import { isoDataHora } from "./horas";
import { tituloEvento } from "./ics";

export const GATEWAY_BASE_URL = "https://connector-gateway.lovable.dev";
export const CONECTOR = "google_calendar";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/calendar.readonly",
];

async function chamar(connectionAPIKey: string, path: string) {
  const res = await callAsAppUser({
    gatewayBaseUrl: GATEWAY_BASE_URL,
    connectionAPIKey,
    connectorId: CONECTOR,
    path,
  });
  if (!res.ok) {
    const corpo = await res.text();
    throw new Error(`Google Agenda respondeu ${res.status}: ${corpo.slice(0, 200)}`);
  }
  return res.json();
}

export async function listarCalendarios(connectionAPIKey: string): Promise<CalendarioGoogle[]> {
  const json = (await chamar(connectionAPIKey, "/calendar/v3/users/me/calendarList")) as {
    items?: { id: string; summary?: string; summaryOverride?: string }[];
  };
  return (json.items || []).map((c) => ({
    id: c.id,
    nome: c.summaryOverride || c.summary || c.id,
  }));
}

function soData(valor?: string | null): string | null {
  if (!valor) return null;
  return valor.slice(0, 10);
}

function extrairTelefone(texto: string): string {
  const m = texto.match(/(\+?\d[\d\s().-]{7,})/);
  return m ? m[1].trim() : "";
}

function extrairIdade(texto: string): string {
  const m = texto.match(/idade\s*[:=]?\s*(\d{1,3})/i);
  return m ? m[1] : "";
}

type EventoGoogle = {
  id: string;
  summary?: string;
  description?: string;
  status?: string;
  created?: string;
  location?: string;
  start?: { dateTime?: string; date?: string };
  attendees?: { email?: string; displayName?: string; responseStatus?: string }[];
};

export async function buscarAgendamentosDoCalendario(
  connectionAPIKey: string,
  calendarId: string,
  unidade: string,
): Promise<Agendamento[]> {
  const agora = new Date();
  const min = new Date(agora.getTime() - 180 * 24 * 3600 * 1000).toISOString();
  const max = new Date(agora.getTime() + 180 * 24 * 3600 * 1000).toISOString();
  const params = new URLSearchParams({
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "2500",
    timeMin: min,
    timeMax: max,
  });
  const json = (await chamar(
    connectionAPIKey,
    `/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
  )) as { items?: EventoGoogle[] };

  return (json.items || []).map((ev) => {
    const texto = `${ev.summary || ""} ${ev.description || ""}`;
    const presente = (ev.attendees || []).some((a) => a.responseStatus === "accepted");
    const inicio = isoDataHora(ev.start?.dateTime || ev.start?.date);
    return {
      id: `g:${calendarId}:${ev.id}`,
      unidade,
      nome: tituloEvento(ev.summary, ev.description, ev.location),
      telefone: extrairTelefone(texto),
      idade: extrairIdade(texto),
      data: inicio.data,
      hora: inicio.hora,
      dataContato: soData(ev.created),
      compareceu: presente ? "Sim" : "",
      status: ev.status === "cancelled" ? "Cancelado" : presente ? "Confirmado" : "",
      origem: "google" as const,
    };
  });
}