// @vitest-environment node
// Synthetic tests for the public customer/order endpoints and the pages.dev address.
// Every name, phone and email here is made up. No network, no D1, no Cloudflare.
import { test, expect } from "vitest";
import { onRequest as api } from "../../../../functions/api/[[path]]";
import { onRequest as middleware } from "../../../../functions/_middleware";
import { mintOrderToken } from "../../../../functions/lib/order-token";

const STORED = {
  id: 41,
  name: "Stored Test Person",
  phone: "00000000041",
  email: "stored-person@example.invalid",
  university: "Stored Test University",
  created_at: 1700000000000,
};
const STORED_VALUES = [STORED.name, STORED.email, STORED.university, "2023-11-14"];

/** Just enough of D1 for these routes: one stored customer, one order owned by them. */
function fakeEnv(extra: Record<string, string> = {}) {
  const writes: Array<{ sql: string; args: unknown[] }> = [];
  const order = {
    id: 7, customer_id: 41, customer_name: STORED.name, customer_phone: STORED.phone, status: "pending", total_bdt: 3390,
    payment_method: "bkash", payment_ref: "TEST-REF", notes: "private note", created_at: 1767000000000, updated_at: 1767000000000,
  };
  const product = { id: 1, name: "ChatGPT Plus — Personal", price_bdt: 3390, is_active: 1, commercial_state: "CUSTOMER_OWNED" };
  const first = (sql: string, args: unknown[]) => {
    if (/INSERT INTO orders/.test(sql)) { writes.push({ sql, args }); return { id: 7 }; }
    if (/FROM customers WHERE phone/.test(sql)) return args[0] === STORED.phone ? STORED : null;
    if (/FROM customers WHERE id/.test(sql)) return args[0] === STORED.id ? STORED : null;
    if (/FROM orders o/.test(sql)) return order;
    if (/FROM products/.test(sql)) return product;
    return null;
  };
  const statement = (sql: string, args: unknown[] = []): any => ({
    bind: (...bound: unknown[]) => statement(sql, bound),
    first: async () => first(sql, args),
    all: async () => ({ results: [] }),
    run: async () => { writes.push({ sql, args }); return { meta: { last_row_id: 42 } }; },
  });
  const DB = { prepare: (sql: string) => statement(sql), batch: async () => [] };
  return { env: { DB, SESSION_SECRET: "test-secret", ADMIN_PASSWORD: "test-password", ...extra }, writes };
}

const call = (handler: any, url: string, env: unknown, init: RequestInit = {}) =>
  handler({ request: new Request(url, init), env, next: async () => new Response("shell", { status: 200 }) }) as Promise<Response>;
const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });

const SITE = "https://aipremium.tools";

test("posting a known phone never returns the stored customer's details", async () => {
  const { env, writes } = fakeEnv();
  const r = await call(api, `${SITE}/api/customers`, env, post({ name: "Someone Else", phone: STORED.phone }));
  expect(r.status).toBe(201);
  const text = await r.text();
  for (const value of STORED_VALUES) expect(text).not.toContain(value);
  expect(JSON.parse(text)).toMatchObject({ id: 41, name: "Someone Else", phone: STORED.phone });
  expect(writes.length).toBe(0); // the stored record is not overwritten either
});

test("a known and an unknown phone get the same fields back", async () => {
  const known = await (await call(api, `${SITE}/api/customers`, fakeEnv().env, post({ name: "A Tester", phone: STORED.phone }))).json();
  const fresh = await (await call(api, `${SITE}/api/customers`, fakeEnv().env, post({ name: "A Tester", phone: "00000000099" }))).json();
  expect(Object.keys(known as object).sort()).toEqual(Object.keys(fresh as object).sort());
});

test("a phone alone, an empty body or a bad phone is refused", async () => {
  for (const body of [{ phone: STORED.phone }, {}, null, { name: "A Tester", phone: "123" }, { name: "A Tester", phone: 41 }]) {
    const { env, writes } = fakeEnv();
    const r = await call(api, `${SITE}/api/customers`, env, post(body));
    expect(r.status).toBe(400);
    expect(writes.length).toBe(0);
  }
});

test("a placed order never repeats the stored name or phone", async () => {
  const body = { customer_id: 41, order_token: mintOrderToken("test-secret", 41), payment_method: "bkash", items: [{ product_id: 1, quantity: 1 }] };
  const governed = await call(middleware, `${SITE}/api/orders`, fakeEnv({ COMMERCE_ENABLED: "true" }).env, post(body));
  const legacy = await call(api, `${SITE}/api/orders`, fakeEnv().env, post(body));
  for (const r of [governed, legacy]) {
    expect(r.status).toBe(201);
    const text = await r.text();
    expect(JSON.parse(text).id).toBe(7);
    expect(text).not.toContain(STORED.name);
    expect(text).not.toContain(STORED.phone);
  }
});

test("order tracking works with the right phone but never returns name, phone, reference or notes", async () => {
  const ok = await call(api, `${SITE}/api/orders/7?phone=${STORED.phone}`, fakeEnv().env);
  expect(ok.status).toBe(200);
  const text = await ok.text();
  expect(JSON.parse(text).status).toBe("pending");
  for (const value of [STORED.name, STORED.phone, "TEST-REF", "private note"]) expect(text).not.toContain(value);
  expect((await call(api, `${SITE}/api/orders/7?phone=00000000099`, fakeEnv().env)).status).toBe(404);
  expect((await call(api, `${SITE}/api/orders/7`, fakeEnv().env)).status).toBe(404);
});

test("the order hold still refuses customer and order writes", async () => {
  for (const path of ["/api/customers", "/api/orders"]) {
    const { env, writes } = fakeEnv();
    const r = await call(middleware, `${SITE}${path}`, env, post({ name: "A Tester", phone: STORED.phone }));
    expect(r.status).toBe(503);
    expect(((await r.json()) as any).code).toBe("COMMERCE_HOLD");
    expect(writes.length).toBe(0);
  }
});

test("reviews need a whole rating from 1 to 5", async () => {
  const review = (rating: unknown) => post({ product_id: 1, customer_name: "A Tester", body: "A made-up review body.", rating });
  for (const rating of [0, 6, 10, 4.5, "abc", undefined]) {
    const { env, writes } = fakeEnv();
    expect((await call(api, `${SITE}/api/reviews`, env, review(rating))).status).toBe(400);
    expect(writes.length).toBe(0);
  }
  expect((await call(api, `${SITE}/api/reviews`, fakeEnv().env, review(5))).status).toBe(201);
});

test("the production pages.dev address sends pages, files and API reads to the real domain", async () => {
  for (const path of ["/", "/products/chatgpt-plus?x=1", "/sitemap.xml", "/api/products"]) {
    const r = await call(middleware, `https://ai-premium-tools.pages.dev${path}`, fakeEnv().env);
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe(`${SITE}${path}`);
  }
});

test("the production pages.dev address refuses writes", async () => {
  const { env, writes } = fakeEnv({ COMMERCE_ENABLED: "true" });
  const r = await call(middleware, "https://ai-premium-tools.pages.dev/api/customers", env, post({ name: "A Tester", phone: STORED.phone }));
  expect(r.status).toBe(403);
  expect(writes.length).toBe(0);
});

test("previews used by release checks and the real domain are not redirected", async () => {
  for (const origin of ["https://abc123.ai-premium-tools.pages.dev", SITE]) {
    const r = await call(middleware, `${origin}/images/logo.png`, fakeEnv().env);
    expect(r.status).toBe(200);
  }
});
