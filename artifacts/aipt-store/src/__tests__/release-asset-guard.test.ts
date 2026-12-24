// @vitest-environment node
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "vitest";
// @ts-expect-error plain .mjs script without types
import { buildProblems, catalogProblems, shellProblems } from "../../../../scripts/aipt-release-asset-guard.mjs";

const shell = (base: string) => `<!DOCTYPE html><html><head>
  <link rel="icon" type="image/svg+xml" href="${base}favicon.svg" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="canonical" href="https://aipremium.tools/" />
  <script type="module" crossorigin src="${base}assets/index-abc.js"></script>
  <link rel="stylesheet" crossorigin href="${base}assets/index-abc.css">
</head><body><div id="root"></div></body></html>`;

function dist(base: string, js = 'const r=()=>import("./home-1.js");const d=["assets/home-1.js"]'): string {
  const dir = mkdtempSync(join(tmpdir(), "aipt-dist-"));
  mkdirSync(join(dir, "assets"));
  writeFileSync(join(dir, "index.html"), shell(base));
  writeFileSync(join(dir, "favicon.svg"), "<svg/>");
  writeFileSync(join(dir, "assets", "index-abc.js"), js);
  writeFileSync(join(dir, "assets", "index-abc.css"), "a{}");
  writeFileSync(join(dir, "assets", "home-1.js"), "export{}");
  return dir;
}

test("a root build passes", () => {
  expect(buildProblems(dist("/"))).toEqual([]);
});

test("the 2026-12-14 Git Bash build is blocked", () => {
  const problems = buildProblems(dist("/Program Files/Git/"));
  expect(problems).toContain("index.html contains a Windows path");
  expect(problems).toContain("index.html has a bad asset URL: /Program Files/Git/assets/index-abc.js");
});

test("a mangled base inside a script is blocked even if the HTML is clean", () => {
  expect(buildProblems(dist("/", 'const base="C:/Program Files/Git/"'))).toEqual(["assets/index-abc.js contains a Windows path"]);
});

test("a missing page chunk is blocked", () => {
  expect(buildProblems(dist("/", 'import("./products-9.js")'))).toEqual([
    "assets/index-abc.js loads products-9.js, which is not in the build",
  ]);
});

test("a page without any script or stylesheet is blocked", () => {
  expect(shellProblems("<html><head></head></html>")).toHaveLength(2);
});

test("every missing plan and changed price is reported", () => {
  const approved = [{ id: "a", price_bdt: 100 }, { id: "b", price_bdt: 200 }, { id: "held", price_bdt: 300 }];
  const held = new Set(["held"]);
  expect(catalogProblems([{ slug: "a", price_bdt: 100 }, { slug: "b", price_bdt: 200 }], approved, held)).toEqual([]);
  expect(catalogProblems([{ slug: "a", price_bdt: 101 }], approved, held)).toEqual([
    "price differs for a: shown 101, approved 100",
    "product missing: b",
  ]);
  expect(catalogProblems(null, approved, held)).toHaveLength(1);
});

test("the default held list matches the approved register", () => {
  const register = JSON.parse(readFileSync(new URL("../../../../ops/aipt-pricing-v2.json", import.meta.url), "utf8"));
  const all = register.approved_direct_sale.map((r: { id: string; price_bdt: number }) => ({ slug: r.id, price_bdt: r.price_bdt }));
  expect(catalogProblems(all, register.approved_direct_sale)).toHaveLength(2);
});
