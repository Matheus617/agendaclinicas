import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resolverUnidade } from "./agenda.server";
import { todasLinhas } from "./paginar";
import type { ContaFinanceira, DadosFinanceiro, Lancamento } from "./types";

export const carregarFinanceiro = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { unidadeId?: string | null; de: string; ate: string }) => input)
  .handler(async ({ data, context }): Promise<DadosFinanceiro> => {
    const email = (context.claims.email as string) || "";
    const unidadeId = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);

    const [contas, lancamentos, pacientes, especialistas] = await Promise.all([
      context.supabase
        .from("financeiro_contas")
        .select("id, nome, tipo, documento, contato, observacoes, ativo")
        .eq("unidade_id", unidadeId)
        .order("nome"),
      todasLinhas((a, b) =>
        context.supabase
          .from("financeiro_lancamentos")
          .select(
            "id, tipo, conta_id, paciente_id, especialista_id, descricao, categoria, valor, vencimento, status, pago_em, forma_pagamento, observacoes",
          )
          .eq("unidade_id", unidadeId)
          .gte("vencimento", data.de)
          .lte("vencimento", data.ate)
          .order("vencimento")
          .order("id")
          .range(a, b),
      ),
      todasLinhas((a, b) =>
        context.supabase
          .from("pacientes")
          .select("id, nome")
          .eq("unidade_id", unidadeId)
          .order("nome")
          .order("id")
          .range(a, b),
      ),
      context.supabase
        .from("especialistas")
        .select("id, nome")
        .eq("unidade_id", unidadeId)
        .order("nome"),
    ]);

    if (contas.error) throw new Error(contas.error.message);
    if (lancamentos.error) throw new Error(lancamentos.error.message);
    if (pacientes.error) throw new Error(pacientes.error.message);
    if (especialistas.error) throw new Error(especialistas.error.message);

    return {
      unidadeId,
      contas: (contas.data || []) as ContaFinanceira[],
      lancamentos: (lancamentos.data || []).map((l) => ({
        ...l,
        valor: Number(l.valor ?? 0),
      })) as Lancamento[],
      pacientes: (pacientes.data || []) as { id: string; nome: string }[],
      especialistas: (especialistas.data || []) as { id: string; nome: string }[],
    };
  });

export const salvarContaFinanceira = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      nome: string;
      tipo: string;
      documento?: string | null;
      contato?: string | null;
      observacoes?: string | null;
      ativo?: boolean;
      unidadeId?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const nome = (data.nome || "").trim();
    if (nome.length < 2) throw new Error("Informe o nome da conta/cliente.");
    const { error } = await context.supabase.from("financeiro_contas").upsert({
      id: data.id,
      unidade_id,
      nome,
      tipo: data.tipo || "cliente",
      documento: data.documento || null,
      contato: data.contato || null,
      observacoes: data.observacoes || null,
      ativo: data.ativo ?? true,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

function somarPeriodo(iso: string, recorrencia: "mensal" | "semanal" | "quinzenal", n: number) {
  const [a, m, d] = iso.split("-").map(Number);
  if (!a || !m || !d) return iso;
  if (recorrencia === "mensal") {
    const base = new Date(Date.UTC(a, m - 1 + n, 1));
    const ultimoDia = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate();
    base.setUTCDate(Math.min(d, ultimoDia));
    return base.toISOString().slice(0, 10);
  }
  const dias = recorrencia === "semanal" ? 7 : 15;
  const base = new Date(Date.UTC(a, m - 1, d));
  base.setUTCDate(base.getUTCDate() + dias * n);
  return base.toISOString().slice(0, 10);
}

export const salvarLancamento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      tipo: "pagar" | "receber";
      conta_id?: string | null;
      paciente_id?: string | null;
      especialista_id?: string | null;
      descricao: string;
      categoria?: string | null;
      valor: number;
      vencimento: string;
      status?: "aberto" | "pago" | "cancelado";
      forma_pagamento?: string | null;
      observacoes?: string | null;
      unidadeId?: string | null;
      recorrencia?: "nenhuma" | "mensal" | "semanal" | "quinzenal";
      repeticoes?: number;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const descricao = (data.descricao || "").trim();
    if (descricao.length < 2) throw new Error("Informe a descrição do lançamento.");
    if (!data.vencimento) throw new Error("Informe o vencimento.");
    const status = data.status || "aberto";

    const base = {
      unidade_id,
      tipo: data.tipo,
      conta_id: data.conta_id || null,
      paciente_id: data.paciente_id || null,
      especialista_id: data.especialista_id || null,
      descricao,
      categoria: data.categoria || null,
      valor: Number(data.valor) || 0,
      status,
      pago_em: status === "pago" ? new Date().toISOString() : null,
      forma_pagamento: data.forma_pagamento || null,
      observacoes: data.observacoes || null,
      criado_por: context.userId,
    };

    const recorrencia = data.recorrencia && data.recorrencia !== "nenhuma" ? data.recorrencia : null;
    const total = recorrencia && !data.id ? Math.min(Math.max(Number(data.repeticoes) || 1, 1), 60) : 1;

    const linhas = Array.from({ length: total }, (_, i) => ({
      ...base,
      ...(i === 0 && data.id ? { id: data.id } : {}),
      vencimento: recorrencia ? somarPeriodo(data.vencimento, recorrencia, i) : data.vencimento,
    }));

    const { error } = await context.supabase.from("financeiro_lancamentos").upsert(linhas);
    if (error) throw new Error(error.message);
    return { ok: true, criados: total };
  });


export const definirStatusLancamento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; status: "aberto" | "pago" | "cancelado" }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("financeiro_lancamentos")
      .update({
        status: data.status,
        pago_em: data.status === "pago" ? new Date().toISOString() : null,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removerFinanceiro = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { tabela: "financeiro_contas" | "financeiro_lancamentos"; id: string }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from(data.tabela).delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
