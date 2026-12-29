import { WHATSAPP_URL } from "@/config/contact";
import type { CartItem } from "@/hooks/use-cart";

/**
 * On-site ordering is on hold on the server (COMMERCE_ENABLED in functions/_middleware.ts), so
 * the checkout form would ask for a payment and then be refused. Until both this build flag and
 * the server flag are switched on, checkout hands the order to WhatsApp instead.
 */
export function onSiteOrdersOpen(): boolean {
  return import.meta.env.VITE_COMMERCE_ENABLED === "true";
}

/** Short reference the customer sends with the order, e.g. "WEB-1229-K7QX". It holds no personal data. */
export function newOrderRef(now: Date = new Date(), random: () => number = Math.random): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I
  const code = Array.from({ length: 4 }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");
  const day = `${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  return `WEB-${day}-${code}`;
}

export function whatsappOrderMessage(items: CartItem[], total: number, ref: string): string {
  return [
    "Hi AIPT, I want to order:",
    ...items.map((item) => `- ${item.name} x${item.quantity}: ৳${(item.price_bdt * item.quantity).toLocaleString("en-US")}`),
    `Total: ৳${total.toLocaleString("en-US")}`,
    `Order ref: ${ref}`,
    "Please confirm the price and activation before I pay.",
  ].join("\n");
}

export function whatsappOrderUrl(items: CartItem[], total: number, ref: string): string {
  return `${WHATSAPP_URL}?text=${encodeURIComponent(whatsappOrderMessage(items, total, ref))}`;
}
