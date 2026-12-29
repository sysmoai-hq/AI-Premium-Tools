import { createHash, createHmac, timingSafeEqual } from "crypto";
import type { Request, Response, NextFunction } from "express";

function requireAdminConfig(name: "SESSION_SECRET" | "ADMIN_PASSWORD"): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} must be configured before admin authentication can initialize`);
  }
  return value;
}

const SESSION_SECRET = requireAdminConfig("SESSION_SECRET");
const ADMIN_PASSWORD = requireAdminConfig("ADMIN_PASSWORD");

export function getAdminPassword(): string {
  return ADMIN_PASSWORD;
}

// Mirrors functions/lib/admin-auth.ts and functions/lib/order-token.ts.
const ADMIN_SESSION_MS = 12 * 60 * 60 * 1000;
const ORDER_TOKEN_MS = 60 * 60 * 1000;

function sign(text: string): string {
  return createHmac("sha256", SESSION_SECRET).update(text).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function mintAdminToken(now = Date.now()): string {
  const expiresAt = now + ADMIN_SESSION_MS;
  return `v2.${expiresAt}.${sign(`aipt:admin:v2:${expiresAt}`)}`;
}

function isAdminToken(token: string | null): boolean {
  const match = token ? /^v2\.(\d{1,15})\.([0-9a-f]{64})$/.exec(token) : null;
  return !!match && safeEqual(match[2], sign(`aipt:admin:v2:${match[1]}`)) && Number(match[1]) > Date.now();
}

export function mintOrderToken(customerId: number, now = Date.now()): string {
  const expiresAt = now + ORDER_TOKEN_MS;
  return `${expiresAt}.${sign(`aipt:order:v1:${customerId}:${expiresAt}`)}`;
}

export function isOrderTokenValid(customerId: number, token: string | undefined): boolean {
  const match = token ? /^(\d{1,15})\.([0-9a-f]{64})$/.exec(token) : null;
  return !!match && safeEqual(match[2], sign(`aipt:order:v1:${customerId}:${match[1]}`)) && Number(match[1]) > Date.now();
}

function extractBearer(req: Request): string | null {
  const header = req.headers["authorization"];
  if (typeof header !== "string") return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

declare global {
  namespace Express {
    interface Request {
      isAdmin?: boolean;
    }
  }
}

export function optionalAdmin(req: Request, _res: Response, next: NextFunction): void {
  req.isAdmin = isAdminToken(extractBearer(req));
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!isAdminToken(extractBearer(req))) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.isAdmin = true;
  next();
}
