// Release rehearsal for PRs 850, 851 and 852 together. Runs only against a local server with a local database.
// It never opens the WhatsApp link: it reads the link's address and checks the text inside it.
import { spawn } from "node:child_process";
import fs from "node:fs";
const BASE = "http://127.0.0.1:8788", OPEN = "http://127.0.0.1:8789", OUT = "/tmp/rehearsal";
fs.mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (name, ok, detail = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail === "" ? "" : ` | ${detail}`}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const post = (url, body, headers = {}) => fetch(url, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", ...headers } });

const GUIDES = { "/midjourney-price-bangladesh": 3, "/chatgpt-price-bangladesh": 2, "/runway-price-bangladesh": 2, "/google-ai-price-bangladesh": 4 };
for (const [path, n] of Object.entries(GUIDES)) {
  const html = await (await fetch(BASE + path)).text();
  check(`raw ${path} has ${n} priced plans, its Bangla text and one h1`, (html.match(/<li><a href="\/products\/[^"]+">[^<]+: ৳\d+<\/a><\/li>/g) ?? []).length === n && /[\u0980-\u09FF]{3}/.test(html) && (html.match(/<h1>/g) ?? []).length === 1);
  check(`raw ${path} points to itself`, html.includes(`<link rel="canonical" href="https://aipremium.tools${path}"`));
}
const map = await (await fetch(`${BASE}/sitemap.xml`)).text();
check("sitemap lists all price pages", [...Object.keys(GUIDES), "/claude-price-bangladesh"].every((p) => map.includes(`${p}<`)));

// --- Browser (Chrome that ships with the runner, driven over its own protocol) ---------
const chrome = spawn("google-chrome", ["--headless=new", "--no-first-run", "--remote-debugging-port=9333", "--user-data-dir=/tmp/chrome-rehearsal", "about:blank"], { stdio: "ignore" });
let target;
for (let i = 0; i < 60 && !target; i++) { await sleep(500); target = await fetch("http://127.0.0.1:9333/json/list").then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => undefined); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0; const waiting = new Map(); const errors = []; const requested = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); }
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.method === "Network.requestWillBeSent") requested.push(`${m.params.request.method} ${m.params.request.url}`);
});
const cdp = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => { const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "evaluate failed"); return r.result.value; };
const until = async (expression, what) => { for (let i = 0; i < 80; i++) { if (await js(`!!(${expression})`).catch(() => false)) return true; await sleep(250); } check(`waited for ${what}`, false, await js("location.pathname + ' ' + document.body.innerText.slice(0,200)")); return false; };
const go = async (path) => { await cdp("Page.navigate", { url: BASE + path }); await sleep(400); };
const shot = async (name) => { const { data } = await cdp("Page.captureScreenshot", { format: "jpeg", quality: 55 }); fs.writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(data, "base64")); console.log(`SHOT ${name} ${data}`); };
const tid = (t) => `document.querySelector('[data-testid="${t}"]')`;
// A real mouse press at the button's centre, so a covered or off-screen button fails the test.
const press = async (el, what) => {
  await js(`${el}.scrollIntoView({block:"center"})`); await sleep(200);
  const p = await js(`(()=>{const r=${el}.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;const hit=document.elementFromPoint(x,y);return {x,y,w:r.width,h:r.height,hit:!!hit&&(${el}.contains(hit)||hit.contains(${el}))}})()`);
  check(`${what} can be pressed`, p.hit && p.w > 0, `${Math.round(p.w)}x${Math.round(p.h)}`);
  for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: 1 });
};
const fits = async (what) => check(`${what} fits the screen width`, await js("document.documentElement.scrollWidth <= window.innerWidth + 1"), await js("document.documentElement.scrollWidth + ' in ' + window.innerWidth"));
for (const d of ["Page", "Runtime", "Network"]) await cdp(`${d}.enable`);

for (const s of [{ name: "phone", width: 390, height: 844, mobile: true }, { name: "desktop", width: 1366, height: 900, mobile: false }]) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: s.width, height: s.height, deviceScaleFactor: 1, mobile: s.mobile });
  for (const [path, n] of Object.entries(GUIDES)) {
    await go(path); if (!(await until("document.querySelectorAll('[data-testid^=\"price-plan-\"]').length > 0", path))) continue; await sleep(700);
    const cards = await js(`[...document.querySelectorAll('[data-testid^="price-plan-"]')].map(c=>decodeURIComponent(c.querySelector('a[target=_blank]').href))`);
    check(`${s.name} ${path}: ${n} plans, each orders on the shop's WhatsApp and asks before paying`, cards.length === n && cards.every((c) => c.startsWith("https://wa.me/8801970679938?text=Hi AIPT, I want to order ") && c.endsWith("Please confirm before I pay.")), "\n   " + cards.join("\n   "));
    check(`${s.name} ${path}: price sentence and schema`, await js(`/^At AIPT, .+paid in BDT\\.$/.test(${tid("price-sentence")}.textContent) && [...document.querySelectorAll('script[type="application/ld+json"]')].some(x=>x.textContent.includes('FAQPage'))`));
    await fits(`${s.name} ${path}`); await shot(`${s.name}${path.replaceAll("/", "-")}`);
  }
  await js("document.querySelector('footer').scrollIntoView()"); await sleep(400);
  check(`${s.name} footer links every price page`, await js(`${JSON.stringify(Object.keys(GUIDES))}.every(p=>document.querySelector('footer a[href="'+p+'"]'))`)); await shot(`${s.name}-footer`);
}
check("no script errors in the browser", errors.length === 0, errors.join(" || "));
check("nothing was sent to WhatsApp", !requested.some((r) => /wa\.me|whatsapp/i.test(r)));
ws.close(); chrome.kill();
console.log(failed ? `RESULT: ${failed} failed` : "RESULT: all passed");
process.exitCode = failed ? 1 : 0; process.stdout.write("", () => process.exit());
