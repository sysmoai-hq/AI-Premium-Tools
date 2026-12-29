const TOKEN = "aipt_admin_token";
const FLAG = "aipt_admin";

/**
 * True while the stored admin token has not run out. Only decides which screen to show:
 * the server checks the token itself on every call.
 */
export function adminSessionActive(now = Date.now()): boolean {
  try {
    const expiresAt = /^v2\.(\d+)\./.exec(localStorage.getItem(TOKEN) ?? "")?.[1];
    return localStorage.getItem(FLAG) === "true" && Number(expiresAt ?? 0) > now;
  } catch {
    return false;
  }
}

export function endAdminSession(): void {
  localStorage.removeItem(FLAG);
  localStorage.removeItem(TOKEN);
}
