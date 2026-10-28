// O banco devolve no máximo 1000 linhas por consulta; busca todas as páginas.
export async function todasLinhas<T>(
  consulta: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<{ data: T[]; error: { message: string } | null }> {
  const tam = 1000;
  const todas: T[] = [];
  for (let de = 0; ; de += tam) {
    const { data, error } = await consulta(de, de + tam - 1);
    if (error) return { data: todas, error };
    todas.push(...(data || []));
    if (!data || data.length < tam) break;
  }
  return { data: todas, error: null };
}
