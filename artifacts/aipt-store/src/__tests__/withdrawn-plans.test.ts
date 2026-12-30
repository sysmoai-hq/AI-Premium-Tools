// @vitest-environment node
// Cursor Pro, Cursor Pro+ and SuperGrok are off sale: no price or order anywhere, but the old address still explains it.
import { readFileSync } from "node:fs";
import { test, expect } from "vitest";
import { AIPT_COMMERCIAL_RULES, findCommercialRule } from "../../../../functions/lib/commercial-policy";
import { WITHDRAWN_PLANS, withdrawnPlanByName, withdrawnPlanBySlug } from "../../../../functions/lib/withdrawn-plans";
import { handlePageRequest } from "../../../../functions/lib/seo-routing";

const written: Record<string, string> = {};
(globalThis as any).HTMLRewriter = class {
  private handlers: Array<[string, any]> = [];
  on(selector: string, handler: any) { this.handlers.push([selector, handler]); return this; }
  transform(response: Response) {
    for (const [selector, handler] of this.handlers)
      handler.element?.({
        setInnerContent: (content: string) => { written[selector] = content; },
        setAttribute: (_name: string, value: string) => { written[selector] = value; },
        append: (content: string) => { written[selector] = content; },
      });
    return new Response(response.body, { status: response.status, headers: response.headers });
  }
};

const live = { is_active: 1, commercial_state: "CUSTOMER_OWNED", category_id: 1, sort_order: 0 };
const ROWS = [
  { id: 1, name: "ChatGPT Plus Personal", price_bdt: 3390, ...live },
  { id: 2, name: "GitHub Copilot Pro Personal", price_bdt: 1990, ...live },
  // The production rows stay as they are: the missing rule is what takes them off sale.
  { id: 11, name: "Cursor Pro Personal", price_bdt: 3390, ...live },
  { id: 12, name: "Cursor Pro+ Personal", price_bdt: 10090, ...live },
  { id: 13, name: "SuperGrok Standard Personal", price_bdt: 5090, ...live },
];
const db = (fail = false): any => ({
  prepare() {
    if (fail) throw new Error("D1 unavailable");
    return { bind: (id: number) => ({ first: async () => ROWS.find((row) => row.id === id) ?? null }), all: async () => ({ results: ROWS }) };
  },
});
const get = (path: string, fail = false) =>
  handlePageRequest(new Request(`https://aipremium.tools${path}`), db(fail), async () => new Response("<html></html>", { headers: { "content-type": "text/html" } }));

test("each withdrawn plan is recognised by its catalog name and has no rule left", () => {
  expect(ROWS.slice(2).map((row) => withdrawnPlanByName(row.name)?.slug)).toEqual(["cursor-pro", "cursor-pro-plus", "supergrok"]);
  for (const row of ROWS.slice(2)) expect(Boolean(findCommercialRule(row.name))).toBe(false);
  for (const row of ROWS.slice(0, 2)) expect(withdrawnPlanByName(row.name)).toBeUndefined();
});

test("every alternative is a plan with an approved rule, and never a withdrawn one", () => {
  const sold = new Set(AIPT_COMMERCIAL_RULES.map((rule) => rule.id));
  for (const plan of WITHDRAWN_PLANS) for (const slug of plan.alternatives) {
    expect(sold.has(slug), slug).toBe(true);
    expect(withdrawnPlanBySlug(slug), slug).toBeUndefined();
  }
});

for (const [id, slug, oldPrice] of [[11, "cursor-pro", ""], [12, "cursor-pro-plus", "10090"], [13, "supergrok", "5090"]] as const) {
  test(`/products/${slug} stays open and says it is not sold, without its old price`, async () => {
    const response = await get(`/products/${slug}`);
    expect(response.status).toBe(200);
    expect(response.headers.get("x-robots-tag")).toBeNull();
    expect(written["title"]).toContain("Not Sold to New Customers");
    expect(written["div#root"]).toContain("AIPT does not sell");
    expect(written["head"]).toContain(`https://aipremium.tools/products/${slug}`);
    if (oldPrice) expect(written["div#root"]).not.toContain(oldPrice);
  });
  test(`/products/${id} leads to /products/${slug}`, async () => {
    const response = await get(`/products/${id}`);
    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe(`https://aipremium.tools/products/${slug}`);
  });
}

test("the page links to a plan that is on sale, with its price, and stays up without the database", async () => {
  await get("/products/cursor-pro");
  expect(written["div#root"]).toContain('<a href="/products/github-copilot-pro">GitHub Copilot Pro Personal: ৳1990</a>');
  expect((await get("/products/cursor-pro", true)).status).toBe(200);
  expect(written["div#root"]).toContain("AIPT does not sell Cursor Pro");
});

test("the products list and the sitemap leave them out", async () => {
  await get("/products");
  expect(written["div#root"]).toContain("GitHub Copilot Pro Personal");
  expect(written["div#root"]).not.toMatch(/Cursor|SuperGrok/);
  expect(await (await get("/sitemap.xml")).text()).not.toMatch(/cursor-pro|supergrok/);
});

test("the register keeps their last price apart from the plans on sale", () => {
  const register = JSON.parse(readFileSync(new URL("../../../../ops/aipt-pricing-v2.json", import.meta.url), "utf8"));
  expect(register.withdrawn_by_provider.map((entry: any) => `${entry.id} ${entry.price_bdt}`)).toEqual(["supergrok 5090", "cursor-pro 3390", "cursor-pro-plus 10090"]);
  expect(register.approved_direct_sale.some((entry: any) => withdrawnPlanBySlug(entry.id))).toBe(false);
});
