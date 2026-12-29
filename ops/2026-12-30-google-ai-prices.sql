-- Google AI prices for Bangladesh: Ultra 5x 16,790 -> 10,990 BDT, and Google AI Plus added at 990 BDT.
-- NOT approved by being in this file. Run it on production only after the owner's yes, together with the
-- release that carries the same prices in functions/lib/commercial-policy.ts. Until both sides agree, the
-- site hides the two plans (a price that does not match the policy is never shown), so the order is safe.
-- Safe to run twice. To go back: ops/2026-12-30-google-ai-prices-undo.sql with the previous release.
UPDATE products SET price_bdt = 10990, original_price_bdt = NULL, updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER)
WHERE name = 'Google AI Ultra 5x Personal' AND price_bdt = 16790;

INSERT INTO products (name, description, price_bdt, original_price_bdt, category_id, image_url, features, duration_days, is_active, is_featured, stock_count, order_count, slug, sku, short_description, plan_type, delivery_type, commercial_state, sort_order, seo_index, updated_at)
SELECT 'Google AI Plus Personal', 'Google AI Plus is a paid Google AI plan. AIPT takes payment in BDT and confirms the activation method for your own account on WhatsApp. Features, limits and availability follow Google''s current terms for this plan.', 990, NULL, 1, NULL, '["Activated on your own account","Monthly plan, paid in BDT","Usage limits follow the provider''s current terms"]', 30, 1, 0, 100, 0, 'google-ai-plus', 'AIPT-GOOGLE-AI-PLUS', 'Google AI Plus on your own account, paid in BDT through AIPT.', 'monthly', 'customer_account_activation', 'CUSTOMER_OWNED', 1093, 1, CAST(unixepoch('subsec') * 1000 AS INTEGER)
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Google AI Plus Personal' OR slug = 'google-ai-plus' OR sku = 'AIPT-GOOGLE-AI-PLUS');

-- After an undo the row is still there but switched off: switch it on again.
UPDATE products SET price_bdt = 990, is_active = 1, commercial_state = 'CUSTOMER_OWNED', seo_index = 1, updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER)
WHERE name = 'Google AI Plus Personal';
