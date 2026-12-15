// Same-origin web chat: the storefront widget talks only to this site, and this
// file is the only place that talks to the chat engine.
//
// OFF BY DEFAULT. Nothing is forwarded until all three server values are set:
//   CHAT_ENABLED="true", CHAT_ENGINE_URL (https), CHAT_ENGINE_KEY (secret).
// Until then every call answers 503 and the widget falls back to WhatsApp.
// Message text is never logged here, and the visitor's IP is not forwarded.

export interface ChatEnv {
  CHAT_ENABLED?: string;
  CHAT_ENGINE_URL?: string;
  CHAT_ENGINE_KEY?: string;
}

export type ChatRequest = { session_id: string; message: string; lang: "bn" | "en"; page: string };

export const MAX_MESSAGE_CHARS = 1000;
const MAX_BODY_CHARS = 8000;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function chatJson(data: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });
}

/** The engine settings, or null while the chat is switched off. */
export function chatConfig(env: ChatEnv): { url: string; key: string } | null {
  if (env.CHAT_ENABLED?.trim().toLowerCase() !== "true") return null;
  const url = env.CHAT_ENGINE_URL?.trim().replace(/\/+$/, "") ?? "";
  const key = env.CHAT_ENGINE_KEY?.trim() ?? "";
  return /^https:\/\/[^/]/.test(url) && key ? { url, key } : null;
}

/** Browsers send Origin on every POST; another site's page must not use this route. */
function sameOrigin(request: Request): boolean {
  return request.headers.get("origin") === new URL(request.url).origin;
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return null;
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) return null;
  try {
    const data: unknown = JSON.parse(raw);
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function parseChat(body: Record<string, unknown>): ChatRequest | null {
  const { session_id, message, lang, page } = body;
  if (typeof session_id !== "string" || !UUID_V4.test(session_id)) return null;
  if (typeof message !== "string") return null;
  const text = message.trim();
  if (!text || text.length > MAX_MESSAGE_CHARS) return null;
  // Path only: a query string can carry an order number or a phone number.
  // The order-success path carries one too, so only its first part is kept.
  const path = typeof page === "string" && page.startsWith("/")
    ? page.split(/[?#]/)[0].replace(/^\/order-success\/.*/, "/order-success").slice(0, 200)
    : "/";
  return { session_id, message: text, lang: lang === "en" ? "en" : "bn", page: path };
}

/** Switch, origin and body checks shared by both routes. */
export async function guardChat(
  request: Request,
  env: ChatEnv,
): Promise<{ error: Response } | { config: { url: string; key: string }; body: Record<string, unknown> }> {
  if (request.method !== "POST") return { error: chatJson({ error: "method_not_allowed" }, 405, { allow: "POST" }) };
  const config = chatConfig(env);
  if (!config) return { error: chatJson({ error: "agent_disabled" }, 503) };
  if (!sameOrigin(request)) return { error: chatJson({ error: "origin_not_allowed" }, 403) };
  const body = await readBody(request);
  if (!body) return { error: chatJson({ error: "bad_request" }, 400) };
  return { config, body };
}

export function parseSessionId(body: Record<string, unknown>): string | null {
  return typeof body.session_id === "string" && UUID_V4.test(body.session_id) ? body.session_id : null;
}

// The call to the chat engine is added here once its API is agreed. Until then a
// valid request gets the same honest "unavailable" answer as a switched-off chat.
const notConnected = () => chatJson({ error: "agent_disabled" }, 503);

export async function handleChat(request: Request, env: ChatEnv): Promise<Response> {
  const guard = await guardChat(request, env);
  if ("error" in guard) return guard.error;
  if (!parseChat(guard.body)) return chatJson({ error: "bad_request" }, 400);
  return notConnected();
}

export async function handleErase(request: Request, env: ChatEnv): Promise<Response> {
  const guard = await guardChat(request, env);
  if ("error" in guard) return guard.error;
  if (!parseSessionId(guard.body)) return chatJson({ error: "bad_request" }, 400);
  return notConnected();
}
