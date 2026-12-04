# AIPT SEO audit

Site: https://aipremium.tools · Audit date: 2026-12-04 · Code at `origin/main` 9b5eeae (includes #838, the AI Tools Guide).
Method: curl for raw HTML and headers, the Obscura headless browser for rendered pages (with one cross-check in Chrome), a read of the code (`functions/lib/seo-routing.ts`, `artifacts/aipt-store`), and the Google Search Console reports (performance and page indexing) on 2026-12-04.
Priorities: **P0** blocks growth · **P1** hurts ranking or trust · **P2** worth fixing. Effort: S < 2 h, M < 1 day, L > 1 day.
The fix status of each item is tracked in `SEO-BACKLOG.md`.

## Search Console findings (added to the technical audit)

- **45 pages are indexed and 79 are not.** Most of the 79 are expected: 39 "alternate page with proper canonical" and 10 "page with redirect" are old numeric product URLs (`/products/38`) and `?category_id=` URLs. These now redirect with a 301 or point their canonical to the slug URL.
- **11 pages are "crawled, currently not indexed".** Google fetched them and decided they were not worth indexing. The likely cause is P0-1: the raw HTML is empty, and each product page carries little unique text, so Google sees thin pages.
- **3 × 404 and 1 soft 404.** These are leftovers from old URLs. Check them in the report after the next deploy, then click "Validate fix".
- **Click concentration:** the homepage gets 54% of clicks, and brand queries bring most of them. Product pages rank between position 4 and 10 for `claude ... price in bangladesh`, but between 30 and 78 for the bigger `chatgpt plus price in bangladesh`, `perplexity pro bangladesh` and `claude pro bangladesh`. Those pages need more unique content and internal links, not just meta tags.

## Snapshot of what is live

| Page | HTTP | Raw (no-JS) title / desc / canonical | Raw H1 / body words | Rendered H1 | Rendered words | Rendered JSON-LD |
|---|---|---|---|---|---|---|
| / | 200 | yes / yes / yes (edge-injected) | 0 / 0 | 1 ("Affordable AI Subscriptions for All in Bangladesh.") | 1047 | Organization x2, WebSite(SearchAction), Store, FAQPage |
| /products | 200 | yes / yes / yes | 0 / 0 | 1 ("All AI Tools", Chrome) | 2337 | Organization, CollectionPage, BreadcrumbList, ItemList |
| /products/chatgpt-plus | 200 | yes / yes / yes | 0 / 0 | 1 | 665 | Organization, Product+Offer, BreadcrumbList, FAQPage |
| /products/claude-team-standard | 200 | yes / yes / yes | 0 / 0 | 1 | 674 | same |
| /faq | 200 | yes / yes / yes | 0 / 0 | 1 | 355 | Organization, FAQPage (21 Q) |
| /about | 200 | yes / yes / yes | 0 / 0 | 1 | 368 | Organization, AboutPage, BreadcrumbList |
| /ai-tools-guide (+ /tasks, /category/*, /need/*) | **404** noindex | "Page Not Found — AIPT" | – | – | – | – |

Every raw HTML response is ~4 KB and its body is only `<div id="root"></div>` plus a theme script (42 words, all JavaScript). The 42 words are the inline script, not page text.

---

## P0 — fix first

### P0-1. No body content without JavaScript. Edge code injects only head tags.
- **Evidence:** `curl https://aipremium.tools/{,products,faq,about,contact,products/chatgpt-plus}`: in every case `<body>` holds only `<div id="root"></div>`, `grep -c '<h1'` = 0, and there are no `<a href>` links. `functions/lib/seo-routing.ts:207-225` (`rewriteShell`) uses HTMLRewriter to rewrite only `<title>`, `meta[name=description]`, `meta[name=robots]`, `og:title`/`twitter:title`, and to append the canonical and og:url (`HeadWriter`, :193-205). There is no SSR, no prerender, and no injection into `#root`. `functions/_middleware.ts:301-303` sends every non-API request to `handlePageRequest`.
- **Impact:** Googlebot renders JavaScript, so Google can index the pages, but only after the render queue, which slows discovery and refreshes. Crawlers that do not run JavaScript see zero words and zero internal links: OAI-SearchBot, ChatGPT-User, PerplexityBot (all explicitly allowed in robots.txt), Claude-SearchBot, most social and link previewers, and some Bing fetches. For an AI-search strategy this is the largest gap. It will also apply to all 63 indexable AI Tools Guide pages once they ship.
- **Fix (M):** In `functions/lib/seo-routing.ts`, extend `rewriteShell` with `.on("div#root", { element: el => el.setInnerContent(fallbackHtml(resolved), { html: true }) })`. `fallbackHtml` should output, per route:
  - static pages: a real `<h1>`, a 1–2 paragraph summary, and `<a href>` nav links;
  - product pages: the product data already loaded through `loadSlugOwners` (H1 = name, price `৳…`, the approved short description, breadcrumb links, links to sibling products);
  - guide pages: the H1, intro and links from `ai-tools-guide-routes.ts`.
  React 18 `createRoot().render()` replaces the children of `#root`, so this needs no hydration work. Also emit the Product/Breadcrumb JSON-LD server-side in the same pass (see P1-4).
  Alternative (L): build-time prerendering of the static routes (vite-plugin-prerender, or react-dom/server in a post-build script), plus the edge injection for D1-driven product pages only.

### P0-2. The AI Tools Guide (#838) is merged to main but not live
- **Evidence:** `/ai-tools-guide`, `/ai-tools-guide/tasks` and `/ai-tools-guide/category/x` return `404` with `x-robots-tag: noindex`. The live bundle `/assets/index-C5pdvrCt.js` contains no "ai-tools-guide" string. The live `/sitemap.xml` has 35 URLs and no guide URLs. `.github/workflows/deploy.yml:3-5` triggers only on `pull_request` and `workflow_dispatch`, so a merge does not deploy production. `gh run list` shows only PR validation runs (2026-12-04 06:14Z).
- **Impact:** The 63 indexable guide URLs that main would add to the sitemap (hub + tasks + 28 categories + 33 needs; `seo-routing.ts:95-100`) are missing. The navbar and footer links to /ai-tools-guide that main adds (`src/components/navbar.tsx:131`, `footer.tsx:179`) are also not live yet. If main is deployed without the guide's server code, those links would point to 404s.
- **Fix (S, needs founder approval: production deploy is a hard stop):** run the production deploy of main through `deploy.yml` `workflow_dispatch`, after P0-1 if possible. After the deploy, confirm that `/sitemap.xml` returns 98 URLs (10 static + 63 guide + 25 products) and that the guide URLs return 200.

---

## P1 — high

### P1-1. Broken, claim-derived copy on the homepage: "Join BDT Bangladeshi customers"
- **Evidence:** The rendered homepage text reads "Join BDT Bangladeshi customers already using AIPT tools." Cause: `scripts/aipt-commercial-build-guard.mjs:60` rewrites `const totalCustomersClaim = "1000+"` to `"BDT"`, and lines 69 and 71 rewrite two of the three uses. `src/pages/home.tsx:581` (`Join {totalCustomersClaim} Bangladeshi customers…`) is not rewritten.
- **Impact:** Visible broken copy in the main CTA section looks low quality to users and quality raters. The source still holds the "1000+" customer-count claim, so any skipped guard would ship the claim that BUSINESS_TRUTH.md:33 forbids.
- **Fix (S):** In `src/pages/home.tsx`, delete `totalCustomersClaim` (line 65) and rewrite lines 225, 251 and 581 directly in the source, e.g. line 581: "Pay in BDT and get WhatsApp support in Bangla or English." Remove the matching entries from the build guard.

### P1-2. Live copy and meta name products AIPT does not sell (Canva Pro, Notion AI, Grammarly, "ChatGPT 5")
- **Evidence:**
  - Rendered home meta description: "…25+ tools including ChatGPT, Claude, Midjourney, Canva Pro and more…". Source `home.tsx:96`, rewritten by the guard.
  - Rendered home text: "ChatGPT Plus, Claude Pro, Midjourney, Canva Pro, Notion AI, Grammarly Premium and 25+ more" (`home.tsx:277`) and floating hero badges Canva Pro / Notion AI / Grammarly / "ChatGPT 5" (`home.tsx:40-46`).
  - Rendered /products description: "25+ premium AI tools at student-friendly prices. ChatGPT, Claude, Midjourney, Canva Pro and more" (`products.tsx:67`).
  - Raw `<meta name="keywords">` includes "Canva Pro Bangladesh" (`index.html:8`).
  - The live catalog (`/api/products`, 25 items; `public/llms.txt`) has no Canva, Notion or Grammarly product.
- **Impact:** The snippet promises products that are not for sale (a bounce and trust risk), and it conflicts with BUSINESS_TRUTH.md:29 on presenting unverified offers. "25+ … and 25+ more" also overstates the count.
- **Fix (S):** Build the names from the live catalog, or use only sold names. Change `home.tsx:96` and `products.tsx:67` to e.g. "Selected premium AI subscriptions — ChatGPT Plus, Claude Pro, Midjourney, Perplexity, Cursor and more — priced in BDT…". Remove Canva/Notion/Grammarly/"ChatGPT 5" from `home.tsx:40-46` and `:277`. Remove the keywords meta (`index.html:8`; Google ignores it).

### P1-3. FAQ structured data describes content that is not in the DOM
- **Evidence:**
  - /faq: the FAQPage JSON-LD has 21 Q&A, and 0 of the 21 answers are present in `document.body.innerText`. The Radix `Accordion` (`src/pages/faq.tsx:204-209`) unmounts closed `AccordionContent`.
  - /products/claude-team-standard: the FAQPage JSON-LD has 6 Q&A, and 0 of the questions and 0 of the answers are in the visible DOM (`product-detail.tsx:279-285`).
  - The homepage also emits a FAQPage.
- **Impact:** Google's structured-data guidelines require marked-up content to be visible on the page. Since Aug 2023, FAQ rich results are shown only for authoritative government and health sites, so the markup brings no SERP benefit, but it does carry a manual-action or ignore risk. The answers (the FAQ's real text) are also invisible to crawlers.
- **Fix (S):** In `src/components/ui/accordion.tsx`, give `AccordionContent` `forceMount` and hide closed items with CSS (`data-[state=closed]:hidden`), so all answers stay in the DOM. Remove the FAQPage JSON-LD from product pages and the homepage unless the same Q&A is rendered visibly there. Keep it on /faq only.

### P1-4. Product structured data: wrong brand, generic image, invalid properties, nothing without JS
- **Evidence (rendered /products/chatgpt-plus):** `"brand":{"@type":"Brand","name":"AIPT"}`, `"image":["https://aipremium.tools/opengraph.jpg"]` (the same site-wide OG image on every product, while a real card image exists at `/media/product-cards/<slug>-v1.png`), `"mpn":"AIPT-2"`, `"inLanguage":["en","bn"]` (not a Product property), `priceValidUntil` = today + 1 year (rolling), and no `shippingDetails` or `hasMerchantReturnPolicy`. Source: `product-detail.tsx:185-253`. None of this is in the raw HTML (P0-1).
- **Impact:** The brand field credits AIPT as the maker of ChatGPT/Claude, which is misleading. All products share one image, which weakens image search and merchant listings. Google's Merchant-listing report will show warnings for the missing shipping and return fields. Product data is absent for non-JS crawlers.
- **Fix (S–M):**
  - Set `brand` to the provider (OpenAI, Anthropic, Google, …) via a map keyed on the commercial rule id, and keep AIPT as `offers.seller`.
  - Use the product-card image URL.
  - Drop `mpn` and `inLanguage`.
  - Add `hasMerchantReturnPolicy` (link to /refund-policy, only with terms the policy supports) and `shippingDetails` with a zero shipping rate, since the goods are digital.
  - Emit the same JSON-LD server-side in `seo-routing.ts` from `productSeo` and the approved rule price.

### P1-5. Unverified or prohibited-type claims remain in the live FAQ JSON-LD and text
- **Evidence:** These appear in the rendered /faq JSON-LD (`src/pages/faq.tsx`):
  - "Job Seeker Pack: ChatGPT…, Grammarly…, Quillbot… — তিনটি tool ৩০ দিনের জন্য sub-bundle pricing এ… Student Packages section দেখুন" (`faq.tsx:111`). The Student Packages category has 0 products (`/api/categories`), and BUSINESS_TRUTH.md:29 says not to present unverified bundles.
  - "resell or order in bulk (5+ accounts/month)… dedicated account manager".
  - "renewal reminder via WhatsApp 3 days before… one-click renewal link".
  - "typically responding within minutes".
  - "we'll deliver directly to them" (gift), which conflicts with activation on the customer's own account.
- **Impact:** These are commercial and operational promises without evidence. Search engines and AI answers may quote them. UNVERIFIED whether the reminder, renewal link, reseller tiers or affiliate programme exist.
- **Fix (S):** Remove the Job Seeker Pack answer. Reword the reseller, renewal, response-time and gift answers to what is verified, or delete them. Add the phrases to the build-guard forbidden list (`scripts/aipt-commercial-build-guard.mjs:135-176`).

### P1-6. Claims are fixed only at build time; the repo source still holds them
- **Evidence:** Source still contains "#1", "most affordable", "1-hour activation" and "30-day warranty":
  - `index.html:6-8,14-15,23-24,49`
  - `home.tsx:96,105`
  - `about.tsx:13,55`
  - `product-detail.tsx:62-63,249,524-526` ("Login credentials… delivered… usually within 1 hour")
  They are rewritten in place by `scripts/aipt-static-commercial-remediation.mjs` and `aipt-commercial-build-guard.mjs pre` (both in the `build` script). The live output checked (home, products, chatgpt-plus, claude-team-standard, faq, about) shows none of these phrases; only the "BDT customers" bug from P1-1 leaked.
- **Impact:** One string drifting from the guard's exact match ships a prohibited claim (P1-1 shows this already happened once). Any non-standard build (a preview, someone running `vite build` directly) ships the old claims.
- **Fix (M):** Apply the remediations to the source files once (commit the rewritten text). Turn the guard into a check-only step that fails the build on any forbidden regex, with no rewriting.

---

## P2 — medium / low

### P2-1. Server-side and client-side meta disagree; og/twitter descriptions are generic without JS
- **Evidence:**
  - Raw `og:description` and `twitter:description` are the same generic sentence on every page: "Selected premium AI subscriptions with current BDT pricing…". `rewriteShell` (`seo-routing.ts:213-218`) never sets them.
  - Raw /products title: "All AI Tools — Premium AI Subscriptions in Bangladesh | AIPT" (`seo-routing.ts:34`). Rendered: "All AI Tools — Affordable Premium Subscriptions in Bangladesh | AIPT — AI Premium Tools" (87 chars, two brand suffixes; `products.tsx:60-64` with `use-seo.ts:48`).
  - Raw and rendered home descriptions also differ.
- **Impact:** Social and AI-preview cards show generic text. Google may rewrite titles. The two sources drift.
- **Fix (S):**
  - Add `meta[property="og:description"], meta[name="twitter:description"]` to the description handler in `seo-routing.ts:213`.
  - Make the client pages read titles and descriptions from one shared map: move `STATIC_PAGES` to a shared module, as `ai-tools-guide-seo.ts` already does for the guide.
  - Shorten the /products title to ≤60 chars and drop "Affordable".

### P2-2. Duplicate Organization JSON-LD and invalid Store fields
- **Evidence:** The homepage has 2 Organization nodes: static `index.html:41-54` (url `https://aipremium.tools/`, logo) and `home.tsx:99-110` (url without the slash, no logo, different description). The Store node has `priceRange: "BDT"` and no address beyond the country. The WebSite SearchAction targets `/products?q=` (Google retired the sitelinks search box in Nov 2024).
- **Fix (S):** Keep one Organization (the static one) with `@id: https://aipremium.tools/#org`, and add `sameAs` (social profiles) and `contactPoint`. Change Store to `OnlineStore` (or drop it), remove `priceRange`, and remove the SearchAction.

### P2-3. Sitemap: no lastmod; includes a utility page; guide missing (see P0-2)
- **Evidence:** The live `/sitemap.xml` has 35 `<loc>` entries, all returning 200, with no `<lastmod>` (`seo-routing.ts:235-239`). It includes `/track-order` (a form page). The 25 product URLs match `/api/products` exactly, so no products are missing. The static fallback `public/sitemap.xml` (10 URLs) is used only when D1 fails.
- **Fix (S):**
  - Add `<lastmod>`: product `updated_at` from D1, and a build date for static and guide pages.
  - Drop `/track-order` from `SITEMAP_PATHS`, or mark it `index:false`.
  - Add the guide URLs to the static fallback.

### P2-4. Redirect chain for http://www
- **Evidence:** `http://www.aipremium.tools/faq` 301 → `https://www.aipremium.tools/faq` 301 → `https://aipremium.tools/faq` (2 hops). `http://aipremium.tools/` → `https://aipremium.tools/` and `https://www…` → apex are single hops. Trailing slash → 301 to the no-slash URL. `/index.html` → 308 to `/`. Unknown URLs (`/random-xyz`, `/FAQ`, `/products/999`, `/products/does-not-exist`) return a real 404 with `x-robots-tag: noindex`, so there are no soft-404s.
- **Fix (S):** Add a Cloudflare Redirect Rule `http://www.aipremium.tools/*` → `https://aipremium.tools/$1` (301) at the zone level. This is a DNS/zone change, so it needs founder approval.

### P2-5. Empty category filters are linked site-wide
- **Evidence:** The footer links `/products?category_id=3,5,6` (AI Productivity, Student Packages, Freelancer Packages), and `/api/categories` reports `product_count: 0` for 3, 5, 6 and 8. These URLs return 200 with canonical `/products`.
- **Fix (S):** Hide categories with `product_count === 0` in `src/components/footer.tsx` and the navbar Categories menu. Later, consider real indexable category URLs (`/products/category/ai-text`) with their own copy.

### P2-6. Internal linking: no orphans, but shallow product cross-linking
- **Evidence:** Home links 6 products; /products links all 25 (Chrome check); each product page links 4 siblings; the footer links static pages; there are no links to the guide (not deployed). Every product is reachable at depth ≤2 when JavaScript runs. With no JavaScript there are 0 links (P0-1). Navbar "Admin" links `/admin` from every public page (robots-disallowed, returns 200 with noindex).
- **Fix (S):** Remove the Admin link from the public navbar. After the guide ships, link guide category and need pages to the matching product pages and back (e.g. ChatGPT Plus ↔ "AI writing" category).

### P2-7. Performance hints (Lighthouse not run)
- **Evidence:**
  - Main JS `/assets/index-C5pdvrCt.js` is 423 KB raw / 133 KB brotli. CSS `index-D9bcrETz.css` is 145 KB raw / 22 KB br.
  - Route chunks load lazily with no `modulepreload`, so the products page waits on index.js, then products chunk, then select chunk, then `/api/products`.
  - The Google Fonts stylesheet (Outfit 400–900 + Plus Jakarta Sans 400–700, 10 weights) is render-blocking (`index.html:36-38`).
  - Product images are PNG (e.g. `claude-team-standard-v1.png` 66 KB, no WebP/AVIF negotiation) with no `width`/`height` (CLS risk) and empty `alt`.
  - Three products use a 162 KB PNG hot-linked from `upload.wikimedia.org` (Midjourney emblem), without alt.
  - Caching is good: `/assets/*` and `/media/*` use `max-age=31536000, immutable`, HTML uses `max-age=0, must-revalidate`, and opengraph.jpg and robots.txt use 4 h.
  - The guide will load `public/data/ai-tools-guide/index.json`, 443 KB raw, on the client.
- **Fix (S–M):**
  - Self-host the two fonts as woff2, cut to 3–4 weights, and preload one.
  - Convert product cards to WebP/AVIF with width/height and `alt="{product name}"`.
  - Copy the Midjourney emblem to `/logos/` (and reconsider third-party trademark use).
  - Split the guide index JSON per page.
  - Consider removing unused CSS (145 KB raw is large for Tailwind).

### P2-8. Language markup
- **Evidence:** `<html lang="en">` on all pages and no hreflang. That is correct, because no separate bn version exists. Bangla Q&A on /faq and the products have no `lang="bn"` markup (`document.querySelectorAll('[lang=bn]').length` = 0). `og:locale` is `en_BD`.
- **Fix (S):** Wrap the Bangla FAQ blocks in `<div lang="bn">`. Only add hreflang if a full `/bn/` version is ever built.

### P2-9. Inconsistent robots on noindex pages
- **Evidence:** The server writes `noindex,follow` (`seo-routing.ts:209`); the client overwrites it with `noindex,nofollow` (`use-seo.ts:55`). This affects the 823 guide tool pages (`tool.tsx:115`), cart, checkout and 404.
- **Fix (S):** Change `use-seo.ts:55` to `"noindex,follow"`, so guide tool pages still pass links.

### P2-10. Softer marketing wording to review against BUSINESS_TRUTH
- **Evidence:** Rendered home H1 "Affordable AI Subscriptions for All in Bangladesh."; /products description "student-friendly prices"; the totalToolsCount fallback `|| 71` (`home.tsx:64`) would show "71+ tools" if `/api/products` fails. None of these is a literal "#1"/"most affordable", but "affordable" is a price-comparison claim and "71+" is false.
- **Fix (S):** Change the fallback to `0` or hide the count. Consider "AI subscriptions in BDT for Bangladesh" as the H1.
- **Related (UNVERIFIED as a website issue):** Claude Team Standard's two-seat minimum (BUSINESS_TRUTH.md:27) is not shown on the product page (`/minimum|seat/` matched only the title). It may appear at cart or checkout; not checked.

### P2-11. robots.txt / AI crawler rules
- **Evidence (live):** Cloudflare prepends a managed block: `Content-Signal: search=yes,ai-train=no,use=reference` and Disallow for GPTBot, ClaudeBot, Claude-Web, anthropic-ai, Google-Extended, CCBot, Applebot-Extended, Bytespider, meta-externalagent, GoogleOther, **Baiduspider**, **PetalBot**, Amazonbot, and others. The repo file (`public/robots.txt`) then adds a second `User-agent: *` group (Disallow /admin, /cart, /checkout, /order-success/), plus allow groups for OAI-SearchBot, ChatGPT-User and PerplexityBot. Claude-SearchBot, Claude-User, Perplexity-User and Bingbot are not named, so they fall under `*` and are allowed. `Sitemap:` is present.
- **Impact:** Search and answer agents are allowed and training bots are blocked, which matches the stated intent. There are two `User-agent: *` groups: RFC 9309 parsers (Google, Bing) merge them, but simpler parsers may read only the first, which lacks the /admin and /cart disallows. Baiduspider and PetalBot are search crawlers, not trainers (low relevance in BD). The answer agents that are allowed do not run JavaScript, so they see empty pages (P0-1).
- **Fix (S):** Optional: add explicit `Claude-SearchBot`/`Claude-User`/`Perplexity-User` groups for clarity. In the Cloudflare dashboard, decide whether to keep blocking Baiduspider and PetalBot (dashboard setting, needs approval).

### P2-12. llms.txt
- **Evidence:** The live `/llms.txt` is identical to `public/llms.txt` (55 lines). It is accurate and claim-safe: no 1-hour or warranty claims, the "no credential-sharing" policy is stated, and it lists the same 25 plan families as the catalog. It has no per-product URLs, no FAQ answers, no guide link, and "Contact: WhatsApp link on every page" gives no URL.
- **Fix (S):** Add one line per product with its URL (`/products/chatgpt-plus` …), a link to `/ai-tools-guide` once deployed, and the actual WhatsApp/contact URL from the storefront config.

---

## Checked and OK
- All 35 sitemap URLs return 200. Each indexable page has exactly 1 canonical (apex, no query, no slash) and 1 H1 when rendered. Raw titles are unique per route. Product titles and descriptions are built from approved rule names and prices (`functions/lib/product-seo.ts`).
- No noindex mistakes on indexable pages. Cart, checkout, admin and 404 are noindex; `?utm_*` returns 200 with canonical `/`.
- Numeric product URLs 301 to slugs (`/products/2` → `/products/chatgpt-plus`). Unknown slugs and IDs return a real 404.
- HSTS, nosniff, frame-ancestors and immutable asset caching are all present.

## Not verified
- How Googlebot actually renders the pages (no Search Console URL-inspection access used). Obscura crashed on /products (`HTMLSelectElement.prototype` value descriptor missing in Obscura's engine, `select-CKur44kW.js`). Chrome rendered /products correctly, so this is an Obscura limitation, not a site bug.
- Core Web Vitals and field data (no Lighthouse or CrUX run).
- Guide page rendering (not deployed). Findings on the guide come from the code at `9b5eeae` only.
- Whether the FAQ renewal reminder, one-click renewal link, reseller tiers or affiliate programme exist.
