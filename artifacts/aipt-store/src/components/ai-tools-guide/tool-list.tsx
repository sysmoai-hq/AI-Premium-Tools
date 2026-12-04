import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  type GuideIndex,
  type GuideTool,
  type Lang,
  date,
  guideLinks,
  pick,
  providerPrice,
  t,
  takaEstimate,
  useToolSearch,
  DISPLAY_FONT,
} from "@/lib/ai-tools-guide";

export function StatusBadges({ tool, lang }: { tool: GuideTool; lang: Lang }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {tool.status === "closed" && (
        <Badge variant="destructive" className="rounded-full">
          {t("closed", lang)}
        </Badge>
      )}
      {tool.aipt && tool.status !== "closed" && <Badge className="rounded-full">{t("soldHere", lang)}</Badge>}
      {tool.free && (
        <Badge variant="outline" className="rounded-full border-emerald-500/40 text-emerald-700 dark:text-emerald-300">
          {t("free", lang)}
        </Badge>
      )}
      {tool.status === "checked" && tool.checkedOn && (
        <Badge variant="outline" className="rounded-full">
          {t("checked", lang, { date: date(tool.checkedOn, lang) })}
        </Badge>
      )}
      {tool.status === "unchecked" && (
        <Badge variant="outline" className="rounded-full text-muted-foreground">
          {t("unchecked", lang)}
        </Badge>
      )}
    </div>
  );
}

export function ToolCard({ tool, index, lang }: { tool: GuideTool; index: GuideIndex; lang: Lang }) {
  const category = index.categories.find((c) => c.key === tool.category);
  const summary = pick(tool.what, lang);
  return (
    <Link href={guideLinks.tool(tool.slug)}>
      <Card
        className={`h-full cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/40 ${
          tool.status === "closed" ? "opacity-70" : ""
        }`}
        data-testid={`guide-tool-${tool.slug}`}
      >
        <CardContent className="p-5 flex flex-col gap-3 h-full">
          <div>
            <div className="font-bold text-base leading-snug" style={{ fontFamily: DISPLAY_FONT }}>
              {tool.name}
            </div>
            {category && (
              <div className="text-xs text-muted-foreground mt-0.5">
                <span aria-hidden>{category.icon} </span>
                {pick(category, lang)}
              </div>
            )}
          </div>
          {summary && <p className="text-sm text-muted-foreground line-clamp-3">{summary}</p>}
          <div className="mt-auto space-y-2">
            {tool.from && (
              <div className="text-sm">
                <span className="text-muted-foreground">{t("from", lang)} </span>
                <span className="font-semibold">{providerPrice(tool.from, lang)}</span>
                {takaEstimate(tool.from, lang) && (
                  <span className="text-muted-foreground"> · {takaEstimate(tool.from, lang)}</span>
                )}
              </div>
            )}
            <StatusBadges tool={tool} lang={lang} />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

const PAGE = 24;

/** A searchable, filterable grid of tools. */
export function ToolList({
  tools,
  index,
  lang,
  testId = "guide-tool-list",
}: {
  tools: GuideTool[];
  index: GuideIndex;
  lang: Lang;
  testId?: string;
}) {
  const [query, setQuery] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [priceOnly, setPriceOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const filtered = useMemo(
    () => tools.filter((tool) => (!freeOnly || tool.free) && (!priceOnly || tool.from)),
    [tools, freeOnly, priceOnly],
  );
  const results = useToolSearch(index, filtered, query);

  return (
    <div data-testid={testId}>
      <div className="flex flex-col md:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input
            className="pl-10 h-10"
            placeholder={t("filterHere", lang)}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(PAGE);
            }}
            aria-label={t("filterHere", lang)}
            data-testid="guide-list-search"
          />
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={freeOnly ? "default" : "outline"}
            size="sm"
            className="rounded-full h-10"
            aria-pressed={freeOnly}
            onClick={() => setFreeOnly((v) => !v)}
          >
            {t("freeOnly", lang)}
          </Button>
          <Button
            type="button"
            variant={priceOnly ? "default" : "outline"}
            size="sm"
            className="rounded-full h-10"
            aria-pressed={priceOnly}
            onClick={() => setPriceOnly((v) => !v)}
          >
            {t("priceOnly", lang)}
          </Button>
        </div>
      </div>
      {results.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">{t("noResults", lang)}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.slice(0, shown).map((tool) => (
              <ToolCard key={tool.slug} tool={tool} index={index} lang={lang} />
            ))}
          </div>
          <div className="mt-6 flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <span>{t("showing", lang, { shown: Math.min(shown, results.length), count: results.length })}</span>
            {shown < results.length && (
              <Button variant="outline" className="rounded-full" onClick={() => setShown((n) => n + PAGE)}>
                {t("showMore", lang)}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
