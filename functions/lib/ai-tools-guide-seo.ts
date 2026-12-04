/**
 * Titles, descriptions and index rules for the AI Tools Guide (/ai-tools-guide).
 *
 * Shared by the server (functions/lib/seo-routing.ts writes them into the HTML shell and the sitemap)
 * and the storefront pages (useSeo), so both always agree. The hub, task, category and need pages
 * carry AIPT's own introductions and are indexable; a tool page repeats the shared catalog text, so
 * it is noindex and never in the sitemap.
 */

export const GUIDE_BASE = "/ai-tools-guide";

export type GuidePageKind = "hub" | "tasks" | "category" | "need" | "tool";

export type GuidePageMeta = { title: string; description: string; index: boolean };

const SUFFIX = "AIPT Guide";

// Names are used as written (they hold names such as "Bangla" and "AI"), never lower-cased.
export function guideMeta(kind: GuidePageKind, name = ""): GuidePageMeta {
  switch (kind) {
    case "hub":
      return {
        title: "AI Tools Guide for Students & Freelancers in Bangladesh | AIPT",
        description:
          "Find the right AI tool for study or freelance work: tools by task, need and category, in English and Bangla, with the provider's price and the date read where it has been checked.",
        index: true,
      };
    case "tasks":
      return {
        title: `Real-life AI tasks for students & freelancers | ${SUFFIX}`,
        description:
          "Everyday study, freelance and job-search tasks in Bangladesh, each with the AI tools that fit and a short how-to, in English and Bangla.",
        index: true,
      };
    case "category":
      return {
        title: `${name}: tools compared | ${SUFFIX}`,
        description: `Compare ${name} tools: what each one does, which have a free plan and the provider's price where checked. A guide for students and freelancers in Bangladesh.`,
        index: true,
      };
    case "need":
      return {
        title: `AI tools: ${name} | ${SUFFIX}`,
        description: `AI tools for this need: ${name}. For students and freelancers in Bangladesh: what each one does, free plans and provider prices where checked.`,
        index: true,
      };
    case "tool":
      return {
        title: `${name}: what it does and provider prices | ${SUFFIX}`,
        description: `What ${name} does, what to watch out for and the provider's prices where checked, in the AIPT AI Tools Guide.`,
        index: false,
      };
  }
}
