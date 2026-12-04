import { Link, useParams } from "wouter";
import { ExternalLink, Info, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { GuideAsk, GuideLoading, GuideMessage, GuideShell } from "@/components/ai-tools-guide/guide-shell";
import { StatusBadges } from "@/components/ai-tools-guide/tool-list";
import { useSeo } from "@/hooks/use-seo";
import {
  type GuideToolFull,
  type Lang,
  date,
  fill,
  guideLinks,
  num,
  pick,
  pickList,
  providerPrice,
  t,
  takaEstimate,
  unitLabel,
  useGuideCategory,
  useGuideIndex,
  useGuideLang,
  DISPLAY_FONT,
} from "@/lib/ai-tools-guide";
import { guideMeta } from "../../../../../functions/lib/ai-tools-guide-seo";

function Prices({ tool, lang, priceNote }: { tool: GuideToolFull; lang: Lang; priceNote: string }) {
  if (tool.status === "closed") return null;
  return (
    <section data-testid="guide-prices">
      <h2 className="text-xl font-bold mb-3" style={{ fontFamily: DISPLAY_FONT }}>
        {t("providerPrices", lang)}
      </h2>
      {tool.plans.length === 0 ? (
        <p className="text-muted-foreground">{t(tool.status === "checked" ? "noListPrice" : "noPrice", lang)}</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">{t("plan", lang)}</th>
                  <th className="px-4 py-2.5 font-semibold">{t("price", lang)}</th>
                  <th className="px-4 py-2.5 font-semibold hidden sm:table-cell">{t("aboutTaka", lang)}</th>
                </tr>
              </thead>
              <tbody>
                {tool.plans.map((plan, i) => (
                  <tr key={`${plan.name}-${i}`} className="border-t border-border align-top">
                    <td className="px-4 py-2.5">
                      <div className="font-medium">{plan.name}</div>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {providerPrice(plan, lang)}
                      {unitLabel(plan.unit, lang) && (
                        <span className="text-muted-foreground"> {unitLabel(plan.unit, lang)}</span>
                      )}
                      {plan.usdYearlyPerMonth && (
                        <div className="text-xs text-muted-foreground">
                          {t("yearlyNote", lang, { usd: num(plan.usdYearlyPerMonth, lang) })}
                        </div>
                      )}
                      {takaEstimate(plan, lang) && (
                        <div className="text-xs text-muted-foreground sm:hidden">{takaEstimate(plan, lang)}</div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground hidden sm:table-cell">
                      {takaEstimate(plan, lang) || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground mt-2 flex gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden />
            <span>
              {t("readOn", lang, { date: date(tool.checkedOn, lang) })} {priceNote}
            </span>
          </p>
        </>
      )}
    </section>
  );
}

function Lines({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="text-xl font-bold mb-3" style={{ fontFamily: DISPLAY_FONT }}>
        {title}
      </h2>
      <ul className="space-y-1.5 list-disc pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export default function AiToolsGuideTool() {
  const { slug = "" } = useParams<{ slug: string }>();
  const lang = useGuideLang();
  const index = useGuideIndex();
  const light = index.data?.tools.find((tool) => tool.slug === slug);
  const category = index.data?.categories.find((c) => c.key === light?.category);
  const detail = useGuideCategory(light?.category);
  const tool = detail.data?.tools.find((item) => item.slug === slug);
  const meta = guideMeta("tool", light?.name ?? "");

  useSeo({ title: meta.title, description: meta.description, noindex: true });

  if (index.isError || detail.isError) {
    return (
      <GuideShell lang={lang} crumbs={[]}>
        <GuideMessage lang={lang} text={t("loadError", lang)} />
      </GuideShell>
    );
  }
  if (index.data && !light) {
    return (
      <GuideShell lang={lang} index={index.data} crumbs={[]}>
        <GuideMessage lang={lang} text={t("notFound", lang)} />
      </GuideShell>
    );
  }
  if (!index.data || !tool || !category) {
    return (
      <GuideShell lang={lang} crumbs={[]}>
        <GuideLoading lang={lang} />
      </GuideShell>
    );
  }

  const copy = index.data.copy;
  const needs = index.data.needs.filter((need) => tool.needs.includes(need.key));
  const bangla = { yes: t("banglaYes", lang), partial: t("banglaPartial", lang), no: t("banglaNo", lang), "": "" }[tool.bangla];
  const priceNote = fill(pick(copy.price_note, lang), { rate: index.data.rate.bdtPerUsd }, lang);

  return (
    <GuideShell
      lang={lang}
      index={index.data}
      crumbs={[{ label: pick(category, lang), href: guideLinks.category(category.key) }, { label: tool.name }]}
    >
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8 min-w-0">
          <header className="space-y-3">
            <h1 className="text-3xl md:text-4xl font-black" style={{ fontFamily: DISPLAY_FONT }}>
              {tool.name}
            </h1>
            {tool.provider && <div className="text-muted-foreground">{t("provider", lang, { name: tool.provider })}</div>}
            <StatusBadges tool={tool} lang={lang} />
            {pick(tool.what, lang) && <p className="text-lg leading-relaxed">{pick(tool.what, lang)}</p>}
            {tool.status === "closed" && (
              <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{t("closedNote", lang)}</p>
            )}
          </header>
          <Lines title={t("whatYouCanDo", lang)} items={pickList(tool.uses, lang)} />
          <Lines title={t("goodToKnow", lang)} items={pickList(tool.limits, lang)} />
          <Prices tool={tool} lang={lang} priceNote={priceNote} />
        </div>

        <aside className="space-y-4">
          {tool.aipt && tool.status !== "closed" && (
            <Card className="border-primary/40" data-testid="guide-sold-here">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2 font-semibold">
                  <ShoppingBag className="h-5 w-5 text-primary" aria-hidden /> {t("soldHere", lang)}
                </div>
                <p className="text-sm text-muted-foreground">{t("aiptSells", lang)}</p>
                <Button asChild className="w-full rounded-full font-bold">
                  <Link href={`/products?q=${encodeURIComponent(tool.aipt.search)}`}>{t("seeAiptPlans", lang, { name: tool.name })}</Link>
                </Button>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardContent className="p-5 space-y-3 text-sm">
              <div>
                <span className="text-muted-foreground">{t("category", lang)}: </span>
                <Link href={guideLinks.category(category.key)} className="font-medium text-primary hover:underline">
                  {pick(category, lang)}
                </Link>
              </div>
              {bangla && (
                <div>
                  <span className="text-muted-foreground">{t("bangla", lang)}: </span>
                  <span className="font-medium">{bangla}</span>
                </div>
              )}
              {tool.freeDetail && (
                <div>
                  <span className="text-muted-foreground">{t("freeDetail", lang)}: </span>
                  <span lang="en">{tool.freeDetail}</span>
                </div>
              )}
              {(tool.officialUrl || tool.pricingUrl) && (
                <div className="flex flex-col gap-2 pt-1">
                  {tool.officialUrl && (
                    <a href={tool.officialUrl} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                      {t("officialSite", lang)} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  )}
                  {tool.pricingUrl && (
                    <a href={tool.pricingUrl} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                      {t("pricingPage", lang)} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          {needs.length > 0 && (
            <div>
              <div className="text-sm font-semibold mb-2">{t("alsoFor", lang)}</div>
              <div className="flex flex-wrap gap-1.5">
                {needs.map((need) => (
                  <Link key={need.key} href={guideLinks.need(need.key)}>
                    <Badge variant="outline" className="rounded-full cursor-pointer hover:border-primary hover:text-primary">
                      <span aria-hidden>{need.icon}</span>&nbsp;{pick(need, lang)}
                    </Badge>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
      <div className="mt-12">
        <GuideAsk lang={lang} copy={copy} message={t("askMessage", lang, { name: tool.name })} />
      </div>
    </GuideShell>
  );
}
