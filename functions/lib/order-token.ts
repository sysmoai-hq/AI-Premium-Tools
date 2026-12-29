import { safeEqual, sign } from "./admin-auth";

/** Long enough to fill in the checkout, short enough that a copied token is soon useless. */
export const ORDER_TOKEN_MS = 60 * 60 * 1000;

/**
 * Given out with a customer id when the checkout form is sent. An order for that id is accepted
 * only with it, so nobody can place orders on other customers by counting through ids.
 */
export function mintOrderToken(secret: string, customerId: number, now = Date.now()): string {
  const expiresAt = now + ORDER_TOKEN_MS;
  return `${expiresAt}.${sign(secret, `aipt:order:v1:${customerId}:${expiresAt}`)}`;
}

export function isOrderTokenValid(secret: string | undefined, customerId: unknown, token: unknown, now = Date.now()): boolean {
  if (!secret || typeof token !== "string" || !Number.isInteger(customerId)) return false;
  const match = /^(\d{1,15})\.([0-9a-f]{64})$/.exec(token);
  if (!match) return false;
  const [, expiresAt, signature] = match;
  return safeEqual(signature, sign(secret, `aipt:order:v1:${customerId}:${expiresAt}`)) && Number(expiresAt) > now;
}
