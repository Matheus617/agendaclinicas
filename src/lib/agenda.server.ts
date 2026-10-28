import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { carregarContexto } from "./conta.server";
import { todasLinhas } from "./paginar";
import type {
  AgendaDados,
  ArquivoCliente,
  Especialidade,
  Especialista,
  ModeloAnamnese,
  Paciente,
  PacienteModelo,
  PerguntaAnamnese,
  Produto,
  RelatorioSessao,
  RespostaAnamnese,
  Sala,
  Servico,
  Visita,
  VisitaProduto,
} from "./types";

type Cliente = SupabaseClient<Database>;

export async function resolverUnidade(
  supabase: Cliente,
  userId: string,
  email: string,
  unidadeId?: string | null,
): Promise<string> {
  const ctx = await carregarContexto(supabase, userId, email);
  if (ctx.papel === "master") {
    if (unidadeId) return unidadeId;
    if (ctx.unidade) return ctx.unidade.id;
    const { data } = await supabase
      .from("unidades")
      .select("id")
      .eq("status", "aprovada")
      .order("created_at")
      .limit(1);
    if (data && data[0]) return data[0].id;
    throw new Error("Nenhuma unidade disponível.");
  }
  if (!ctx.unidade) throw new Error("Cadastre sua unidade antes de usar a agenda.");
  if (ctx.unidade.status !== "aprovada") throw new Error("Unidade aguardando aprovação.");
  return ctx.unidade.id;
}

export async function carregarAgenda(
  supabase: Cliente,
  unidadeId: string,
  de: string,
  ate: string,
): Promise<AgendaDados> {
  const [esp, salas, profs, pacientes, visitas, perguntas, respostas, relatorios, modelos, pacModelos, arquivos, servicos, produtos, itens] =
    await Promise.all([
    supabase.from("especialidades").select("id, nome, cor").eq("unidade_id", unidadeId).order("nome"),
    supabase.from("salas").select("id, nome, observacao").eq("unidade_id", unidadeId).order("nome"),
    supabase
      .from("especialistas")
      .select(
        "id, nome, contato, especialidade_id, especialidade_ids, sala_id, dias_semana, hora_inicio, hora_fim, duracao_min, ativo",
      )
      .eq("unidade_id", unidadeId)
      .order("nome"),
    todasLinhas((a, b) =>
      supabase
        .from("pacientes")
        .select(
          "id, nome, telefone, email, idade, data_nascimento, observacoes, plano_pagamento, sessoes_contratadas, valor_plano",
        )
        .eq("unidade_id", unidadeId)
        .order("nome")
        .order("id")
        .range(a, b),
    ),
    supabase
      .from("visitas")
      .select(
        "id, paciente_id, especialista_id, sala_id, especialidade_id, servico_id, vendedor, data, hora_inicio, hora_fim, etapa, origem, valor, observacoes, pagamento, forma_pagamento, pago_em",
      )
      .eq("unidade_id", unidadeId)
      .or(`and(data.gte.${de},data.lte.${ate}),data.is.null`)
      .order("hora_inicio", { nullsFirst: true }),
    supabase
      .from("anamnese_perguntas")
      .select("id, texto, tipo, ordem, ativo, modelo_id")
      .eq("unidade_id", unidadeId)
      .order("ordem"),
    supabase
      .from("anamnese_respostas")
      .select("id, paciente_id, pergunta_id, resposta, updated_at")
      .eq("unidade_id", unidadeId),
    supabase
      .from("relatorios_sessao")
      .select("id, paciente_id, visita_id, especialista_id, data, texto, created_at")
      .eq("unidade_id", unidadeId)
      .order("data", { ascending: false }),
    supabase
      .from("anamnese_modelos")
      .select("id, nome, descricao, ativo")
      .eq("unidade_id", unidadeId)
      .order("nome"),
    supabase
      .from("paciente_modelos")
      .select("id, paciente_id, modelo_id")
      .eq("unidade_id", unidadeId),
    supabase
      .from("paciente_arquivos")
      .select("id, paciente_id, nome, caminho, tipo, tamanho, created_at")
      .eq("unidade_id", unidadeId)
      .order("created_at", { ascending: false }),
    supabase
      .from("servicos")
      .select("id, nome, especialidade_id, duracao_min, valor, ativo")
      .eq("unidade_id", unidadeId)
      .order("nome"),
    supabase
      .from("produtos")
      .select("id, nome, valor, comissao_pct, ativo")
      .eq("unidade_id", unidadeId)
      .order("nome"),
    supabase
      .from("visita_produtos")
      .select("id, visita_id, produto_id, nome, quantidade, valor_unit, comissao_pct")
      .eq("unidade_id", unidadeId),
  ]);

  const erro =
    esp.error ||
    salas.error ||
    profs.error ||
    pacientes.error ||
    visitas.error ||
    perguntas.error ||
    respostas.error ||
    relatorios.error ||
    modelos.error ||
    pacModelos.error ||
    arquivos.error ||
    servicos.error ||
    produtos.error ||
    itens.error;
  if (erro) throw new Error(erro.message);

  return {
    unidadeId,
    especialidades: (esp.data || []) as Especialidade[],
    salas: (salas.data || []) as Sala[],
    especialistas: (profs.data || []) as Especialista[],
    pacientes: (pacientes.data || []) as Paciente[],
    visitas: (visitas.data || []) as Visita[],
    servicos: (servicos.data || []) as Servico[],
    produtos: (produtos.data || []) as Produto[],
    visitaProdutos: (itens.data || []) as VisitaProduto[],
    perguntas: (perguntas.data || []) as PerguntaAnamnese[],
    respostas: (respostas.data || []) as RespostaAnamnese[],
    relatorios: (relatorios.data || []) as RelatorioSessao[],
    modelos: (modelos.data || []) as ModeloAnamnese[],
    pacienteModelos: (pacModelos.data || []) as PacienteModelo[],
    arquivos: (arquivos.data || []) as ArquivoCliente[],
  };
}

export function conflito(
  visitas: Visita[],
  nova: { id?: string; data: string; hora_inicio: string; hora_fim: string; especialista_id: string | null; sala_id: string | null },
) {
  return visitas.find((v) => {
    if (v.id === nova.id) return false;
    if (v.data !== nova.data || !v.hora_inicio || !v.hora_fim) return false;
    if (v.etapa === "perdido" || v.etapa === "faltou") return false;
    const mesmo =
      (nova.especialista_id && v.especialista_id === nova.especialista_id) ||
      (nova.sala_id && v.sala_id === nova.sala_id);
    if (!mesmo) return false;
    // Horários podem se intercalar (ex.: 14:00 e 14:30). Só bloqueia início idêntico.
    return v.hora_inicio === nova.hora_inicio;
  });
}

function sobrepoe(
  v: Visita,
  nova: { id?: string; data: string; hora_inicio: string; hora_fim: string },
) {
  if (v.id === nova.id) return false;
  if (v.data !== nova.data || !v.hora_inicio || !v.hora_fim) return false;
  if (v.etapa === "perdido" || v.etapa === "faltou") return false;
  return v.hora_inicio === nova.hora_inicio;
}

/**
 * Quando a visita não indica sala (ou especialista), verifica se ainda existe
 * algum recurso livre naquele horário. Se todos estiverem ocupados, bloqueia.
 */
export async function checarLotacao(
  supabase: Cliente,
  unidadeId: string,
  visitasDoDia: Visita[],
  nova: { id?: string; data: string; hora_inicio: string; hora_fim: string; especialista_id: string | null; sala_id: string | null },
) {
  const noHorario = visitasDoDia.filter((v) => sobrepoe(v, nova));

  if (!nova.sala_id) {
    const { data: salas } = await supabase.from("salas").select("id").eq("unidade_id", unidadeId);
    const total = (salas || []).length;
    if (total > 0) {
      const ocupadas = new Set(noHorario.map((v) => v.sala_id).filter(Boolean) as string[]);
      if (ocupadas.size >= total)
        throw new Error(
          "Todas as salas estão ocupadas nesse horário. Escolha outro horário ou libere uma sala.",
        );
    }
  }

  if (!nova.especialista_id) {
    const { data: profs } = await supabase
      .from("especialistas")
      .select("id")
      .eq("unidade_id", unidadeId)
      .eq("ativo", true);
    const total = (profs || []).length;
    if (total > 0) {
      const ocupados = new Set(noHorario.map((v) => v.especialista_id).filter(Boolean) as string[]);
      if (ocupados.size >= total)
        throw new Error(
          "Todos os especialistas estão ocupados nesse horário. Escolha outro horário.",
        );
    }
  }
}