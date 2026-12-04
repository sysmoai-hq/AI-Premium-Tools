import { SITE_URL } from "@/config/site";

// The one Organization node lives statically in index.html under this @id.
// Page-level JSON-LD refers to it instead of repeating a second Organization.
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export const organizationRef = { "@id": ORGANIZATION_ID } as const;

// Product brand = the AI provider that makes the tool, not AIPT (AIPT is the seller).
// Matched on the start of the product name; order matters only where prefixes overlap.
const PROVIDER_BRANDS: ReadonlyArray<readonly [prefix: string, brand: string]> = [
  ["ChatGPT", "OpenAI"],
  ["Claude", "Anthropic"],
  ["Google AI", "Google"],
  ["Gemini", "Google"],
  ["Perplexity", "Perplexity"],
  ["SuperGrok", "xAI"],
  ["Grok", "xAI"],
  ["Midjourney", "Midjourney"],
  ["Ideogram", "Ideogram"],
  ["Runway", "Runway"],
  ["ElevenLabs", "ElevenLabs"],
  ["Suno", "Suno"],
  ["GitHub Copilot", "GitHub"],
  ["Cursor", "Anysphere"],
  ["Replit", "Replit"],
];

/** Provider brand for a product name, or null when the provider is not known. */
export function providerBrand(productName: string | null | undefined): string | null {
  const name = (productName ?? "").trim().toLowerCase();
  if (!name) return null;
  for (const [prefix, brand] of PROVIDER_BRANDS) {
    const p = prefix.toLowerCase();
    if (name === p || (name.startsWith(p) && !/[a-z0-9]/.test(name.charAt(p.length)))) return brand;
  }
  return null;
}
