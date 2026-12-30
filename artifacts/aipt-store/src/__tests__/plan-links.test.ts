// @vitest-environment node
// Plan links and product data in the crawlable HTML (functions/lib/plan-links.ts). No network, no D1.
import { readFileSync } from "node:fs";
import { beforeEach, expect, test, vi } from "vitest";
import { AIPT_COMMERCIAL_RULES } from "../../../../functions/lib/commercial-policy";
import { HOME_PLAN_SLUGS, homePlanLinks, siblingPlanLinks } from "../../../../functions/lib/plan-links";
import { handlePageRequest } from "../../../../functions/lib/seo-routing";

let root: string | undefined;
let head = "";
(globalThis as any).HTMLRewriter = class {
  private handlers: Array<[string, any]> = [];
  on(selector: string, handler: any) { this.handlers.push([selector, handler]); return this; }
  transform(response: Response) {
    for (const [selector, handler] of this.handlers) {
      handler.element({
        setInnerContent: (html: string) => { if (selector === "div#root") root = html; },
        setAttribute: () => {},
        append: (html: string) => { head += html; },
      });
    }
    return new Response(response.body, response);
  }
};

const price = (slug: string) => AIPT_COMMERCIAL_RULES.find((rule) => rule.id === slug)!.priceBdt;
const row = (id: number, name: string, slug: string) => ({ id, name, price_bdt: price(slug), is_active: 1, commercial_state: "CUSTOMER_OWNED" });
const ROWS = [
  row(11, "Runway Pro — Personal", "runway-pro"),
  row(12, "Runway Standard — Personal", "runway-standard"),
  row(13, "ChatGPT Plus — Personal", "chatgpt-plus"),
  { ...row(14, "Runway Unlimited Shared Seat", "runway-pro"), commercial_state: "HOLD" },
];

/** `failAfter`: how many queries answer before the database stops answering. */
function db(rows = ROWS, failAfter = Infinity): any {
  let calls = 0;
  return {
    prepare() {
      if (++calls > failAfter) throw new Error("D1 unavailable");
      return { all: async () => ({ results: rows }) };
    },
  };
}

async function open(path: string, database = db()) {
  const shell = new Response("<html></html>", { headers: { "content-type": "text/html" } });
  const response = await handlePageRequest(new Request(`https://aipremium.tools${path}`), database, async () => shell);
  return response.status;
}

const jsonLd = () => JSON.parse(/<script type="application\/ld\+json" id="aipt-jsonld">(.*?)<\/script>/.exec(head)![1]);

beforeEach(() => { root = undefined; head = ""; });

test("home links the plans people look up, with approved prices, and only those on sale", async () => {
  expect(await open("/")).toBe(200);
  expect(root).toContain(`<li><a href="/products/runway-pro">Runway Pro — Personal: ৳${price("runway-pro")}</a></li>`);
  expect(root!.match(/<li>/g)).toHaveLength(3);
  expect(root).not.toContain("Shared");
  expect(head).not.toContain("ld+json");
});

test("every home plan is an approved plan", () => {
  const known = new Set(AIPT_COMMERCIAL_RULES.map((rule) => rule.id));
  for (const slug of HOME_PLAN_SLUGS) expect(known.has(slug), slug).toBe(true);
  expect(homePlanLinks([])).toEqual([]);
});

test("a product page links the same maker's other plans and not itself or another maker", async () => {
  expect(await open("/products/runway-pro")).toBe(200);
  expect(root).toContain(`<li><a href="/products/runway-standard">Runway Standard — Personal: ৳${price("runway-standard")}</a></li>`);
  expect(root!.match(/<li>/g)).toHaveLength(1);
});

test("sibling plans come lowest price first; a numeric address has none", () => {
  const plan = (path: string, price_bdt: number) => ({ row: { id: price_bdt, name: path, price_bdt }, path });
  const plans = [plan("/products/claude-max-20x", 300), plan("/products/claude-pro", 100), plan("/products/claude-max-5x", 200), plan("/products/5", 50)];
  expect(siblingPlanLinks(plans, "/products/claude-pro").map((link) => link.href)).toEqual(["/products/claude-max-5x", "/products/claude-max-20x"]);
  expect(siblingPlanLinks(plans, "/products/5")).toEqual([]);
});

test("a product page carries its approved name, price and address as data, and no unproven claim", async () => {
  await open("/products/runway-pro");
  const [product, breadcrumb] = jsonLd();
  expect(product).toMatchObject({ "@type": "Product", name: "Runway Pro — Personal", url: "https://aipremium.tools/products/runway-pro" });
  expect(product.offers).toMatchObject({ priceCurrency: "BDT", price: price("runway-pro"), seller: { "@id": "https://aipremium.tools/#organization" } });
  expect(breadcrumb.itemListElement).toHaveLength(3);
  expect(head).not.toMatch(/rating|review|availability|warranty|return/i);
});

test("a name can never close the script element", async () => {
  const name = 'Runway Pro </script><script>alert("x")</script> Personal';
  await open("/products/runway-pro", db([{ ...ROWS[0], name }]));
  expect(head.match(/<\/script>/g)).toHaveLength(1);
  expect(jsonLd()[0].name).toBe(name);
});

test("home and product pages are served without the links when the plan list fails", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    expect(await open("/", db(ROWS, 0))).toBe(200);
    expect(root).toContain("<h1>");
    expect(root).not.toContain("<li>");
    expect(await open("/products/runway-pro", db(ROWS, 1))).toBe(200);
    expect(root).toContain("<h1>Runway Pro — Personal</h1>");
    expect(root).not.toContain("<li>");
    expect(log).toHaveBeenCalledTimes(2);
  } finally { log.mockRestore(); }
});

test("the storefront replaces the server's data script instead of adding a second one", () => {
  const hook = readFileSync(new URL("../hooks/use-seo.ts", import.meta.url), "utf8");
  expect(hook).toContain('const JSON_LD_ID = "aipt-jsonld";');
});
