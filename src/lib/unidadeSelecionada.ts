const CHAVE = "agenda.unidadeSelecionada";

export function lerUnidadeSalva(): string {
  try {
    return typeof window !== "undefined" ? localStorage.getItem(CHAVE) ?? "" : "";
  } catch {
    return "";
  }
}

export function salvarUnidade(id: string) {
  try {
    if (typeof window !== "undefined") localStorage.setItem(CHAVE, id);
  } catch {
    /* silencioso */
  }
}
