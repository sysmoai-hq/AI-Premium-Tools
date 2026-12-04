# AIPT SEO status: baseline and forecast

Site: https://aipremium.tools (AIPT, AI Premium Tools). Measured on 2026-12-04.
Owner of this file: the AIPT SEO workstream. Update the baseline table every month.

## 1. Is the site live?

Yes. Every check below was run on 2026-12-04.

| Check | Result |
|---|---|
| `https://aipremium.tools/` | 200 (Cloudflare Pages project `ai-premium-tools`) |
| `https://www.aipremium.tools/` | 301 to the apex domain |
| `/robots.txt` | 200 |
| `/sitemap.xml` | 200, 35 URLs (10 static pages and 25 products), built from D1 by `functions/lib/seo-routing.ts` |
| `/products/2` (numeric ID) | 301 to `/products/chatgpt-plus` |
| `/random-xyz` (unknown URL) | 404, noindex |
| `/ai-tools-guide` | **404 on production.** The guide was merged in #838, but production has not been deployed since. It becomes live only when Emon deploys. |

## 2. Baseline numbers

### Google Search Console (`sc-domain:aipremium.tools`, Web search)

| Window | Clicks | Impressions | CTR | Avg. position |
|---|---|---|---|---|
| 3 months (2026-09-03 to 2026-12-02) | **179** | **1,930** | 9.3% | 14.3 |
| 28 days (2026-11-05 to 2026-12-02) | **60** | **968** | 6.2% | 17.2 |

- Country: Bangladesh gives 152 of the 179 clicks (85%) and 1,464 impressions. No other country has more than 4 clicks.
- Queries: 145 in 3 months. Brand queries bring most clicks: `ai premium tools` has 14 clicks at position 2.2, and `aipremium` / `aipt` add a few more.
- The best non-brand queries are `claude max price in bangladesh` (4 clicks, position 5.6), `claude subscription price bd` (32 impressions, position 4.2, **0 clicks**), `runway subscription bd` and `ai subscription seller`.
- Money queries where AIPT shows up but ranks too low to be clicked: `chatgpt premium bangladesh` (position 70), `chatgpt plus price in bangladesh` (34), `perplexity pro price in bangladesh` (77), `claude pro bangladesh` (78), `midjourney bangladesh` (40), `ai subscription bangladesh` (28).
- Pages: the homepage has 97 of 179 clicks. The best product page is `/products/38` (now 301 to `/products/claude-max-20x`) with 20 clicks and 154 impressions.

### Indexing (Search Console page indexing report)

- **Indexed: 45. Not indexed: 79.**
- The main reasons pages are not indexed: alternate page with proper canonical (39), page with redirect (10), duplicate without user-selected canonical (9), crawled but currently not indexed (11), 404 (3), noindex (2), blocked by robots.txt (2), soft 404 (1), and 2 more under smaller reasons (Google chose a different canonical 1, discovered but not indexed 1).
- Most of the 79 are old numeric product URLs (`/products/38`) and `?category_id=` URLs. These now redirect or point their canonical to the slug URL, so they are expected exclusions, not errors. The number that matters is **crawled but currently not indexed (11)**: Google fetched those pages and decided they were not worth indexing (see the audit, item P0-1).

### Third-party tools

| Source | Number |
|---|---|
| Ahrefs Domain Rating (free endpoint) | **0** |
| Semrush `domain_ranks` (all databases) | 1 keyword in `us`, 1 in `in`, 0 estimated traffic. **There is no row for the `bd` database.** Semrush's Bangladesh panel is too small to see this site. Use Search Console, not Semrush, as the truth for AIPT. |
| Referring domains | Not measured (needs a paid Ahrefs plan). DR 0 means almost none. |

## How to read KEYWORD-MAP.csv

- `volume`: monthly searches from Semrush on 2026-12-04 (`semrush-bd-*` is Bangladesh; `semrush-in-*` is India, used as a proxy for English guide topics; `*-demand-run` means the figure came from the earlier demand-research Semrush run that day). A blank volume means Semrush had no data; `source=unverified-idea` or `gsc-*` then says where the keyword came from.
- `kd`: Semrush keyword difficulty, 0–100 (higher is harder). `gsc_*`: AIPT's real Search Console clicks, impressions and position over 3 months.
- `page_status`: `existing` (live), `update` (live, needs better content), `new` (page to build), `not-live` (in the merged AI Tools Guide, but not deployed yet), `not-live-noindex` (a guide tool page, noindex by design; it can rank only if it becomes indexable).

## 3. Realistic forecast

These are estimates, not promises. They assume that Emon deploys the PRs in `SEO-BACKLOG.md` within about 2 weeks and that one new guide or comparison page is published each week.

Today: about **60–65 Google clicks a month** (28-day figure). Organic visits from Google clicks run at about the same level, before any visits from Bing or AI search.

| Horizon | Organic clicks/month (range) | What has to be true |
|---|---|---|
| 3 months (Mar 2027) | **250–600** | Production deployed with the guide (63 pages) and backlog items 2–4. Claude pricing page, Claude Pro and ChatGPT Plus pages improved (backlog 7–10). Product pages move from positions 25–78 into the top 10 for "X price in bangladesh" queries. |
| 6 months (Jun 2027) | **1,000–3,000** | About 25 new guide, comparison and pricing pages, of which 5–10 rank in the top 5 for terms of 300–2,000 searches. 10–20 real referring domains (DR moves from 0 to roughly 5–10). |
| 12 months (Dec 2027) | **4,000–12,000** | 60–100 useful pages, including Bangla how-to guides, and 40–80 referring domains. The upper end depends on informational Bangla content ranking (backlog 15–16). |

How the range was built:
- **Buyer searches are small in Bangladesh.** The measured buying-intent searches total **~7,100/month** (Semrush `bd`, for example `claude pricing` 1,900 and `claude subscription` 590). Most "X price in bangladesh" queries are below Semrush's threshold, yet Search Console shows they exist. Taking 20–40% of that pool at top-3 click-through rates gives roughly 1,500–3,000 clicks/month at best.
- **Everything above that comes from informational traffic.** `KEYWORD-MAP.csv` holds **83 Bangladesh keywords** below 100,000 searches each. Together they total **~1,015,000 searches/month**; **~127,000/month** of that has a known keyword difficulty ≤ 50. Only **~274,000/month** maps to pages that can be indexed today, because the guide's `/tool/` pages are noindex by design. A 1–3% share of the indexable pool gives about 2,700–8,000 clicks. Making selected tool pages indexable with unique content would widen the pool. Head terms such as `chatgpt` (823,000) and `gemini` (9.1 million; Semrush's number, which looks inflated) are left out, because the brands own those results.
- **Risk:** Google updates and AI Overviews take a share of informational clicks. The forecast assumes Search Console click-through rates stay near today's levels.

## 4. What 100,000 organic visits a month would take

**Short answer: 100,000 organic visits a month is not reachable from Bangladesh buyer searches alone.** Only an 18–36-month content and authority programme could get there, and most of that traffic would be readers, not buyers.

The arithmetic:
- Taking 100% of every measured Bangladesh buying search (~7,100/month), plus a generous estimate for the unmeasured "price in bangladesh" long tail, still gives under ~20,000 visits/month.
- To reach 100,000 visits/month at a blended click-through rate of ~8–10%, AIPT pages would need to rank in the top 3 for keywords totalling **1–1.3 million searches a month**.
- In Bangladesh that pool exists only in informational AI queries. Examples: `how to use chatgpt effectively` 33,100, `chatgpt free` 27,100, `ideogram` 40,500, `এআই` 14,800, plus hundreds of smaller Bangla and English how-to terms (~1,015,000/month across the 83 mapped non-head terms). The rest would have to come from English searches abroad (India and global), where competition is far stronger.

What that would take:
1. **300–500 genuinely useful pages.** Bangla-first how-to guides, tool guides with BDT price blocks, and comparisons. Each page needs a real author and review, and every fact must be dated and sourced. Thin or AI-mass-produced pages would hurt the whole domain.
2. **Authority from DR 0 to about 30+.** That means several hundred referring domains from real Bangladeshi tech media, universities, communities and partners. Today the strongest local seller has DR 18.
3. **Technical base:** crawlable HTML for every page (backlog item 2), fast pages and clean indexing. The sprint-1 PRs cover this.
4. **Time:** realistically 18–36 months. The informational traffic converts to sales at a far lower rate than buyer searches.

Recommendation: set **4,000–12,000 clicks/month at 12 months** as the realistic target, and **10,000–15,000 at about 18 months** as a stretch goal. Own every Bangladeshi "AI subscription / price / how to buy" search first, then grow the Bangla guide library. Treat 100,000 as a stretch goal that depends on Emon approving a sustained content and outreach programme.

## 5. Decisions only Emon can make

1. **Deploy production.** The AI Tools Guide (#838) and every SEO PR here do nothing until production is deployed.
2. **Merge the SEO PRs** listed in `SEO-BACKLOG.md`. Each one is a separate PR with a Bangla summary.
3. **Content direction:** should AIPT publish Bangla-language how-to guides? Most of the search volume that could reach six figures is informational Bangla and English traffic, not buyer traffic.
4. **Backlinks:** with DR 0, the site needs real mentions (Bangladeshi tech blogs, Facebook groups that allow links, partner listings). Outreach messages count as client communication, so Emon approves each one.
