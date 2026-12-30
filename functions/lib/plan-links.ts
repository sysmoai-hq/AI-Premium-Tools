import { bdtPrice, productSeo } from "./product-seo";

/**
 * Links between plans, and plan data for search engines, for the crawlable HTML that
 * functions/lib/seo-routing.ts writes. Input is always the sellable list (name, price, path)
 * the commercial allow-list already checked, so a withdrawn or repriced plan follows it.
 */
export type SellablePlan = { row: { id: number; name: string; price_bdt: number }; path: string };
export type PlanLink = { href: string; label: string };

/** Plans people look up by price in Bangladesh, linked from the home page. One that is not on sale is left out. */
export const HOME_PLAN_SLUGS: readonly string[] = [
  "chatgpt-plus",
  "chatgpt-go",
  "claude-pro",
  "claude-max-5x",
  "google-ai-pro",
  "runway-standard",
  "runway-pro",
  "midjourney-standard",
  "midjourney-pro",
  "perplexity-pro",
  "suno-pro",
  "elevenlabs-starter",
];

const PRODUCT_PATH = "/products/";
const planLink = ({ row, path }: SellablePlan): PlanLink => ({ href: path, label: `${row.name}: ${bdtPrice(row.price_bdt)}` });

export function homePlanLinks(plans: readonly SellablePlan[]): PlanLink[] {
  return HOME_PLAN_SLUGS.flatMap((slug) => plans.filter((plan) => plan.path === PRODUCT_PATH + slug).map(planLink));
}

/** "/products/runway-pro" -> "runway"; undefined for a numeric address, which names no maker. */
function family(path: string): string | undefined {
  return /^\/products\/(?!\d+$)([a-z0-9]+)/.exec(path)?.[1];
}

/** The other plans of the same maker (Runway Standard on Runway Pro), lowest price first. */
export function siblingPlanLinks(plans: readonly SellablePlan[], path: string): PlanLink[] {
  const own = family(path);
  if (!own) return [];
  return plans
    .filter((plan) => plan.path !== path && family(plan.path) === own)
    .sort((a, b) => a.row.price_bdt - b.row.price_bdt)
    .map(planLink);
}

/**
 * Product and breadcrumb data for crawlers that do not run JavaScript. The storefront writes its
 * own richer version into the same <script id> (src/hooks/use-seo.ts), so a page never holds two.
 * No rating, review, stock or delivery claim: only the approved name, price and address.
 */
export function productJsonLd(row: SellablePlan["row"], path: string, origin: string): Array<Record<string, unknown>> {
  const url = origin + path;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "@id": `${url}#product`,
      name: row.name,
      description: productSeo(row).description,
      sku: `AIPT-${row.id}`,
      url,
      offers: {
        "@type": "Offer",
        "@id": `${url}#offer`,
        url,
        priceCurrency: "BDT",
        price: Number(row.price_bdt),
        seller: { "@id": `${origin}/#organization` },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
        { "@type": "ListItem", position: 2, name: "All Tools", item: `${origin}/products` },
        { "@type": "ListItem", position: 3, name: row.name, item: url },
      ],
    },
  ];
}
