// Browser side of the AIPT web chat. It calls only this site's own /api/chat.
// The visible switch is the build flag below; the server has its own switch
// (functions/lib/web-chat.ts). Both are off unless somebody sets them.
import { WHATSAPP_URL } from "@/config/contact";

export const CHAT_WIDGET_ON = import.meta.env.VITE_CHAT_WIDGET === "on";
export const MAX_MESSAGE_CHARS = 1000;

export type Lang = "bn" | "en";
export type ChatAction = { label: string; url: string };
export type ChatReply = { ok: true; reply: string; actions: ChatAction[] } | { ok: false; reason: "busy" | "unavailable" };

const SESSION_KEY = "aipt_chat_session";

/** One random id per browser tab session. It holds no name, phone or order data. */
export function chatSession(): string {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) return saved;
    const id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID(); // storage blocked: the chat still works for one message
  }
}

export function forgetSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // storage blocked: nothing was saved
  }
}

/** Only this site's own pages and AIPT's own WhatsApp may become a link. */
export function safeActions(value: unknown): ChatAction[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((a): a is ChatAction => {
      if (!a || typeof a.label !== "string" || !a.label.trim() || typeof a.url !== "string") return false;
      return /^\/(?![/\\])/.test(a.url) || a.url === WHATSAPP_URL || a.url.startsWith(`${WHATSAPP_URL}?`);
    })
    .slice(0, 3)
    .map(({ label, url }) => ({ label: label.slice(0, 60), url }));
}

async function post(path: string, body: unknown): Promise<Response> {
  return fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
}

export async function sendChat(sessionId: string, message: string, lang: Lang, page: string): Promise<ChatReply> {
  try {
    const res = await post("/api/chat", { session_id: sessionId, message, lang, page });
    if (res.status === 429) return { ok: false, reason: "busy" };
    if (!res.ok) return { ok: false, reason: "unavailable" };
    const data = await res.json();
    if (typeof data?.reply !== "string" || !data.reply.trim()) return { ok: false, reason: "unavailable" };
    return { ok: true, reply: data.reply, actions: safeActions(data.actions) };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

/** True only when the server confirmed the deletion. */
export async function eraseChat(sessionId: string): Promise<boolean> {
  try {
    const res = await post("/api/chat/erase", { session_id: sessionId });
    return res.ok && (await res.json())?.ok === true;
  } catch {
    return false;
  }
}
