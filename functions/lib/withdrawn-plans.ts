/**
 * Plans AIPT used to sell that their maker no longer sells to new customers.
 *
 * They have no rule in commercial-policy.ts, so they are not listed, priced or orderable anywhere.
 * Their old address keeps working and says so, instead of turning into a 404 that loses the visitor.
 * Shared by the server (functions/lib/seo-routing.ts) and the storefront (src/pages/withdrawn-plan.tsx).
 */
export type WithdrawnPlan = {
  slug: string;
  name: string;
  /** Matches the catalog row, so /products/<number> can lead to the page too. */
  pattern: RegExp;
  en: string;
  bn: string;
  source: { label: string; url: string };
  checkedOn: string;
  /** Slugs of plans to show instead; one that is not on sale is left out. */
  alternatives: readonly string[];
};

const CURSOR_SOURCE = {
  label: "Grok's page about earlier Cursor plans",
  url: "https://docs.grok.com/build/agents-window/account/pricing/legacy-cursor-plans",
};
const CHECKED_ON = "30 December 2026";

const en = (name: string) =>
  `AIPT does not sell ${name} any more. Its maker now offers new customers only The X Subscription. If you already have ${name}, it keeps working until you change or cancel it.`;
const bn = (name: string) =>
  `AIPT এখন আর ${name} বিক্রি করে না। কোম্পানি নতুন গ্রাহককে এখন শুধু The X Subscription দেয়। আপনার আগে থেকে ${name} থাকলে সেটি আগের মতোই চলবে, যতদিন আপনি নিজে না বদলান বা বাতিল করেন।`;

export const WITHDRAWN_PLANS: readonly WithdrawnPlan[] = [
  {
    slug: "cursor-pro",
    name: "Cursor Pro",
    pattern: /^Cursor Pro(?!\+).*Personal$/i,
    en: en("Cursor Pro"),
    bn: bn("Cursor Pro"),
    source: CURSOR_SOURCE,
    checkedOn: CHECKED_ON,
    alternatives: ["github-copilot-pro", "claude-pro", "replit-core", "devin-pro"],
  },
  {
    slug: "cursor-pro-plus",
    name: "Cursor Pro+",
    pattern: /^Cursor Pro\+.*Personal$/i,
    en: en("Cursor Pro+"),
    bn: bn("Cursor Pro+"),
    source: CURSOR_SOURCE,
    checkedOn: CHECKED_ON,
    alternatives: ["github-copilot-pro-plus", "claude-max-5x", "replit-core", "devin-pro"],
  },
  {
    slug: "supergrok",
    name: "SuperGrok",
    pattern: /^SuperGrok(?! Lite).*Personal$/i,
    en: en("SuperGrok"),
    bn: bn("SuperGrok"),
    source: { label: "Grok's pricing page", url: "https://docs.grok.com/x-subscription/pricing" },
    checkedOn: CHECKED_ON,
    alternatives: ["chatgpt-plus", "claude-pro", "google-ai-pro", "perplexity-pro"],
  },
];

export const withdrawnPlanBySlug = (slug: string) => WITHDRAWN_PLANS.find((plan) => plan.slug === slug);
export const withdrawnPlanByName = (name: string) => WITHDRAWN_PLANS.find((plan) => plan.pattern.test(name.trim()));

export const withdrawnHeading = (plan: WithdrawnPlan) => `${plan.name}: not available to new customers`;

export function withdrawnSeo(plan: WithdrawnPlan): { title: string; description: string } {
  return { title: `${plan.name} in Bangladesh: Not Sold to New Customers Now | AIPT`, description: plan.en };
}
