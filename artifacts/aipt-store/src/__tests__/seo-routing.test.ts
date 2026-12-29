// @vitest-environment node
// Synthetic tests for functions/lib/seo-routing.ts (PR #764 + follow-up).
// No network, no D1, no Cloudflare: D1 and HTMLRewriter are in-memory mocks.
import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { PRODUCTS_LIST_TIMEOUT_MS, handlePageRequest } from "../../../../functions/lib/seo-routing";
import { productSeo } from "../../../../functions/lib/product-seo";
import { AIPT_COMMERCIAL_RULES } from "../../../../functions/lib/commercial-policy";
import { GUIDE_CATEGORIES, GUIDE_NEEDS, GUIDE_TOOLS } from "../../../../functions/lib/ai-tools-guide-routes";
import { guideMeta } from "../../../../functions/lib/ai-tools-guide-seo";
import { productPath, resolveProductId } from "../lib/product-path";

// --- HTMLRewriter mock: runs each element handler once against a recording element
// (per comma-separated selector) and leaves the body untouched. `lastWrite` holds what
// the most recent transform() wrote: inner content (and its options) and attributes by selector.
type Written = { inner: Record<string, string>; innerOptions: Record<string, unknown>; attrs: Record<string, Record<string, string>>; appended: string[] };
const rewrites: string[] = [];
let lastWrite: Written | undefined;
(globalThis as any).HTMLRewriter = class {
  private handlers: Array<[string, any]> = [];
  on(selector: string, h: any) { rewrites.push(selector); this.handlers.push([selector, h]); return this; }
  transform(r: Response) {
    const w: Written = { inner: {}, innerOptions: {}, attrs: {}, appended: [] };
    for (const [selector, h] of this.handlers) {
      for (const sel of selector.split(/,\s*/)) {
        h.element?.({
          setInnerContent: (content: string, options?: unknown) => { w.inner[sel] = content; w.innerOptions[sel] = options; },
          setAttribute: (name: string, value: string) => { (w.attrs[sel] ??= {})[name] = value; },
          append: (content: string) => { w.appended.push(content); },
        });
      }
    }
    lastWrite = w;
    return new Response(r.body, { status: r.status, headers: r.headers });
  }
};


// --- Synthetic catalog (fixture names follow the commercial rule patterns). ---
type Row = { id: number; name: string; price_bdt: number; is_active: number; commercial_state: string; category_id: number; sort_order: number; description?: string };
const ROWS: Row[] = [
  // `description` is D1 free text: it must never reach the crawlable fallback.
  { id: 1, name: "ChatGPT Plus — Personal", price_bdt: 3390, is_active: 1, commercial_state: "CUSTOMER_OWNED", category_id: 1, sort_order: 0, description: "UNREVIEWED-D1-FREE-TEXT" },
  { id: 2, name: "ChatGPT Plus — Personal", price_bdt: 999,  is_active: 1, commercial_state: "CUSTOMER_OWNED", category_id: 1, sort_order: 1 }, // wrong price
  { id: 3, name: "ChatGPT Plus Shared Seat", price_bdt: 350, is_active: 1, commercial_state: "HOLD", category_id: 1, sort_order: 2 },       // no rule / HOLD
  { id: 5, name: "ChatGPT Plus Annual — Personal", price_bdt: 3390, is_active: 1, commercial_state: "CUSTOMER_OWNED", category_id: 1, sort_order: 3 }, // same rule as 1
  { id: 4, name: "Claude Pro — Personal",   price_bdt: 3390, is_active: 0, commercial_state: "CUSTOMER_OWNED", category_id: 2, sort_order: 0 }, // inactive
];

function mockDb(fail = false, rows: Row[] = ROWS): any {
  return {
    calls: 0, // number of prepare() calls, i.e. D1 queries
    prepare(sql: string) {
      this.calls++;
      if (fail) throw new Error("D1 unavailable");
      return {
        bind: (id: number) => ({ first: async () => rows.find((r) => r.id === id) ?? null }),
        all: async () => ({ results: rows.filter((r) => /is_active = 1/.test(sql) ? r.is_active === 1 : true) }),
      };
    },
  };
}

const shell = () => new Response("<html><head><title>x</title></head></html>", { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
const nextShell = async () => shell();
const req = (path: string, init: RequestInit = {}, host = "aipremium.tools") => new Request(`https://${host}${path}`, init);

test("www → 301 apex, keeps path and query", async () => {
  const r = await handlePageRequest(req("/products?category_id=2", {}, "www.aipremium.tools"), mockDb(), nextShell);
  expect(r.status).toBe(301);
  expect(r.headers.get("location")).toBe("https://aipremium.tools/products?category_id=2");
});

test("trailing slash → 301 bare path", async () => {
  const r = await handlePageRequest(req("/about/"), mockDb(), nextShell);
  expect(r.status).toBe(301);
  expect(r.headers.get("location")).toBe("https://aipremium.tools/about");
});

test("known static page → 200 indexable", async () => {
  const r = await handlePageRequest(req("/about"), mockDb(), nextShell);
  expect(r.status).toBe(200);
  expect(r.headers.get("x-robots-tag")).toBe(null);
});

test("unknown route → real 404 + noindex", async () => {
  const r = await handlePageRequest(req("/this-route-does-not-exist-xyz"), mockDb(), nextShell);
  expect(r.status).toBe(404);
  expect(r.headers.get("x-robots-tag")).toBe("noindex");
});

test("sellable product slug → 200 indexable", async () => {
  const r = await handlePageRequest(req("/products/chatgpt-plus"), mockDb(), nextShell);
  expect(r.status).toBe(200);
  expect(r.headers.get("x-robots-tag")).toBe(null);
});

test("numeric product URL → 301 to its slug, keeps query", async () => {
  const r = await handlePageRequest(req("/products/1?utm_source=x"), mockDb(), nextShell);
  expect(r.status).toBe(301);
  expect(r.headers.get("location")).toBe("https://aipremium.tools/products/chatgpt-plus?utm_source=x");
});

test("second row matching the same rule keeps its numeric URL (never redirected to another product)", async () => {
  const r = await handlePageRequest(req("/products/5"), mockDb(), nextShell);
  expect(r.status).toBe(200);
  expect(r.headers.get("location")).toBe(null);
});

test("known slug without a sellable product → 404; wrong case → 404", async () => {
  for (const p of ["/products/claude-pro", "/products/ChatGPT-Plus"]) {
    const r = await handlePageRequest(req(p), mockDb(), nextShell);
    expect(r.status, p).toBe(404);
  }
});

test("unknown slug never queries D1; known slug during an outage → 503", async () => {
  expect((await handlePageRequest(req("/products/not-a-plan"), mockDb(true), nextShell)).status).toBe(404);
  const orig = console.error; console.error = () => {};
  try {
    const r = await handlePageRequest(req("/products/chatgpt-plus"), mockDb(true), nextShell);
    expect(r.status).toBe(503);
  } finally { console.error = orig; }
});

test("slugs are unique and cannot be mistaken for numeric ids", () => {
  const ids = AIPT_COMMERCIAL_RULES.map((rule) => rule.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
});

test("product search copy names the plan and its price and makes no service promise", () => {
  const seo = productSeo({ name: "ChatGPT Plus — Personal", price_bdt: 3390 });
  expect(seo.title).toBe("ChatGPT Plus — Personal Price in Bangladesh — ৳3390 | AIPT");
  expect(seo.description).toContain("৳3390");
  expect(`${seo.title} ${seo.description}`).not.toMatch(/warranty|refund|guarantee|unlimited|hour|minute/i);
});

test("storefront resolves numeric ids and slugs", () => {
  const products = [{ id: 1, slug: "chatgpt-plus" }, { id: 5 }];
  expect(resolveProductId("chatgpt-plus", products)).toBe(1);
  expect(resolveProductId("5", products)).toBe(5);
  expect(resolveProductId("nope", products)).toBe(undefined);
  expect(resolveProductId("chatgpt-plus", undefined)).toBe(undefined);
  expect(products.map(productPath)).toEqual(["/products/chatgpt-plus", "/products/5"]);
});

for (const [id, why] of [[2, "price mismatch"], [3, "HOLD/shared"], [4, "inactive"], [999, "missing"]] as const) {
  test(`product ${id} (${why}) → 404`, async () => {
    const r = await handlePageRequest(req(`/products/${id}`), mockDb(), nextShell);
    expect(r.status).toBe(404);
  });
}

test("non-numeric product slug → 404 (today's soft-404 case)", async () => {
  const r = await handlePageRequest(req("/products/this-does-not-exist-xyz"), mockDb(), nextShell);
  expect(r.status).toBe(404);
});

test("leading-zero product id /products/01 → 404 (no duplicate indexable URL)", async () => {
  const r = await handlePageRequest(req("/products/01"), mockDb(), nextShell);
  // Documents current behaviour; a fix should 301 to /products/1 or 404.
  expect(r.status).toBe(404);
});

test("cart → 200 noindex; admin deep route → 200 noindex", async () => {
  for (const p of ["/cart", "/admin/products/5/media", "/order-success/abc"]) {
    const r = await handlePageRequest(req(p), mockDb(), nextShell);
    expect(r.status).toBe(200, p);
    expect(r.headers.get("x-robots-tag")).toBe("noindex", p);
  }
});

test("missing static file served as SPA shell → 404", async () => {
  const r = await handlePageRequest(req("/images/missing.png"), mockDb(), nextShell);
  expect(r.status).toBe(404);
});

test("real static asset passes through untouched", async () => {
  const js = async () => new Response("console.log(1)", { status: 200, headers: { "content-type": "application/javascript" } });
  const r = await handlePageRequest(req("/assets/index-abc.js"), mockDb(), js);
  expect(r.status).toBe(200);
  expect(await r.text()).toBe("console.log(1)");
});

test("POST passes through to next()", async () => {
  let called = false;
  const r = await handlePageRequest(req("/contact", { method: "POST" }), mockDb(), async () => { called = true; return new Response("ok"); });
  expect(called).toBeTruthy();
  expect(r.status).toBe(200);
});

test("sitemap lists static pages + sellable products only", async () => {
  const r = await handlePageRequest(req("/sitemap.xml"), mockDb(), nextShell);
  const xml = await r.text();
  expect(r.headers.get("content-type") ?? "").toMatch(/xml/);
  expect(xml.includes("https://aipremium.tools/products/chatgpt-plus<")).toBeTruthy();
  expect(xml.includes("https://aipremium.tools/products/5<")).toBeTruthy();
  expect(xml.includes("/products/1<")).toBe(false);
  for (const id of [2, 3, 4]) expect(!xml.includes(`/products/${id}<`), `product ${id} must not be listed`).toBeTruthy();
  expect(!xml.includes("/cart<") && !xml.includes("/checkout<")).toBeTruthy();
});

test("unknown non-product route still 404s when D1 is down (no D1 lookup needed)", async () => {
  const r = await handlePageRequest(req("/nope"), mockDb(true), nextShell);
  expect(r.status).toBe(404);
});

test("D1 failure on a product route → logged 503 noindex no-store (not 200, not 404)", async () => {
  const errors: unknown[] = [];
  const orig = console.error; console.error = (...a: unknown[]) => { errors.push(a); };
  try {
    const r = await handlePageRequest(req("/products/999"), mockDb(true), nextShell);
    expect(r.status).toBe(503);
    expect(r.headers.get("retry-after")).toBe("60");
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(r.headers.get("x-robots-tag")).toBe("noindex");
    expect(errors.length).toBe(1);      // now logged for monitoring
  } finally { console.error = orig; }
});

test("D1 failure on /sitemap.xml serves the static fallback and logs", async () => {
  const errors: unknown[] = [];
  const orig = console.error; console.error = (...x: unknown[]) => { errors.push(x); };
  try {
    const r = await handlePageRequest(req("/sitemap.xml"), mockDb(true), async () => new Response("<static/>", { headers: { "content-type": "application/xml" } }));
    expect(await r.text()).toBe("<static/>");
    expect(errors.length).toBe(1);
  } finally { console.error = orig; }
});

// --- Crawlable fallback in #root (for crawlers that do not run JavaScript). ---
const ROOT = "div#root";
const SITE_HREFS = ["/", "/products", "/faq", "/about", "/contact", "/ai-tools-guide"];
const BANNED_CLAIMS = /#1|most affordable|cheapest|1-hour|warranty|\d+\+? (?:happy )?customers/i;

async function render(path: string, db: any = mockDb()) {
  lastWrite = undefined;
  const r = await handlePageRequest(req(path), db, nextShell);
  return { r, w: lastWrite, root: lastWrite?.inner[ROOT] };
}

test("static page fallback: one H1, the meta description and plain links to the main pages", async () => {
  const { r, root, w } = await render("/about");
  expect(r.status).toBe(200);
  expect(root).toBeDefined();
  expect(root!.match(/<h1>/g)?.length).toBe(1);
  expect(root).toContain("<h1>About AIPT</h1>");
  expect(root).toContain("<p>About AIPT, a Bangladesh-based store for selected premium AI subscriptions priced in BDT.</p>");
  for (const href of SITE_HREFS) expect(root, href).toContain(`<a href="${href}">`);
  expect(root!.startsWith("<main")).toBe(true);
  expect(w!.innerOptions[ROOT]).toEqual({ html: true }); // markup, not escaped text
  expect(w!.attrs['meta[name="description"]'].content).toContain("About AIPT");
});

test("every indexable static page has a fallback with no banned claims and stays small", async () => {
  for (const path of ["/", "/products", "/claude-price-bangladesh", "/faq", "/about", "/contact", "/shipping-policy", "/refund-policy", "/privacy-policy", "/terms", "/track-order"]) {
    const { root } = await render(path);
    expect(root, path).toMatch(/<h1>[^<]+<\/h1>/);
    expect(root!, path).not.toMatch(BANNED_CLAIMS);
    expect(new TextEncoder().encode(root!).length, path).toBeLessThan(3072);
  }
});

test("og:description and twitter:description follow the route description", async () => {
  const about = await render("/about");
  for (const sel of ['meta[property="og:description"]', 'meta[name="twitter:description"]']) {
    expect(about.w!.attrs[sel]?.content, sel).toBe("About AIPT, a Bangladesh-based store for selected premium AI subscriptions priced in BDT.");
  }
  const product = await render("/products/chatgpt-plus");
  const { description } = productSeo({ name: "ChatGPT Plus — Personal", price_bdt: 3390 });
  expect(product.w!.attrs['meta[property="og:description"]']?.content).toBe(description);
  expect(product.w!.attrs['meta[name="twitter:description"]']?.content).toBe(description);
});

test("product page fallback: approved name as H1, approved BDT price, breadcrumb, no D1 free text", async () => {
  const { r, root } = await render("/products/chatgpt-plus");
  expect(r.status).toBe(200);
  expect(root).toContain("<h1>ChatGPT Plus — Personal</h1>");
  expect(root).toContain("<p>Price: ৳3390 (BDT)</p>");
  expect(root).toContain('<nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/products">Products</a> › ChatGPT Plus — Personal</nav>');
  expect(root).toContain(productSeo({ name: "ChatGPT Plus — Personal", price_bdt: 3390 }).description);
  expect(root).not.toContain("UNREVIEWED-D1-FREE-TEXT");
  expect(root!).not.toMatch(BANNED_CLAIMS);
});

test("/products fallback links every sellable product with its approved price and nothing else", async () => {
  const { root } = await render("/products");
  expect(root).toContain('<li><a href="/products/chatgpt-plus">ChatGPT Plus — Personal</a> ৳3390</li>');
  expect(root).toContain('<li><a href="/products/5">ChatGPT Plus Annual — Personal</a> ৳3390</li>');
  expect(root!.match(/<li>/g)?.length).toBe(2);
  for (const id of [1, 2, 3, 4]) expect(root!.includes(`href="/products/${id}"`), `product ${id}`).toBe(false);
  expect(root).not.toContain("Shared");
});

test("Claude price page: indexable, in the sitemap, lists only sellable Claude plans with their price", async () => {
  const rows: Row[] = [
    ...ROWS,
    { id: 11, name: "Claude Pro Personal", price_bdt: 3390, is_active: 1, commercial_state: "CUSTOMER_OWNED", category_id: 1, sort_order: 0 },
    { id: 12, name: "Claude Max 5x Personal", price_bdt: 1, is_active: 1, commercial_state: "CUSTOMER_OWNED", category_id: 1, sort_order: 1 }, // wrong price
  ];
  const { r, root } = await render("/claude-price-bangladesh", mockDb(false, rows));
  expect(r.status).toBe(200);
  expect(r.headers.get("x-robots-tag")).toBe(null);
  expect(root).toContain("<h1>Claude Price in Bangladesh</h1>");
  expect(root).toContain('<li><a href="/products/claude-pro">Claude Pro Personal: ৳3390</a></li>');
  expect(root!.match(/<li>/g)?.length).toBe(1);

  const xml = await (await handlePageRequest(req("/sitemap.xml"), mockDb(), nextShell)).text();
  expect(xml).toContain("https://aipremium.tools/claude-price-bangladesh<");
});

test("Claude price page is served without prices when D1 is down, and its copy matches the app", async () => {
  const orig = console.error; console.error = () => {};
  try {
    const { r, root } = await render("/claude-price-bangladesh", mockDb(true));
    expect(r.status).toBe(200);
    expect(root).not.toContain("<li>");
  } finally { console.error = orig; }
  const page = readFileSync(new URL("../pages/claude-price.tsx", import.meta.url), "utf8");
  const { w } = await render("/claude-price-bangladesh");
  expect(page).toContain(`"${w!.inner.title}"`);
  expect(page).toContain(`"${w!.attrs['meta[name="description"]'].content}"`);
});

test("/products list costs one D1 query (slug owners come from the same rows)", async () => {
  const db = mockDb();
  await render("/products", db);
  expect(db.calls).toBe(1);
});

test("/products is served without the list when D1 is slower than the timeout", async () => {
  const slow: any = { prepare: () => ({ all: () => new Promise(() => {}) }) }; // never answers
  const orig = console.error; console.error = () => {};
  try {
    const started = Date.now();
    const { r, root } = await render("/products", slow);
    expect(Date.now() - started).toBeLessThan(PRODUCTS_LIST_TIMEOUT_MS + 1000);
    expect(r.status).toBe(200);
    expect(root).toContain("<h1>All AI Tools</h1>");
    expect(root).not.toContain("<li>");
  } finally { console.error = orig; }
});

test("the storefront shell still has the empty #root the rewriter targets", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  expect(html).toContain('<div id="root"></div>');
});

test("/products still renders (without the list) when D1 is down", async () => {
  const orig = console.error; console.error = () => {};
  try {
    const { r, root } = await render("/products", mockDb(true));
    expect(r.status).toBe(200);
    expect(root).toContain("<h1>All AI Tools</h1>");
    expect(root).not.toContain("<li>");
  } finally { console.error = orig; }
});

test("fallback text is HTML-escaped", async () => {
  const rows: Row[] = [
    { id: 7, name: `ChatGPT Plus <script>alert("x")</script> & 'Co' Personal`, price_bdt: 3390, is_active: 1, commercial_state: "CUSTOMER_OWNED", category_id: 1, sort_order: 0 },
  ];
  for (const path of ["/products/chatgpt-plus", "/products"]) {
    const { root } = await render(path, mockDb(false, rows));
    expect(root, path).toContain("ChatGPT Plus &lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;Co&#39; Personal");
    expect(root!, path).not.toMatch(/<script|alert\("x"\)/);
  }
});

test("404, noindex and redirect routes leave #root empty", async () => {
  for (const path of ["/this-route-does-not-exist-xyz", "/products/2", "/products/not-a-plan", "/images/missing.png", "/cart", "/checkout", "/admin/orders", "/order-success/abc", `/ai-tools-guide/tool/${Object.keys(GUIDE_TOOLS)[0]}`]) {
    const { w, root } = await render(path);
    expect(w, path).toBeDefined();
    expect(root, path).toBeUndefined();
  }
  const redirected = await render("/products/1");
  expect(redirected.r.status).toBe(301);
  expect(redirected.w).toBeUndefined();
});

test("guide pages: H1, the guide intro and a link back to the hub", async () => {
  const hub = await render("/ai-tools-guide");
  expect(hub.root).toContain("<h1>AI Tools Guide</h1>");
  expect(hub.root).toContain(`<p>${guideMeta("hub").description.replace(/'/g, "&#39;")}</p>`);

  const [key, name] = Object.entries(GUIDE_CATEGORIES)[0];
  const category = await render(`/ai-tools-guide/category/${key}`);
  expect(category.root).toContain(`<h1>${name.replace(/&/g, "&amp;")}</h1>`);
  expect(category.root).toContain('<nav aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/ai-tools-guide">AI Tools Guide</a>');
  expect(category.root!).not.toMatch(BANNED_CLAIMS);

  // Same H1s as the app: need pages use the need name as written; the tasks page "Real-life tasks".
  const [needKey, needName] = Object.entries(GUIDE_NEEDS)[0];
  const need = await render(`/ai-tools-guide/need/${needKey}`);
  expect(need.root).toContain(`<h1>${needName.replace(/&/g, "&amp;")}</h1>`);
  expect((await render("/ai-tools-guide/tasks")).root).toContain("<h1>Real-life tasks</h1>");
});
