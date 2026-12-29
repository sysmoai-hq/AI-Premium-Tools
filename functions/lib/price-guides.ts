/**
 * "X price in Bangladesh" pages: one entry per page, one template (src/pages/price-guide.tsx).
 *
 * Shared by the server (functions/lib/seo-routing.ts: head, crawlable text, sitemap) and the
 * storefront, so both always say the same thing. A price is never written here: every price on
 * these pages comes from the live, commercially checked catalog. Plan facts were read on the
 * provider's own page (`source`) on `checkedOn`; read them again before changing that date.
 */

export type PriceGuidePlan = { slug: string; en: string; bn: string };
export type PriceGuideQuestion = { q: string; a: string; lang?: "bn" };
export type PriceGuide = {
  path: string;
  heading: string;
  title: string;
  description: string;
  bnHeading: string;
  bnIntro: string;
  plans: readonly PriceGuidePlan[];
  questions: readonly PriceGuideQuestion[];
  source: { label: string; url: string };
  checkedOn: string;
};

const HOW_TO_PAY: PriceGuideQuestion = {
  q: "Can I pay with bKash or Nagad, without an international card?",
  a: "Yes. You pay AIPT in BDT by bKash, Nagad, Rocket, Upay or bank transfer. Message AIPT first: we confirm the price and the activation method on WhatsApp before you send any money.",
};

export const PRICE_GUIDES: readonly PriceGuide[] = [
  {
    path: "/midjourney-price-bangladesh",
    heading: "Midjourney Price in Bangladesh",
    title: "Midjourney Price in Bangladesh — Standard, Pro, Mega | AIPT",
    description:
      "Current AIPT prices in BDT for Midjourney Standard, Pro and Mega, what each plan includes, and how to buy from Bangladesh without an international card.",
    bnHeading: "বাংলাদেশে Midjourney-এর দাম",
    bnIntro:
      "নিয়মিত ছবি বানাতে Standard দিয়ে শুরু করুন। ক্লায়েন্টের কাজ গোপন রাখতে হলে বা অনেক ভিডিও বানালে Pro লাগবে। প্ল্যান চালু হয় আপনার নিজের Midjourney অ্যাকাউন্টে।",
    plans: [
      {
        slug: "midjourney-standard",
        en: "15 fast GPU hours a month, plus unlimited images in Relax mode. Images you make are visible to others.",
        bn: "মাসে ১৫ ঘণ্টা Fast GPU, আর Relax মোডে যত খুশি ছবি। আপনার ছবি অন্যরা দেখতে পায়।",
      },
      {
        slug: "midjourney-pro",
        en: "30 fast GPU hours a month, unlimited images and SD video in Relax mode, and Stealth mode to keep client work private.",
        bn: "মাসে ৩০ ঘণ্টা Fast GPU, Relax মোডে যত খুশি ছবি ও SD ভিডিও, আর কাজ গোপন রাখার Stealth মোড।",
      },
      {
        slug: "midjourney-mega",
        en: "60 fast GPU hours a month with everything in Pro. For studios and agencies that generate all day.",
        bn: "মাসে ৬০ ঘণ্টা Fast GPU, সাথে Pro-এর সব সুবিধা। যে স্টুডিও বা এজেন্সি সারাদিন কাজ করে।",
      },
    ],
    questions: [
      HOW_TO_PAY,
      {
        q: "Which Midjourney plan should a freelancer buy?",
        a: "Start with Standard: Relax mode has no image limit. Choose Pro when a client needs the work kept private, because Stealth mode is only in Pro and Mega.",
      },
      {
        q: "Can I use Midjourney images for client work?",
        a: "Midjourney's plan page says subscribers can use their images and videos in just about any way they want. A company with more than $1,000,000 in yearly revenue must buy Pro or Mega.",
      },
      {
        q: "Midjourney কি ফ্রি ব্যবহার করা যায়?",
        a: "নিয়মিত কাজের জন্য পেইড প্ল্যান লাগে। Midjourney-এর চারটি প্ল্যান আছে: Basic, Standard, Pro আর Mega। AIPT এখন Standard, Pro আর Mega দেয়।",
        lang: "bn",
      },
    ],
    source: {
      label: "Midjourney's plan comparison",
      url: "https://docs.midjourney.com/hc/en-us/articles/27870484040333-Comparing-Midjourney-Plans",
    },
    checkedOn: "30 December 2026",
  },
  {
    path: "/chatgpt-price-bangladesh",
    heading: "ChatGPT Price in Bangladesh",
    title: "ChatGPT Price in Bangladesh — Go and Plus in BDT | AIPT",
    description:
      "Current AIPT prices in BDT for ChatGPT Go and ChatGPT Plus on your own account, how the two plans differ, and how to pay from Bangladesh with bKash or Nagad.",
    bnHeading: "বাংলাদেশে চ্যাটজিপিটি প্লাস আর গো-এর দাম",
    bnIntro:
      "পড়াশোনা, লেখা আর সাধারণ ছবির জন্য ChatGPT Go যথেষ্ট। গবেষণা, কঠিন হিসাব বা কোডিংয়ের কাজ বেশি হলে ChatGPT Plus নিন। প্ল্যান চালু হয় আপনার নিজের ChatGPT অ্যাকাউন্টে, অন্য কারও সাথে ভাগ করতে হয় না।",
    plans: [
      {
        slug: "chatgpt-go",
        en: "Higher limits than Free for images, file uploads and data analysis, with longer memory. For study and everyday writing.",
        bn: "ছবি, ফাইল আর ডেটা বিশ্লেষণে Free-এর চেয়ে বেশি সীমা, স্মৃতিও বেশি। পড়াশোনা আর প্রতিদিনের লেখার জন্য।",
      },
      {
        slug: "chatgpt-plus",
        en: "Advanced reasoning, deep research where available, and more usage than Free. For research, coding and paid work.",
        bn: "উন্নত রিজনিং, যেখানে চালু আছে সেখানে ডিপ রিসার্চ, আর Free-এর চেয়ে বেশি ব্যবহার। গবেষণা, কোডিং আর পেশাদার কাজের জন্য।",
      },
    ],
    questions: [
      HOW_TO_PAY,
      {
        q: "Should I buy ChatGPT Go or ChatGPT Plus?",
        a: "Buy Go if you mostly chat, write and make a few images. Buy Plus if you need stronger reasoning or deep research. You can start with Go and move up later.",
      },
      {
        q: "Is it my own ChatGPT account?",
        a: "Yes. The plan is activated on your own account, and you do not share it with other buyers. AIPT does not ask for your password.",
      },
      {
        q: "Is there a yearly ChatGPT Go or Plus plan?",
        a: "No. OpenAI sells Go and Plus month by month and does not take payment for several months in advance, so be careful with yearly offers.",
      },
      {
        q: "চ্যাটজিপিটি প্লাস বিকাশে কীভাবে কিনব?",
        a: "WhatsApp-এ প্ল্যানের নাম লিখুন। AIPT দাম আর চালু করার নিয়ম নিশ্চিত করার পর বিকাশ, নগদ, রকেট, উপায় বা ব্যাংকে টাকা দিন। তারপর আপনার নিজের অ্যাকাউন্টে প্ল্যান চালু হবে।",
        lang: "bn",
      },
    ],
    source: { label: "OpenAI's help page for ChatGPT Go", url: "https://help.openai.com/en/articles/11989085-what-is-chatgpt-go" },
    checkedOn: "30 December 2026",
  },
  {
    path: "/runway-price-bangladesh",
    heading: "Runway Price in Bangladesh",
    title: "Runway AI Price in Bangladesh — Standard and Pro | AIPT",
    description:
      "Current AIPT prices in BDT for Runway Standard and Runway Pro, how much AI video each plan's credits make, and how to subscribe from Bangladesh.",
    bnHeading: "বাংলাদেশে Runway AI-এর দাম",
    bnIntro:
      "Runway চলে ক্রেডিটে, তাই দাম দেখার সাথে কত সেকেন্ড ভিডিও হবে সেটাও দেখুন। দুই প্ল্যানেই ওয়াটারমার্ক থাকে না। অব্যবহৃত ক্রেডিট পরের মাসে যায় না।",
    plans: [
      {
        slug: "runway-standard",
        en: "625 credits a month, about 52 seconds of Gen-4.5 video or 78 Gen-4 images. No watermark.",
        bn: "মাসে ৬২৫ ক্রেডিট, মানে প্রায় ৫২ সেকেন্ড Gen-4.5 ভিডিও বা ৭৮টি Gen-4 ছবি। ওয়াটারমার্ক নেই।",
      },
      {
        slug: "runway-pro",
        en: "2,250 credits a month, about 187 seconds of Gen-4.5 video or 281 Gen-4 images. Adds a custom voice clone and unlimited 4K upscaling.",
        bn: "মাসে ২,২৫০ ক্রেডিট, মানে প্রায় ১৮৭ সেকেন্ড Gen-4.5 ভিডিও বা ২৮১টি Gen-4 ছবি। সাথে নিজের ভয়েস ক্লোন আর আনলিমিটেড 4K আপস্কেল।",
      },
    ],
    questions: [
      HOW_TO_PAY,
      {
        q: "Which Runway plan gives more video for the money?",
        a: "Pro. It has 3.6 times the credits of Standard. Standard is enough to try ideas or make a few short clips a month.",
      },
      {
        q: "Do unused Runway credits roll over?",
        a: "No. On Standard and Pro the monthly credits reset each billing cycle, so buy the plan you will finish. Extra credits bought from Runway separately do not expire.",
      },
      {
        q: "Runway-এর ক্রেডিট শেষ হয়ে গেলে কী হবে?",
        a: "পরের মাসে নতুন ক্রেডিট আসে। তার আগে বেশি লাগলে Standard থেকে Pro-তে যাওয়া যায়।",
        lang: "bn",
      },
    ],
    source: { label: "Runway's pricing page", url: "https://runway.com/pricing" },
    checkedOn: "30 December 2026",
  },
  {
    path: "/google-ai-price-bangladesh",
    heading: "Google AI Pro and Ultra Price in Bangladesh",
    title: "Google AI Pro, Ultra & Plus Price in Bangladesh | AIPT",
    description:
      "Current AIPT prices in BDT for Google AI Plus, Pro and Ultra (Gemini), what each plan gives, and how to pay from Bangladesh with bKash or Nagad.",
    bnHeading: "বাংলাদেশে Google AI Pro আর Ultra-এর দাম",
    bnIntro:
      "আগের Gemini Advanced-এর কাজ এখন Google AI Pro প্ল্যানে হয়। সাধারণ কাজে Plus, নিয়মিত কাজ আর বেশি স্টোরেজে Pro, আর প্রতিদিন ভিডিও বা ভারী কাজে Ultra নিন। প্ল্যান চালু হয় আপনার নিজের Google অ্যাকাউন্টে।",
    plans: [
      {
        slug: "google-ai-plus",
        en: "2x the Gemini usage of the free plan, 200 Flow credits a month for video and 400 GB of storage.",
        bn: "Free প্ল্যানের ২ গুণ Gemini ব্যবহার, ভিডিওর জন্য মাসে ২০০ Flow ক্রেডিট আর ৪০০ GB স্টোরেজ।",
      },
      {
        slug: "google-ai-pro",
        en: "4x the usage of the free plan, 1,000 Flow credits a month and 5 TB of storage. For study, office work and regular creators.",
        bn: "Free প্ল্যানের ৪ গুণ ব্যবহার, মাসে ১,০০০ Flow ক্রেডিট আর ৫ TB স্টোরেজ। পড়াশোনা, অফিস আর নিয়মিত কনটেন্টের জন্য।",
      },
      {
        slug: "google-ai-ultra-5x",
        en: "5x the usage of Pro, 10,000 Flow credits a month and at least 20 TB of storage. For daily video and heavy work.",
        bn: "Pro-এর ৫ গুণ ব্যবহার, মাসে ১০,০০০ Flow ক্রেডিট আর কমপক্ষে ২০ TB স্টোরেজ। প্রতিদিন ভিডিও আর ভারী কাজের জন্য।",
      },
      {
        slug: "google-ai-ultra-20x",
        en: "20x the usage of Pro and 25,000 Flow credits a month. For studios and teams that produce video every day.",
        bn: "Pro-এর ২০ গুণ ব্যবহার আর মাসে ২৫,০০০ Flow ক্রেডিট। যে স্টুডিও প্রতিদিন ভিডিও বানায়।",
      },
    ],
    questions: [
      HOW_TO_PAY,
      {
        q: "Can I buy Google AI directly from Google in Bangladesh?",
        a: "Yes. Google sells these plans in Bangladesh itself, and with a card that works for online payment you can buy there. AIPT is for people who want to pay by bKash, Nagad or bank and get help choosing and activating the plan.",
      },
      {
        q: "Is Google AI Pro the same as Gemini Advanced?",
        a: "Google AI Pro is the plan that replaced Gemini Advanced. It includes higher Gemini limits, video credits in Flow and Google One storage.",
      },
      {
        q: "Google AI Pro কি আমার নিজের Gmail-এ চালু হবে?",
        a: "হ্যাঁ, আপনার নিজের Google অ্যাকাউন্টে চালু হবে। AIPT আপনার পাসওয়ার্ড চায় না। টাকা দেওয়ার আগে WhatsApp-এ দাম আর চালু করার নিয়ম জেনে নিন।",
        lang: "bn",
      },
    ],
    source: { label: "Google's plan page for Bangladesh", url: "https://gemini.google/bd/subscriptions/" },
    checkedOn: "30 December 2026",
  },
];

export const PRICE_GUIDE_BY_PATH: ReadonlyMap<string, PriceGuide> = new Map(PRICE_GUIDES.map((guide) => [guide.path, guide]));

export type PricedPlan = { slug: string; name: string; price_bdt: number };

/** The guide's plans that are on sale now, in guide order. A plan without a live row is left out, never guessed. */
export function pricedPlans(
  guide: PriceGuide,
  products: ReadonlyArray<{ name: string; price_bdt: number; slug?: string }>,
): Array<PriceGuidePlan & PricedPlan> {
  return guide.plans.flatMap((plan) => {
    const product = products.find((p) => p.slug === plan.slug);
    return product ? [{ ...plan, name: product.name, price_bdt: product.price_bdt }] : [];
  });
}

/** One quotable sentence with every current price, e.g. "At AIPT, ChatGPT Go Personal is ৳1,299 and …". */
export function priceSentence(plans: readonly PricedPlan[]): string | undefined {
  if (plans.length === 0) return undefined;
  const parts = plans.map((plan) => `${plan.name} is ৳${plan.price_bdt.toLocaleString("en-US")}`);
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `At AIPT, ${list}, paid in BDT.`;
}
