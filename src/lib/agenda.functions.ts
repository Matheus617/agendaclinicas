import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { carregarAgenda, checarLotacao, conflito, resolverUnidade } from "./agenda.server";
import type { AgendaDados, Etapa, PagamentoStatus, Visita } from "./types";

export const carregarAgendaFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { unidadeId?: string | null; de: string; ate: string }) => input)
  .handler(async ({ data, context }): Promise<AgendaDados> => {
    const email = (context.claims.email as string) || "";
    const unidadeId = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    return carregarAgenda(context.supabase, unidadeId, data.de, data.ate);
  });

export const salvarEspecialidade = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id?: string; nome: string; cor: string; unidadeId?: string | null }) => input)
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const nome = data.nome.trim();
    if (nome.length < 2) throw new Error("Informe o nome da especialidade.");
    const { error } = await context.supabase
      .from("especialidades")
      .upsert({ id: data.id, unidade_id, nome, cor: data.cor });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const salvarSala = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { id?: string; nome: string; observacao?: string; unidadeId?: string | null }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const nome = data.nome.trim();
    if (nome.length < 1) throw new Error("Informe o nome da sala.");
    const { error } = await context.supabase
      .from("salas")
      .upsert({ id: data.id, unidade_id, nome, observacao: data.observacao || null });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const salvarEspecialista = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      nome: string;
      contato?: string;
      especialidade_id?: string | null;
      especialidade_ids?: string[];
      sala_id?: string | null;
      dias_semana: number[];
      hora_inicio: string;
      hora_fim: string;
      duracao_min: number;
      ativo?: boolean;
      unidadeId?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const nome = data.nome.trim();
    if (nome.length < 2) throw new Error("Informe o nome do especialista.");
    if (data.hora_fim <= data.hora_inicio) throw new Error("O horário final deve ser maior que o inicial.");
    const listaEsp = (data.especialidade_ids || []).filter(Boolean);
    const { error } = await context.supabase.from("especialistas").upsert({
      id: data.id,
      unidade_id,
      nome,
      contato: data.contato || null,
      especialidade_id: listaEsp[0] || data.especialidade_id || null,
      especialidade_ids: listaEsp,
      sala_id: data.sala_id || null,
      dias_semana: data.dias_semana,
      hora_inicio: data.hora_inicio,
      hora_fim: data.hora_fim,
      duracao_min: data.duracao_min,
      ativo: data.ativo ?? true,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const salvarPaciente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      nome: string;
      telefone?: string;
      email?: string;
      idade?: string;
      data_nascimento?: string | null;
      observacoes?: string;
      plano_pagamento?: string | null;
      sessoes_contratadas?: number | null;
      valor_plano?: number | null;
      unidadeId?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }): Promise<{ id: string }> => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const nome = data.nome.trim();
    if (nome.length < 2) throw new Error("Informe o nome do cliente.");
    const { data: linha, error } = await context.supabase
      .from("pacientes")
      .upsert({
        id: data.id,
        unidade_id,
        nome,
        telefone: data.telefone || null,
        email: data.email || null,
        idade: data.idade || null,
        data_nascimento: data.data_nascimento || null,
        observacoes: data.observacoes || null,
        plano_pagamento: data.plano_pagamento || null,
        sessoes_contratadas: data.sessoes_contratadas ?? 0,
        valor_plano: data.valor_plano ?? null,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: linha.id };
  });

export const salvarVisita = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      paciente_id?: string | null;
      pacienteNovo?: { nome: string; telefone?: string; data_nascimento?: string | null } | null;
      especialista_id?: string | null;
      sala_id?: string | null;
      especialidade_id?: string | null;
      servico_id?: string | null;
      vendedor?: string | null;
      produtos?: { produto_id?: string | null; nome: string; quantidade: number; valor_unit: number; comissao_pct: number }[];
      data?: string | null;
      hora_inicio?: string | null;
      hora_fim?: string | null;
      etapa: Etapa;
      origem?: string | null;
      valor?: number | null;
      observacoes?: string | null;
      pagamento?: PagamentoStatus;
      forma_pagamento?: string | null;
      unidadeId?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);

    let paciente_id = data.paciente_id || null;
    if (!paciente_id && data.pacienteNovo?.nome?.trim()) {
      const { data: novo, error: erroPac } = await context.supabase
        .from("pacientes")
        .insert({
          unidade_id,
          nome: data.pacienteNovo.nome.trim(),
          telefone: data.pacienteNovo.telefone || null,
          data_nascimento: data.pacienteNovo.data_nascimento || null,
        })
        .select("id")
        .single();
      if (erroPac) throw new Error(erroPac.message);
      paciente_id = novo.id;
    }
    if (!paciente_id) throw new Error("Informe o cliente da visita.");

    if (data.data && data.hora_inicio && data.hora_fim) {
      if (data.hora_fim <= data.hora_inicio) throw new Error("O horário final deve ser maior que o inicial.");
      const { data: doDia } = await context.supabase
        .from("visitas")
        .select(
          "id, paciente_id, especialista_id, sala_id, especialidade_id, servico_id, vendedor, data, hora_inicio, hora_fim, etapa, origem, valor, observacoes, pagamento, forma_pagamento, pago_em",
        )
        .eq("unidade_id", unidade_id)
        .eq("data", data.data);
      const alvo = {
        id: data.id,
        data: data.data,
        hora_inicio: data.hora_inicio,
        hora_fim: data.hora_fim,
        especialista_id: data.especialista_id || null,
        sala_id: data.sala_id || null,
      };
      const choque = conflito((doDia || []) as Visita[], alvo);
      if (choque)
        throw new Error(
          `Já existe uma visita começando às ${choque.hora_inicio} para este especialista ou sala. Escolha outro horário de início (pode intercalar de 30 em 30 minutos).`,
        );
      await checarLotacao(context.supabase, unidade_id, (doDia || []) as Visita[], alvo);
    }

    const { data: salva, error } = await context.supabase.from("visitas").upsert({
      id: data.id,
      unidade_id,
      paciente_id,
      especialista_id: data.especialista_id || null,
      sala_id: data.sala_id || null,
      especialidade_id: data.especialidade_id || null,
      servico_id: data.servico_id || null,
      vendedor: data.vendedor?.trim() || null,
      data: data.data || null,
      hora_inicio: data.hora_inicio || null,
      hora_fim: data.hora_fim || null,
      etapa: data.etapa,
      origem: data.origem || null,
      valor: data.valor ?? null,
      observacoes: data.observacoes || null,
      pagamento: data.pagamento ?? "pendente",
      forma_pagamento: data.forma_pagamento || null,
      pago_em: data.pagamento === "pago" ? new Date().toISOString() : null,
      criado_por: context.userId,
    })
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    if (data.produtos && salva?.id) {
      await context.supabase.from("visita_produtos").delete().eq("visita_id", salva.id);
      const itens = data.produtos.filter((p) => p.nome.trim() && p.quantidade > 0);
      if (itens.length) {
        const { error: erroItens } = await context.supabase.from("visita_produtos").insert(
          itens.map((p) => ({
            unidade_id,
            visita_id: salva.id,
            produto_id: p.produto_id || null,
            nome: p.nome.trim(),
            quantidade: p.quantidade,
            valor_unit: p.valor_unit,
            comissao_pct: p.comissao_pct,
          })),
        );
        if (erroItens) throw new Error(erroItens.message);
      }
    }
    return { ok: true };
  });

export const salvarServico = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      nome: string;
      especialidade_id?: string | null;
      duracao_min?: number;
      valor?: number;
      unidadeId?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const nome = data.nome.trim();
    if (nome.length < 2) throw new Error("Informe o nome do serviço.");
    const { error } = await context.supabase.from("servicos").upsert({
      id: data.id,
      unidade_id,
      nome,
      especialidade_id: data.especialidade_id || null,
      duracao_min: data.duracao_min ?? 60,
      valor: data.valor ?? 0,
      ativo: true,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const salvarProduto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { id?: string; nome: string; valor?: number; comissao_pct?: number; unidadeId?: string | null }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const nome = data.nome.trim();
    if (nome.length < 2) throw new Error("Informe o nome do produto.");
    const { error } = await context.supabase.from("produtos").upsert({
      id: data.id,
      unidade_id,
      nome,
      valor: data.valor ?? 0,
      comissao_pct: data.comissao_pct ?? 10,
      ativo: true,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const confirmarPagamento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { id: string; pagamento: PagamentoStatus; forma_pagamento?: string | null }) => input,
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("visitas")
      .update({
        pagamento: data.pagamento,
        forma_pagamento: data.forma_pagamento || null,
        pago_em: data.pagamento === "pago" ? new Date().toISOString() : null,
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const moverEtapa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; etapa: Etapa }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("visitas")
      .update({ etapa: data.etapa })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removerRegistro = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      tabela:
        | "visitas"
        | "pacientes"
        | "salas"
        | "especialistas"
        | "especialidades"
        | "servicos"
        | "produtos"
        | "anamnese_perguntas"
        | "anamnese_modelos"
        | "relatorios_sessao";
      id: string;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from(data.tabela).delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const salvarPerguntaAnamnese = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      texto: string;
      tipo?: string;
      ordem?: number;
      modelo_id?: string | null;
      unidadeId?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const texto = data.texto.trim();
    if (texto.length < 3) throw new Error("Escreva a pergunta da anamnese.");
    const { error } = await context.supabase.from("anamnese_perguntas").upsert({
      id: data.id,
      unidade_id,
      texto,
      tipo: data.tipo || "texto",
      ordem: data.ordem ?? 0,
      modelo_id: data.modelo_id || null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const salvarModeloAnamnese = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { id?: string; nome: string; descricao?: string | null; unidadeId?: string | null }) => input,
  )
  .handler(async ({ data, context }): Promise<{ id: string }> => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const nome = data.nome.trim();
    if (nome.length < 2) throw new Error("Informe o nome da anamnese.");
    const { data: linha, error } = await context.supabase
      .from("anamnese_modelos")
      .upsert({ id: data.id, unidade_id, nome, descricao: data.descricao?.trim() || null })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: linha.id };
  });

export const vincularModelosPaciente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { paciente_id: string; modelo_ids: string[]; unidadeId?: string | null }) => input)
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    if (!data.paciente_id) throw new Error("Selecione o cliente.");
    const { error: erroDel } = await context.supabase
      .from("paciente_modelos")
      .delete()
      .eq("paciente_id", data.paciente_id);
    if (erroDel) throw new Error(erroDel.message);
    const ids = [...new Set(data.modelo_ids.filter(Boolean))];
    if (ids.length === 0) return { ok: true };
    const { error } = await context.supabase
      .from("paciente_modelos")
      .insert(ids.map((modelo_id) => ({ unidade_id, paciente_id: data.paciente_id, modelo_id })));
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const registrarArquivoCliente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      paciente_id: string;
      nome: string;
      caminho: string;
      tipo?: string | null;
      tamanho?: number | null;
      unidadeId?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    if (!data.paciente_id) throw new Error("Selecione o cliente.");
    const { error } = await context.supabase.from("paciente_arquivos").insert({
      unidade_id,
      paciente_id: data.paciente_id,
      nome: data.nome,
      caminho: data.caminho,
      tipo: data.tipo || null,
      tamanho: data.tamanho ?? null,
      criado_por: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const abrirArquivoCliente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { caminho: string }) => input)
  .handler(async ({ data, context }): Promise<{ url: string }> => {
    const { data: assinado, error } = await context.supabase.storage
      .from("arquivos-clientes")
      .createSignedUrl(data.caminho, 600);
    if (error || !assinado) throw new Error(error?.message || "Não foi possível abrir o arquivo.");
    return { url: assinado.signedUrl };
  });

export const removerArquivoCliente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; caminho: string }) => input)
  .handler(async ({ data, context }) => {
    await context.supabase.storage.from("arquivos-clientes").remove([data.caminho]);
    const { error } = await context.supabase.from("paciente_arquivos").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const salvarAnamnese = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      paciente_id: string;
      respostas: { pergunta_id: string; resposta: string }[];
      unidadeId?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    if (!data.paciente_id) throw new Error("Selecione o cliente.");
    const linhas = data.respostas.map((r) => ({
      unidade_id,
      paciente_id: data.paciente_id,
      pergunta_id: r.pergunta_id,
      resposta: r.resposta,
    }));
    if (linhas.length === 0) return { ok: true };
    const { error } = await context.supabase
      .from("anamnese_respostas")
      .upsert(linhas, { onConflict: "paciente_id,pergunta_id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const salvarRelatorioSessao = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      id?: string;
      paciente_id: string;
      visita_id?: string | null;
      especialista_id?: string | null;
      data: string;
      texto: string;
      unidadeId?: string | null;
    }) => input,
  )
  .handler(async ({ data, context }) => {
    const email = (context.claims.email as string) || "";
    const unidade_id = await resolverUnidade(context.supabase, context.userId, email, data.unidadeId);
    const texto = data.texto.trim();
    if (texto.length < 3) throw new Error("Escreva o relatório da sessão.");
    if (!data.paciente_id) throw new Error("Selecione o cliente.");
    const { error } = await context.supabase.from("relatorios_sessao").upsert({
      id: data.id,
      unidade_id,
      paciente_id: data.paciente_id,
      visita_id: data.visita_id || null,
      especialista_id: data.especialista_id || null,
      data: data.data,
      texto,
      criado_por: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });