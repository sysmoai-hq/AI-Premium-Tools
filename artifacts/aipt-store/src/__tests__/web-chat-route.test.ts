// @vitest-environment node
// The server side of the web chat: off by default, same-origin only, strict input.
import { expect, test } from "vitest";
import { chatConfig, handleChat, handleErase, parseChat } from "../../../../functions/lib/web-chat";

const ID = "3f2b8c1e-5a4d-4e6f-8a9b-0c1d2e3f4a5b";
const ON = { CHAT_ENABLED: "true", CHAT_ENGINE_URL: "https://engine.example", CHAT_ENGINE_KEY: "test-value" };
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://aipremium.tools/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://aipremium.tools", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const ok = { session_id: ID, message: "hello", lang: "en", page: "/" };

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
  for (const body of ["{", "[]", { ...ok, session_id: "1" }, { ...ok, message: " " }, { ...ok, message: "x".repeat(1001) }])
    expect((await handleChat(post(body), ON)).status).toBe(400);
  expect((await handleErase(post({ session_id: "1" }), ON)).status).toBe(400);
});

test("order numbers and query strings never leave the site", () => {
  expect(parseChat({ ...ok, page: "/track-order?phone=017" })?.page).toBe("/track-order");
  expect(parseChat({ ...ok, page: "/order-success/991" })?.page).toBe("/order-success");
  expect(parseChat({ ...ok, page: "https://x.example" })?.page).toBe("/");
});
