// @vitest-environment node
// The server side of the web chat: off by default, same-origin only, strict input.
import { afterEach, expect, test, vi } from "vitest";
import { chatConfig, handleChat, handleErase, parseChat, secondsUntilAllowed } from "../../../../functions/lib/web-chat";

const ID = "3f2b8c1e-5a4d-4e6f-8a9b-0c1d2e3f4a5b";
const ON = { CHAT_ENABLED: "true", CHAT_ENGINE_URL: "https://engine.example", CHAT_ENGINE_KEY: "test-value" };
let visitor = 0;
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://aipremium.tools/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://aipremium.tools", "cf-connecting-ip": `visitor-${++visitor}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
afterEach(() => vi.unstubAllGlobals());
const ok = { session_id: ID, message_id: ID, text: "hello", lang: "en", page: "/" };

test("the chat stays off unless every server value is set", async () => {
  expect(chatConfig({})).toBeNull();
  expect(chatConfig({ ...ON, CHAT_ENABLED: undefined })).toBeNull();
  expect(chatConfig({ ...ON, CHAT_ENGINE_KEY: " " })).toBeNull();
  expect(chatConfig({ ...ON, CHAT_ENGINE_URL: "http://engine.example" })).toBeNull();
  expect(chatConfig(ON)).not.toBeNull();
  for (const handle of [handleChat, handleErase]) expect((await handle(post(ok), {})).status).toBe(503);
});

test("other sites, other methods and bad bodies are refused", async () => {
  expect((await handleChat(post(ok, { origin: "https://evil.example" }), ON)).status).toBe(403);
  expect((await handleChat(new Request("https://aipremium.tools/api/chat"), ON)).status).toBe(405);
  for (const body of ["{", "[]", { ...ok, session_id: "1" }, { ...ok, message_id: "1" }, { ...ok, text: " " }, { ...ok, text: "x".repeat(1001) }])
    expect((await handleChat(post(body), ON)).status).toBe(400);
  expect((await handleErase(post({ session_id: "1" }), ON)).status).toBe(400);
});

test("order numbers and query strings never leave the site", () => {
  expect(parseChat({ ...ok, page: "/track-order?phone=017" })?.page).toBe("/track-order");
  expect(parseChat({ ...ok, page: "/order-success/991" })?.page).toBe("/order-success");
  expect(parseChat({ ...ok, page: "https://x.example" })?.page).toBe("/");
});

test("the engine gets AIPT's id and key, and the visitor's browser gets only the replies", async () => {
  const engine = vi.fn(async (_url: string, _init: RequestInit) =>
    new Response(JSON.stringify({ replies: ["hi"], handoff: true, handoff_reason: "human_request", lang: "en" })));
  vi.stubGlobal("fetch", engine);
  const res = await handleChat(post(ok, { "cf-connecting-ip": "203.0.113.9" }), ON);
  expect(await res.json()).toEqual({ replies: ["hi"], handoff: true });
  const [url, init] = engine.mock.calls[0];
  expect(url).toBe("https://engine.example/web/v1/chat");
  expect(new Headers(init.headers).get("x-web-chat-key")).toBe("test-value");
  expect(JSON.parse(String(init.body))).toEqual({ business_id: "aipt", ...ok });
  expect(JSON.stringify(init)).not.toContain("203.0.113.9");
});

test("engine trouble becomes a plain 'unavailable', and deletion is never claimed early", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const engine = (body: unknown, status = 200, headers = {}) =>
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(body), { status, headers }));
  for (const [body, status] of [[{ error: "bad_key" }, 401], [{ reply: "old shape" }, 200]] as const) {
    engine(body, status);
    expect((await handleChat(post(ok), ON)).status).toBe(503);
  }
  vi.stubGlobal("fetch", async () => { throw new DOMException("slow", "TimeoutError"); });
  expect((await handleChat(post(ok), ON)).status).toBe(503);
  engine({ error: "rate_limited" }, 429, { "retry-after": "20" });
  const limited = await handleChat(post(ok), ON);
  expect([limited.status, limited.headers.get("retry-after")]).toEqual([429, "20"]);
  engine({ ok: false });
  expect((await handleErase(post({ session_id: ID }), ON)).status).toBe(503);
  engine({ ok: true });
  expect(await (await handleErase(post({ session_id: ID }), ON)).json()).toEqual({ ok: true });
});

test("one address may send 12 requests a minute", () => {
  for (let i = 0; i < 12; i++) expect(secondsUntilAllowed("198.51.100.1", 1000)).toBe(0);
  expect(secondsUntilAllowed("198.51.100.1", 31_000)).toBe(30);
  expect(secondsUntilAllowed("198.51.100.2", 31_000)).toBe(0);
  expect(secondsUntilAllowed("198.51.100.1", 61_000)).toBe(0);
});
