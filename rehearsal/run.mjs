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

// --- Server side -----------------------------------------------------------
for (const p of ["/api/customers", "/api/orders"]) {
  const r = await post(BASE + p, { name: "Rehearsal", phone: "00000000001" });
  const j = await r.json(); check(`hold keeps refusing ${p}`, r.status === 503 && j.code === "COMMERCE_HOLD", r.status);
}
const list = await (await fetch(`${BASE}/api/products`)).json();
const raw = await (await fetch(`${BASE}/products`)).text();
const priced = (raw.match(/<li><a href="\/products\/[^"]+">[^<]+<\/a> ৳\d+<\/li>/g) ?? []).length;
check("raw /products lists every plan with its price", list.length > 200 && priced === list.length, `${priced} priced of ${list.length}`);
const claudeRaw = await (await fetch(`${BASE}/claude-price-bangladesh`)).text();
check("raw Claude page has four priced plans", (claudeRaw.match(/<li><a href="\/products\/claude-[^"]+">[^<]+: ৳\d+<\/a><\/li>/g) ?? []).length === 4);
check("sitemap lists the Claude page", (await (await fetch(`${BASE}/sitemap.xml`)).text()).includes("/claude-price-bangladesh<"));
// Price pages (857, 858): in the plain HTML with every price, and in the sitemap
const GUIDES = [["/midjourney-price-bangladesh", ["midjourney-standard", "midjourney-pro", "midjourney-mega"]], ["/chatgpt-price-bangladesh", ["chatgpt-go", "chatgpt-plus"]], ["/runway-price-bangladesh", ["runway-standard", "runway-pro"]], ["/google-ai-price-bangladesh", ["google-ai-plus", "google-ai-pro", "google-ai-ultra-5x", "google-ai-ultra-20x"]]];
const map = await (await fetch(`${BASE}/sitemap.xml`)).text();
for (const [path, slugs] of GUIDES) {
  const page = await (await fetch(BASE + path)).text(); const prices = slugs.map((slug) => list.find((p) => p.slug === slug)?.price_bdt);
  check(`raw ${path} has every plan's price and is in the sitemap`, prices.every((n) => n && page.includes("৳" + n.toLocaleString("en-US"))) && map.includes(path + "<"), prices.join(" "));
}
// Withdrawn plans (859): gone from the catalog, their addresses still answer; an order for one is refused
const GONE = ["cursor-pro", "cursor-pro-plus", "supergrok"];
check("262 live plans, plus Google AI Plus, minus the three withdrawn", list.length === 260, list.length);
check("withdrawn plans are not in the list, the products page or the sitemap", !list.some((p) => /Cursor|SuperGrok/.test(p.name)) && !/Cursor Pro|SuperGrok/.test(raw) && !GONE.some((slug) => map.includes(`/products/${slug}<`)));
for (const slug of GONE) {
  const r = await fetch(`${BASE}/products/${slug}`); const page = await r.text();
  check(`/products/${slug} answers and explains`, r.status === 200 && page.includes("AIPT does not sell") && /index,follow/.test(page) && !page.includes("noindex"), r.status);
}
const old = await fetch(`${BASE}/products/9116`, { redirect: "manual" });
check("the old number of Cursor Pro leads to its address", old.status === 301 && (old.headers.get("location") ?? "").endsWith("/products/cursor-pro"), `${old.status} ${old.headers.get("location")}`);
{
  const buyer = await (await post(`${OPEN}/api/customers`, { name: "Rehearsal Buyer", phone: "00000000056" })).json();
  const refused = await post(`${OPEN}/api/orders`, { customer_id: buyer.id, order_token: buyer.order_token, payment_method: "bkash", items: [{ product_id: 9116, quantity: 1 }] });
  check("an order for a withdrawn plan is refused", refused.status >= 400 && refused.status < 500, refused.status);
}
const linked = [...new Set([...raw.matchAll(/href="(\/products\/[a-z0-9-]+)"/g)].map((m) => m[1]))];
const broken = []; for (const path of linked) { const r = await fetch(BASE + path); if (r.status !== 200) broken.push(`${path} ${r.status}`); await r.arrayBuffer(); }
check("every product link on the products page opens", linked.length === 260 && broken.length === 0, `${linked.length} links, broken: ${broken.join(", ") || "none"}`);
// Google AI price step
for (const [slug, price] of [["google-ai-plus", 990], ["google-ai-ultra-5x", 10990]]) {
  const item = list.find((p) => p.slug === slug);
  check(`${slug} is on sale at the proposed price`, item?.price_bdt === price && raw.includes(`/products/${slug}"`), item?.price_bdt);
}
// Order proof and admin sign-in, on the server where ordering is switched on (local database, made-up data)
const fake = { authorization: "Bearer made-up" };
const orderBody = { customer_id: 77, payment_method: "bkash", items: [{ product_id: 9002, quantity: 1 }] };
check("order for somebody else's customer id refused", (await post(`${OPEN}/api/orders`, orderBody)).status === 403);
check("a made-up Authorization header does not get around it", (await post(`${OPEN}/api/orders`, orderBody, fake)).status === 403);
const me = await (await post(`${OPEN}/api/customers`, { name: "Rehearsal Buyer", phone: "00000000055" })).json();
const placed = await post(`${OPEN}/api/orders`, { ...orderBody, customer_id: me.id, order_token: me.order_token });
check("the normal checkout order still works", placed.status === 201, placed.status);
const rawCount = (await (await fetch(`${OPEN}/api/products`, { headers: fake })).json()).length;
check("a made-up Authorization header sees only the public catalog", rawCount === list.length, `${rawCount} of ${list.length}`);
const login = (password) => post(`${OPEN}/api/admin/login`, { password });
const good = await login("rehearsal-password"); const session = (await good.json()).token;
check("admin signs in", good.status === 200 && /^v2\./.test(session));
check("admin sees customers, a visitor does not", (await fetch(`${OPEN}/api/customers`, { headers: { authorization: `Bearer ${session}` } })).status === 200 && (await fetch(`${OPEN}/api/customers`)).status === 401);
const tries = await Promise.all(Array.from({ length: 12 }, () => login("wrong").then((r) => r.status)));
check("five wrong passwords, then a wait", tries.filter((s) => s === 401).length === 5 && tries.filter((s) => s === 429).length === 7, tries.join(" "));
check("the wait holds for the right password too", (await login("rehearsal-password")).status === 429);
const schema = await (await fetch(`${BASE}/api/db-schema`)).json();
check("database health knows the new table step", schema.status === "ok", schema.migration);
const known = await post(`${OPEN}/api/customers`, { name: "Someone Else", phone: "00000000077" });
const knownText = await known.text();
check("known phone returns nothing stored", known.status === 201 && !/Stored Rehearsal|stored@example/.test(knownText), known.status);
const bad = await post(`${OPEN}/api/reviews`, { product_id: 9002, customer_name: "Rehearsal", body: "A made-up review text.", rating: 9 });
check("review rating 9 refused", bad.status === 400, bad.status);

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

for (const s of [{ name: "phone", width: 390, height: 844, mobile: true, buy: "mobile-btn-buy" }, { name: "desktop", width: 1366, height: 900, mobile: false, buy: "btn-buy-now" }]) {
  console.log(`--- ${s.name}`);
  await cdp("Emulation.setDeviceMetricsOverride", { width: s.width, height: s.height, deviceScaleFactor: 1, mobile: s.mobile });
  await go("/"); await js("localStorage.clear()");
  await go("/products/chatgpt-go");
  if (!(await until(tid(s.buy), "the product page"))) continue;
  check("product price", (await js(`${tid("text-price")}.textContent`)).trim() === "৳1,299");
  check("product page does not say the method comes after payment", !(await js("/confirmed after payment/i.test(document.body.innerText)")));
  await fits("product page"); await shot(`${s.name}-1-product`);
  await press(tid(s.buy), "Buy Now");
  if (!(await until(tid("btn-whatsapp-order"), "the WhatsApp order page"))) continue;
  check("Buy Now lands on /checkout", (await js("location.pathname")) === "/checkout");
  check("no payment form and no payment number", await js(`!${tid("input-payment-ref")} && !${tid("btn-place-order")} && !/01970679938/.test(document.querySelector('main, #root').innerText.split('Contact')[0])`));
  check("no line on the page says the method comes after payment", !(await js("/confirmed after payment/i.test(document.body.innerText)")));
  check("asks not to pay first", await js("/don't send money before we reply/i.test(document.body.innerText)"));
  const href = new URL(await js(`${tid("btn-whatsapp-order")}.href`));
  const text = href.searchParams.get("text"); const ref = await js(`${tid("text-order-ref")}.textContent`);
  check("link goes to the shop's WhatsApp", href.origin + href.pathname === "https://wa.me/8801970679938", href.origin + href.pathname);
  check("message holds plan, price and reference", text.includes("ChatGPT Go Personal x1: ৳1,299") && text.includes("Total: ৳1,299") && text.includes(ref), JSON.stringify(text));
  check("link opens in a new tab", (await js(`${tid("btn-whatsapp-order")}.target`)) === "_blank");
  await js("window.scrollTo(0,0)"); await sleep(5500); await fits("order page"); await shot(`${s.name}-2-order`);
  // second plan, then the cart
  await go("/products/claude-pro"); await until(tid(s.mobile ? "mobile-btn-add" : "btn-add-to-cart"), "Claude Pro page");
  await press(tid(s.mobile ? "mobile-btn-add" : "btn-add-to-cart"), "Add to Cart"); await sleep(500);
  await go("/cart"); await until(tid("btn-checkout"), "the cart"); await fits("cart"); await shot(`${s.name}-3-cart`);
  await press(tid("btn-checkout"), "Checkout"); await until(tid("btn-whatsapp-order"), "the order page for two plans");
  const two = new URL(await js(`${tid("btn-whatsapp-order")}.href`)).searchParams.get("text");
  check("two plans and the right total", two.includes("ChatGPT Go Personal x1") && two.includes("Claude Pro Personal x1: ৳3,390") && two.includes("Total: ৳4,689"), JSON.stringify(two));
  await go("/claude-price-bangladesh"); await until(tid("claude-plan-claude-max-20x"), "the Claude price page");
  const cards = await js(`[...document.querySelectorAll('[data-testid^="claude-plan-"]')].map(c=>c.innerText.replace(/\\n+/g,' ').slice(0,60)+' > '+decodeURIComponent(c.querySelector('a[target=_blank]').href))`);
  check("Claude page shows four plans, each with a WhatsApp order", cards.length === 4 && cards.every((c) => c.includes("https://wa.me/8801970679938?text=Hi AIPT, I want to order Claude")), "\n   " + cards.join("\n   "));
  await fits("Claude page"); await shot(`${s.name}-4-claude`);
  await go("/products"); await until("document.querySelectorAll('[data-testid^=\"card-product-\"]').length > 0", "the products page"); await sleep(800); await fits("products page"); await shot(`${s.name}-5-products`);
  check("footer asks for no email", await js("!document.querySelector('footer form, footer input')"));
  await js("document.querySelector('footer').scrollIntoView()"); await sleep(500); await shot(`${s.name}-6-footer`);
  await go("/products/google-ai-plus"); await until(tid("text-price"), "the Google AI Plus page");
  check("Google AI Plus page price", (await js(`${tid("text-price")}.textContent`)).trim() === "৳990", await js(`${tid("text-price")}.textContent`));
  await go("/products/supergrok"); await until(tid("alternative-chatgpt-plus"), "the withdrawn SuperGrok page");
  check("withdrawn page shows no buy button", !(await js(`!!(${tid("btn-add-to-cart")} || ${tid("mobile-btn-add")})`)) && (await js(`${tid("text-withdrawn")}.textContent`)).includes("SuperGrok"));
  await fits("withdrawn page"); await shot(`${s.name}-8-withdrawn`);
  for (const [path, slugs] of GUIDES) {
    await go(path); await until(tid(`price-plan-${slugs.at(-1)}`), `the page ${path}`);
    const shown = await js(`[...document.querySelectorAll('[data-testid^="price-plan-"]')].map(c=>c.dataset.testid.slice(11)).join(' ')`);
    check(`${path} shows its plans`, shown === slugs.join(" "), shown); await fits(path); await shot(`${s.name}-7${path.replaceAll("/", "-")}`);
  }
  await js("localStorage.setItem('aipt_admin','true');localStorage.setItem('aipt_admin_token','v2.1000.old')");
  await go("/admin"); check("a finished admin session goes back to sign-in", await until(tid("input-admin-password"), "the admin sign-in form"));
  await js("localStorage.clear()");
}
check("no script errors in the browser", errors.length === 0, errors.join(" || "));
const outside = [...new Set(requested.filter((r) => /wa\.me|whatsapp/i.test(r)))];
check("nothing was sent to WhatsApp", outside.length === 0, outside.join(", "));
check("the browser wrote nothing to the server", !requested.some((r) => r.startsWith("POST http://127.0.0.1")), requested.filter((r) => r.startsWith("POST")).join(", "));
ws.close(); chrome.kill();
console.log(failed ? `RESULT: ${failed} failed` : "RESULT: all passed");
process.exitCode = failed ? 1 : 0; process.stdout.write("", () => process.exit());
