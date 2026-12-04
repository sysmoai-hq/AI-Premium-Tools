// @vitest-environment node
// AI Tools Guide (/ai-tools-guide): server routing, sitemap, page wording and the data contract of the
// files UTSHO's export_aipt_site.py writes. The data checks run against the committed export, so a
// refresh that breaks the contract fails here before it can be merged.
import { readFileSync, readdirSync } from "node:fs";
import { test, expect } from "vitest";
import { handlePageRequest } from "../../../../functions/lib/seo-routing";
import { GUIDE_CATEGORIES, GUIDE_NEEDS, GUIDE_TOOLS } from "../../../../functions/lib/ai-tools-guide-routes";
import { guideMeta } from "../../../../functions/lib/ai-tools-guide-seo";
import {
  type GuideIndex,
  type GuideToolFull,
  buildHaystacks,
  fill,
  num,
  providerPrice,
  searchTools,
  takaEstimate,
} from "../lib/ai-tools-guide";

(globalThis as any).HTMLRewriter = class {
  on() { return this; }
  transform(r: Response) { return new Response(r.body, { status: r.status, headers: r.headers }); }
};

const db: any = {
  prepare: () => ({ bind: () => ({ first: async () => null }), all: async () => ({ results: [] }) }),
};
const shell = async () => new Response("<html><head><title>x</title></head></html>", { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
const get = (path: string) => handlePageRequest(new Request(`https://aipremium.tools${path}`), db, shell);

const DATA = new URL("../../public/data/ai-tools-guide/", import.meta.url);
const index: GuideIndex = JSON.parse(readFileSync(new URL("index.json", DATA), "utf8"));
const categoryFiles = readdirSync(new URL("cat/", DATA)).filter((f) => f.endsWith(".json"));
const fullTools: GuideToolFull[] = categoryFiles.flatMap(
  (file) => JSON.parse(readFileSync(new URL(`cat/${file}`, DATA), "utf8")).tools,
);

const firstCategory = Object.keys(GUIDE_CATEGORIES)[0];
const firstNeed = Object.keys(GUIDE_NEEDS)[0];
const firstTool = Object.keys(GUIDE_TOOLS)[0];

test("hub, tasks, category and need pages are 200 and indexable", async () => {
  for (const path of ["/ai-tools-guide", "/ai-tools-guide/tasks", `/ai-tools-guide/category/${firstCategory}`, `/ai-tools-guide/need/${firstNeed}`]) {
    const r = await get(path);
    expect(r.status, path).toBe(200);
    expect(r.headers.get("x-robots-tag"), path).toBe(null);
  }
});

test("a tool page is 200 but noindex", async () => {
  const r = await get(`/ai-tools-guide/tool/${firstTool}`);
  expect(r.status).toBe(200);
  expect(r.headers.get("x-robots-tag")).toBe("noindex");
});

test("unknown guide pages are real 404s, including object property names", async () => {
  for (const path of [
    "/ai-tools-guide/category/not-a-category",
    "/ai-tools-guide/need/not-a-need",
    "/ai-tools-guide/tool/not-a-tool",
    "/ai-tools-guide/tool/constructor",
    "/ai-tools-guide/category/__proto__",
    "/ai-tools-guide/need/toString",
    "/ai-tools-guide/somewhere",
    `/ai-tools-guide/category/${firstCategory.toUpperCase()}`,
  ]) {
    const r = await get(path);
    expect(r.status, path).toBe(404);
    expect(r.headers.get("x-robots-tag"), path).toBe("noindex");
  }
});

test("trailing slash on a guide page → 301 to the bare path", async () => {
  const r = await get("/ai-tools-guide/");
  expect(r.status).toBe(301);
  expect(r.headers.get("location")).toBe("https://aipremium.tools/ai-tools-guide");
});

test("sitemap lists the hub, tasks, every category and need, and no tool page", async () => {
  const body = await (await get("/sitemap.xml")).text();
  expect(body).toContain("<loc>https://aipremium.tools/ai-tools-guide</loc>");
  expect(body).toContain("<loc>https://aipremium.tools/ai-tools-guide/tasks</loc>");
  for (const key of Object.keys(GUIDE_CATEGORIES)) expect(body).toContain(`/ai-tools-guide/category/${key}<`);
  for (const key of Object.keys(GUIDE_NEEDS)) expect(body).toContain(`/ai-tools-guide/need/${key}<`);
  expect(body).not.toContain("/ai-tools-guide/tool/");
});

test("guide page titles name AIPT and make no service promise", () => {
  for (const kind of ["hub", "tasks", "category", "need", "tool"] as const) {
    const meta = guideMeta(kind, "Coding Assistants");
    expect(meta.title).toContain("AIPT");
    expect(`${meta.title} ${meta.description}`).not.toMatch(/warranty|refund|guarantee|unlimited|cheapest|hour|minute/i);
    expect(meta.index).toBe(kind !== "tool");
  }
});

test("indexable guide titles fit search results and keep names as written", () => {
  for (const [kind, table] of [["category", GUIDE_CATEGORIES], ["need", GUIDE_NEEDS]] as const) {
    for (const name of Object.values(table)) {
      const { title } = guideMeta(kind, name);
      expect(title.length, title).toBeLessThanOrEqual(65);
      expect(title, title).toContain(name);
    }
  }
});

test("export contract: counts, keys and routes agree", () => {
  expect(index.toolCount).toBe(index.tools.length);
  expect(fullTools.length).toBe(index.tools.length);
  expect(Object.keys(GUIDE_TOOLS).sort()).toEqual(index.tools.map((t) => t.slug).sort());
  expect(Object.keys(GUIDE_CATEGORIES)).toEqual(index.categories.map((c) => c.key));
  expect(Object.keys(GUIDE_NEEDS)).toEqual(index.needs.map((n) => n.key));
  expect(categoryFiles.length).toBe(index.categories.length);
  const keys = new Set(index.categories.map((c) => c.key));
  for (const tool of index.tools) expect(keys.has(tool.category), tool.slug).toBe(true);
  for (const c of index.categories) expect(c.count).toBe(index.tools.filter((t) => t.category === c.key).length);
  const slugs = new Set(index.tools.map((t) => t.slug));
  for (const task of index.tasks) for (const slug of task.tools) expect(slugs.has(slug), `${task.id} ${slug}`).toBe(true);
});

test("export contract: the unit's hidden category is absent", () => {
  expect(index.categories.map((c) => c.key)).not.toContain("lifestyle");
  expect(index.tools.some((t) => t.category === "lifestyle")).toBe(false);
});

test("export contract: prices only for checked tools, each with the date it was read", () => {
  for (const tool of fullTools) {
    if (tool.status !== "checked") {
      expect(tool.from, tool.slug).toBeUndefined();
      expect(tool.plans, tool.slug).toEqual([]);
    } else if (tool.from || tool.plans.length) {
      expect(tool.checkedOn, tool.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    for (const plan of tool.plans) {
      const label = `${tool.slug} ${plan.name}`;
      if (plan.own) {
        expect(plan.usd, label).toBeUndefined();
      } else {
        expect(typeof plan.usd, label).toBe("number");
        expect(plan.bdt, label).toBe(Math.round((plan.usd ?? 0) * index.rate.bdtPerUsd));
      }
    }
  }
});

test("Bangla numbers, dates in templates and price wording", () => {
  expect(num(1440, "bn")).toBe("১,৪৪০");
  expect(fill("{count}টি টুল", { count: 25 }, "bn")).toBe("২৫টি টুল");
  expect(providerPrice({ usd: 20, bdt: 2500, own: false, period: "month" }, "en")).toBe("USD 20 / month");
  expect(providerPrice({ bdt: 600, own: true, period: "month" }, "bn")).toBe("৬০০ টাকা / মাস");
  expect(providerPrice({ usd: 0, bdt: 0, own: false, period: "month" }, "en")).toBe("Free");
  expect(takaEstimate({ usd: 20, bdt: 2500, own: false, period: "month" }, "en")).toBe("about BDT 2,500");
  expect(takaEstimate({ bdt: 600, own: true, period: "month" }, "en")).toBe("");
  // usage prices below a cent, and a provider's free taka plan
  expect(providerPrice({ usd: 0.00325, bdt: 0, own: false, period: "usage" }, "en")).toBe("USD 0.00325 by usage");
  expect(takaEstimate({ usd: 0.00325, bdt: 0, own: false, period: "usage" }, "en")).toBe("under BDT 1");
  expect(providerPrice({ bdt: 0, own: true, period: "month" }, "en")).toBe("Free");
  expect(providerPrice({ bdt: 2931.35, own: true, period: "month" }, "en")).toBe("BDT 2,931.35 / month");
});

test("search needs every word and puts name matches first", () => {
  const tools = index.tools;
  const hay = buildHaystacks(index, tools);
  const chat = searchTools(tools, hay, "chatgpt");
  expect(chat[0].slug).toBe("chatgpt");
  expect(searchTools(tools, hay, "zzzz-no-such-tool")).toEqual([]);
  expect(searchTools(tools, hay, "  ").length).toBe(tools.length);
});
