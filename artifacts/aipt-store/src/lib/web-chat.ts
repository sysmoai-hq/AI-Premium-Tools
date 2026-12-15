// Browser side of the AIPT web chat. It calls only this site's own /api/chat.
// The visible switch is the build flag below; the server has its own switch
// (functions/lib/web-chat.ts). Both are off unless somebody sets them.

export const CHAT_WIDGET_ON = import.meta.env.VITE_CHAT_WIDGET === "on";
export const MAX_MESSAGE_CHARS = 1000;

export type Lang = "bn" | "en";
export type ChatReply = { ok: true; replies: string[]; handoff: boolean } | { ok: false; reason: "busy" | "unavailable" };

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

async function post(path: string, body: unknown): Promise<Response> {
  return fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(35_000) });
}

export async function sendChat(sessionId: string, text: string, lang: Lang, page: string): Promise<ChatReply> {
  try {
    const res = await post("/api/chat", { session_id: sessionId, message_id: crypto.randomUUID(), text, lang, page });
    if (res.status === 429) return { ok: false, reason: "busy" };
    if (!res.ok) return { ok: false, reason: "unavailable" };
    const data = await res.json();
    if (!Array.isArray(data?.replies)) return { ok: false, reason: "unavailable" };
    const replies = data.replies.filter((r: unknown): r is string => typeof r === "string" && r.trim() !== "");
    // No reply text means a person has taken over the chat.
    return { ok: true, replies, handoff: data.handoff === true || replies.length === 0 };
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
