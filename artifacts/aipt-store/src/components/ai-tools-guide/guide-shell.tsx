import { useEffect, type ReactNode } from "react";
import { Link } from "wouter";
import { ChevronRight, MessageCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WHATSAPP_URL } from "@/config/contact";
import {
  type GuideIndex,
  type Lang,
  date,
  fill,
  guideLinks,
  pick,
  setGuideLang,
  t,
  DISPLAY_FONT,
} from "@/lib/ai-tools-guide";

const BANGLA_FONT_ID = "aipt-guide-bangla-font";
const BANGLA_FONT_URL = "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap";

/** Loads the Bangla font once, only for guide pages. */
function useBanglaFont() {
  useEffect(() => {
    if (document.getElementById(BANGLA_FONT_ID)) return;
    const link = document.createElement("link");
    link.id = BANGLA_FONT_ID;
    link.rel = "stylesheet";
    link.href = BANGLA_FONT_URL;
    document.head.appendChild(link);
  }, []);
}

export type Crumb = { label: string; href?: string };

export function whatsappLink(message: string): string {
  return `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
}

function LanguageSwitch({ lang }: { lang: Lang }) {
  return (
    <div
      role="group"
      aria-label={t("language", lang)}
      className="inline-flex rounded-full border border-border bg-card p-0.5 text-sm"
      data-testid="guide-language"
    >
      {(["en", "bn"] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setGuideLang(option)}
          aria-pressed={lang === option}
          className={`rounded-full px-3 py-1 font-semibold transition-colors ${
            lang === option ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
          lang={option}
        >
          {option === "en" ? "English" : "বাংলা"}
        </button>
      ))}
    </div>
  );
}

export function GuideAsk({ lang, message, copy }: { lang: Lang; message: string; copy?: GuideIndex["copy"] }) {
  return (
    <section
      className="rounded-2xl border p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-5 justify-between"
      style={{ background: "hsl(var(--muted) / 0.35)", borderColor: "hsl(var(--primary) / 0.18)" }}
      data-testid="guide-ask"
    >
      <div>
        <h2 className="text-xl font-bold mb-1" style={{ fontFamily: DISPLAY_FONT }}>
          {t("askTitle", lang)}
        </h2>
        <p className="text-muted-foreground max-w-2xl">{t("askBody", lang)}</p>
      </div>
      <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer" className="shrink-0">
        <Button size="lg" className="rounded-full gap-2 font-bold" data-testid="guide-whatsapp">
          <MessageCircle className="h-5 w-5" />
          {copy ? pick(copy.cta, lang) : "WhatsApp"}
        </Button>
      </a>
    </section>
  );
}

export function GuideShell({
  lang,
  index,
  crumbs,
  children,
}: {
  lang: Lang;
  index?: GuideIndex;
  crumbs: Crumb[];
  children: ReactNode;
}) {
  useBanglaFont();
  const all: Crumb[] = [{ label: t("home", lang), href: "/" }, { label: t("guide", lang), href: guideLinks.hub }, ...crumbs];
  const trail = all.map((crumb, i) => (i === all.length - 1 ? { label: crumb.label } : crumb));

  return (
    <div
      lang={lang}
      className="max-w-6xl mx-auto px-4 py-8"
      style={lang === "bn" ? { fontFamily: "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif" } : undefined}
      data-testid="guide-shell"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1">
            {trail.map((crumb, i) => (
              <li key={`${crumb.label}-${i}`} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden />}
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:text-foreground transition-colors">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-foreground font-medium" aria-current="page">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <LanguageSwitch lang={lang} />
      </div>

      {children}

      {index && (
        <footer className="mt-14 space-y-6" data-testid="guide-footer">
          <div className="grid gap-3 md:grid-cols-3">
            {index.copy.promises.map((promise) => (
              <div key={promise.en} className="flex items-start gap-2 rounded-xl border border-border bg-card p-4 text-sm">
                <ShieldCheck className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
                <span>{pick(promise, lang)}</span>
              </div>
            ))}
          </div>
          <div className="text-xs text-muted-foreground space-y-1.5 border-t border-border pt-5">
            <p>{fill(pick(index.copy.price_note, lang), { rate: index.rate.bdtPerUsd }, lang)}</p>
            <p>
              {pick(index.copy.disclaimer, lang)} {t("dataUpdated", lang, { date: date(index.updated, lang) })}
            </p>
          </div>
        </footer>
      )}
    </div>
  );
}

export function GuideLoading({ lang }: { lang: Lang }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={t("loading", lang)}>
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-5 w-full max-w-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 pt-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function GuideMessage({ lang, text }: { lang: Lang; text: string }) {
  return (
    <div className="py-16 text-center space-y-4" data-testid="guide-message">
      <p className="text-lg">{text}</p>
      <Link href={guideLinks.hub}>
        <Button variant="outline" className="rounded-full">
          {t("backToGuide", lang)}
        </Button>
      </Link>
    </div>
  );
}
