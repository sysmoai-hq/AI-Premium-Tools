import { sign } from "./admin-auth";

/** Wrong admin passwords allowed from one network address before it has to wait. */
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/** One IPv4 address, or one IPv6 /64, which is what a single connection normally controls. */
function networkOf(ip: string): string {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, "")).join(":");
}

/** The address is stored only as a keyed hash, never as itself. */
export function loginAttemptKey(request: Request, secret: string): string {
  return sign(secret, `aipt:login:${networkOf(request.headers.get("cf-connecting-ip")?.trim() || "unknown")}`).slice(0, 32);
}

/**
 * Counts this attempt before the password is looked at, in one statement, so parallel guesses
 * cannot slip past the limit. Returns the seconds to wait, or 0 when the attempt may go on.
 */
export async function countLoginAttempt(db: D1Database, key: string, now = Date.now()): Promise<number> {
  const row = await db
    .prepare(
      `INSERT INTO admin_login_attempts (attempt_key, attempts, reset_at) VALUES (?1, 1, ?2)
       ON CONFLICT(attempt_key) DO UPDATE SET
         attempts = CASE WHEN reset_at <= ?3 THEN 1 ELSE attempts + 1 END,
         reset_at = CASE WHEN reset_at <= ?3 THEN ?2 ELSE reset_at END
       RETURNING attempts, reset_at`,
    )
    .bind(key, now + LOGIN_WINDOW_MS, now)
    .first<{ attempts: number; reset_at: number }>();
  if (!row) throw new Error("Login attempt was not counted");
  return row.attempts > MAX_LOGIN_ATTEMPTS ? Math.max(1, Math.ceil((row.reset_at - now) / 1000)) : 0;
}

/** After a right password: forget this address and every finished window. */
export async function clearLoginAttempts(db: D1Database, key: string, now = Date.now()): Promise<void> {
  await db.prepare("DELETE FROM admin_login_attempts WHERE attempt_key = ? OR reset_at <= ?").bind(key, now).run();
}
