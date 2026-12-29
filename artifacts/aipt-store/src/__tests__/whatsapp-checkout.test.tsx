// While on-site ordering is on hold, checkout must never ask for money: it hands the order to WhatsApp.
import { afterEach, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BKASH_NUMBER, WHATSAPP_URL } from "../config/contact";
import { newOrderRef, whatsappOrderMessage } from "../lib/whatsapp-order";
import Checkout from "../pages/checkout";

vi.mock("@workspace/api-client-react", () => ({
  useCreateCustomer: () => ({ mutateAsync: vi.fn() }),
  useCreateOrder: () => ({ mutateAsync: vi.fn() }),
}));

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const ITEMS = [
  { productId: 1, name: "ChatGPT Plus Personal", price_bdt: 3390, quantity: 2 },
  { productId: 2, name: "ChatGPT Go Personal", price_bdt: 1299, quantity: 1 },
];
let root: Root | undefined;

async function renderCheckout() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root!.render(<Checkout items={ITEMS} total={8079} onClearCart={() => {}} />));
  return container;
}

afterEach(async () => {
  await act(async () => root?.unmount());
  document.body.innerHTML = "";
  vi.unstubAllEnvs();
});

test("on hold: no payment number or transaction field, and the WhatsApp link carries the whole order", async () => {
  const page = await renderCheckout();
  expect(page.textContent).not.toContain(BKASH_NUMBER);
  expect(page.querySelector('[data-testid="input-payment-ref"]')).toBeNull();
  expect(page.querySelector('[data-testid="btn-place-order"]')).toBeNull();

  const link = page.querySelector<HTMLAnchorElement>('[data-testid="btn-whatsapp-order"]')!;
  expect(link.href.startsWith(`${WHATSAPP_URL}?text=`)).toBe(true);
  const message = new URL(link.href).searchParams.get("text")!;
  const ref = page.querySelector('[data-testid="text-order-ref"]')!.textContent!;
  expect(ref).toMatch(/^WEB-\d{4}-[A-Z2-9]{4}$/);
  for (const part of ["ChatGPT Plus Personal x2: ৳6,780", "ChatGPT Go Personal x1: ৳1,299", "Total: ৳8,079", ref]) {
    expect(message).toContain(part);
  }
});

test("open: the full checkout form is still there", async () => {
  vi.stubEnv("VITE_COMMERCE_ENABLED", "true");
  const page = await renderCheckout();
  expect(page.querySelector('[data-testid="btn-place-order"]')).not.toBeNull();
  expect(page.querySelector('[data-testid="btn-whatsapp-order"]')).toBeNull();
});

test("the order reference is dated and the message says not to expect payment first", () => {
  expect(newOrderRef(new Date(2026, 11, 29), () => 0)).toBe("WEB-1229-AAAA");
  expect(whatsappOrderMessage(ITEMS, 8079, "WEB-1229-AAAA")).toContain("before I pay");
});

test("the pages around the order do not say the activation method is confirmed after payment", () => {
  for (const file of ["components/navbar.tsx", "components/footer.tsx", "components/trust-badges-row.tsx", "pages/cart.tsx", "pages/checkout.tsx", "pages/home.tsx", "pages/products.tsx", "pages/product-detail.tsx"]) {
    const source = readFileSync(resolve(process.cwd(), "src", file), "utf8");
    expect(source, file).not.toMatch(/confirmed after payment(?! based)|activation method after payment|after payment verification, AIPT/i);
  }
});
