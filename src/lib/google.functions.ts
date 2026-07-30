import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { carregarContexto } from "./conta.server";
import type { AgendaGoogle, CalendarioGoogle } from "./types";

export const conectarGoogleAgenda = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ authorizationUrl: string }> => {
    const { GATEWAY_BASE_URL, CONECTOR, GOOGLE_SCOPES } = await import("./google.server");
    const { authorizeAppUserOAuth } = await import("@/integrations/lovable/appUserConnector");
    const { getConnectionKeyForUser } = await import("@/server/appUserConnections.server");

    const clientKey = process.env.GOOGLE_CALENDAR_APP_USER_CONNECTOR_CLIENT_API_KEY;
    if (!clientKey) throw new Error("A integração com o Google Agenda ainda não foi configurada.");

    const request = getRequest();
    if (!request) throw new Error("A conexão precisa começar por uma ação no aplicativo.");
    const returnUrl = new URL("/oauth/google/return", request.url).toString();

    const existente = await getConnectionKeyForUser(context.userId, CONECTOR);

    const { authorizationUrl } = await authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY_BASE_URL,
      connectorId: CONECTOR,
      appUserId: context.userId,
      clientAPIKey: clientKey,
      returnUrl,
      connectionAPIKey: existente ?? undefined,
      credentialsConfiguration: { scopes: GOOGLE_SCOPES },
    });
    return { authorizationUrl };
  });

export const concluirConexaoGoogle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) => input)
  .handler(async ({ data, context }) => {
    const { GATEWAY_BASE_URL, CONECTOR } = await import("./google.server");
    const { exchangeAppUserOAuthCode } = await import("@/integrations/lovable/appUserConnector");
    const { saveConnectionKeyForUser } = await import("@/server/appUserConnections.server");

    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(
      GATEWAY_BASE_URL,
      data.code,
    );
    if (connectorId !== CONECTOR) throw new Error("Conexão retornou o conector errado.");
    await saveConnectionKeyForUser(context.userId, connectorId, connectionAPIKey);
    return { ok: true };
  });

export const desconectarGoogle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { GATEWAY_BASE_URL, CONECTOR } = await import("./google.server");
    const { disconnectAppUser } = await import("@/integrations/lovable/appUserConnector");
    const { getConnectionKeyForUser, deleteConnectionForUser } = await import(
      "@/server/appUserConnections.server"
    );
    const chave = await getConnectionKeyForUser(context.userId, CONECTOR);
    if (chave) {
      try {
        await disconnectAppUser({
          gatewayBaseUrl: GATEWAY_BASE_URL,
          connectionAPIKey: chave,
          connectorId: CONECTOR,
        });
      } catch {
        // segue removendo localmente
      }
      await deleteConnectionForUser(context.userId, CONECTOR);
    }
    const ctx = await carregarContexto(context.supabase, context.userId, "");
    if (ctx.unidade) {
      await context.supabase.from("google_agendas").delete().eq("user_id", context.userId);
    }
    return { ok: true };
  });

export const statusGoogle = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({
      context,
    }): Promise<{ conectado: boolean; disponivel: boolean; agendas: AgendaGoogle[] }> => {
      const { CONECTOR } = await import("./google.server");
      const { getConnectionKeyForUser } = await import("@/server/appUserConnections.server");
      const disponivel = Boolean(process.env.GOOGLE_CALENDAR_APP_USER_CONNECTOR_CLIENT_API_KEY);
      const chave = disponivel ? await getConnectionKeyForUser(context.userId, CONECTOR) : null;
      const { data } = await context.supabase
        .from("google_agendas")
        .select("id, calendar_id, nome")
        .eq("user_id", context.userId);
      return { conectado: Boolean(chave), disponivel, agendas: (data || []) as AgendaGoogle[] };
    },
  );

export const listarCalendariosGoogle = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CalendarioGoogle[]> => {
    const { CONECTOR } = await import("./google.server");
    const { listarCalendarios } = await import("./google.server");
    const { getConnectionKeyForUser } = await import("@/server/appUserConnections.server");
    const chave = await getConnectionKeyForUser(context.userId, CONECTOR);
    if (!chave) throw new Error("Conecte sua conta Google primeiro.");
    return listarCalendarios(chave);
  });

export const salvarAgendaGoogle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { calendarId: string; nome: string; unidadeId?: string | null }) => input)
  .handler(async ({ data, context }) => {
    const { ehLinkAgenda, normalizarLinkAgenda } = await import("./ics");
    const ctx = await carregarContexto(context.supabase, context.userId, "");
    const unidadeId =
      ctx.papel === "master" ? (data.unidadeId ?? ctx.unidade?.id) : ctx.unidade?.id;
    if (!unidadeId) throw new Error("Sua conta ainda não está ligada a uma unidade.");

    const valor = (data.calendarId || "").trim();
    if (!valor) throw new Error("Informe o link ou o endereço da agenda Google.");
    if (ehLinkAgenda(valor) && !normalizarLinkAgenda(valor)) {
      throw new Error(
        "Link inválido. Use o link .ics público ou o endereço da agenda (algo@group.calendar.google.com).",
      );
    }
    const nome = (data.nome || "").trim() || "Agenda Google";

    const { error } = await context.supabase.from("google_agendas").upsert(
      {
        unidade_id: unidadeId,
        user_id: context.userId,
        calendar_id: valor,
        nome,
      },
      { onConflict: "unidade_id,calendar_id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removerAgendaGoogle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("google_agendas").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });