-- AIPT Commercial Truth v2 — approved 2026-09-17
--
-- REFERENCE / RECOVERY SQL ONLY.
-- Runtime commercial truth is enforced by:
--   ops/aipt-pricing-v2.json
--   functions/lib/commercial-policy.ts
--   functions/_middleware.ts
-- Production normalization is performed through the isolated Pages-bound
-- function in scripts/ops/aipt-commercial-v2-pages-function.ts so that the
-- same policy module governs D1 normalization and checkout.
--
-- This file remains idempotent for emergency/manual recovery and MUST be kept
-- in parity with the runtime policy. Legacy rows are retained for audit/history.

-- Default deny every row first. Credential-shared rows are prohibited and
-- non-indexed; all other unmapped rows are held for current verification.
UPDATE products
SET
  is_active = 0,
  is_featured = 0,
  stock_count = 0,
  commercial_state = CASE
    WHEN lower(name) LIKE '%shared%' THEN 'PROHIBITED'
    ELSE 'HOLD'
  END,
  seo_index = CASE
    WHEN lower(name) LIKE '%shared%' THEN 0
    ELSE seo_index
  END,
  updated_at = CAST(unixepoch('subsec') * 1000 AS INTEGER);

-- Active rows use evidence-safe generic copy; provider feature details stay out
-- of D1 commercial copy unless separately verified.

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=3390, original_price_bdt=NULL, is_active=1, is_featured=1, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'ChatGPT Plus%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=1299, original_price_bdt=NULL, is_active=1, is_featured=1, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'ChatGPT Go%Personal%';

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=3390, original_price_bdt=NULL, is_active=1, is_featured=1, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Claude Pro%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=16790, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Claude Max 5x%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=33590, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Claude Max 20x%Personal%';
UPDATE products SET name='Claude Team Standard — Workspace Seat', description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=4290, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='AUTHORIZED_SEAT', plan_type='monthly', delivery_type='provider_workspace_seat', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Claude Team%Seat%';

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=3390, original_price_bdt=NULL, is_active=1, is_featured=1, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Google AI Pro%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=5090, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'SuperGrok%Personal%' AND name NOT LIKE '%Lite%';

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=3390, original_price_bdt=NULL, is_active=1, is_featured=1, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Perplexity Pro%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=33590, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Perplexity Max%Personal%';

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=5090, original_price_bdt=NULL, is_active=1, is_featured=1, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Midjourney Standard%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=10090, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Midjourney Pro%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=20190, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Midjourney Mega%Personal%';

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=3390, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Ideogram Plus%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=10090, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Ideogram Pro%Personal%';

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=2690, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Runway Standard%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=5890, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Runway Pro%Personal%';

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=1390, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'ElevenLabs Starter%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=3690, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'ElevenLabs Creator%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=16690, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'ElevenLabs Pro%Personal%';

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=1990, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Suno AI Pro%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=5090, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Suno AI Premier%Personal%';

UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=1990, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'GitHub Copilot Pro%Personal%' AND name NOT LIKE '%Pro+%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=6590, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'GitHub Copilot Pro+%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=3390, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Cursor Pro%Personal%' AND name NOT LIKE '%Pro+%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=10090, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Cursor Pro+%Personal%';
UPDATE products SET description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.', price_bdt=3390, original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100, commercial_state='CUSTOMER_OWNED', plan_type='monthly', delivery_type='customer_account_activation', seo_index=1, updated_at=CAST(unixepoch('subsec')*1000 AS INTEGER) WHERE name LIKE 'Replit Core%Personal%';

-- Catalog additions approved 2026-12-14 (rows are created by d1/migrations/0003_catalog_add_missing_tools_20261214.sql).
-- One statement keeps this file under the D1 statement-size limit.
UPDATE products SET
  description='AIPT approved direct-sale plan with current BDT pricing and provider-compatible activation. Provider features, limits, taxes and availability follow the provider''s current terms.',
  price_bdt=CASE name
    WHEN '3D AI Studio Basic Personal' THEN 3290
    WHEN 'Abacus.AI ChatLLM Personal' THEN 1990
    WHEN 'AdCreative.ai Starter Personal' THEN 6590
    WHEN 'AdCreative.ai Professional Personal' THEN 41790
    WHEN 'Adobe Creative Cloud Photography 1 TB Personal' THEN 3390
    WHEN 'Adobe Creative Cloud Standard Personal' THEN 9290
    WHEN 'Adobe Express Premium Personal' THEN 1990
    WHEN 'Adobe Firefly Standard Personal' THEN 1990
    WHEN 'Adobe Firefly Pro Personal' THEN 3390
    WHEN 'Ahrefs Starter Personal' THEN 4890
    WHEN 'Ahrefs Lite Personal' THEN 21690
    WHEN 'Ahrefs Standard Personal' THEN 41790
    WHEN 'AiPPT Plus Personal' THEN 1790
    WHEN 'Airtable Business — Workspace Seat' THEN 7590
    WHEN 'Akool Starter Personal' THEN 2290
    WHEN 'Akool Pro Personal' THEN 5090
    WHEN 'Akool Pro Max Personal' THEN 9890
    WHEN 'Alibaba Cloud Model Studio Token Plan Lite Personal' THEN 1390
    WHEN 'Amazon Q Developer Pro Personal' THEN 3290
    WHEN 'Animoto Basic Personal' THEN 3290
    WHEN 'AnswerThePublic Starter Personal' THEN 1990
    WHEN 'AnySpeech Basic Personal' THEN 1990
    WHEN 'Anyword Starter Personal' THEN 8290
    WHEN 'Argil Pro Personal' THEN 8390
    WHEN 'Artbreeder Starter Personal' THEN 1790
    WHEN 'Arthize Pro Personal' THEN 1390
    WHEN 'Arvow Solo Personal' THEN 11590
    WHEN 'Augment Code Standard Personal' THEN 3390
    WHEN 'Auphonic S Personal' THEN 2390
    WHEN 'AutoGPT Pro Personal' THEN 8390
    WHEN 'Bardeen Basic Personal' THEN 1990
    WHEN 'Base44 Starter Personal' THEN 3390
    WHEN 'Beautiful.ai Pro Personal' THEN 7590
    WHEN 'Bolt Pro Personal' THEN 4290
    WHEN 'Bolt Teams — Workspace Seat' THEN 5090
    WHEN 'Boomy Creator Personal' THEN 1990
    WHEN 'Brain.fm Monthly Personal' THEN 2690
    WHEN 'CapCut Pro Personal' THEN 2290
    WHEN 'CapCut Standard Personal' THEN 1990
    WHEN 'Captions Frontier Personal' THEN 11790
    WHEN 'Captions Basic Personal' THEN 1990
    WHEN 'Cartesia Pro Personal' THEN 1290
    WHEN 'Cartesia Startup Personal' THEN 8290
    WHEN 'Cartesia Scale Personal' THEN 50190
    WHEN 'Chatbase Hobby Personal' THEN 6790
    WHEN 'ChatHub Pro Personal' THEN 3290
    WHEN 'Choppity Starter Personal' THEN 4090
    WHEN 'Civitai Bronze Personal' THEN 1990
    WHEN 'Civitai Silver Personal' THEN 4290
    WHEN 'Civitai Gold Personal' THEN 8390
    WHEN 'Claid.ai Essentials Personal' THEN 2690
    WHEN 'Cleanvoice 10 Hours Personal' THEN 2090
    WHEN 'ClickUp Core Personal' THEN 2290
    WHEN 'ClickUp Unlimited Personal' THEN 1590
    WHEN 'ClickUp Business — Workspace Seat' THEN 2290
    WHEN 'Clipdrop Pro Personal' THEN 2690
    WHEN 'Colossyan Professional Personal' THEN 14990
    WHEN 'Consensus Pro Personal' THEN 3390
    WHEN 'Consensus Deep Personal' THEN 10990
    WHEN 'Copy.ai Chat Personal' THEN 4890
    WHEN 'Copyleaks Personal' THEN 2990
    WHEN 'D-ID Lite Personal' THEN 1390
    WHEN 'D-ID Pro Personal' THEN 4890
    WHEN 'D-ID Advanced Personal' THEN 32890
    WHEN 'Decktopus Pro Personal' THEN 4190
    WHEN 'DeepL Individual Personal' THEN 2090
    WHEN 'DeepMotion Starter Personal' THEN 2690
    WHEN 'Descript Pro Personal' THEN 2290
    WHEN 'Descript Hobbyist Personal' THEN 4090
    WHEN 'Descript Creator Personal' THEN 5890
    WHEN 'Designs.ai Go Personal' THEN 1990
    WHEN 'Designs.ai Plus Personal' THEN 6590
    WHEN 'Designs.ai Pro Personal' THEN 13290
    WHEN 'Devin Pro Personal' THEN 3390
    WHEN 'Devin Max Personal' THEN 33590
    WHEN 'Dify Professional Personal' THEN 9890
    WHEN 'DocsBot Personal' THEN 8290
    WHEN 'Dubverse Pro Personal' THEN 3090
    WHEN 'Elai.io Creator Personal' THEN 4890
    WHEN 'Fathom Premium Personal' THEN 3390
    WHEN 'Figma Collab — Workspace Seat' THEN 1290
    WHEN 'Figma Dev — Workspace Seat' THEN 2690
    WHEN 'Filmora Basic Personal' THEN 1990
    WHEN 'Fireflies.ai Pro Personal' THEN 3090
    WHEN 'Fireflies.ai Business — Workspace Seat' THEN 4890
    WHEN 'Flowise Starter Personal' THEN 5890
    WHEN 'Flowise Pro Personal' THEN 10990
    WHEN 'Fotor Pro Personal' THEN 1790
    WHEN 'Frase Starter Personal' THEN 8290
    WHEN 'Frase Professional Personal' THEN 21690
    WHEN 'Frase Scale Personal' THEN 50190
    WHEN 'Genspark Plus Personal' THEN 4190
    WHEN 'Genspark Pro Personal' THEN 41990
    WHEN 'Google AI Plus Personal' THEN 990
    WHEN 'Google AI Ultra 5x Personal' THEN 10990
    WHEN 'Google AI Ultra 20x Personal' THEN 33590
    WHEN 'Google Workspace Business Starter — Workspace Seat' THEN 1790
    WHEN 'Google Workspace Business Standard — Workspace Seat' THEN 2590
    WHEN 'Granola Business — Workspace Seat' THEN 2590
    WHEN 'Gumloop Pro Personal' THEN 6290
    WHEN 'Hailuo AI Pro Personal' THEN 9290
    WHEN 'Hailuo AI Master Personal' THEN 20190
    WHEN 'HeyGen Creator Personal' THEN 4890
    WHEN 'Higgsfield Basic Personal' THEN 1790
    WHEN 'Hootsuite Standard Annual Personal' THEN 199190
    WHEN 'HubSpot Starter Customer Platform Personal' THEN 3390
    WHEN 'HyperWrite Premium Personal' THEN 3390
    WHEN 'HyperWrite Ultra Personal' THEN 7590
    WHEN 'invideo AI Basic Personal' THEN 1790
    WHEN 'invideo AI Pro Personal' THEN 5090
    WHEN 'invideo AI Ultra Personal' THEN 13490
    WHEN 'Jasper Creator Personal' THEN 6590
    WHEN 'Jasper Pro Personal' THEN 11590
    WHEN 'Jenni AI Plus Personal' THEN 5090
    WHEN 'Jenni AI Pro Personal' THEN 12290
    WHEN 'JetBrains AI Pro Personal' THEN 1990
    WHEN 'JetBrains AI Ultimate Personal' THEN 5090
    WHEN 'Julius AI Plus Personal' THEN 3390
    WHEN 'Julius AI Pro Personal' THEN 7590
    WHEN 'Kagi Starter Personal' THEN 1290
    WHEN 'Kimi Plus Personal' THEN 3290
    WHEN 'Krisp Core Personal' THEN 2790
    WHEN 'Krisp Advanced Personal' THEN 5090
    WHEN 'LALAL.AI Lite Personal' THEN 1990
    WHEN 'Leonardo.Ai Essential Personal' THEN 2290
    WHEN 'Leonardo.Ai Premium Personal' THEN 5090
    WHEN 'Adobe Lightroom Personal' THEN 2290
    WHEN 'Lindy Team — Workspace Seat' THEN 5090
    WHEN 'LM Studio Bionic+ Personal' THEN 3390
    WHEN 'Loom Business — Workspace Seat' THEN 3090
    WHEN 'Loom Business plus AI — Workspace Seat' THEN 4090
    WHEN 'Lovable Lite Personal' THEN 1290
    WHEN 'Lovable Pro 100 Credits Personal' THEN 4290
    WHEN 'Lovable Business — Workspace Seat' THEN 8390
    WHEN 'LTX Studio Lite Personal' THEN 2690
    WHEN 'LTX Studio Standard Personal' THEN 5890
    WHEN 'LTX Studio Pro Personal' THEN 20990
    WHEN 'Mailchimp Essentials Personal' THEN 2390
    WHEN 'Make Pro Personal' THEN 2790
    WHEN 'Make Teams — Workspace Seat' THEN 4890
    WHEN 'Manus Max Personal' THEN 33590
    WHEN 'Manus Team — Workspace Seat' THEN 3390
    WHEN 'Manus Pro 4000 Credits Personal' THEN 3390
    WHEN 'Manus Customizable Personal' THEN 6790
    WHEN 'MeetGeek Pro Personal' THEN 2790
    WHEN 'MeetGeek Business — Workspace Seat' THEN 4590
    WHEN 'Meta One Core Personal' THEN 1690
    WHEN 'Microsoft 365 Premium Personal' THEN 3390
    WHEN 'Microsoft 365 Family Personal' THEN 2390
    WHEN 'Miro Business — Workspace Seat' THEN 3390
    WHEN 'Monica Max Personal' THEN 4190
    WHEN 'Monica Ultra Personal' THEN 16790
    WHEN 'Moz Pro Standard Personal' THEN 16690
    WHEN 'Moz Pro Medium Personal' THEN 30090
    WHEN 'Moz Pro Large Personal' THEN 50190
    WHEN 'Murf AI Creator Personal' THEN 4890
    WHEN 'MusicGPT Plus Personal' THEN 2290
    WHEN 'MusicGPT Pro Personal' THEN 3690
    WHEN 'Napkin AI Plus Personal' THEN 2290
    WHEN 'Napkin AI Pro Personal' THEN 5090
    WHEN 'Notion Plus Personal' THEN 2290
    WHEN 'Notion Business with Notion AI — Workspace Seat' THEN 4090
    WHEN 'Ocoya Team — Workspace Seat' THEN 18990
    WHEN 'Ocoya Agency — Workspace Seat' THEN 47690
    WHEN 'Ollama Pro Personal' THEN 3390
    WHEN 'OpusClip Starter Personal' THEN 2690
    WHEN 'OpusClip Pro Personal' THEN 4890
    WHEN 'Otter.ai Pro Personal' THEN 2990
    WHEN 'Paperguide Plus Personal' THEN 2790
    WHEN 'Paperguide Pro Personal' THEN 6590
    WHEN 'Photoroom Pro Personal' THEN 2390
    WHEN 'Photoroom Max Personal' THEN 5890
    WHEN 'Photoroom Ultra Personal' THEN 16690
    WHEN 'Pictory Starter Personal' THEN 4890
    WHEN 'Pitch Plus Personal' THEN 2290
    WHEN 'Pitch Plus Annual Personal' THEN 20190
    WHEN 'Pixlr Plus Personal' THEN 890
    WHEN 'PixVerse Standard Personal' THEN 1990
    WHEN 'PixVerse Pro Personal' THEN 5090
    WHEN 'PixVerse Premium Personal' THEN 10090
    WHEN 'Plus AI Basic Personal' THEN 2690
    WHEN 'Plus AI Pro Personal' THEN 4290
    WHEN 'Plus AI Max Personal' THEN 40290
    WHEN 'Poe 10K Points per Day Personal' THEN 1290
    WHEN 'Poe 660K Points per Month Personal' THEN 3390
    WHEN 'Poe 1.65M Points per Month Personal' THEN 8390
    WHEN 'Polymer Starter Personal' THEN 8390
    WHEN 'Predis.ai Core Personal' THEN 5390
    WHEN 'Predis.ai Rise Personal' THEN 13290
    WHEN 'Qodo Pro Team — Workspace Seat' THEN 5090
    WHEN 'Quizlet Plus Personal' THEN 1690
    WHEN 'Read AI Pro Personal' THEN 3390
    WHEN 'Read AI Enterprise — Workspace Seat' THEN 4990
    WHEN 'Recraft Basic Personal' THEN 2290
    WHEN 'Recraft Pro Personal' THEN 3390
    WHEN 'Relevance AI Pro Personal' THEN 4890
    WHEN 'Rytr Lite Personal' THEN 1790
    WHEN 'Rytr Pro Personal' THEN 8290
    WHEN 'SciSpace Premium Personal' THEN 3390
    WHEN 'SciSpace Advanced Personal' THEN 15090
    WHEN 'SciSpace Max Personal' THEN 33590
    WHEN 'SE Ranking Core Personal' THEN 21690
    WHEN 'SE Ranking Growth Personal' THEN 46790
    WHEN 'Semrush SEO Classic Pro Personal' THEN 23390
    WHEN 'Simplified Pro Personal' THEN 4890
    WHEN 'Simplified Business — Workspace Seat' THEN 13290
    WHEN 'Simplified Growth Personal' THEN 33390
    WHEN 'SlidesAI Pro Personal' THEN 2290
    WHEN 'SlidesAI Premium Personal' THEN 4290
    WHEN 'Soundraw Creator Personal' THEN 1990
    WHEN 'Soundraw Artist Starter Personal' THEN 3390
    WHEN 'Soundraw Artist Pro Personal' THEN 5090
    WHEN 'Speechify Premium Personal' THEN 4890
    WHEN 'Speechify Studio Starter Annual Personal' THEN 16790
    WHEN 'Stable Audio Solo Personal' THEN 2290
    WHEN 'Sudowrite Hobby & Student Personal' THEN 3290
    WHEN 'Sudowrite Professional Personal' THEN 4890
    WHEN 'Sudowrite Max Personal' THEN 9890
    WHEN 'Surfer SEO Discovery Personal' THEN 8290
    WHEN 'Tavus Starter Personal' THEN 3690
    WHEN 'TimeOS Pro Personal' THEN 4890
    WHEN 'TimeOS Max Personal' THEN 6590
    WHEN 'tl;dv Pro Personal' THEN 4890
    WHEN 'tl;dv Business — Workspace Seat' THEN 6590
    WHEN 'Udio Standard Personal' THEN 1990
    WHEN 'v0 Plus Personal' THEN 5090
    WHEN 'VEED Creator Personal' THEN 3390
    WHEN 'VEED Lite Personal' THEN 1990
    WHEN 'VEED Pro Personal' THEN 4090
    WHEN 'Vidu Standard Personal' THEN 1990
    WHEN 'Vidu Premium Personal' THEN 7290
    WHEN 'Vizard Creator Personal' THEN 4890
    WHEN 'Vizard Business — Workspace Seat' THEN 6590
    WHEN 'Wolfram|Alpha Pro Personal' THEN 1990
    WHEN 'Wolfram|Alpha Pro Premium Personal' THEN 2290
    WHEN 'Wordtune Advanced Personal' THEN 2590
    WHEN 'Writesonic Starter Personal' THEN 16690
    WHEN 'Yoodli Pro Personal' THEN 2090
  END,
  original_price_bdt=NULL, is_active=1, is_featured=0, stock_count=100,
  commercial_state=CASE WHEN name IN ('Airtable Business — Workspace Seat', 'Bolt Teams — Workspace Seat', 'ClickUp Business — Workspace Seat', 'Figma Collab — Workspace Seat', 'Figma Dev — Workspace Seat', 'Fireflies.ai Business — Workspace Seat', 'Google Workspace Business Starter — Workspace Seat', 'Google Workspace Business Standard — Workspace Seat', 'Granola Business — Workspace Seat', 'Lindy Team — Workspace Seat', 'Loom Business — Workspace Seat', 'Loom Business plus AI — Workspace Seat', 'Lovable Business — Workspace Seat', 'Make Teams — Workspace Seat', 'Manus Team — Workspace Seat', 'MeetGeek Business — Workspace Seat', 'Miro Business — Workspace Seat', 'Notion Business with Notion AI — Workspace Seat', 'Ocoya Team — Workspace Seat', 'Ocoya Agency — Workspace Seat', 'Qodo Pro Team — Workspace Seat', 'Read AI Enterprise — Workspace Seat', 'Simplified Business — Workspace Seat', 'tl;dv Business — Workspace Seat', 'Vizard Business — Workspace Seat') THEN 'AUTHORIZED_SEAT' ELSE 'CUSTOMER_OWNED' END,
  plan_type=CASE WHEN name IN ('Hootsuite Standard Annual Personal', 'Pitch Plus Annual Personal', 'Speechify Studio Starter Annual Personal') THEN 'yearly' ELSE 'monthly' END,
  delivery_type=CASE WHEN name IN ('Airtable Business — Workspace Seat', 'Bolt Teams — Workspace Seat', 'ClickUp Business — Workspace Seat', 'Figma Collab — Workspace Seat', 'Figma Dev — Workspace Seat', 'Fireflies.ai Business — Workspace Seat', 'Google Workspace Business Starter — Workspace Seat', 'Google Workspace Business Standard — Workspace Seat', 'Granola Business — Workspace Seat', 'Lindy Team — Workspace Seat', 'Loom Business — Workspace Seat', 'Loom Business plus AI — Workspace Seat', 'Lovable Business — Workspace Seat', 'Make Teams — Workspace Seat', 'Manus Team — Workspace Seat', 'MeetGeek Business — Workspace Seat', 'Miro Business — Workspace Seat', 'Notion Business with Notion AI — Workspace Seat', 'Ocoya Team — Workspace Seat', 'Ocoya Agency — Workspace Seat', 'Qodo Pro Team — Workspace Seat', 'Read AI Enterprise — Workspace Seat', 'Simplified Business — Workspace Seat', 'tl;dv Business — Workspace Seat', 'Vizard Business — Workspace Seat') THEN 'provider_workspace_seat' ELSE 'customer_account_activation' END,
  seo_index=1, updated_at=CAST(unixepoch('subsec') * 1000 AS INTEGER)
WHERE name IN (
  '3D AI Studio Basic Personal',
  'Abacus.AI ChatLLM Personal',
  'AdCreative.ai Starter Personal',
  'AdCreative.ai Professional Personal',
  'Adobe Creative Cloud Photography 1 TB Personal',
  'Adobe Creative Cloud Standard Personal',
  'Adobe Express Premium Personal',
  'Adobe Firefly Standard Personal',
  'Adobe Firefly Pro Personal',
  'Ahrefs Starter Personal',
  'Ahrefs Lite Personal',
  'Ahrefs Standard Personal',
  'AiPPT Plus Personal',
  'Airtable Business — Workspace Seat',
  'Akool Starter Personal',
  'Akool Pro Personal',
  'Akool Pro Max Personal',
  'Alibaba Cloud Model Studio Token Plan Lite Personal',
  'Amazon Q Developer Pro Personal',
  'Animoto Basic Personal',
  'AnswerThePublic Starter Personal',
  'AnySpeech Basic Personal',
  'Anyword Starter Personal',
  'Argil Pro Personal',
  'Artbreeder Starter Personal',
  'Arthize Pro Personal',
  'Arvow Solo Personal',
  'Augment Code Standard Personal',
  'Auphonic S Personal',
  'AutoGPT Pro Personal',
  'Bardeen Basic Personal',
  'Base44 Starter Personal',
  'Beautiful.ai Pro Personal',
  'Bolt Pro Personal',
  'Bolt Teams — Workspace Seat',
  'Boomy Creator Personal',
  'Brain.fm Monthly Personal',
  'CapCut Pro Personal',
  'CapCut Standard Personal',
  'Captions Frontier Personal',
  'Captions Basic Personal',
  'Cartesia Pro Personal',
  'Cartesia Startup Personal',
  'Cartesia Scale Personal',
  'Chatbase Hobby Personal',
  'ChatHub Pro Personal',
  'Choppity Starter Personal',
  'Civitai Bronze Personal',
  'Civitai Silver Personal',
  'Civitai Gold Personal',
  'Claid.ai Essentials Personal',
  'Cleanvoice 10 Hours Personal',
  'ClickUp Core Personal',
  'ClickUp Unlimited Personal',
  'ClickUp Business — Workspace Seat',
  'Clipdrop Pro Personal',
  'Colossyan Professional Personal',
  'Consensus Pro Personal',
  'Consensus Deep Personal',
  'Copy.ai Chat Personal',
  'Copyleaks Personal',
  'D-ID Lite Personal',
  'D-ID Pro Personal',
  'D-ID Advanced Personal',
  'Decktopus Pro Personal',
  'DeepL Individual Personal',
  'DeepMotion Starter Personal',
  'Descript Pro Personal',
  'Descript Hobbyist Personal',
  'Descript Creator Personal',
  'Designs.ai Go Personal',
  'Designs.ai Plus Personal',
  'Designs.ai Pro Personal',
  'Devin Pro Personal',
  'Devin Max Personal',
  'Dify Professional Personal',
  'DocsBot Personal',
  'Dubverse Pro Personal',
  'Elai.io Creator Personal',
  'Fathom Premium Personal',
  'Figma Collab — Workspace Seat',
  'Figma Dev — Workspace Seat',
  'Filmora Basic Personal',
  'Fireflies.ai Pro Personal',
  'Fireflies.ai Business — Workspace Seat',
  'Flowise Starter Personal',
  'Flowise Pro Personal',
  'Fotor Pro Personal',
  'Frase Starter Personal',
  'Frase Professional Personal',
  'Frase Scale Personal',
  'Genspark Plus Personal',
  'Genspark Pro Personal',
  'Google AI Plus Personal',
  'Google AI Ultra 5x Personal',
  'Google AI Ultra 20x Personal',
  'Google Workspace Business Starter — Workspace Seat',
  'Google Workspace Business Standard — Workspace Seat',
  'Granola Business — Workspace Seat',
  'Gumloop Pro Personal',
  'Hailuo AI Pro Personal',
  'Hailuo AI Master Personal',
  'HeyGen Creator Personal',
  'Higgsfield Basic Personal',
  'Hootsuite Standard Annual Personal',
  'HubSpot Starter Customer Platform Personal',
  'HyperWrite Premium Personal',
  'HyperWrite Ultra Personal',
  'invideo AI Basic Personal',
  'invideo AI Pro Personal',
  'invideo AI Ultra Personal',
  'Jasper Creator Personal',
  'Jasper Pro Personal',
  'Jenni AI Plus Personal',
  'Jenni AI Pro Personal',
  'JetBrains AI Pro Personal',
  'JetBrains AI Ultimate Personal',
  'Julius AI Plus Personal',
  'Julius AI Pro Personal',
  'Kagi Starter Personal',
  'Kimi Plus Personal',
  'Krisp Core Personal',
  'Krisp Advanced Personal',
  'LALAL.AI Lite Personal',
  'Leonardo.Ai Essential Personal',
  'Leonardo.Ai Premium Personal',
  'Adobe Lightroom Personal',
  'Lindy Team — Workspace Seat',
  'LM Studio Bionic+ Personal',
  'Loom Business — Workspace Seat',
  'Loom Business plus AI — Workspace Seat',
  'Lovable Lite Personal',
  'Lovable Pro 100 Credits Personal',
  'Lovable Business — Workspace Seat',
  'LTX Studio Lite Personal',
  'LTX Studio Standard Personal',
  'LTX Studio Pro Personal',
  'Mailchimp Essentials Personal',
  'Make Pro Personal',
  'Make Teams — Workspace Seat',
  'Manus Max Personal',
  'Manus Team — Workspace Seat',
  'Manus Pro 4000 Credits Personal',
  'Manus Customizable Personal',
  'MeetGeek Pro Personal',
  'MeetGeek Business — Workspace Seat',
  'Meta One Core Personal',
  'Microsoft 365 Premium Personal',
  'Microsoft 365 Family Personal',
  'Miro Business — Workspace Seat',
  'Monica Max Personal',
  'Monica Ultra Personal',
  'Moz Pro Standard Personal',
  'Moz Pro Medium Personal',
  'Moz Pro Large Personal',
  'Murf AI Creator Personal',
  'MusicGPT Plus Personal',
  'MusicGPT Pro Personal',
  'Napkin AI Plus Personal',
  'Napkin AI Pro Personal',
  'Notion Plus Personal',
  'Notion Business with Notion AI — Workspace Seat',
  'Ocoya Team — Workspace Seat',
  'Ocoya Agency — Workspace Seat',
  'Ollama Pro Personal',
  'OpusClip Starter Personal',
  'OpusClip Pro Personal',
  'Otter.ai Pro Personal',
  'Paperguide Plus Personal',
  'Paperguide Pro Personal',
  'Photoroom Pro Personal',
  'Photoroom Max Personal',
  'Photoroom Ultra Personal',
  'Pictory Starter Personal',
  'Pitch Plus Personal',
  'Pitch Plus Annual Personal',
  'Pixlr Plus Personal',
  'PixVerse Standard Personal',
  'PixVerse Pro Personal',
  'PixVerse Premium Personal',
  'Plus AI Basic Personal',
  'Plus AI Pro Personal',
  'Plus AI Max Personal',
  'Poe 10K Points per Day Personal',
  'Poe 660K Points per Month Personal',
  'Poe 1.65M Points per Month Personal',
  'Polymer Starter Personal',
  'Predis.ai Core Personal',
  'Predis.ai Rise Personal',
  'Qodo Pro Team — Workspace Seat',
  'Quizlet Plus Personal',
  'Read AI Pro Personal',
  'Read AI Enterprise — Workspace Seat',
  'Recraft Basic Personal',
  'Recraft Pro Personal',
  'Relevance AI Pro Personal',
  'Rytr Lite Personal',
  'Rytr Pro Personal',
  'SciSpace Premium Personal',
  'SciSpace Advanced Personal',
  'SciSpace Max Personal',
  'SE Ranking Core Personal',
  'SE Ranking Growth Personal',
  'Semrush SEO Classic Pro Personal',
  'Simplified Pro Personal',
  'Simplified Business — Workspace Seat',
  'Simplified Growth Personal',
  'SlidesAI Pro Personal',
  'SlidesAI Premium Personal',
  'Soundraw Creator Personal',
  'Soundraw Artist Starter Personal',
  'Soundraw Artist Pro Personal',
  'Speechify Premium Personal',
  'Speechify Studio Starter Annual Personal',
  'Stable Audio Solo Personal',
  'Sudowrite Hobby & Student Personal',
  'Sudowrite Professional Personal',
  'Sudowrite Max Personal',
  'Surfer SEO Discovery Personal',
  'Tavus Starter Personal',
  'TimeOS Pro Personal',
  'TimeOS Max Personal',
  'tl;dv Pro Personal',
  'tl;dv Business — Workspace Seat',
  'Udio Standard Personal',
  'v0 Plus Personal',
  'VEED Creator Personal',
  'VEED Lite Personal',
  'VEED Pro Personal',
  'Vidu Standard Personal',
  'Vidu Premium Personal',
  'Vizard Creator Personal',
  'Vizard Business — Workspace Seat',
  'Wolfram|Alpha Pro Personal',
  'Wolfram|Alpha Pro Premium Personal',
  'Wordtune Advanced Personal',
  'Writesonic Starter Personal',
  'Yoodli Pro Personal'
);
