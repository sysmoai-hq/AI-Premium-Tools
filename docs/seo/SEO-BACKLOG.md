# AIPT SEO backlog

Ranked by impact per unit of effort. IDs refer to `SEO-AUDIT.md` (technical items) and `KEYWORD-MAP.csv` (content items).
Status values: `todo`, `PR open`, `needs Emon` (deploy, DNS, outreach or other hard stops), `done` (live and checked).
Rules for every item: one topic per PR; build, typecheck, tests and guards pass; an independent QC review of the diff before the PR opens; a Bangla summary in the PR. No merge, deploy or DNS change without Emon.

## Now (sprint 1, opened 2026-12-04)

| # | Item | Audit/KW ref | Effort | Status |
|---|---|---|---|---|
| 1 | SEO foundation docs (this folder) | — | S | PR open |
| 2 | Server-rendered fallback HTML: H1, summary, links and breadcrumbs in `#root` from the edge, plus og/twitter descriptions | P0-1, P2-1 | M | PR open |
| 3 | Remove false or broken copy: "BDT Bangladeshi customers", unsold products in meta and hero (Canva, Notion, Grammarly, "ChatGPT 5"), the "71+" fallback, unverified FAQ promises, keywords meta | P1-1, P1-2, P1-5, P2-10 | S | PR open |
| 4 | Truthful structured data: FAQPage only where visible, Product `brand` = provider, no fake `mpn`, one Organization, client robots `noindex,follow` | P1-3, P1-4, P2-2, P2-9 | S | PR open |
| 5 | **Deploy production** so the AI Tools Guide (#838, 63 indexable URLs) and items 2–4 go live | P0-2 | S | needs Emon |
| 6 | After the deploy: resubmit the sitemap in Search Console, then "Validate fix" on 404, soft 404 and duplicate reasons | GSC | S | needs deploy |

## Next (sprint 2): pages that win buyer searches

Volumes are monthly Bangladesh searches (Semrush, 2026-12-04) unless marked. Every price on these pages must come from `ops/aipt-pricing-v2.json`. Every provider fact (USD prices, limits) must be checked on the provider's own pricing page on the day of writing and dated on the page.

| # | Page | Main keywords | Effort |
|---|---|---|---|
| 7 | `/ai-tools-guide/pricing/claude`: Claude plans explained, with BDT prices and links to Claude Pro, Max and Team | claude pricing 1,900 (KD 37) · claude ai pricing 720 · claude code pricing 880 · GSC `claude max price in bangladesh` (pos 5.6) | M |
| 8 | Strengthen `/products/claude-pro`: unique "what you get / who it is for / how activation works" copy and an FAQ that is visible on the page | claude pro 590 · claude subscription 590 · claude ai subscription bd 480 · GSC `claude subscription price bd` (32 impressions, position 4.2, 0 clicks) | S |
| 9 | `/ai-tools-guide/compare/chatgpt-go-vs-plus` | chatgpt go vs plus (India 1,300, KD 0) · GSC `chatgpt go price in bangladesh` | M |
| 10 | Strengthen `/products/chatgpt-plus`: aim at GSC queries now ranking 26–70 (`chatgpt plus price in bangladesh`, `chatgpt premium bangladesh`, Bangla `চ্যাটজিপিটি প্লাস দাম`) | GSC | S |
| 11 | `/ai-tools-guide/pricing/gemini`: Google AI Plus vs Pro, linking to Google AI Pro | google ai plus 590 (KD 0) · GSC `gemini pro price in bd` | M |
| 12 | `/products/supergrok`: copy that targets "grok premium" | grok premium 320 (KD 0) | S |
| 13 | Product pages for Perplexity, Midjourney, Cursor and Runway: unique copy (positions 25–78 today) | GSC | M |
| 14 | `llms.txt`: one line and URL per product, the guide link and the contact URL | P2-12 | S |

## Later (sprint 3+): informational traffic and authority

| # | Item | Notes | Effort |
|---|---|---|---|
| 15 | Bangla how-to guides: how to use ChatGPT, Claude and Gemini (Bangla and English) | how to use chatgpt effectively 33,100 (KD 51) · chatgpt free 27,100 (KD 0) · এআই 14,800 (KD 35). This is the only path to large traffic (see `SEO-STATUS.md` §4). Needs Emon's decision on content direction. | L |
| 16 | Tool guides that carry a BDT price block where AIPT sells the tool: Ideogram, Runway, Replit, ElevenLabs, Suno | ideogram 40,500 · runway ai 1,900 · replit ai 1,900 · elevenlabs pricing 1,600 (India) | L |
| 17 | Comparison pages: perplexity vs chatgpt, gemini vs chatgpt, claude vs chatgpt | 5,400 / 2,400 (India) | M |
| 18 | Real category landing pages (`/products/category/ai-writing`) to replace the `?category_id=` filters; hide empty categories from the footer and navbar | P2-5 | M |
| 19 | Performance: self-host fonts (cut to 3–4 weights), WebP product cards with width/height/alt, local copy of the Midjourney emblem, split the 443 KB guide JSON | P2-7 | M |
| 20 | Move claim remediation into the source; make the build guard check-only (fail, never rewrite) | P1-6 | M |
| 21 | Sitemap `lastmod`, drop `/track-order` from the sitemap, add guide URLs to the static fallback | P2-3 | S |
| 22 | Backlinks: listings in Bangladeshi tech directories, honest guest posts, partner pages. Each outreach message needs Emon's approval. | DR 0 today; local sellers are DR 2–18 | L |
| 23 | Zone redirect `http://www` → `https://` apex in one hop | P2-4: DNS/zone, needs Emon | S |
| 24 | Decide the Cloudflare bot block for Baiduspider/PetalBot; add explicit Claude-SearchBot/Perplexity-User groups | P2-11 | S |
| 25 | Add `lang="bn"` to the Bangla FAQ blocks | P2-8 | S |

## Measurement

- Monthly: update the baseline table in `SEO-STATUS.md` from Search Console (28-day and 3-month clicks, impressions and position; indexed and not-indexed counts).
- Track the 41 queries in `KEYWORD-MAP.csv` that already have GSC numbers (columns `gsc_*`); these are the fastest wins.
- The Semrush `bd` database cannot see this site (no row). Do not spend Semrush units on rank tracking; use Search Console.

## PR list

- Item 1 (these docs): https://github.com/sysmoai-hq/AI-Premium-Tools/pull/841
- Item 3 (false or broken copy): https://github.com/sysmoai-hq/AI-Premium-Tools/pull/840
- Item 2 (crawlable edge HTML): https://github.com/sysmoai-hq/AI-Premium-Tools/pull/842
- Item 4 (structured data): https://github.com/sysmoai-hq/AI-Premium-Tools/pull/843
