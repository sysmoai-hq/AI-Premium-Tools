import { Link } from "wouter";
import { MessageCircle } from "lucide-react";
import { useListProducts } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { useSeo } from "@/hooks/use-seo";
import { SITE_URL } from "@/config/site";
import { WHATSAPP_URL } from "@/config/contact";
import { productPath } from "@/lib/product-path";

// Title and description must match the "/claude-price-bangladesh" entry in functions/lib/seo-routing.ts.
export const CLAUDE_PRICE_TITLE = "Claude Price in Bangladesh — Pro, Max and Team in BDT | AIPT";
export const CLAUDE_PRICE_DESCRIPTION =
  "Current AIPT prices in BDT for Claude Pro, Claude Max and Claude Team, who each plan suits, and how to order from Bangladesh without an international card.";

/** Plan notes checked against claude.com/pricing on 28 December 2026. Prices come only from the live catalog. */
const PLAN_NOTES: Record<string, { en: string; bn: string }> = {
  "claude-pro": {
    en: "One person, everyday writing, study and coding.",
    bn: "একজনের জন্য। প্রতিদিনের লেখা, পড়াশোনা আর কোডিং।",
  },
  "claude-max-5x": {
    en: "Five times the usage of Pro. For people who often reach the Pro limit.",
    bn: "Pro-এর পাঁচ গুণ ব্যবহার। যাঁদের Pro-এর সীমা প্রায়ই শেষ হয়ে যায়।",
  },
  "claude-max-20x": {
    en: "Anthropic's $200 plan, now called Claude Ultra on its site. For full-day professional use.",
    bn: "Anthropic-এর ২০০ ডলারের প্ল্যান, তাদের সাইটে এখন নাম Claude Ultra। সারাদিনের পেশাদার কাজের জন্য।",
  },
  "claude-team-standard": {
    en: "Price per seat, at least two seats. For teams that work in one shared workspace.",
    bn: "প্রতি সিটের দাম, কমপক্ষে দুই সিট। যে টিম এক জায়গায় কাজ করে।",
  },
};
const PLAN_ORDER = Object.keys(PLAN_NOTES);

const QUESTIONS = [
  {
    q: "Do I need an international card?",
    a: "No. You pay AIPT in BDT. We confirm the price and the activation method on WhatsApp before you pay.",
  },
  {
    q: "Is it my own Claude account?",
    a: "Yes. Pro and Max plans are activated on your own Claude account. Team plans are seats in a Claude workspace.",
  },
  {
    q: "Which plan should I start with?",
    a: "Start with Pro. Move to Max only if you keep reaching the Pro usage limit.",
  },
];

export default function ClaudePrice() {
  const { data: products = [], isLoading } = useListProducts({ is_active: true });
  const plans = PLAN_ORDER.flatMap((slug) => products.filter((product) => product.slug === slug));

  useSeo({
    title: CLAUDE_PRICE_TITLE,
    description: CLAUDE_PRICE_DESCRIPTION,
    canonical: `${SITE_URL}/claude-price-bangladesh`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Claude Price in Bangladesh", item: `${SITE_URL}/claude-price-bangladesh` },
      ],
    },
  });

  const orderUrl = (name: string, price: number) =>
    `${WHATSAPP_URL}?text=${encodeURIComponent(`Hi AIPT, I want to order ${name} at ৳${price.toLocaleString("en-US")}. Please confirm before I pay.`)}`;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 md:py-14">
      <h1 className="text-3xl md:text-4xl font-black mb-3" style={{ fontFamily: "Outfit, sans-serif" }}>Claude Price in Bangladesh</h1>
      <p className="text-muted-foreground mb-8">{CLAUDE_PRICE_DESCRIPTION}</p>

      <div className="space-y-4 mb-10">
        {isLoading && <p className="text-muted-foreground">Loading current prices…</p>}
        {!isLoading && plans.length === 0 && (
          <p className="text-muted-foreground">Prices could not be loaded. Please ask on WhatsApp for the current price.</p>
        )}
        {plans.map((plan) => (
          <Card key={plan.id} data-testid={`claude-plan-${plan.slug}`}>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <h2 className="font-bold text-lg">
                  <Link href={productPath(plan)} className="hover:text-primary">{plan.name}</Link>
                </h2>
                <div className="font-black text-2xl text-primary">
                  ৳{plan.price_bdt.toLocaleString("en-US")} <span className="text-xs font-normal text-muted-foreground">/ {plan.duration_days || 30} days</span>
                </div>
              </div>
              <p className="text-sm">{PLAN_NOTES[plan.slug!].en}</p>
              <p className="text-sm text-muted-foreground mb-3" lang="bn">{PLAN_NOTES[plan.slug!].bn}</p>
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
        <h2 className="text-2xl font-bold mb-3">বাংলাদেশ থেকে Claude কীভাবে কিনবেন</h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li>উপরের তালিকা থেকে প্ল্যান বেছে WhatsApp-এ অর্ডার পাঠান।</li>
          <li>AIPT দাম আর চালু করার নিয়ম নিশ্চিত করবে। তার আগে টাকা পাঠাবেন না।</li>
          <li>টাকায় পেমেন্ট করার পর আপনার নিজের Claude অ্যাকাউন্টে প্ল্যান চালু হবে।</li>
        </ol>
      </section>

      <section>
        <h2 className="text-2xl font-bold mb-3">Common questions</h2>
        <div className="space-y-4">
          {QUESTIONS.map(({ q, a }) => (
            <div key={q}>
              <h3 className="font-semibold">{q}</h3>
              <p className="text-muted-foreground text-sm">{a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
