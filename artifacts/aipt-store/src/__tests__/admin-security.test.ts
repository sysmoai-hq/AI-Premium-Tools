// @vitest-environment node
// Admin sign-in limits, admin session expiry and the proof an order needs. Made-up data only.
// The SQL runs for real, in an in-memory SQLite database built from the repository's migrations.
import { readFileSync, readdirSync } from "node:fs";
import { test, expect } from "vitest";
import { onRequest as api } from "../../../../functions/api/[[path]]";
import { onRequest as catalogGate } from "../../../../functions/api/_middleware";
import { onRequest as middleware } from "../../../../functions/_middleware";
import { ADMIN_SESSION_MS, isAdminRequest, mintAdminToken } from "../../../../functions/lib/admin-auth";
import { LOGIN_WINDOW_MS, MAX_LOGIN_ATTEMPTS, clearLoginAttempts, countLoginAttempt, loginAttemptKey } from "../../../../functions/lib/admin-login-limit";
import { ORDER_TOKEN_MS, isOrderTokenValid, mintOrderToken } from "../../../../functions/lib/order-token";

const { DatabaseSync } = (process as any).getBuiltinModule("node:sqlite");
const MIGRATIONS = new URL("../../../../d1/migrations/", import.meta.url);
const SECRET = "test-secret";
const PASSWORD = "test-password";
const SITE = "https://aipremium.tools";

function database() {
  const db = new DatabaseSync(":memory:");
  for (const file of readdirSync(MIGRATIONS).sort()) db.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
  db.exec(`INSERT INTO products (id, name, price_bdt, category_id, commercial_state) VALUES (9001, 'ChatGPT Plus — Personal', 3390, 1, 'CUSTOMER_OWNED');
           INSERT INTO products (id, name, price_bdt, category_id, commercial_state, is_active) VALUES (9002, 'Hidden Test Plan', 1, 1, 'HOLD', 0);
           INSERT INTO customers (id, name, phone) VALUES (41, 'Stored Test Person', '00000000041');`);
  // node:sqlite needs numbered parameters by position too, exactly as D1 binds them.
  const run = (sql: string, args: any[], how: "get" | "all" | "run") => {
    const statement = db.prepare(sql);
    return /\?\d/.test(sql) ? statement[how](Object.fromEntries(args.map((value, i) => [`?${i + 1}`, value]))) : statement[how](...args);
  };
  const statement = (sql: string, args: any[] = []): any => ({
    bind: (...bound: any[]) => statement(sql, bound),
    first: async () => run(sql, args, "get") ?? null,
    all: async () => ({ results: run(sql, args, "all") }),
    run: async () => ({ meta: { last_row_id: Number(run(sql, args, "run").lastInsertRowid) } }),
  });
  const DB = { prepare: (sql: string) => statement(sql), batch: async (list: any[]) => Promise.all(list.map((s) => s.run())) };
  return { DB: DB as any, count: (table: string) => Number(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n), raw: db };
}

function site() {
  const { DB, count, raw } = database();
  const env = { DB, SESSION_SECRET: SECRET, ADMIN_PASSWORD: PASSWORD, COMMERCE_ENABLED: "true" };
  const call = (path: string, init: RequestInit = {}): Promise<Response> => {
    const request = new Request(`${SITE}${path}`, init);
    const legacy = async () => (api as any)({ request, env });
    const gate = async () => (catalogGate as any)({ request, env, next: legacy });
    return (middleware as any)({ request, env, next: gate });
  };
  const send = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    call(path, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", ...headers } });
  const login = (password: unknown, ip = "192.0.2.1") => send("/api/admin/login", { password }, { "cf-connecting-ip": ip });
  return { call, send, login, count, raw, DB };
}
const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
const withToken = (token: string) => new Request(SITE, { headers: bearer(token) });

test("an admin session ends by itself, and its end time cannot be edited", () => {
  const env = { SESSION_SECRET: SECRET };
  const now = 1_800_000_000_000;
  const token = mintAdminToken(env, now);
  expect(isAdminRequest(withToken(token), env, now + ADMIN_SESSION_MS - 1)).toBe(true);
  expect(isAdminRequest(withToken(token), env, now + ADMIN_SESSION_MS)).toBe(false);
  const [version, expiresAt, signature] = token.split(".");
  expect(isAdminRequest(withToken(`${version}.${Number(expiresAt) + 1}.${signature}`), env, now)).toBe(false);
  expect(isAdminRequest(withToken(mintAdminToken({ SESSION_SECRET: "another-secret" }, now)), env, now)).toBe(false);
  expect(isAdminRequest(withToken(signature), env, now)).toBe(false); // the old kind of token, which never ended
});

test("sixth try from one address has to wait, even with the right password; other addresses do not", async () => {
  const { login } = site();
  for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i++) expect((await login("wrong")).status).toBe(401);
  const refused = await login(PASSWORD);
  expect(refused.status).toBe(429);
  expect(Number(refused.headers.get("retry-after"))).toBeGreaterThan(0);
  expect((await login(PASSWORD, "192.0.2.2")).status).toBe(200);
});

test("guesses sent at the same moment are counted too", async () => {
  const { login } = site();
  const answers = await Promise.all(Array.from({ length: 20 }, () => login("wrong")));
  expect(answers.filter((r) => r.status === 401).length).toBe(MAX_LOGIN_ATTEMPTS);
});

test("the wait ends after the window, and a right password clears the count", async () => {
  const { DB } = site();
  const now = 1_800_000_000_000;
  for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i++) expect(await countLoginAttempt(DB, "k", now)).toBe(0);
  expect(await countLoginAttempt(DB, "k", now + 1000)).toBe(LOGIN_WINDOW_MS / 1000 - 1);
  expect(await countLoginAttempt(DB, "k", now + LOGIN_WINDOW_MS)).toBe(0);
  await clearLoginAttempts(DB, "k", now + LOGIN_WINDOW_MS);
  for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i++) expect(await countLoginAttempt(DB, "k", now)).toBe(0);
});

test("a right password signs in, and leaves no address behind", async () => {
  const { login, call, count, raw } = site();
  expect((await login("wrong", "192.0.2.9")).status).toBe(401);
  expect(JSON.stringify(raw.prepare("SELECT * FROM admin_login_attempts").all())).not.toContain("192.0.2.9");
  const ok = await login(PASSWORD, "192.0.2.9");
  expect(ok.status).toBe(200);
  expect(count("admin_login_attempts")).toBe(0);
  const { token } = (await ok.json()) as { token: string };
  expect((await call("/api/customers", { headers: bearer(token) })).status).toBe(200);
  expect((await call("/api/customers")).status).toBe(401);
});

test("one IPv6 connection cannot get new tries by changing its last digits", () => {
  const key = (ip: string) => loginAttemptKey(new Request(SITE, { headers: { "cf-connecting-ip": ip } }), SECRET);
  expect(key("2001:db8:1:2::1")).toBe(key("2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd"));
  expect(key("2001:db8:1:2::1") === key("2001:db8:1:3::1")).toBe(false);
});

test("an empty or odd password body is refused", async () => {
  for (const password of [undefined, null, 5, "", ["test-password"]]) expect((await site().login(password)).status).toBe(401);
});

const order = (extra: object) => ({ customer_id: 41, payment_method: "bkash", items: [{ product_id: 9001, quantity: 1 }], ...extra });

test("the checkout can order for the customer it just sent, and for nobody else", async () => {
  const { send, count } = site();
  const customer = (await (await send("/api/customers", { name: "A Tester", phone: "00000000099" })).json()) as any;
  expect((await send("/api/orders", order({ customer_id: customer.id, order_token: customer.order_token }))).status).toBe(201);
  expect(count("orders")).toBe(1);
  for (const body of [order({}), order({ order_token: customer.order_token }), order({ order_token: "1.x" }), order({ order_token: mintOrderToken("another-secret", 41) })]) {
    expect((await send("/api/orders", body)).status).toBe(403);
  }
  expect(count("orders")).toBe(1);
});

test("a made-up Authorization header opens neither the older order handler nor the unfiltered catalog", async () => {
  const { send, call, count } = site();
  const fake = bearer("made-up");
  expect((await send("/api/orders", order({}), fake)).status).toBe(403);
  expect(count("orders")).toBe(0);
  const names = (list: unknown) => (list as any[]).map((p) => p.name);
  expect(names(await (await call("/api/products", { headers: fake })).json())).not.toContain("Hidden Test Plan");
  expect((await call("/api/products/9002", { headers: fake })).status).toBe(404);
  const admin = bearer(mintAdminToken({ SESSION_SECRET: SECRET }));
  expect(names(await (await call("/api/products", { headers: admin })).json())).toContain("Hidden Test Plan");
});

test("an order token ends after an hour", () => {
  const now = 1_800_000_000_000;
  const token = mintOrderToken(SECRET, 41, now);
  expect(isOrderTokenValid(SECRET, 41, token, now + ORDER_TOKEN_MS - 1)).toBe(true);
  expect(isOrderTokenValid(SECRET, 41, token, now + ORDER_TOKEN_MS)).toBe(false);
  expect(isOrderTokenValid(undefined, 41, token, now)).toBe(false);
});
