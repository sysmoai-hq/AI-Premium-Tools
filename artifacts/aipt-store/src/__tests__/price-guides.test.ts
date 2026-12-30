// @vitest-environment node
// The "X price in Bangladesh" pages: server head, crawlable text and sitemap. No network, no real D1.
import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { handlePageRequest } from "../../../../functions/lib/seo-routing";
import { PRICE_GUIDES, priceSentence, pricedPlans } from "../../../../functions/lib/price-guides";
import { isKnownProductSlug } from "../../../../functions/lib/product-slugs";

const inner: Record<string, string> = {};
(globalThis as any).HTMLRewriter = class {
  private handlers: Array<[string, any]> = [];
  on(selector: string, h: any) { this.handlers.push([selector, h]); return this; }
  transform(r: Response) {
    for (const [selector, h] of this.handlers) {
      h.element?.({ setInnerContent: (c: string) => { inner[selector] = c; }, setAttribute: () => {}, append: () => {} });
    }
    return new Response(r.body, { status: r.status, headers: r.headers });
  }
};

const row = (id: number, name: string, price_bdt: number) => ({ id, name, price_bdt, is_active: 1, commercial_state: "CUSTOMER_OWNED", category_id: 1, sort_order: id });
const ROWS = [
  row(1, "Midjourney Standard Personal", 5090),
  row(2, "Midjourney Pro Personal", 10090),
  row(3, "Midjourney Mega Personal", 1), // not the approved price
  row(4, "ChatGPT Go Personal", 1299),
  row(5, "ChatGPT Plus Personal", 3390),
  row(6, "Runway Standard Personal", 2690),
  row(7, "Runway Pro Personal", 5890),
];
const db = (fail = false): any => ({
  prepare: () => {
    if (fail) throw new Error("D1 unavailable");
    return { all: async () => ({ results: ROWS }) };
  },
});
const page = async (path: string, d = db()) => {
  const shell = async () => new Response("<html></html>", { headers: { "content-type": "text/html" } });
  const r = await handlePageRequest(new Request(`https://aipremium.tools${path}`), d, shell);
  return { r, title: inner.title, root: inner["div#root"] };
};

test("every plan on a guide is a real catalog plan and every page is short enough for search", () => {
  for (const guide of PRICE_GUIDES) {
    for (const plan of guide.plans) expect(isKnownProductSlug(plan.slug), plan.slug).toBe(true);
    expect(guide.title.length, guide.path).toBeLessThanOrEqual(65);
    expect(guide.description.length, guide.path).toBeLessThanOrEqual(165);
    // A price may only come from the catalog, never from this file.
    expect(JSON.stringify(guide), guide.path).not.toMatch(/৳|BDT\s*\d|টাকা\s*\d/);
    expect(JSON.stringify(guide), guide.path).not.toMatch(/guarantee|warranty|cheapest|#1|official (?:partner|reseller)/i);
  }
});

test("a guide is indexable and shows only approved prices, with its Bangla text and questions", async () => {
  for (const guide of PRICE_GUIDES) {
    const { r, title, root } = await page(guide.path);
    expect(r.status, guide.path).toBe(200);
    expect(r.headers.get("x-robots-tag")).toBe(null);
    expect(title).toBe(guide.title);
    expect(root.match(/<h1>/g)?.length).toBe(1);
    expect(root).toContain(guide.bnIntro);
    for (const { a } of guide.questions) expect(root).toContain(a.replace(/'/g, "&#39;"));
  }
  const { root } = await page("/midjourney-price-bangladesh");
  expect(root).toContain('<a href="/products/midjourney-pro">Midjourney Pro Personal: ৳10090</a>');
  expect(root).toContain("Midjourney Standard Personal is ৳5,090 and Midjourney Pro Personal is ৳10,090");
  expect(root).not.toContain("midjourney-mega");
});

test("a guide is served without prices when D1 is down", async () => {
  const orig = console.error; console.error = () => {};
  try {
    const { r, root } = await page("/chatgpt-price-bangladesh", db(true));
    expect(r.status).toBe(200);
    expect(root).toContain("<h1>ChatGPT Price in Bangladesh</h1>");
    expect(root).not.toContain("৳");
  } finally { console.error = orig; }
});

test("guides are in both sitemaps, and an unknown one is a 404", async () => {
  const xml = await (await handlePageRequest(new Request("https://aipremium.tools/sitemap.xml"), db(), async () => new Response(""))).text();
  const fallback = readFileSync(new URL("../../public/sitemap.xml", import.meta.url), "utf8");
  for (const { path } of PRICE_GUIDES) {
    expect(xml).toContain(`https://aipremium.tools${path}<`);
    expect(fallback).toContain(`https://aipremium.tools${path}<`);
  }
  expect((await page("/canva-price-bangladesh")).r.status).toBe(404);
});

test("the price sentence lists what is on sale and stays silent without prices", () => {
  const guide = PRICE_GUIDES[0];
  expect(priceSentence(pricedPlans(guide, []))).toBe(undefined);
  expect(priceSentence(pricedPlans(guide, [{ slug: "midjourney-standard", name: "Midjourney Standard Personal", price_bdt: 5090 }])))
    .toBe("At AIPT, Midjourney Standard Personal is ৳5,090, paid in BDT.");
});
