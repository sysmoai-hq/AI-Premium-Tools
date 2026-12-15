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

export type ChatRequest = { session_id: string; message_id: string; text: string; lang: "bn" | "en"; page: string };

export const MAX_MESSAGE_CHARS = 1000;
const MAX_BODY_CHARS = 8000;
const ENGINE_TIMEOUT_MS = 30_000;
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

// Visitor limit: 12 requests a minute per IP address, held in this isolate's
// memory only. Cloudflare runs many isolates, so this slows a careless script
// but is not a hard limit; add a WAF rate-limiting rule on /api/chat* before
// go-live. The engine also has its own session and daily limits.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 12;
const recent = new Map<string, number[]>();

export function secondsUntilAllowed(ip: string, now = Date.now()): number {
  if (recent.size > 5000) recent.clear();
  const hits = (recent.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) return Math.ceil((hits[0] + WINDOW_MS - now) / 1000);
  recent.set(ip, [...hits, now]);
  return 0;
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
  const { session_id, message_id, text: rawText, lang, page } = body;
  if (typeof session_id !== "string" || !UUID_V4.test(session_id)) return null;
  if (typeof message_id !== "string" || !UUID_V4.test(message_id)) return null;
  if (typeof rawText !== "string") return null;
  const text = rawText.trim();
  if (!text || text.length > MAX_MESSAGE_CHARS) return null;
  // Path only: a query string can carry an order number or a phone number.
  // The order-success path carries one too, so only its first part is kept.
  const path = typeof page === "string" && page.startsWith("/")
    ? page.split(/[?#]/)[0].replace(/^\/order-success\/.*/, "/order-success").slice(0, 200)
    : "/";
  return { session_id, message_id, text, lang: lang === "en" ? "en" : "bn", page: path };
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
  const wait = secondsUntilAllowed(request.headers.get("cf-connecting-ip") ?? "unknown");
  if (wait > 0) return { error: chatJson({ error: "rate_limited" }, 429, { "retry-after": String(wait) }) };
  const body = await readBody(request);
  if (!body) return { error: chatJson({ error: "bad_request" }, 400) };
  return { config, body };
}

export function parseSessionId(body: Record<string, unknown>): string | null {
  return typeof body.session_id === "string" && UUID_V4.test(body.session_id) ? body.session_id : null;
}

// ---- the engine, web chat API v1
const BUSINESS_ID = "aipt";

async function callEngine(config: { url: string; key: string }, path: "chat" | "erase", body: object): Promise<Response> {
  return fetch(`${config.url}/web/v1/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-web-chat-key": config.key },
    body: JSON.stringify({ business_id: BUSINESS_ID, ...body }),
    redirect: "manual", // never carry the key to another address
    signal: AbortSignal.timeout(ENGINE_TIMEOUT_MS),
  });
}

/** Engine problems are logged as a status only: no message text, no session id. */
function engineFailure(path: string, why: string | number): Response {
  console.error(JSON.stringify({ web_chat: path, engine: why }));
  return chatJson({ error: "unavailable" }, 503);
}

export async function handleChat(request: Request, env: ChatEnv): Promise<Response> {
  const guard = await guardChat(request, env);
  if ("error" in guard) return guard.error;
  const chat = parseChat(guard.body);
  if (!chat) return chatJson({ error: "bad_request" }, 400);
  try {
    const res = await callEngine(guard.config, "chat", chat);
    if (res.status === 429) return chatJson({ error: "rate_limited" }, 429, { "retry-after": res.headers.get("retry-after") ?? "60" });
    if (!res.ok) return engineFailure("chat", res.status);
    const data = (await res.json()) as { replies?: unknown; handoff?: unknown };
    if (!Array.isArray(data?.replies) || data.replies.some((r) => typeof r !== "string")) return engineFailure("chat", "bad_reply");
    // Only what the widget shows; the hand-over reason is internal.
    return chatJson({ replies: data.replies, handoff: data.handoff === true });
  } catch (error) {
    return engineFailure("chat", error instanceof Error ? error.name : "error");
  }
}

export async function handleErase(request: Request, env: ChatEnv): Promise<Response> {
  const guard = await guardChat(request, env);
  if ("error" in guard) return guard.error;
  const session_id = parseSessionId(guard.body);
  if (!session_id) return chatJson({ error: "bad_request" }, 400);
  try {
    const res = await callEngine(guard.config, "erase", { session_id });
    const data = res.ok ? ((await res.json()) as { ok?: unknown }) : null;
    return data?.ok === true ? chatJson({ ok: true }) : engineFailure("erase", res.status);
  } catch (error) {
    return engineFailure("erase", error instanceof Error ? error.name : "error");
  }
}
