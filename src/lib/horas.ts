const FUSO = "America/Sao_Paulo";

function partes(d: Date): { data: string; hora: string } {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  return {
    data: `${p.year}-${p.month}-${p.day}`,
    hora: `${p.hour === "24" ? "00" : p.hour}:${p.minute}`,
  };
}

/** DTSTART do formato iCal (20260730T143000Z ou 20260730). */
export function icsDataHora(valor: string): { data: string | null; hora: string } {
  const m = (valor || "").match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
  if (!m) return { data: null, hora: "" };
  const data = `${m[1]}-${m[2]}-${m[3]}`;
  if (!m[4]) return { data, hora: "" };
  if (m[7]) {
    const d = new Date(
      Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])),
    );
    return partes(d);
  }
  return { data, hora: `${m[4]}:${m[5]}` };
}

/** dateTime RFC3339 do Google (2026-07-30T14:30:00-03:00) ou date simples. */
export function isoDataHora(valor?: string | null): { data: string | null; hora: string } {
  if (!valor) return { data: null, hora: "" };
  if (!valor.includes("T")) return { data: valor.slice(0, 10), hora: "" };
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return { data: valor.slice(0, 10), hora: "" };
  return partes(d);
}

export function normalizarHora(valor: string): string {
  const m = (valor || "").trim().match(/^(\d{1,2})[:h.]?(\d{2})?/);
  if (!m) return "";
  const h = Number(m[1]);
  if (h > 23) return "";
  return `${h.toString().padStart(2, "0")}:${(m[2] || "00").padStart(2, "0")}`;
}
