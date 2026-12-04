import { useMemo, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";

/**
 * AI Tools Guide (/ai-tools-guide): data, language and formatting helpers.
 *
 * The data under /data/ai-tools-guide/ is generated from UTSHO, the shared tool catalog, by
 * UTSHO's scripts/export_aipt_site.py. Do not edit those JSON files by hand. Provider prices in
 * them are the provider's own list prices (never AIPT's selling price), present only for tools whose
 * price UTSHO has verified or cross-checked, with the date it was read.
 */

/** The store's display font, with the Bangla font for Bangla letters (Outfit has none). */
export const DISPLAY_FONT = "Outfit, 'Hind Siliguri', sans-serif";

export type Lang = "en" | "bn";
export type Text = { en: string; bn: string };
export type Price = { usd?: number; bdt: number; own: boolean; period: string };
export type ToolStatus = "checked" | "unchecked" | "closed";

export type GuideTool = {
  slug: string;
  name: string;
  category: string;
  needs: string[];
  demand: number;
  status: ToolStatus;
  free: boolean;
  what: Text;
  from?: Price;
  checkedOn?: string;
  aipt?: { search: string };
};

export type GuidePlan = Price & { name: string; unit: string; usdYearlyPerMonth?: number };

export type GuideToolFull = GuideTool & {
  provider: string;
  uses: { en: string[]; bn: string[] };
  limits: { en: string[]; bn: string[] };
  bangla: "" | "yes" | "partial" | "no";
  freeDetail: string;
  plans: GuidePlan[];
  officialUrl: string;
  pricingUrl: string;
};

export type GuideCategory = { key: string; en: string; bn: string; icon: string; count: number };
export type GuideNeed = GuideCategory & { group: string };
export type GuideGroup = { key: string; en: string; bn: string };
export type GuideSector = { key: string; en: string; bn: string };
export type GuideTask = { id: string; sector: string; en: string; bn: string; how: Text; caution: Text; tools: string[] };

export type GuideCopy = {
  hub: { title: Text; lead: Text };
  intro: Text;
  cta: Text;
  disclaimer: Text;
  promises: Text[];
  featured_needs: string[];
  featured_sectors: string[];
  needs: Record<string, Text>;
  need_template: Text;
  category_template: Text;
  tasks_intro: Text;
  price_note: Text;
};

export type GuideIndex = {
  updated: string;
  toolCount: number;
  rate: { bdtPerUsd: number; date: string };
  copy: GuideCopy;
  categories: GuideCategory[];
  needs: GuideNeed[];
  groups: GuideGroup[];
  sectors: GuideSector[];
  tasks: GuideTask[];
  tools: GuideTool[];
};

const DATA_ROOT = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/data/ai-tools-guide`;

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path, { headers: { accept: "application/json" } });
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !type.includes("json")) throw new Error(`AI tools guide data unavailable (${response.status})`);
  return (await response.json()) as T;
}

export function useGuideIndex() {
  return useQuery({
    queryKey: ["ai-tools-guide", "index"],
    queryFn: () => getJson<GuideIndex>(`${DATA_ROOT}/index.json`),
    staleTime: Infinity,
  });
}

export function useGuideCategory(key: string | undefined) {
  return useQuery({
    queryKey: ["ai-tools-guide", "category", key],
    queryFn: () => getJson<{ tools: GuideToolFull[] }>(`${DATA_ROOT}/cat/${key}.json`),
    enabled: Boolean(key),
    staleTime: Infinity,
  });
}

// ---------------------------------------------------------------- language

const LANG_KEY = "aipt_guide_lang";
const listeners = new Set<() => void>();

function readLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === "bn" ? "bn" : "en";
  } catch {
    return "en";
  }
}

export function setGuideLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  listeners.forEach((notify) => notify());
}

export function useGuideLang(): Lang {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    readLang,
    () => "en",
  );
}

/** The text in the reader's language, falling back to English where no Bangla text exists. */
export function pick(text: Text | undefined, lang: Lang): string {
  if (!text) return "";
  return (lang === "bn" && text.bn) || text.en;
}

export function pickList(list: { en: string[]; bn: string[] }, lang: Lang): string[] {
  return lang === "bn" && list.bn.length ? list.bn : list.en;
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export function num(value: number, lang: Lang): string {
  // Usage prices can be fractions of a cent (USD 0.00325 per user): keep three significant digits for them.
  const small = value > 0 && value < 1;
  const text = value.toLocaleString("en-US", small ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: 2 });
  return lang === "bn" ? text.replace(/\d/g, (d) => BN_DIGITS[Number(d)]) : text;
}

export function fill(template: string, vars: Record<string, string | number>, lang: Lang): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = vars[key];
    return typeof value === "number" ? num(value, lang) : String(value ?? "");
  });
}

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

/** "2026-11-27" -> "27 Nov 2026" / "২৭ নভেম্বর ২০২৬" */
export function date(iso: string | undefined, lang: Lang): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!match) return "";
  const [, y, m, d] = match;
  const month = (lang === "bn" ? MONTHS_BN : MONTHS_EN)[Number(m) - 1];
  return `${num(Number(d), lang)} ${month} ${lang === "bn" ? num(Number(y), lang).replace(/,/g, "") : y}`;
}

// ---------------------------------------------------------------- interface wording

const UI = {
  guide: { en: "AI Tools Guide", bn: "এআই টুলস গাইড" },
  home: { en: "Home", bn: "হোম" },
  language: { en: "Language", bn: "ভাষা" },
  searchPlaceholder: { en: "Search {count} AI tools by name or task…", bn: "নাম বা কাজ লিখে {count}টি এআই টুল খুঁজুন…" },
  searchResults: { en: "{count} tools match “{q}”", bn: "“{q}” এর সঙ্গে {count}টি টুল মিলেছে" },
  noResults: { en: "No tool matches that search. Try a shorter word, or ask AIPT on WhatsApp.", bn: "এই খোঁজে কোনো টুল মেলেনি। ছোট শব্দ দিয়ে চেষ্টা করুন, অথবা WhatsApp-এ AIPT-কে জিজ্ঞেস করুন।" },
  startFromTask: { en: "Start from what you need to do", bn: "যে কাজ করতে চান, সেখান থেকে শুরু করুন" },
  allNeeds: { en: "All needs", bn: "সব প্রয়োজন" },
  byCategory: { en: "Browse by category", bn: "ক্যাটাগরি অনুযায়ী দেখুন" },
  realTasks: { en: "Real-life tasks", bn: "বাস্তব জীবনের কাজ" },
  allTasks: { en: "See all tasks", bn: "সব কাজ দেখুন" },
  popular: { en: "Popular tools", bn: "জনপ্রিয় টুল" },
  tools: { en: "{count} tools", bn: "{count}টি টুল" },
  freeOnly: { en: "Free plan only", bn: "শুধু ফ্রি প্ল্যান" },
  priceOnly: { en: "With provider price", bn: "প্রোভাইডারের দামসহ" },
  filterHere: { en: "Search in this list…", bn: "এই তালিকায় খুঁজুন…" },
  showMore: { en: "Show more", bn: "আরও দেখুন" },
  showing: { en: "Showing {shown} of {count}", bn: "{count}টির মধ্যে {shown}টি দেখানো হচ্ছে" },
  free: { en: "Free plan", bn: "ফ্রি প্ল্যান" },
  checked: { en: "Price read {date}", bn: "দাম দেখা হয়েছে {date}" },
  unchecked: { en: "Price not shown yet", bn: "দাম এখনো দেখানো হয়নি" },
  closed: { en: "Closed", bn: "বন্ধ" },
  soldHere: { en: "Sold at AIPT", bn: "AIPT-তে পাওয়া যায়" },
  from: { en: "From", bn: "শুরু" },
  provider: { en: "By {name}", bn: "{name}-এর তৈরি" },
  whatYouCanDo: { en: "What you can do with it", bn: "এটি দিয়ে যা করতে পারেন" },
  goodToKnow: { en: "Good to know", bn: "জেনে রাখুন" },
  providerPrices: { en: "Provider's prices", bn: "প্রোভাইডারের দাম" },
  plan: { en: "Plan", bn: "প্ল্যান" },
  price: { en: "Provider price", bn: "প্রোভাইডারের দাম" },
  aboutTaka: { en: "About in taka", bn: "আনুমানিক টাকায়" },
  readOn: { en: "Read from the provider's page on {date}.", bn: "{date} তারিখে প্রোভাইডারের পেজ থেকে পড়া।" },
  noPrice: { en: "We have not read this provider's price recently, so none is shown. Check the provider's own page.", bn: "এই প্রোভাইডারের দাম সম্প্রতি পড়া হয়নি, তাই কোনো দাম দেখানো হচ্ছে না। প্রোভাইডারের নিজের পেজ দেখুন।" },
  noListPrice: { en: "This provider publishes no fixed list price (it quotes on request or charges by usage). Check the provider's own page.", bn: "এই প্রোভাইডার নির্দিষ্ট কোনো তালিকাভুক্ত দাম প্রকাশ করে না (চাইলে দাম জানায় বা ব্যবহার অনুযায়ী নেয়)। প্রোভাইডারের নিজের পেজ দেখুন।" },
  closedNote: { en: "This product has closed or been replaced. We list it so you can recognise the name; we do not recommend it.", bn: "এই পণ্যটি বন্ধ হয়ে গেছে বা অন্য কিছু দিয়ে বদলানো হয়েছে। নামটি চিনতে পারার জন্য তালিকায় রাখা হয়েছে; আমরা এটি সুপারিশ করি না।" },
  officialSite: { en: "Provider's website", bn: "প্রোভাইডারের ওয়েবসাইট" },
  pricingPage: { en: "Provider's price page", bn: "প্রোভাইডারের দামের পেজ" },
  seeAiptPlans: { en: "See AIPT plans for {name}", bn: "AIPT-তে {name}-এর প্ল্যান দেখুন" },
  aiptSells: { en: "AIPT sells plans for this tool, priced in BDT.", bn: "AIPT এই টুলের প্ল্যান টাকায় বিক্রি করে।" },
  freeDetail: { en: "Free plan", bn: "ফ্রি প্ল্যান" },
  bangla: { en: "Bangla", bn: "বাংলা" },
  banglaYes: { en: "Works in Bangla", bn: "বাংলায় কাজ করে" },
  banglaPartial: { en: "Partly works in Bangla", bn: "আংশিক বাংলায় কাজ করে" },
  banglaNo: { en: "No Bangla support", bn: "বাংলা সমর্থন নেই" },
  alsoFor: { en: "Find more tools for", bn: "আরও টুল খুঁজুন" },
  category: { en: "Category", bn: "ক্যাটাগরি" },
  tasksFor: { en: "Tasks for", bn: "যাদের জন্য" },
  howTo: { en: "How to do it", bn: "কীভাবে করবেন" },
  caution: { en: "Be careful", bn: "সতর্কতা" },
  toolsForTask: { en: "Tools that fit", bn: "মানানসই টুল" },
  askTitle: { en: "Not sure which tool fits?", bn: "কোন টুল মানাবে নিশ্চিত নন?" },
  askBody: { en: "Tell AIPT what you want to do. We will suggest a tool and tell you AIPT's current price; the access method is confirmed after payment verification.", bn: "আপনি কী করতে চান AIPT-কে জানান। আমরা টুল সাজেস্ট করব এবং AIPT-এর বর্তমান দাম জানাব; পেমেন্ট যাচাইয়ের পর অ্যাক্সেসের পদ্ধতি নিশ্চিত করা হয়।" },
  askMessage: { en: "Hi AIPT, I found {name} in your AI Tools Guide. Can you help me choose a plan?", bn: "হ্যালো AIPT, আপনাদের এআই টুলস গাইডে {name} দেখলাম। প্ল্যান বেছে নিতে সাহায্য করবেন?" },
  askGeneral: { en: "Hi AIPT, I need help choosing an AI tool from your AI Tools Guide.", bn: "হ্যালো AIPT, আপনাদের এআই টুলস গাইড থেকে একটি এআই টুল বেছে নিতে সাহায্য চাই।" },
  dataUpdated: { en: "Guide data updated {date}.", bn: "গাইডের তথ্য হালনাগাদ: {date}।" },
  loading: { en: "Loading the guide…", bn: "গাইড লোড হচ্ছে…" },
  loadError: { en: "The guide could not load. Please refresh the page.", bn: "গাইড লোড হয়নি। পেজটি আবার রিফ্রেশ করুন।" },
  notFound: { en: "This page is not in the guide.", bn: "এই পেজটি গাইডে নেই।" },
  backToGuide: { en: "Back to the AI Tools Guide", bn: "এআই টুলস গাইডে ফিরে যান" },
  yearlyNote: { en: "USD {usd} a month if paid yearly", bn: "বছরে একবারে দিলে মাসে {usd} মার্কিন ডলার" },
  free0: { en: "Free", bn: "ফ্রি" },
} satisfies Record<string, Text>;

export type UiKey = keyof typeof UI;

export function t(key: UiKey, lang: Lang, vars: Record<string, string | number> = {}): string {
  return fill(UI[key][lang], vars, lang);
}

const PERIOD: Record<string, Text> = {
  month: { en: "/ month", bn: "/ মাস" },
  year: { en: "/ year", bn: "/ বছর" },
  one_time: { en: "one-time", bn: "এককালীন" },
  usage: { en: "by usage", bn: "ব্যবহার অনুযায়ী" },
};
const UNIT: Record<string, Text> = {
  seat: { en: "per seat", bn: "প্রতি সিট" },
  credit: { en: "credits", bn: "ক্রেডিট" },
  "add-on": { en: "add-on", bn: "অ্যাড-অন" },
};

/** "USD 20 / month" or "BDT 600 / month" (the provider's own taka price). */
export function providerPrice(price: Price, lang: Lang): string {
  const period = PERIOD[price.period] ? pick(PERIOD[price.period], lang) : price.period;
  if (price.own ? price.bdt === 0 : price.usd === 0) return t("free0", lang);
  const amount = price.own
    ? lang === "bn" ? `${num(price.bdt, lang)} টাকা` : `BDT ${num(price.bdt, lang)}`
    : lang === "bn" ? `${num(price.usd ?? 0, lang)} মার্কিন ডলার` : `USD ${num(price.usd ?? 0, lang)}`;
  return `${amount} ${period}`;
}

/** Taka estimate for a dollar price; empty for the provider's own taka price or a free plan. */
export function takaEstimate(price: Price, lang: Lang): string {
  if (price.own || !price.usd) return "";
  if (price.bdt < 1) return lang === "bn" ? "১ টাকার কম" : "under BDT 1";
  return lang === "bn" ? `প্রায় ${num(price.bdt, lang)} টাকা` : `about BDT ${num(price.bdt, lang)}`;
}

export function unitLabel(unit: string, lang: Lang): string {
  return UNIT[unit] ? pick(UNIT[unit], lang) : "";
}

// ---------------------------------------------------------------- search

function normalise(text: string): string {
  return text.toLowerCase().normalize("NFKC");
}

/** The searchable text of each tool: name, summary, category and needs, in both languages. */
export function buildHaystacks(index: Pick<GuideIndex, "categories" | "needs"> | undefined, tools: GuideTool[]) {
  const categories = new Map(index?.categories.map((c) => [c.key, `${c.en} ${c.bn}`]) ?? []);
  const needs = new Map(index?.needs.map((n) => [n.key, `${n.en} ${n.bn}`]) ?? []);
  return new Map(
    tools.map((tool) => [
      tool.slug,
      normalise(
        [tool.name, tool.what.en, tool.what.bn, categories.get(tool.category) ?? "", ...tool.needs.map((n) => needs.get(n) ?? "")].join(" "),
      ),
    ]),
  );
}

/** Every word of the query must appear; name matches come first, then the guide's usual order. */
export function searchTools(tools: GuideTool[], haystacks: Map<string, string>, query: string): GuideTool[] {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  if (!words.length) return tools;
  const q = words.join(" ");
  const rank = (tool: GuideTool) => {
    const name = normalise(tool.name);
    return name === q ? 0 : name.startsWith(q) ? 1 : name.includes(q) ? 2 : 3;
  };
  return tools
    .filter((tool) => words.every((word) => (haystacks.get(tool.slug) ?? "").includes(word)))
    .map((tool, i) => ({ tool, i, r: rank(tool) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.tool);
}

export function useToolSearch(index: GuideIndex | undefined, tools: GuideTool[], query: string): GuideTool[] {
  const haystacks = useMemo(() => buildHaystacks(index, tools), [index, tools]);
  return useMemo(() => searchTools(tools, haystacks, query), [tools, haystacks, query]);
}

export const GUIDE_PATH = "/ai-tools-guide";
export const guideLinks = {
  hub: GUIDE_PATH,
  tasks: `${GUIDE_PATH}/tasks`,
  category: (key: string) => `${GUIDE_PATH}/category/${key}`,
  need: (key: string) => `${GUIDE_PATH}/need/${key}`,
  tool: (slug: string) => `${GUIDE_PATH}/tool/${slug}`,
};
