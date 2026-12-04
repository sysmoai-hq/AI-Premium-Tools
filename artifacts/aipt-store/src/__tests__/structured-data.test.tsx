// JSON-LD truthfulness: provider brand map, Product markup on product pages, and the
// rule that FAQPage markup is emitted only on /faq where every answer is in the DOM.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ORGANIZATION_ID, providerBrand } from "../lib/structured-data";

const PRODUCT = {
  id: 1,
  slug: "chatgpt-plus-personal",
  name: "ChatGPT Plus — Personal",
  description: "ChatGPT Plus activated on your own OpenAI account.",
  short_description: "ChatGPT Plus on your own account.",
  seo_title: "ChatGPT Plus in Bangladesh",
  seo_description: "ChatGPT Plus with BDT pricing.",
  price_bdt: 3390,
  original_price_bdt: 3390,
  duration_days: 30,
  category_id: 1,
  category_name: "AI Chat",
  image_url: null,
  is_active: true,
  is_featured: true,
  stock_count: 10,
  features: ["GPT access"],
};

vi.mock("@workspace/api-client-react", () => {
  const q = (data: unknown) => ({ data, isLoading: false });
  return {
    useGetProduct: () => q(PRODUCT),
    getGetProductQueryKey: (id: number) => ["product", id],
    useListProducts: () => q([PRODUCT]),
    getListProductsQueryKey: (p: unknown) => ["products", p],
    useListProductReviews: () => q([]),
    getListProductReviewsQueryKey: (id: number) => ["reviews", id],
    useListCategories: () => q([]),
  };
});

vi.mock("wouter", async (importOriginal) => {
  const actual = await importOriginal<typeof import("wouter")>();
  return {
    ...actual,
    useParams: () => ({ id: "chatgpt-plus-personal" }),
    useLocation: () => ["/products/chatgpt-plus-personal", () => {}],
  };
});

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const roots: Root[] = [];

async function render(ui: ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push(root);
  await act(async () => {
    root.render(ui);
  });
  return { container };
}

function cleanup() {
  for (const root of roots.splice(0)) act(() => root.unmount());
  document.body.innerHTML = "";
}

function jsonLdNodes(): Array<Record<string, any>> {
  const el = document.getElementById("aipt-jsonld");
  if (!el?.textContent) return [];
  const parsed = JSON.parse(el.textContent);
  return Array.isArray(parsed) ? parsed : [parsed];
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ items: [] }), { status: 200 })));
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("providerBrand maps product names to the AI provider, not AIPT", () => {
  expect(providerBrand("ChatGPT Plus — Personal")).toBe("OpenAI");
  expect(providerBrand("ChatGPT Go — Personal")).toBe("OpenAI");
  expect(providerBrand("Claude Pro — Personal")).toBe("Anthropic");
  expect(providerBrand("Claude Team Standard — Workspace Seat")).toBe("Anthropic");
  expect(providerBrand("Google AI Pro (Gemini Advanced)")).toBe("Google");
  expect(providerBrand("Perplexity Pro — Personal")).toBe("Perplexity");
  expect(providerBrand("SuperGrok — Personal")).toBe("xAI");
  expect(providerBrand("Midjourney Standard — Personal")).toBe("Midjourney");
  expect(providerBrand("Ideogram Plus — Personal")).toBe("Ideogram");
  expect(providerBrand("Runway Pro — Personal")).toBe("Runway");
  expect(providerBrand("ElevenLabs Creator — Personal")).toBe("ElevenLabs");
  expect(providerBrand("Suno AI Pro — Personal")).toBe("Suno");
  expect(providerBrand("GitHub Copilot Pro+ — Personal")).toBe("GitHub");
  expect(providerBrand("Cursor Pro — Personal")).toBe("Cursor");
  expect(providerBrand("replit core — personal")).toBe("Replit");
  expect(providerBrand("Canva Pro")).toBeNull();
  expect(providerBrand("Claudette Tool")).toBeNull();
  expect(providerBrand("")).toBeNull();
  expect(providerBrand(undefined)).toBeNull();
});

test("product page JSON-LD: provider brand, AIPT seller by @id, no FAQPage/mpn/inLanguage", async () => {
  const { default: ProductDetail } = await import("../pages/product-detail");
  await render(<ProductDetail onAddToCart={() => {}} />);

  const nodes = jsonLdNodes();
  if (process.env.PRINT_JSONLD) console.log(JSON.stringify(nodes, null, 2));
  expect(nodes.map((n) => n["@type"])).toEqual(["Product", "BreadcrumbList"]);

  const product = nodes[0];
  expect(product.brand).toEqual({ "@type": "Brand", name: "OpenAI" });
  expect(product).not.toHaveProperty("mpn");
  expect(product).not.toHaveProperty("inLanguage");
  expect(product.offers.seller).toMatchObject({ "@type": "Organization", "@id": ORGANIZATION_ID });
  expect(product.offers.price).toBe(3390);
  expect(product.offers.priceCurrency).toBe("BDT");
});

test("home JSON-LD has no FAQPage, no second Organization or Store, no SearchAction", async () => {
  const { default: Home } = await import("../pages/home");
  await render(<Home onAddToCart={() => {}} />);

  const nodes = jsonLdNodes();
  const types = nodes.map((n) => n["@type"]);
  expect(types).not.toContain("FAQPage");
  expect(types).not.toContain("Organization");
  const website = nodes.find((n) => n["@type"] === "WebSite")!;
  expect(website).not.toHaveProperty("potentialAction");
  expect(website.publisher).toEqual({ "@id": ORGANIZATION_ID });
  // Store is an Organization subtype; the single Organization lives in index.html.
  expect(types).not.toContain("Store");
});

test("/faq keeps every FAQPage answer in the DOM, closed answers hidden", async () => {
  const { default: Faq } = await import("../pages/faq");
  const { container } = await render(<Faq />);

  const faq = jsonLdNodes().find((n) => n["@type"] === "FAQPage")!;
  expect(faq.mainEntity.length).toBeGreaterThan(0);
  const text = container.textContent ?? "";
  for (const q of faq.mainEntity) {
    expect(text).toContain(q.name);
    expect(text).toContain(q.acceptedAnswer.text);
  }
  const closed = container.querySelectorAll('[role="region"][data-state="closed"]');
  expect(closed.length).toBe(faq.mainEntity.length);
  for (const el of closed) expect(el.className).toContain("data-[state=closed]:hidden");
});
