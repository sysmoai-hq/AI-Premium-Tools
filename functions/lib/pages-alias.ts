import { SITE_ORIGIN } from "./seo-routing";

/** The address Cloudflare Pages gives the production build, a full second copy of the shop. */
const PAGES_ALIAS_HOST = "ai-premium-tools.pages.dev";

/**
 * Sends visitors and crawlers of the production pages.dev address to the real domain, and
 * refuses writes there so orders can only ever be placed on the real domain. Returns null for
 * every other host. Deployment and branch previews (<name>.ai-premium-tools.pages.dev) are
 * left alone because release checks open them before a version goes live.
 */
export function pagesAliasResponse(request: Request): Response | null {
  const url = new URL(request.url);
  if (url.hostname !== PAGES_ALIAS_HOST) return null;
  if (request.method === "GET" || request.method === "HEAD") {
    return new Response(null, {
      status: 301,
      headers: { location: `${SITE_ORIGIN}${url.pathname}${url.search}`, "cache-control": "public, max-age=3600" },
    });
  }
  return new Response(JSON.stringify({ error: "Use https://aipremium.tools" }), {
    status: 403,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
