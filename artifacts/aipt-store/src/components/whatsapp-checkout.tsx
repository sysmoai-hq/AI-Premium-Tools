import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { CartItem } from "@/hooks/use-cart";
import { WHATSAPP_HOURS } from "@/config/contact";
import { newOrderRef, whatsappOrderUrl } from "@/lib/whatsapp-order";

/** Checkout while on-site ordering is on hold: no payment is asked for before AIPT has replied. */
export function WhatsAppCheckout({ items, total }: { items: CartItem[]; total: number }) {
  const [ref] = useState(() => newOrderRef());

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <Link href="/cart">
        <Button variant="ghost" className="mb-6 -ml-2" data-testid="btn-back-cart">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Cart
        </Button>
      </Link>
      <h1 className="text-4xl font-bold mb-3" style={{ fontFamily: "Outfit, sans-serif" }}>Order on WhatsApp</h1>
      <p className="text-muted-foreground mb-6">
        Send this order to AIPT. We confirm the price and activation method first, then tell you how to pay. Please don't send money before we reply.
      </p>
      <Card>
        <CardContent className="p-6">
          <div className="space-y-3">
            {items.map(item => (
              <div key={item.productId} className="flex justify-between gap-3 text-sm">
                <span>{item.name} ×{item.quantity}</span>
                <span className="font-medium shrink-0">৳{(item.price_bdt * item.quantity).toLocaleString("en-US")}</span>
              </div>
            ))}
          </div>
          <Separator className="my-4" />
          <div className="flex justify-between font-black text-xl">
            <span>Total</span>
            <span className="text-primary" data-testid="text-checkout-total">৳{total.toLocaleString("en-US")}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Order ref: <span data-testid="text-order-ref">{ref}</span>
          </p>
          <a
            href={whatsappOrderUrl(items, total, ref)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 flex items-center justify-center gap-2 w-full h-14 rounded-lg text-white font-bold"
            style={{ background: "linear-gradient(135deg, #25d366, #128c7e)" }}
            data-testid="btn-whatsapp-order"
          >
            <MessageCircle className="h-5 w-5" /> Send order on WhatsApp
          </a>
          <p className="text-center text-xs text-muted-foreground mt-3">{WHATSAPP_HOURS}</p>
        </CardContent>
      </Card>
    </div>
  );
}
