import { Link } from "wouter";
import { MessageCircle } from "lucide-react";
import { useListProducts } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { useSeo } from "@/hooks/use-seo";
import { SITE_URL } from "@/config/site";
import { WHATSAPP_URL } from "@/config/contact";
import { type PriceGuide, priceSentence, pricedPlans } from "../../../../functions/lib/price-guides";

/** One template for every "X price in Bangladesh" page. Text comes from the guide, prices only from the live catalog. */
export default function PriceGuidePage({ guide }: { guide: PriceGuide }) {
  const { data: products = [], isLoading } = useListProducts({ is_active: true });
  const plans = pricedPlans(guide, products);
  const url = `${SITE_URL}${guide.path}`;

  useSeo({
    title: guide.title,
    description: guide.description,
    canonical: url,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: guide.heading, item: url },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: guide.questions.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
  });

  const orderUrl = (name: string, price: number) =>
    `${WHATSAPP_URL}?text=${encodeURIComponent(`Hi AIPT, I want to order ${name} at ৳${price.toLocaleString("en-US")}. Please confirm before I pay.`)}`;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 md:py-14">
      <h1 className="text-3xl md:text-4xl font-black mb-3" style={{ fontFamily: "Outfit, sans-serif" }}>{guide.heading}</h1>
      <p className="mb-2" data-testid="price-sentence">{priceSentence(plans)}</p>
      <p className="text-muted-foreground mb-8">{guide.description}</p>

      <div className="space-y-4 mb-10">
        {isLoading && <p className="text-muted-foreground">Loading current prices…</p>}
        {!isLoading && plans.length === 0 && (
          <p className="text-muted-foreground">Prices could not be loaded. Please ask on WhatsApp for the current price.</p>
        )}
        {plans.map((plan) => (
          <Card key={plan.slug} data-testid={`price-plan-${plan.slug}`}>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <h2 className="font-bold text-lg">
                  <Link href={`/products/${plan.slug}`} className="hover:text-primary">{plan.name}</Link>
                </h2>
                <div className="font-black text-2xl text-primary">৳{plan.price_bdt.toLocaleString("en-US")}</div>
              </div>
              <p className="text-sm">{plan.en}</p>
              <p className="text-sm text-muted-foreground mb-3" lang="bn">{plan.bn}</p>
              <a
                href={orderUrl(plan.name, plan.price_bdt)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-lg text-white font-semibold"
                style={{ background: "linear-gradient(135deg, #25d366, #128c7e)" }}
              >
                <MessageCircle className="h-4 w-4" /> Order on WhatsApp
              </a>
            </CardContent>
          </Card>
        ))}
      </div>

      <section lang="bn" className="mb-10">
        <h2 className="text-2xl font-bold mb-3">{guide.bnHeading}</h2>
        <p>{guide.bnIntro}</p>
      </section>

      <section className="mb-8">
        <h2 className="text-2xl font-bold mb-3">Common questions</h2>
        <div className="space-y-4">
          {guide.questions.map(({ q, a, lang }) => (
            <div key={q} lang={lang}>
              <h3 className="font-semibold">{q}</h3>
              <p className="text-muted-foreground text-sm">{a}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        Plan details read on {guide.checkedOn} from{" "}
        <a href={guide.source.url} target="_blank" rel="noopener noreferrer" className="underline">{guide.source.label}</a>. AIPT is an independent store.
      </p>
    </div>
  );
}
