import type { Agendamento } from "./types";

export type Periodo = "hoje" | "7dias" | "30dias" | "mes" | "tudo";
export type Modo = "visitas" | "agendamentos";

function hojeZero(): Date { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }

export function dataDoItem(a: Agendamento, modo: Modo): string | null {
  return modo === "visitas" ? a.data : a.dataContato;
}

export function isoParaData(iso: string | null): Date | null {
  if (!iso) return null;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function intervaloDoPeriodo(periodo: Periodo, modo: Modo): { inicio: Date | null; fim: Date | null } {
  const hoje = hojeZero();
  const paraFrente = modo === "visitas";
  const fimDoDia = (d: Date): Date => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };
  const somaDias = (d: Date, n: number): Date => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  switch (periodo) {
    case "hoje": return { inicio: hoje, fim: fimDoDia(hoje) };
    case "7dias": return paraFrente
      ? { inicio: hoje, fim: fimDoDia(somaDias(hoje, 6)) }
      : { inicio: somaDias(hoje, -6), fim: fimDoDia(hoje) };
    case "30dias": return paraFrente
      ? { inicio: hoje, fim: fimDoDia(somaDias(hoje, 29)) }
      : { inicio: somaDias(hoje, -29), fim: fimDoDia(hoje) };
    case "mes": {
      const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      const fim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
      return { inicio, fim: fimDoDia(fim) };
    }
    case "tudo": return { inicio: null, fim: null };
  }
}

export function filtrarPorPeriodo(itens: Agendamento[], periodo: Periodo, modo: Modo): Agendamento[] {
  const { inicio, fim } = intervaloDoPeriodo(periodo, modo);
  return itens.filter((a) => {
    const d = isoParaData(dataDoItem(a, modo));
    if (!d) return false;
    if (inicio && d < inicio) return false;
    if (fim && d > fim) return false;
    return true;
  });
}

export function ehHoje(iso: string | null): boolean {
  const d = isoParaData(iso);
  if (!d) return false;
  const h = hojeZero();
  return d.getTime() === h.getTime();
}

export function contarHoje(itens: Agendamento[], modo: Modo): number {
  return itens.filter((a) => ehHoje(dataDoItem(a, modo))).length;
}

export function janela7(itens: Agendamento[], modo: Modo): number {
  return filtrarPorPeriodo(itens, "7dias", modo).length;
}

export function formatarDiaMes(iso: string | null): string {
  const d = isoParaData(iso);
  if (!d) return "—";
  const p = (n: number) => n.toString().padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}`;
}

export function formatarDataBR(iso: string | null): string {
  const d = isoParaData(iso);
  if (!d) return "—";
  const p = (n: number) => n.toString().padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function seriePorDia(itens: Agendamento[], periodo: Periodo, modo: Modo, maxDias = 30): { rotulo: string; qtd: number }[] {
  const filtrados = filtrarPorPeriodo(itens, periodo, modo);
  const contagem = new Map<string, number>();
  for (const a of filtrados) {
    const iso = dataDoItem(a, modo);
    if (!iso) continue;
    contagem.set(iso, (contagem.get(iso) || 0) + 1);
  }
  const ordenado = Array.from(contagem.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([iso, qtd]) => ({ rotulo: formatarDiaMes(iso), qtd }));
  return ordenado.slice(-maxDias);
}

export function mediaPorDia(itens: Agendamento[], periodo: Periodo, modo: Modo): number {
  const serie = seriePorDia(itens, periodo, modo, 9999);
  if (serie.length === 0) return 0;
  const total = serie.reduce((s, d) => s + d.qtd, 0);
  return Math.round((total / serie.length) * 10) / 10;
}
