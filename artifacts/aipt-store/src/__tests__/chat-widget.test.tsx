// Web chat widget: off by default, honest failure, safe links, real deletion only.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import ChatWidget from "../components/chat-widget";
import { CHAT_WIDGET_ON } from "../lib/web-chat";
import { WHATSAPP_URL } from "../config/contact";

let host: HTMLDivElement;
let root: Root;
const fetchMock = vi.fn();
const answer = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
const button = (label: string) =>
  [...host.querySelectorAll("button")].find((b) => b.textContent?.includes(label) || b.getAttribute("aria-label") === label)!;

async function open() {
  await act(async () => button("AI-কে জিজ্ঞেস করুন").click());
}
async function say(text: string) {
  const box = host.querySelector("textarea")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(box, text);
    box.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => button("পাঠান").click());
}

beforeEach(async () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  sessionStorage.clear();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  await act(async () => root.render(<ChatWidget />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

test("the widget is off unless the build turns it on", () => {
  expect(CHAT_WIDGET_ON).toBe(false);
});

test("opening says it is AI, offers a person, and sends nothing", async () => {
  await open();
  expect(host.textContent).toContain("AI সহকারী, মানুষ নয়");
  expect(host.querySelector(`a[href="${WHATSAPP_URL}"]`)).not.toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
  expect(sessionStorage.length).toBe(0);
});

test("a message goes to this site's own route and the reply is plain text", async () => {
  fetchMock.mockResolvedValue(answer({ replies: ["<img src=x onerror=alert(1)> ঠিক আছে", "দ্বিতীয় উত্তর"], handoff: false }));
  await open();
  await say("থিসিস লিখছি");
  const [path, init] = fetchMock.mock.calls[0];
  expect(path).toBe("/api/chat");
  expect(JSON.parse(init.body)).toMatchObject({ text: "থিসিস লিখছি", lang: "bn", page: "/" });
  expect(host.querySelector('[role="log"] img')).toBeNull();
  expect(host.textContent).toContain("<img src=x");
  expect(host.textContent).toContain("দ্বিতীয় উত্তর");
  expect(host.textContent).not.toContain("টিম এই চ্যাটে উত্তর দিতে পারে না");
});

test("when the chat is unavailable the visitor is sent to WhatsApp", async () => {
  fetchMock.mockResolvedValue(answer({ error: "agent_disabled" }, 503));
  await open();
  await say("hello");
  expect(host.textContent).toContain("এখন উত্তর দিতে পারছি না");
});

test("the chat is called deleted only when the server confirms it", async () => {
  fetchMock.mockResolvedValueOnce(answer({ replies: ["ঠিক আছে"], handoff: false }));
  await open();
  await say("hello");
  const before = sessionStorage.getItem("aipt_chat_session");
  fetchMock.mockResolvedValueOnce(answer({ error: "x" }, 502));
  await act(async () => button("চ্যাট মুছুন").click());
  expect(host.textContent).toContain("এখন মোছা গেল না");
  expect(sessionStorage.getItem("aipt_chat_session")).toBe(before);
  fetchMock.mockResolvedValueOnce(answer({ ok: true }));
  await act(async () => button("চ্যাট মুছুন").click());
  expect(host.textContent).toContain("এই চ্যাট মুছে দেওয়া হয়েছে");
  expect(sessionStorage.getItem("aipt_chat_session")).toBeNull();
});

test("after a hand-over the visitor is told to use WhatsApp, also when there is no reply text", async () => {
  fetchMock.mockImplementation(async () => answer({ replies: [], handoff: false }));
  await open();
  await say("মানুষ");
  expect(host.textContent).toContain("টিম এই চ্যাটে উত্তর দিতে পারে না");
});
