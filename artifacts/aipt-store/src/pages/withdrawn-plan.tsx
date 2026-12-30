import { Link } from "wouter";
import { useListProducts } from "@workspace/api-client-react";
import { useSeo } from "@/hooks/use-seo";
import { SITE_URL } from "@/config/site";
import { WHATSAPP_URL } from "@/config/contact";
import { type WithdrawnPlan, withdrawnHeading, withdrawnSeo } from "../../../../functions/lib/withdrawn-plans";

/** The old address of a plan its maker stopped selling: what happened, and what is on sale instead. No price, no order button. */
export default function WithdrawnPlanPage({ plan }: { plan: WithdrawnPlan }) {
  const { data: products = [] } = useListProducts({ is_active: true });
  const alternatives = plan.alternatives.flatMap((slug) => products.filter((product) => product.slug === slug));
  useSeo({ ...withdrawnSeo(plan), canonical: `${SITE_URL}/products/${plan.slug}` });

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 md:py-14">
      <h1 className="text-3xl font-black mb-4" data-testid="text-withdrawn">{withdrawnHeading(plan)}</h1>
      <p className="mb-3">{plan.en}</p>
      <p className="mb-8 text-muted-foreground" lang="bn">{plan.bn}</p>
      {alternatives.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-bold mb-3">Plans you can order today</h2>
          <ul className="space-y-2">
            {alternatives.map((product) => (
              <li key={product.id} data-testid={`alternative-${product.slug}`}>
                <Link href={`/products/${product.slug}`} className="font-semibold text-primary underline">{product.name}</Link>
                {" "}৳{product.price_bdt.toLocaleString("en-US")}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mb-6">
        Not sure which one fits?{" "}
        <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline">Ask AIPT on WhatsApp</a>.
      </p>
      <p className="text-xs text-muted-foreground">
        Read on {plan.checkedOn} from{" "}
        <a href={plan.source.url} target="_blank" rel="noopener noreferrer" className="underline">{plan.source.label}</a>.
      </p>
    </div>
  );
}
