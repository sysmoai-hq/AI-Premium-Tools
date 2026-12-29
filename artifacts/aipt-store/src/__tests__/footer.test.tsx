// The footer must not collect email addresses while nothing stores them or sends anything.
import { expect, test, vi } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import Footer from "../components/footer";

vi.mock("@workspace/api-client-react", () => ({ useListCategories: () => ({ data: [] }) }));
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

test("the footer has no sign-up form and keeps its links", async () => {
  const page = document.createElement("div");
  await act(async () => createRoot(page).render(<Footer />));
  expect(page.querySelector("form, input")).toBeNull();
  expect(page.textContent).not.toMatch(/weekly AI deals|unsubscribe/i);
  expect(page.querySelector('[data-testid="link-social-facebook"]')).not.toBeNull();
  expect(page.querySelector('a[href="/products"]')).not.toBeNull();
});
