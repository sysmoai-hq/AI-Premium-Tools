import { GUIDE_CATEGORIES, GUIDE_NEEDS, GUIDE_TOOLS } from "./ai-tools-guide-routes";
import { GUIDE_BASE, guideMeta } from "./ai-tools-guide-seo";
import { isCommerciallyValidProduct } from "./commercial-policy";
import { PRICE_GUIDES, PRICE_GUIDE_BY_PATH, type PriceGuide, priceSentence, pricedPlans } from "./price-guides";
import { bdtPrice, productSeo } from "./product-seo";
import { type WithdrawnPlan, withdrawnHeading, withdrawnPlanByName, withdrawnPlanBySlug, withdrawnSeo } from "./withdrawn-plans";
import { isKnownProductSlug, loadSlugOwners, ownedSlug, slugOwnersFromRows } from "./product-slugs";

/**
 * Server-side SEO routing for the storefront SPA.
 *
 * Pages serves every unknown path as index.html with HTTP 200 (see
 * public/_redirects), so crawlers saw identical, indexable soft-404s with no
 * canonical. This layer runs before the SPA shell is returned and:
 *   - 301s www.aipremium.tools and trailing-slash URLs to one canonical form
 *   - 301s numeric product URLs to their slug (/products/2 -> /products/chatgpt-plus)
 *   - returns a real 404 (noindex) for unknown routes and non-sellable products
 *   - writes a per-route <title>, description, canonical and og:url into the shell
 *   - writes a small crawlable fallback (H1, intro, plain links) into #root for
 *     indexable pages, so crawlers that do not run JavaScript still see content
 *   - serves /sitemap.xml from the same commercial allow-list as /api/products
 */

export const SITE_ORIGIN = "https://aipremium.tools";
const CANONICAL_HOST = "aipremium.tools";
const SITE_NAME = "AIPT — AI Premium Tools";

/** `heading` is the H1 of the crawlable fallback; pages without one get no fallback. */
type PageMeta = { title: string; description: string; index: boolean; heading?: string };

const STATIC_PAGES: Record<string, PageMeta> = {
  "/": {
    heading: "AI Subscriptions in Bangladesh",
    title: "AIPT — AI Subscriptions in Bangladesh | ChatGPT, Claude, Midjourney",
    description:
      "AIPT is a Bangladesh-based store for selected premium AI subscriptions with current BDT pricing and provider-compatible activation support.",
    index: true,
  },
  "/products": {
    heading: "All AI Tools",
    title: "All AI Tools — Premium AI Subscriptions in Bangladesh | AIPT",
    description:
      "Browse selected premium AI subscriptions with current BDT pricing. Pay via bKash, Nagad, Rocket, Upay or bank transfer.",
    index: true,
  },
  "/claude-price-bangladesh": {
    heading: "Claude Price in Bangladesh",
    title: "Claude Price in Bangladesh — Pro, Max and Team in BDT | AIPT",
    description:
      "Current AIPT prices in BDT for Claude Pro, Claude Max and Claude Team, who each plan suits, and how to order from Bangladesh without an international card.",
    index: true,
  },
  "/faq": {
    heading: "Frequently Asked Questions",
    title: "FAQ — AI Subscriptions in Bangladesh | AIPT",
    description: "Answers to common questions about ordering, payment, activation and support at AIPT.",
    index: true,
  },
  "/about": {
    heading: "About AIPT",
    title: "About AIPT — Bangladesh's AI Subscription Store",
    description: "About AIPT, a Bangladesh-based store for selected premium AI subscriptions priced in BDT.",
    index: true,
  },
  "/contact": {
    heading: "Contact AIPT",
    title: "Contact AIPT — WhatsApp, Email & Support Hours",
    description: "Contact AIPT on WhatsApp, 10am–11pm Bangladesh time, for orders and support.",
    index: true,
  },
  "/shipping-policy": {
    heading: "Delivery Policy",
    title: "Delivery Policy — How AIPT Activates Your AI Subscription",
    description: "How AIPT verifies payment and confirms the supported activation method for each plan.",
    index: true,
  },
  "/refund-policy": {
    heading: "Refund & Replacement Policy",
    title: "Refund & Replacement Policy — AIPT",
    description: "AIPT refund and replacement policy for AI subscription orders.",
    index: true,
  },
  "/privacy-policy": {
    heading: "Privacy Policy",
    title: "Privacy Policy — AIPT",
    description: "How AIPT collects, uses and protects customer information.",
    index: true,
  },
  "/terms": {
    heading: "Terms of Service",
    title: "Terms of Service — AIPT",
    description: "Terms of service for purchasing AI subscriptions from AIPT.",
    index: true,
  },
  "/track-order": {
    heading: "Track Your Order",
    title: "Track Your Order — AIPT",
    description: "Check the status of your AIPT order with your order ID and phone number.",
    index: true,
  },
  "/cart": { title: "Your Cart — AIPT", description: "Review your AIPT order.", index: false },
  "/checkout": { title: "Checkout — AIPT", description: "Complete your AIPT order.", index: false },
};

const NOT_FOUND_META: PageMeta = {
  title: "Page Not Found — AIPT",
  description: "The page you're looking for doesn't exist. Browse the AIPT catalog instead.",
  index: false,
};

const SITEMAP_PATHS = Object.entries(STATIC_PAGES)
  .filter(([, meta]) => meta.index)
  .map(([path]) => path);

// AI Tools Guide: the hub, task, category and need pages are indexable; tool pages are noindex and
// never listed. The keys come from functions/lib/ai-tools-guide-routes.ts (generated from UTSHO).
const GUIDE_SITEMAP_PATHS = [
  GUIDE_BASE,
  `${GUIDE_BASE}/tasks`,
  ...Object.keys(GUIDE_CATEGORIES).map((key) => `${GUIDE_BASE}/category/${key}`),
  ...Object.keys(GUIDE_NEEDS).map((key) => `${GUIDE_BASE}/need/${key}`),
];

const PRICE_GUIDE_SITEMAP_PATHS = PRICE_GUIDES.map((guide) => guide.path);

const GUIDE_TABLES = { category: GUIDE_CATEGORIES, need: GUIDE_NEEDS, tool: GUIDE_TOOLS } as const;

const GUIDE_HUB_LINK: FallbackLink = { href: GUIDE_BASE, label: "AI Tools Guide" };

/** Fallback for an indexable guide page: H1, the guide intro (meta description) and a link back to the hub. */
function guideFallback(meta: PageMeta, heading: string, isHub = false): Fallback | undefined {
  if (!meta.index) return undefined;
  return isHub ? { heading } : { heading, breadcrumb: [{ href: "/", label: "Home" }, GUIDE_HUB_LINK] };
}

/** null when the path is outside the guide; NOT_FOUND for an unknown guide page. */
function resolveGuidePage(pathname: string): Resolved | null {
  if (pathname !== GUIDE_BASE && !pathname.startsWith(`${GUIDE_BASE}/`)) return null;
  if (pathname === GUIDE_BASE) {
    const meta = guideMeta("hub");
    return { status: 200, meta, canonicalPath: pathname, fallback: guideFallback(meta, "AI Tools Guide", true) };
  }
  if (pathname === `${GUIDE_BASE}/tasks`) {
    const meta = guideMeta("tasks");
    return { status: 200, meta, canonicalPath: pathname, fallback: guideFallback(meta, "Real-life tasks") };
  }
  const match = /^\/ai-tools-guide\/(category|need|tool)\/([a-z0-9-]{1,80})$/.exec(pathname);
  if (!match) return NOT_FOUND;
  const kind = match[1] as keyof typeof GUIDE_TABLES;
  const table: Readonly<Record<string, string>> = GUIDE_TABLES[kind];
  // Own keys only: "constructor" and friends must not count as guide pages.
  if (!Object.prototype.hasOwnProperty.call(table, match[2])) return NOT_FOUND;
  const name = table[match[2]];
  const meta = guideMeta(kind, name);
  // The H1 is the entry name, as the app renders it (GuideListPage).
  return { status: 200, meta, canonicalPath: meta.index ? pathname : null, fallback: guideFallback(meta, name) };
}

type ProductRow = {
  id: number;
  name: string;
  price_bdt: number;
  is_active: number;
  commercial_state?: string | null;
};

type FallbackLink = {
  href: string;
  label: string;
  /** Plain text after the link, e.g. the approved price. */
  note?: string;
};

/**
 * Crawlable content written into #root for an indexable page. React's createRoot().render()
 * replaces it when the app mounts. Every string here comes from approved copy only: static meta,
 * the commercial allow-list (product name and BDT price) or the generated guide tables.
 * D1 free text (descriptions, features) is never used.
 */
type Fallback = {
  heading: string;
  /** Extra line after the intro, e.g. the approved price. */
  detail?: string;
  /** Ancestors of this page; the current page (the heading) is appended as plain text. */
  breadcrumb?: FallbackLink[];
  /** Page-specific list, e.g. every sellable product on /products. */
  links?: FallbackLink[];
  sections?: FallbackSection[];
};

/** A headed block of plain text after the links, e.g. a price guide's plan notes or questions. */
type FallbackSection = { heading: string; items: string[] };

type Resolved = {
  status: 200 | 404;
  meta: PageMeta;
  canonicalPath: string | null;
  redirectPath?: string;
  fallback?: Fallback;
};

const NOT_FOUND: Resolved = { status: 404, meta: NOT_FOUND_META, canonicalPath: null };

/** Main pages linked from every fallback, so a crawler can reach the rest of the site. */
const SITE_LINKS: readonly FallbackLink[] = [
  { href: "/", label: "Home" },
  { href: "/products", label: "All AI Tools" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: GUIDE_BASE, label: "AI Tools Guide" },
];

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const anchor = (link: FallbackLink) => `<a href="${escapeAttr(link.href)}">${escapeHtml(link.label)}</a>`;

/**
 * Plain, unstyled-safe markup (one inline style for a readable column, no CSS file). It shows
 * only until React mounts, and is kept small: no images, no scripts, text and links only.
 */
export function renderFallback(fallback: Fallback, description: string): string {
  const parts: string[] = [];
  if (fallback.breadcrumb?.length) {
    const trail = [...fallback.breadcrumb.map(anchor), escapeHtml(fallback.heading)].join(" › ");
    parts.push(`<nav aria-label="Breadcrumb">${trail}</nav>`);
  }
  parts.push(`<h1>${escapeHtml(fallback.heading)}</h1>`);
  if (description) parts.push(`<p>${escapeHtml(description)}</p>`);
  if (fallback.detail) parts.push(`<p>${escapeHtml(fallback.detail)}</p>`);
  if (fallback.links?.length) parts.push(`<ul>${fallback.links.map((l) => `<li>${anchor(l)}${l.note ? ` ${escapeHtml(l.note)}` : ""}</li>`).join("")}</ul>`);
  parts.push(`<nav aria-label="Site">${SITE_LINKS.map(anchor).join(" · ")}</nav>`);
  // Sections go before the site links, which stay last.
  const sections = (fallback.sections ?? []).map((s) => `<h2>${escapeHtml(s.heading)}</h2>${s.items.map((i) => `<p>${escapeHtml(i)}</p>`).join("")}`);
  parts.splice(-1, 0, ...sections);
  return `<main style="max-width:48rem;margin:0 auto;padding:1.5rem 1rem;font-family:system-ui,sans-serif;line-height:1.5">${parts.join("")}</main>`;
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function redirect(location: string): Response {
  return new Response(null, { status: 301, headers: { location, "cache-control": "public, max-age=3600" } });
}

async function loadProduct(db: D1Database, id: number): Promise<ProductRow | null> {
  const row = await db
    .prepare("SELECT id, name, price_bdt, is_active, commercial_state FROM products WHERE id = ?")
    .bind(id)
    .first<ProductRow>();
  return row;
}

/**
 * Every sellable product with its public path, in catalog order. The one product query behind
 * both /sitemap.xml and the /products fallback, filtered by the commercial allow-list.
 */
async function listSellableProducts(db: D1Database): Promise<Array<{ row: ProductRow; path: string }>> {
  const rows = await db
    .prepare("SELECT id, name, price_bdt, is_active, commercial_state FROM products WHERE is_active = 1 ORDER BY category_id, sort_order, id")
    .all<ProductRow>();
  // One query: the slug owners come from the same active rows (the lowest id owns a slug).
  const owners = slugOwnersFromRows(rows.results ?? []);
  return (rows.results ?? [])
    .filter((row) => isCommerciallyValidProduct(row))
    .map((row) => ({ row, path: `/products/${ownedSlug(row, owners) ?? row.id}` }));
}

function productPage(row: { name: string; price_bdt: number }, canonicalPath: string): Resolved {
  return {
    status: 200,
    meta: { ...productSeo(row), index: true },
    canonicalPath,
    fallback: {
      heading: row.name,
      detail: `Price: ${bdtPrice(row.price_bdt)} (BDT)`,
      breadcrumb: [
        { href: "/", label: "Home" },
        { href: "/products", label: "Products" },
      ],
    },
  };
}

/** A plan its maker stopped selling: the explanation always, the alternatives with prices unless D1 is slow or down. */
async function withdrawnPage(db: D1Database, plan: WithdrawnPlan): Promise<Resolved> {
  let links: FallbackLink[] | undefined;
  try {
    const products = await withTimeout(listSellableProducts(db), PRODUCTS_LIST_TIMEOUT_MS);
    links = plan.alternatives.flatMap((slug) =>
      products
        .filter(({ path }) => path === `/products/${slug}`)
        .map(({ row, path }) => ({ href: path, label: `${row.name}: ${bdtPrice(row.price_bdt)}` })),
    );
  } catch (err) {
    console.error("[aipt-seo] alternatives failed or timed out (D1); serving the page without them", err);
  }
  return {
    status: 200,
    meta: { ...withdrawnSeo(plan), index: true },
    canonicalPath: `/products/${plan.slug}`,
    fallback: { heading: withdrawnHeading(plan), detail: plan.bn, links, breadcrumb: [{ href: "/", label: "Home" }, { href: "/products", label: "Products" }] },
  };
}

/** The /products list is optional content: if D1 is slower than this, the page is served without it. */
export const PRODUCTS_LIST_TIMEOUT_MS = 300;

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

/** The Claude plans with their approved prices; without them (D1 slow or down) the page keeps its heading and intro. */
async function claudePriceFallback(db: D1Database, heading: string): Promise<Fallback> {
  try {
    const products = await withTimeout(listSellableProducts(db), PRODUCTS_LIST_TIMEOUT_MS);
    const plans = products.filter(({ path }) => path.startsWith("/products/claude-"));
    return { heading, links: plans.map(({ row, path }) => ({ href: path, label: `${row.name}: ${bdtPrice(row.price_bdt)}` })) };
  } catch (err) {
    console.error("[aipt-seo] Claude price list failed or timed out (D1); serving the page without it", err);
    return { heading };
  }
}

/** Static page fallback; /products also lists every sellable product (the list is dropped, not the page, if D1 fails). */
async function staticPageFallback(db: D1Database, pathname: string, meta: PageMeta): Promise<Fallback | undefined> {
  if (!meta.index || !meta.heading) return undefined;
  if (pathname === "/claude-price-bangladesh") return claudePriceFallback(db, meta.heading);
  if (pathname !== "/products") return { heading: meta.heading };
  try {
    const products = await withTimeout(listSellableProducts(db), PRODUCTS_LIST_TIMEOUT_MS);
    return { heading: meta.heading, links: products.map(({ row, path }) => ({ href: path, label: row.name, note: bdtPrice(row.price_bdt) })) };
  } catch (err) {
    console.error("[aipt-seo] /products fallback list failed or timed out (D1); serving the page without it", err);
    return { heading: meta.heading };
  }
}

/** A price guide: its text always, its prices from the governed rows (left out, never guessed, if D1 is slow or down). */
async function priceGuidePage(db: D1Database, guide: PriceGuide): Promise<Resolved> {
  let products: Array<{ name: string; price_bdt: number; slug: string }> = [];
  try {
    products = (await withTimeout(listSellableProducts(db), PRODUCTS_LIST_TIMEOUT_MS)).map(({ row, path }) => ({ ...row, slug: path.slice("/products/".length) }));
  } catch (err) {
    console.error("[aipt-seo] price guide prices failed or timed out (D1); serving the page without them", guide.path, err);
  }
  const plans = pricedPlans(guide, products);
  return {
    status: 200,
    meta: { title: guide.title, description: guide.description, index: true },
    canonicalPath: guide.path,
    fallback: {
      heading: guide.heading,
      detail: priceSentence(plans),
      breadcrumb: [
        { href: "/", label: "Home" },
        { href: "/products", label: "Products" },
      ],
      links: plans.map((plan) => ({ href: `/products/${plan.slug}`, label: `${plan.name}: ${bdtPrice(plan.price_bdt)}` })),
      sections: [
        ...plans.map((plan) => ({ heading: plan.name, items: [plan.en, plan.bn] })),
        { heading: guide.bnHeading, items: [guide.bnIntro] },
        ...guide.questions.map(({ q, a }) => ({ heading: q, items: [a] })),
      ],
    },
  };
}

async function resolvePage(db: D1Database, pathname: string): Promise<Resolved> {
  const priceGuide = PRICE_GUIDE_BY_PATH.get(pathname);
  if (priceGuide) return priceGuidePage(db, priceGuide);

  const known = STATIC_PAGES[pathname];
  if (known) {
    return {
      status: 200,
      meta: known,
      canonicalPath: known.index ? pathname : null,
      fallback: await staticPageFallback(db, pathname, known),
    };
  }

  const guide = resolveGuidePage(pathname);
  if (guide) return guide;

  // Only the canonical decimal form (no leading zeros) is a product URL;
  // /products/01 etc. are 404 so they can never become duplicate indexable URLs.
  const product = /^\/products\/([1-9]\d{0,9})$/.exec(pathname);
  if (product) {
    const row = await loadProduct(db, Number(product[1]));
    if (!row || !isCommerciallyValidProduct(row)) {
      const plan = row && withdrawnPlanByName(row.name);
      return plan ? { ...NOT_FOUND, redirectPath: `/products/${plan.slug}` } : NOT_FOUND;
    }
    const slug = ownedSlug(row, await loadSlugOwners(db));
    const page = productPage(row, `/products/${slug ?? row.id}`);
    return slug ? { ...page, redirectPath: `/products/${slug}` } : page;
  }

  // Unknown slugs are rejected before touching D1.
  const slugged = /^\/products\/([a-z0-9-]+)$/.exec(pathname);
  if (slugged) {
    const slug = slugged[1];
    const withdrawn = withdrawnPlanBySlug(slug);
    if (withdrawn) return withdrawnPage(db, withdrawn);
    const row = isKnownProductSlug(slug) ? (await loadSlugOwners(db)).get(slug) : undefined;
    return row ? productPage(row, `/products/${slug}`) : NOT_FOUND;
  }

  // Routes the SPA handles but that must never be indexed.
  if (/^\/order-success\/[^/]+$/.test(pathname) || pathname === "/admin" || pathname.startsWith("/admin/")) {
    return { status: 200, meta: { title: SITE_NAME, description: "", index: false }, canonicalPath: null };
  }

  return { status: 404, meta: NOT_FOUND_META, canonicalPath: null };
}

class HeadWriter {
  constructor(private readonly resolved: Resolved) {}

  element(head: Element) {
    const { canonicalPath } = this.resolved;
    const tags: string[] = [];
    if (canonicalPath) {
      const href = escapeAttr(`${SITE_ORIGIN}${canonicalPath}`);
      tags.push(`<link rel="canonical" href="${href}" />`, `<meta property="og:url" content="${href}" />`);
    }
    if (tags.length) head.append(tags.join(""), { html: true });
  }
}

function rewriteShell(response: Response, resolved: Resolved): Response {
  const { meta } = resolved;
  const robots = meta.index ? "index,follow,max-image-preview:large" : "noindex,follow";
  const rewritten = new HTMLRewriter()
    .on("title", { element: (el) => el.setInnerContent(meta.title) })
    .on('meta[name="robots"]', { element: (el) => el.setAttribute("content", robots) })
    .on('meta[name="description"]', {
      element: (el) => {
        if (meta.description) el.setAttribute("content", meta.description);
      },
    })
    .on('meta[property="og:title"], meta[name="twitter:title"]', { element: (el) => el.setAttribute("content", meta.title) })
    .on('meta[property="og:description"], meta[name="twitter:description"]', {
      element: (el) => {
        if (meta.description) el.setAttribute("content", meta.description);
      },
    })
    .on("head", new HeadWriter(resolved))
    .on("div#root", {
      element: (el) => {
        // Only indexable 200 pages get content; 404 and noindex pages keep an empty #root.
        if (resolved.status === 200 && meta.index && resolved.fallback) {
          el.setInnerContent(renderFallback(resolved.fallback, meta.description), { html: true });
        }
      },
    })
    .transform(response);

  const headers = new Headers(rewritten.headers);
  if (!meta.index) headers.set("x-robots-tag", "noindex");
  return new Response(rewritten.body, { status: resolved.status, headers });
}

async function sitemap(db: D1Database): Promise<Response> {
  const productPaths = (await listSellableProducts(db)).map(({ path }) => path);
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    [...SITEMAP_PATHS, ...PRICE_GUIDE_SITEMAP_PATHS, ...GUIDE_SITEMAP_PATHS, ...productPaths].map((p) => `  <url><loc>${escapeXml(SITE_ORIGIN + p)}</loc></url>`).join("\n") +
    `\n</urlset>\n`;
  return new Response(body, {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}

/**
 * What a product page returns while D1 is unreachable. Product routes are the only
 * pages that depend on D1. /products also reads D1, for its optional crawlable product
 * list, but on a D1 failure or timeout it drops the list and is served normally, so
 * this never affects static pages.
 *
 * `shell` is the untouched SPA index.html (status 200, default index,follow
 * meta, no canonical). Return the Response crawlers and shoppers should get.
 *
 * 503 + Retry-After + noindex: search engines treat it as temporary and keep the
 * existing index entry; a missing product (D1 reachable, no row) stays a 404.
 */
export function d1OutageResponse(shell: Response): Response {
  // Decision (CEO directive V3): a product lookup that failed for infrastructure
  // reasons is a temporary error (503), never a "found" page and never a 404.
  // noindex + no-store keep crawlers/CDNs from recording or caching it; the SPA
  // body is kept so shoppers still see the storefront shell.
  const headers = new Headers(shell.headers);
  headers.set("retry-after", "60");
  headers.set("cache-control", "no-store");
  headers.set("x-robots-tag", "noindex");
  return new Response(shell.body, { status: 503, headers });
}

export async function handlePageRequest(
  request: Request,
  db: D1Database,
  next: () => Promise<Response>,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") return next();
  const url = new URL(request.url);

  if (url.hostname === `www.${CANONICAL_HOST}`) {
    return redirect(`${SITE_ORIGIN}${url.pathname}${url.search}`);
  }

  if (url.pathname === "/sitemap.xml") {
    try {
      return await sitemap(db);
    } catch (err) {
      console.error("[aipt-seo] sitemap D1 query failed; serving static sitemap", err);
      return next(); // static public/sitemap.xml fallback
    }
  }

  // Static files (assets, robots.txt, llms.txt, images) pass straight through.
  const lastSegment = url.pathname.slice(url.pathname.lastIndexOf("/") + 1);
  if (lastSegment.includes(".")) {
    // A missing file falls through _redirects to the SPA shell; report it as 404.
    const response = await next();
    const isShell = (response.headers.get("content-type") ?? "").includes("text/html");
    if (!isShell || lastSegment.endsWith(".html")) return response;
    return rewriteShell(response, { status: 404, meta: NOT_FOUND_META, canonicalPath: null });
  }

  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    return redirect(`${url.origin}${url.pathname.replace(/\/+$/, "") || "/"}${url.search}`);
  }

  let resolved: Resolved;
  try {
    resolved = await resolvePage(db, url.pathname);
  } catch (err) {
    console.error("[aipt-seo] page resolution failed (D1)", url.pathname, err);
    return d1OutageResponse(await next());
  }

  if (resolved.redirectPath) return redirect(`${url.origin}${resolved.redirectPath}${url.search}`);

  const response = await next();
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  return rewriteShell(response, resolved);
}
