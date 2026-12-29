// @vitest-environment node
// The Google AI price step, run for real on an in-memory SQLite database built from the migrations.
import { readFileSync, readdirSync } from "node:fs";
import { test, expect } from "vitest";
import { findCommercialRule, isCommerciallyValidProduct } from "../../../../functions/lib/commercial-policy";

const { DatabaseSync } = (process as any).getBuiltinModule("node:sqlite");
const ROOT = new URL("../../../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, ROOT), "utf8");
const STEP = "ops/2026-12-30-google-ai-prices.sql";
const UNDO = "ops/2026-12-30-google-ai-prices-undo.sql";

function database() {
  const db = new DatabaseSync(":memory:");
  for (const file of readdirSync(new URL("d1/migrations/", ROOT)).sort()) db.exec(read(`d1/migrations/${file}`));
  const onSale = () => db.prepare("SELECT * FROM products ORDER BY id").all().filter((row: any) => isCommerciallyValidProduct(row)).map((row: any) => `${row.name}: ${row.price_bdt}`);
  return { db, onSale };
}

test("before the step the changed plan is hidden, never shown at the old price", () => {
  const { onSale } = database();
  expect(onSale().filter((line: string) => /^Google AI (Plus|Ultra 5x)/.test(line))).toEqual([]);
});

test("the step puts both plans on sale at the policy price and touches no other plan", () => {
  const { db, onSale } = database();
  const before = onSale();
  db.exec(read(STEP));
  const after = onSale();
  expect(after.filter((line: string) => !before.includes(line)).sort()).toEqual(["Google AI Plus Personal: 990", "Google AI Ultra 5x Personal: 10990"]);
  expect(before.filter((line: string) => !after.includes(line))).toEqual([]);
  db.exec(read(STEP));
  expect(onSale()).toEqual(after);
});

test("the undo brings the old row back for the previous release, and the step still works after it", () => {
  const { db, onSale } = database();
  const old = db.prepare("SELECT price_bdt, is_active FROM products WHERE name = 'Google AI Ultra 5x Personal'").get();
  db.exec(read(STEP));
  const after = onSale();
  db.exec(read(UNDO));
  expect({ ...db.prepare("SELECT price_bdt, is_active FROM products WHERE name = 'Google AI Ultra 5x Personal'").get() }).toEqual({ ...old });
  expect(db.prepare("SELECT is_active FROM products WHERE name = 'Google AI Plus Personal'").get().is_active).toBe(0);
  db.exec(read(STEP));
  expect(onSale().sort()).toEqual(after.sort());
});

test("Plus, Pro and Ultra each keep their own price", () => {
  const price = (name: string) => findCommercialRule(name)?.priceBdt;
  expect([price("Google AI Plus Personal"), price("Google AI Pro (Gemini Advanced)"), price("Google AI Ultra 5x Personal"), price("Google AI Ultra 20x Personal")]).toEqual([990, 3390, 10990, 33590]);
});
