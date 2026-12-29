-- Takes back ops/2026-12-30-google-ai-prices.sql. The Plus row is switched off, not deleted, so order history stays whole.
UPDATE products SET price_bdt = 16790, updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER)
WHERE name = 'Google AI Ultra 5x Personal' AND price_bdt = 10990;
UPDATE products SET is_active = 0, commercial_state = 'HOLD', seo_index = 0, updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER)
WHERE name = 'Google AI Plus Personal';
