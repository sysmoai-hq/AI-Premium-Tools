import { Link } from "wouter";
import { GuideAsk, GuideLoading, GuideMessage, GuideShell } from "@/components/ai-tools-guide/guide-shell";
import { ToolList } from "@/components/ai-tools-guide/tool-list";
import { useSeo } from "@/hooks/use-seo";
import { SITE_URL } from "@/config/site";
import { type GuideTool, fill, guideLinks, pick, t, useGuideIndex, useGuideLang, DISPLAY_FONT } from "@/lib/ai-tools-guide";
import { guideMeta } from "../../../../../functions/lib/ai-tools-guide-seo";

/** One category or one need: AIPT's own introduction, then every matching tool. */
export function GuideListPage({ kind, slug }: { kind: "category" | "need"; slug: string }) {
  const lang = useGuideLang();
  const { data: index, isLoading, isError } = useGuideIndex();
  const entry =
    kind === "category" ? index?.categories.find((c) => c.key === slug) : index?.needs.find((n) => n.key === slug);
  const tools: GuideTool[] = !index || !entry
    ? []
    : index.tools.filter((tool) => (kind === "category" ? tool.category === slug : tool.needs.includes(slug)));
  const meta = guideMeta(kind, entry?.en ?? "");
  const href = kind === "category" ? guideLinks.category(slug) : guideLinks.need(slug);

  useSeo({
    title: meta.title,
    description: meta.description,
    noindex: !entry,
    jsonLd:
      index && entry
        ? [
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              name: meta.title,
              description: meta.description,
              isPartOf: { "@type": "WebSite", name: "AIPT — AI Premium Tools", url: SITE_URL },
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
                { "@type": "ListItem", position: 2, name: "AI Tools Guide", item: `${SITE_URL}${guideLinks.hub}` },
                { "@type": "ListItem", position: 3, name: entry.en, item: `${SITE_URL}${href}` },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "ItemList",
              numberOfItems: tools.length,
              itemListElement: tools.slice(0, 30).map((tool, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: tool.name,
                url: `${SITE_URL}${guideLinks.tool(tool.slug)}`,
              })),
            },
          ]
        : null,
  });

  if (isLoading || isError || !index) {
    return (
      <GuideShell lang={lang} crumbs={[]}>
        {isError ? <GuideMessage lang={lang} text={t("loadError", lang)} /> : <GuideLoading lang={lang} />}
      </GuideShell>
    );
  }
  if (!entry) {
    return (
      <GuideShell lang={lang} index={index} crumbs={[]}>
        <GuideMessage lang={lang} text={t("notFound", lang)} />
      </GuideShell>
    );
  }

  const own = kind === "need" ? index.copy.needs[slug] : undefined;
  const template = kind === "need" ? index.copy.need_template : index.copy.category_template;
  const intro = own ? pick(own, lang) : fill(pick(template, lang), { name: pick(entry, lang), count: tools.length }, lang);
  const related =
    kind === "need"
      ? index.needs.filter((n) => n.group === (entry as { group?: string }).group && n.key !== slug)
      : [];

  return (
    <GuideShell lang={lang} index={index} crumbs={[{ label: pick(entry, lang) }]}>
      <header className="mb-8 max-w-3xl">
        <div className="text-4xl mb-3" aria-hidden>
          {entry.icon}
        </div>
        <h1 className="text-3xl md:text-4xl font-black mb-3" style={{ fontFamily: DISPLAY_FONT }}>
          {pick(entry, lang)}
        </h1>
        <p className="text-muted-foreground text-lg leading-relaxed" data-testid="guide-intro">
          {intro}
        </p>
        <p className="text-sm text-muted-foreground mt-2">{t("tools", lang, { count: tools.length })}</p>
      </header>
      <ToolList tools={tools} index={index} lang={lang} />
      {related.length > 0 && (
        <div className="mt-10 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold mr-1">{t("alsoFor", lang)}:</span>
          {related.map((need) => (
            <Link key={need.key} href={guideLinks.need(need.key)}>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-sm hover:border-primary hover:text-primary transition-colors cursor-pointer">
                <span aria-hidden>{need.icon}</span> {pick(need, lang)}
              </span>
            </Link>
          ))}
        </div>
      )}
      <div className="mt-12">
        <GuideAsk lang={lang} copy={index.copy} message={t("askGeneral", lang)} />
      </div>
    </GuideShell>
  );
}
