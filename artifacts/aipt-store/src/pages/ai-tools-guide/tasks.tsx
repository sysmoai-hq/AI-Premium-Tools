import { useMemo, useState } from "react";
import { Link } from "wouter";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { GuideAsk, GuideLoading, GuideMessage, GuideShell } from "@/components/ai-tools-guide/guide-shell";
import { useSeo } from "@/hooks/use-seo";
import { SITE_URL } from "@/config/site";
import { guideLinks, pick, t, useGuideIndex, useGuideLang, DISPLAY_FONT } from "@/lib/ai-tools-guide";
import { guideMeta } from "../../../../../functions/lib/ai-tools-guide-seo";

export default function AiToolsGuideTasks() {
  const lang = useGuideLang();
  const { data: index, isLoading, isError } = useGuideIndex();
  const meta = guideMeta("tasks");
  const sectors = useMemo(() => {
    if (!index) return [];
    const used = new Set(index.tasks.map((task) => task.sector));
    const featured = index.copy.featured_sectors;
    return index.sectors
      .filter((s) => used.has(s.key))
      .sort((a, b) => {
        const ia = featured.indexOf(a.key);
        const ib = featured.indexOf(b.key);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      });
  }, [index]);
  const [sector, setSector] = useState<string | null>(null);
  const active = sector ?? sectors[0]?.key ?? null;
  const names = useMemo(() => new Map(index?.tools.map((tool) => [tool.slug, tool.name]) ?? []), [index]);

  useSeo({
    title: meta.title,
    description: meta.description,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "AI Tools Guide", item: `${SITE_URL}${guideLinks.hub}` },
          { "@type": "ListItem", position: 3, name: "Real-life tasks", item: `${SITE_URL}${guideLinks.tasks}` },
        ],
      },
    ],
  });

  const tasks = index?.tasks.filter((task) => task.sector === active) ?? [];

  return (
    <GuideShell lang={lang} index={index} crumbs={[{ label: t("realTasks", lang) }]}>
      {isLoading && <GuideLoading lang={lang} />}
      {isError && <GuideMessage lang={lang} text={t("loadError", lang)} />}
      {index && (
        <>
          <header className="mb-8 max-w-3xl">
            <h1 className="text-3xl md:text-4xl font-black mb-3" style={{ fontFamily: DISPLAY_FONT }}>
              {t("realTasks", lang)}
            </h1>
            <p className="text-muted-foreground text-lg leading-relaxed">{pick(index.copy.tasks_intro, lang)}</p>
          </header>
          <div className="flex flex-wrap items-center gap-2 mb-6" role="group" aria-label={t("tasksFor", lang)}>
            <span className="text-sm font-semibold mr-1">{t("tasksFor", lang)}:</span>
            {sectors.map((s) => (
              <Button
                key={s.key}
                type="button"
                size="sm"
                variant={active === s.key ? "default" : "outline"}
                className="rounded-full"
                aria-pressed={active === s.key}
                onClick={() => setSector(s.key)}
                data-testid={`guide-sector-${s.key}`}
              >
                {pick(s, lang)}
              </Button>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2" data-testid="guide-task-list">
            {tasks.map((task) => (
              <Card key={task.id} id={task.id}>
                <CardContent className="p-5 space-y-3">
                  <h2 className="font-bold text-lg leading-snug">{pick(task, lang)}</h2>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-primary mb-1">{t("howTo", lang)}</div>
                    <p className="text-sm">{pick(task.how, lang)}</p>
                  </div>
                  {pick(task.caution, lang) && (
                    <p className="text-sm text-muted-foreground flex gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" aria-label={t("caution", lang)} />
                      {pick(task.caution, lang)}
                    </p>
                  )}
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">
                      {t("toolsForTask", lang)}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {task.tools.map((slug) => (
                        <Link key={slug} href={guideLinks.tool(slug)}>
                          <span className="inline-block rounded-full bg-accent text-accent-foreground px-2.5 py-0.5 text-xs font-semibold cursor-pointer hover:underline">
                            {names.get(slug) ?? slug}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="mt-12">
            <GuideAsk lang={lang} copy={index.copy} message={t("askGeneral", lang)} />
          </div>
        </>
      )}
    </GuideShell>
  );
}
