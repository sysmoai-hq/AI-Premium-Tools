import { useState, useMemo } from "react";
import { Link } from "wouter";
import { Search, MessageCircle, ArrowRight, HelpCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useSeo } from "@/hooks/use-seo";
import { WHATSAPP_URL } from "@/config/contact";

interface FaqItem { q: string; a: string }

const FAQ_GROUPS: Array<{ title: string; items: FaqItem[] }> = [
  {
    title: "Ordering & Payment",
    items: [
      {
        q: "What payment methods do you accept?",
        a: "We accept bKash, Nagad, Rocket, Upay, and direct bank transfer. All payments are made in BDT — no need for international cards or currency conversion.",
      },
      {
        q: "How do I place an order?",
        a: "Add the tools you want to your cart, click checkout, fill in your name and WhatsApp number, choose your payment method, send the payment, and submit your transaction reference. We'll verify the payment and confirm the supported activation method.",
      },
      {
        q: "Is it safe to pay before receiving the account?",
        a: "AIPT verifies every payment by hand before activation. If an order cannot be activated, contact AIPT with your order ID; the resolution is confirmed from the payment and activation status.",
      },
      {
        q: "Do you accept advance payment from new customers?",
        a: "Yes. New customers can message AIPT on WhatsApp to confirm the plan, price and activation method before paying.",
      },
    ],
  },
  {
    title: "Delivery & Activation",
    items: [
      {
        q: "How long does delivery take?",
        a: "Timing depends on the provider and the activation method. AIPT confirms the expected timing after payment verification; support runs 10am–11pm Bangladesh time.",
      },
      {
        q: "How will I receive my activation details?",
        a: "Activation details are sent to the WhatsApp number you provided at checkout. We never share them over email or SMS for security reasons.",
      },
      {
        q: "Can I activate the tool on multiple devices?",
        a: "It depends on the plan. Personal plans follow the provider's own device and login rules. The product page lists which plan you're buying.",
      },
    ],
  },
  {
    title: "Support",
    items: [
      {
        q: "What support is included?",
        a: "Message AIPT on WhatsApp with your order ID. Replacements and refunds follow the AIPT Refund & Replacement Policy, linked at the bottom of every page.",
      },
      {
        q: "What happens when the service period ends?",
        a: "Most plans run for 30 days. To continue, renew at the current listed price.",
      },
      {
        q: "Do you offer refunds?",
        a: "Yes. Refunds and replacements follow the AIPT Refund & Replacement Policy, linked at the bottom of every page. Message AIPT on WhatsApp with your order ID to make a request.",
      },
      {
        q: "How do I contact support?",
        a: "WhatsApp is the fastest way to reach us — typically responding within minutes during 10am–11pm. You can also use the chat icon in the bottom-right of any page.",
      },
    ],
  },
  {
    title: "Account & Sharing",
    items: [
      {
        q: "Can I change the password on my account?",
        a: "Personal plans belong to your own account, so you manage its password and security settings. AIPT does not offer credential-sharing plans.",
      },
      {
        q: "Will I get notified before my subscription expires?",
        a: "Yes, we send a renewal reminder via WhatsApp 3 days before your access expires, with a one-click renewal link.",
      },
      {
        q: "Can I gift a subscription to someone else?",
        a: "Absolutely. During checkout, just provide the recipient's WhatsApp number in the notes field, and we'll deliver directly to them.",
      },
    ],
  },
  {
    title: "Bangla / বাংলা",
    items: [
      {
        q: "bKash দিয়ে ChatGPT Plus কিনতে পারব?",
        a: "জি — AIPT তে bKash, Nagad, Rocket, Upay এবং bank transfer accept করি। Order place করুন, payment send করুন, payment যাচাইয়ের পর WhatsApp এ activation-এর পদ্ধতি জানিয়ে দেব।",
      },
      {
        q: "Account renew হচ্ছে না, কী করব?",
        a: "WhatsApp এ আপনার order ID ও screenshot পাঠান। আমরা order যাচাই করে renewal বা cancel-এর বিষয়ে জানাব।",
      },
      {
        q: "Bangla support আছে?",
        a: "জি, আমাদের WhatsApp support পুরোপুরি bilingual — Bangla এবং English উভয় ভাষায়, প্রতিদিন সকাল ১০টা থেকে রাত ১১টা পর্যন্ত।",
      },
      {
        q: "Account কি genuine? Cracked না তো?",
        a: "AIPT কোনো cracked / hacked access বিক্রি করে না। শুধু বর্তমান pricing ও provider-এর নিয়ম মেনে চলা plan checkout-এ থাকে। সমস্যা হলে order ID দিয়ে যোগাযোগ করুন।",
      },
      {
        q: "Job seeker হিসেবে কোন bundle ভালো?",
        a: "Job Seeker Pack: ChatGPT (CV/cover letter), Grammarly (English edit), Quillbot (paraphrasing) — তিনটি tool ৩০ দিনের জন্য sub-bundle pricing এ। /products এ Student Packages section দেখুন।",
      },
    ],
  },
  {
    title: "For Resellers & Bulk Buyers",
    items: [
      {
        q: "Do you offer reseller pricing?",
        a: "Yes. If you're planning to resell or order in bulk (5+ accounts/month), reach out on WhatsApp for tiered pricing and a dedicated account manager.",
      },
      {
        q: "Do you have an affiliate program?",
        a: "We're piloting an affiliate program for content creators and student groups in Bangladesh. Message us on WhatsApp to apply.",
      },
    ],
  },
];

const ALL_ITEMS: Array<FaqItem & { group: string }> = FAQ_GROUPS.flatMap(g =>
  g.items.map(i => ({ ...i, group: g.title }))
);

export default function Faq() {
  const [query, setQuery] = useState("");

  useSeo({
    title: "FAQ — AI Subscriptions in Bangladesh | AIPT",
    description: "Answers to common questions about ordering, payment, delivery and support for premium AI subscriptions at AIPT.",
    keywords: "AIPT FAQ, AI subscription Bangladesh FAQ, bKash AI questions, ChatGPT delivery Bangladesh",
    type: "website",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: ALL_ITEMS.map(item => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  });

  const filteredGroups = useMemo(() => {
    if (!query.trim()) return FAQ_GROUPS;
    const q = query.toLowerCase();
    return FAQ_GROUPS
      .map(g => ({ ...g, items: g.items.filter(i => i.q.toLowerCase().includes(q) || i.a.toLowerCase().includes(q)) }))
      .filter(g => g.items.length > 0);
  }, [query]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 md:py-14">
      <div className="text-center mb-8">
        <div
          className="inline-flex h-14 w-14 rounded-2xl items-center justify-center text-white mb-4 shadow-lg"
          style={{ background: "linear-gradient(135deg, hsl(262 83% 58%), hsl(220 90% 60%))" }}
        >
          <HelpCircle className="h-7 w-7" />
        </div>
        <h1 className="text-3xl md:text-4xl font-black mb-2" style={{ fontFamily: "Outfit, sans-serif" }}>
          Frequently Asked Questions
        </h1>
        <p className="text-muted-foreground">Everything you need to know about ordering AI subscriptions from AIPT.</p>
      </div>

      <div className="relative max-w-xl mx-auto mb-8">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-10 h-11"
          placeholder="Search the FAQ…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          data-testid="input-faq-search"
        />
      </div>

      {filteredGroups.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <p className="mb-4">No answers found for "{query}". Try a different keyword.</p>
            <Button variant="outline" onClick={() => setQuery("")}>Clear search</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {filteredGroups.map(group => (
            <Card key={group.title}>
              <CardContent className="p-6">
                <h2 className="font-bold text-lg mb-3" style={{ fontFamily: "Outfit, sans-serif" }}>
                  {group.title}
                </h2>
                <Accordion type="single" collapsible>
                  {group.items.map((item, i) => (
                    <AccordionItem key={i} value={`${group.title}-${i}`}>
                      <AccordionTrigger className="text-left text-sm font-semibold" data-testid={`faq-q-${group.title.toLowerCase().replace(/\s+/g, "-")}-${i}`}>
                        {item.q}
                      </AccordionTrigger>
                      <AccordionContent forceMount className="text-sm text-muted-foreground leading-relaxed">
                        {item.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="mt-8">
        <CardContent className="p-6 text-center">
          <h3 className="font-bold text-lg mb-1" style={{ fontFamily: "Outfit, sans-serif" }}>
            Still have questions?
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Our team replies on WhatsApp within minutes during 10am–11pm.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg text-white font-semibold transition-all hover:scale-[1.02]"
              style={{ background: "linear-gradient(135deg, #25d366, #128c7e)" }}
              data-testid="btn-faq-whatsapp"
            >
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
            <Link href="/products">
              <Button variant="outline" className="gap-1 w-full sm:w-auto h-11">
                Browse all tools <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
