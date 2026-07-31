import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Admin = SupabaseClient<Database>;

export type NovaUnidade = {
  nome: string;
  email: string;
  senha: string;
  copiarDeUnidadeId?: string | null;
};

type Linha = Record<string, unknown>;

function novoId(): string {
  return crypto.randomUUID();
}

/** Copia todos os cadastros e registros de uma unidade para outra. */
export async function clonarUnidade(admin: Admin, origem: string, destino: string) {
  const mapa = new Map<string, string>();
  const idNovo = (antigo: string | null | undefined) =>
    antigo ? (mapa.get(antigo) ?? null) : null;

  async function copiar(
    tabela:
      | "especialidades"
      | "salas"
      | "especialistas"
      | "anamnese_modelos"
      | "anamnese_perguntas"
      | "pacientes"
      | "paciente_modelos"
      | "anamnese_respostas"
      | "visitas"
      | "relatorios_sessao",
    ajustar?: (linha: Linha) => Linha,
  ) {
    const { data, error } = await admin.from(tabela).select("*").eq("unidade_id", origem);
    if (error) throw new Error(`Falha ao ler ${tabela}: ${error.message}`);
    const linhas = (data || []) as Linha[];
    if (linhas.length === 0) return;

    const novas = linhas.map((linha) => {
      const antigo = linha["id"] as string | undefined;
      const copia: Linha = { ...linha };
      delete copia["created_at"];
      delete copia["updated_at"];
      copia["unidade_id"] = destino;
      if (antigo) {
        const novo = novoId();
        mapa.set(antigo, novo);
        copia["id"] = novo;
      }
      return ajustar ? ajustar(copia) : copia;
    });

    const { error: erroInsert } = await admin.from(tabela).insert(novas as never);
    if (erroInsert) throw new Error(`Falha ao copiar ${tabela}: ${erroInsert.message}`);
  }

  await copiar("especialidades");
  await copiar("salas");
  await copiar("especialistas", (l) => ({
    ...l,
    especialidade_id: idNovo(l["especialidade_id"] as string | null),
    sala_id: idNovo(l["sala_id"] as string | null),
    especialidade_ids: ((l["especialidade_ids"] as string[] | null) || [])
      .map((id) => idNovo(id))
      .filter(Boolean),
  }));
  await copiar("anamnese_modelos");
  await copiar("anamnese_perguntas", (l) => ({
    ...l,
    modelo_id: idNovo(l["modelo_id"] as string | null),
  }));
  await copiar("pacientes");
  await copiar("paciente_modelos", (l) => ({
    ...l,
    paciente_id: idNovo(l["paciente_id"] as string | null),
    modelo_id: idNovo(l["modelo_id"] as string | null),
  }));
  await copiar("anamnese_respostas", (l) => ({
    ...l,
    paciente_id: idNovo(l["paciente_id"] as string | null),
    pergunta_id: idNovo(l["pergunta_id"] as string | null),
  }));
  await copiar("visitas", (l) => ({
    ...l,
    paciente_id: idNovo(l["paciente_id"] as string | null),
    especialista_id: idNovo(l["especialista_id"] as string | null),
    sala_id: idNovo(l["sala_id"] as string | null),
    especialidade_id: idNovo(l["especialidade_id"] as string | null),
  }));
  await copiar("relatorios_sessao", (l) => ({
    ...l,
    paciente_id: idNovo(l["paciente_id"] as string | null),
    visita_id: idNovo(l["visita_id"] as string | null),
    especialista_id: idNovo(l["especialista_id"] as string | null),
  }));
}

/**
 * Cria a unidade, o usuário administrador dela e (opcionalmente)
 * copia toda a base de outra unidade. Formato padrão para novas unidades.
 */
export async function provisionarUnidade(admin: Admin, dados: NovaUnidade) {
  const nome = dados.nome.trim();
  const email = dados.email.trim().toLowerCase();
  const senha = dados.senha;
  if (nome.length < 2) throw new Error("Informe o nome da unidade.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Informe um e-mail válido.");
  if (senha.length < 6) throw new Error("A senha precisa ter ao menos 6 caracteres.");

  const { data: existente } = await admin
    .from("unidades")
    .select("id")
    .eq("nome", nome)
    .maybeSingle();
  if (existente) throw new Error("Já existe uma unidade com esse nome.");

  // 1. usuário administrador da unidade
  let userId = "";
  const criado = await admin.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
  });
  if (criado.error) {
    const jaExiste = /already|registered|exists/i.test(criado.error.message);
    if (!jaExiste) throw new Error(criado.error.message);
    const lista = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const achado = lista.data?.users.find((u) => (u.email || "").toLowerCase() === email);
    if (!achado) throw new Error("Não foi possível localizar o usuário existente.");
    userId = achado.id;
    await admin.auth.admin.updateUserById(userId, { password: senha, email_confirm: true });
  } else {
    userId = criado.data.user!.id;
  }

  // 2. unidade já aprovada
  const { data: unidade, error: erroUnidade } = await admin
    .from("unidades")
    .insert({ nome, status: "aprovada", criado_por: userId })
    .select("id, nome, status")
    .single();
  if (erroUnidade) throw new Error(erroUnidade.message);

  // 3. perfil + papel de unidade (acesso restrito à própria unidade)
  const { error: erroPerfil } = await admin
    .from("perfis")
    .upsert({ user_id: userId, email, nome, unidade_id: unidade.id }, { onConflict: "user_id" });
  if (erroPerfil) throw new Error(erroPerfil.message);

  const { error: erroPapel } = await admin
    .from("user_roles")
    .upsert({ user_id: userId, role: "unidade" }, { onConflict: "user_id,role" });
  if (erroPapel) throw new Error(erroPapel.message);

  // 4. cópia opcional da base de outra unidade
  if (dados.copiarDeUnidadeId) {
    await clonarUnidade(admin, dados.copiarDeUnidadeId, unidade.id);
  }

  return { id: unidade.id, nome: unidade.nome, status: unidade.status, email, userId };
}
