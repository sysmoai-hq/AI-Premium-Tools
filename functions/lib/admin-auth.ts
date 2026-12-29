import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export interface AdminAuthEnv {
  SESSION_SECRET?: string;
}

/** An admin has to sign in again after this long. */
export const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;

function json(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

/** Compares two strings without the time taken telling how much of them matched. */
export function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function sign(secret: string, text: string): string {
  return createHmac("sha256", secret).update(text).digest("hex");
}

export function hasAdminAuthConfig(env: AdminAuthEnv): boolean {
  return Boolean(env.SESSION_SECRET?.trim());
}

/** The session token is "v2.<expiry in ms>.<signature>", so the expiry cannot be changed by its holder. */
export function mintAdminToken(env: AdminAuthEnv, now = Date.now()): string {
  const secret = env.SESSION_SECRET?.trim();
  if (!secret) throw new Error("SESSION_SECRET is not configured");
  const expiresAt = now + ADMIN_SESSION_MS;
  return `v2.${expiresAt}.${sign(secret, `aipt:admin:v2:${expiresAt}`)}`;
}

export function isAdminRequest(request: Request, env: AdminAuthEnv, now = Date.now()): boolean {
  const secret = env.SESSION_SECRET?.trim();
  if (!secret) return false;

  const header = request.headers.get("authorization");
  const match = header ? /^Bearer\s+v2\.(\d{1,15})\.([0-9a-f]{64})$/i.exec(header.trim()) : null;
  if (!match) return false;

  const [, expiresAt, signature] = match;
  return safeEqual(signature.toLowerCase(), sign(secret, `aipt:admin:v2:${expiresAt}`)) && Number(expiresAt) > now;
}

export function requireAdmin(request: Request, env: AdminAuthEnv): Response | null {
  if (!hasAdminAuthConfig(env)) return json({ error: "Admin authentication unavailable" }, 503);
  if (!isAdminRequest(request, env)) return json({ error: "Unauthorized" }, 401);
  return null;
}
