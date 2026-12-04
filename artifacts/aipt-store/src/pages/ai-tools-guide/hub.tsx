import { useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { GuideAsk, GuideLoading, GuideMessage, GuideShell } from "@/components/ai-tools-guide/guide-shell";
import { ToolCard } from "@/components/ai-tools-guide/tool-list";
import { useSeo } from "@/hooks/use-seo";
import { SITE_URL } from "@/config/site";
import {
  type GuideIndex,
  type Lang,
  guideLinks,
  pick,
  t,
  useGuideIndex,
  useGuideLang,
  useToolSearch,
} from "@/lib/ai-tools-guide";
import { guideMeta } from "../../../../../functions/lib/ai-tools-guide-seo";

function Hero({ index, lang, query, setQuery }: { index: GuideIndex; lang: Lang; query: string; setQuery: (q: string) => void }) {
  return (
    <section
      className="relative overflow-hidden rounded-3xl text-white px-6 py-10 md:px-12 md:py-14 mb-10"
      style={{ background: "var(--gradient-hero, linear-gradient(135deg, hsl(262 83% 40%), hsl(220 90% 40%)))" }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: [
            "radial-gradient(ellipse at 15% 20%, hsl(262 83% 30% / 0.7) 0px, transparent 55%)",
            "radial-gradient(ellipse at 85% 0%, hsl(220 90% 28% / 0.6) 0px, transparent 50%)",
          ].join(", "),
        }}
      />
      <div className="relative max-w-3xl">
        <h1 className="font-black leading-tight mb-4" style={{ fontFamily: "Outfit, sans-serif", fontSize: "clamp(2rem, 5vw, 3.25rem)" }}>
          {pick(index.copy.hub.title, lang)}
        </h1>
        <p className="text-lg text-white/85 mb-2 leading-relaxed">{pick(index.copy.hub.lead, lang)}</p>
        <p className="text-white/70 mb-7">{pick(index.copy.intro, lang)}</p>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" aria-hidden />
          <Input
            className="pl-12 h-14 rounded-full text-base bg-white text-foreground border-0 shadow-lg"
            placeholder={t("searchPlaceholder", lang, { count: index.toolCount })}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t("searchPlaceholder", lang, { count: index.toolCount })}
            data-testid="guide-search"
          />
        </div>
      </div>
    </section>
  );
}

function SearchResults({ index, lang, query }: { index: GuideIndex; lang: Lang; query: string }) {
  const results = useToolSearch(index, index.tools, query);
  const [shown, setShown] = useState(24);
  return (
    <section data-testid="guide-search-results">
      <h2 className="text-xl font-bold mb-4">{t("searchResults", lang, { count: results.length, q: query.trim() })}</h2>
      {results.length === 0 ? (
        <p className="py-8 text-muted-foreground">{t("noResults", lang)}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.slice(0, shown).map((tool) => (
              <ToolCard key={tool.slug} tool={tool} index={index} lang={lang} />
            ))}
          </div>
          {shown < results.length && (
            <div className="mt-6 text-center">
              <Button variant="outline" className="rounded-full" onClick={() => setShown((n) => n + 24)}>
                {t("showMore", lang)}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function SectionTitle({ children, action }: { children: string; action?: { label: string; href: string } }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-5">
      <h2 className="text-2xl md:text-3xl font-bold" style={{ fontFamily: "Outfit, sans-serif" }}>
        {children}
      </h2>
      {action && (
        <Link href={action.href} className="text-sm font-semibold text-primary inline-flex items-center gap-1 hover:underline">
          {action.label} <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

function Sections({ index, lang }: { index: GuideIndex; lang: Lang }) {
  const featured = index.copy.featured_needs
    .map((key) => index.needs.find((n) => n.key === key))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));
  const tasks = useMemo(() => {
    const order = index.copy.featured_sectors;
    return index.tasks.filter((task) => order.includes(task.sector)).slice(0, 6);
  }, [index]);
  const names = useMemo(() => new Map(index.tools.map((tool) => [tool.slug, tool.name])), [index]);
  const popular = index.tools.filter((tool) => tool.status !== "closed").slice(0, 9);

  return (
    <div className="space-y-14">
      <section data-testid="guide-featured-needs">
        <SectionTitle>{t("startFromTask", lang)}</SectionTitle>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {featured.map((need) => (
            <Link key={need.key} href={guideLinks.need(need.key)}>
              <Card className="h-full cursor-pointer transition-all hover:border-primary hover:shadow-lg group">
                <CardContent className="p-4 flex items-start gap-3">
                  <span className="text-2xl" aria-hidden>
                    {need.icon}
                  </span>
                  <div>
                    <div className="font-semibold leading-snug group-hover:text-primary transition-colors">{pick(need, lang)}</div>
                    <div className="text-xs text-muted-foreground mt-1">{t("tools", lang, { count: need.count })}</div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
        <div className="mt-6 space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{t("allNeeds", lang)}</h3>
          {index.groups.map((group) => (
            <div key={group.key} className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold w-full sm:w-36 shrink-0">{pick(group, lang)}</span>
              {index.needs
                .filter((need) => need.group === group.key)
                .map((need) => (
                  <Link key={need.key} href={guideLinks.need(need.key)}>
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-sm hover:border-primary hover:text-primary transition-colors cursor-pointer">
                      <span aria-hidden>{need.icon}</span> {pick(need, lang)}
                    </span>
                  </Link>
                ))}
            </div>
          ))}
        </div>
      </section>

      <section data-testid="guide-categories">
        <SectionTitle>{t("byCategory", lang)}</SectionTitle>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {index.categories.map((category) => (
            <Link key={category.key} href={guideLinks.category(category.key)}>
              <Card className="h-full cursor-pointer transition-all hover:border-primary hover:shadow-lg group">
                <CardContent className="p-4">
                  <div className="text-2xl mb-2" aria-hidden>
                    {category.icon}
                  </div>
                  <div className="font-semibold leading-snug group-hover:text-primary transition-colors">{pick(category, lang)}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t("tools", lang, { count: category.count })}</div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section data-testid="guide-tasks-preview">
        <SectionTitle action={{ label: t("allTasks", lang), href: guideLinks.tasks }}>{t("realTasks", lang)}</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tasks.map((task) => (
            <Card key={task.id} className="h-full">
              <CardContent className="p-5 space-y-3">
                <div className="font-semibold leading-snug">{pick(task, lang)}</div>
                <p className="text-sm text-muted-foreground">{pick(task.how, lang)}</p>
                <div className="flex flex-wrap gap-1.5">
                  {task.tools.slice(0, 4).map((slug) => (
                    <Link key={slug} href={guideLinks.tool(slug)}>
                      <span className="inline-block rounded-full bg-accent text-accent-foreground px-2.5 py-0.5 text-xs font-semibold cursor-pointer hover:underline">
                        {names.get(slug) ?? slug}
                      </span>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section data-testid="guide-popular">
        <SectionTitle>{t("popular", lang)}</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {popular.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} index={index} lang={lang} />
          ))}
        </div>
      </section>

      <GuideAsk lang={lang} copy={index.copy} message={t("askGeneral", lang)} />
    </div>
  );
}

export default function AiToolsGuideHub() {
  const lang = useGuideLang();
  const { data: index, isLoading, isError } = useGuideIndex();
  const [query, setQuery] = useState("");
  const meta = guideMeta("hub");

  useSeo({
    title: meta.title,
    description: meta.description,
    jsonLd: index
      ? [
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: meta.title,
            description: meta.description,
            inLanguage: ["en", "bn"],
            isPartOf: { "@type": "WebSite", name: "AIPT — AI Premium Tools", url: SITE_URL },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "AI Tools Guide", item: `${SITE_URL}${guideLinks.hub}` },
            ],
          },
        ]
      : null,
  });

  return (
    <GuideShell lang={lang} index={index} crumbs={[]}>
      {isLoading && <GuideLoading lang={lang} />}
      {isError && <GuideMessage lang={lang} text={t("loadError", lang)} />}
      {index && (
        <>
          <Hero index={index} lang={lang} query={query} setQuery={setQuery} />
          {query.trim() ? <SearchResults index={index} lang={lang} query={query} /> : <Sections index={index} lang={lang} />}
        </>
      )}
    </GuideShell>
  );
}
