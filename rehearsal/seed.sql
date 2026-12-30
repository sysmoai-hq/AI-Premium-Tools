-- Local rehearsal data only. The first catalogue rows are not in the migrations, so the ones the test opens are added here.
INSERT INTO products (id, name, price_bdt, category_id, is_active, is_featured, commercial_state, sort_order) VALUES
 (9002, 'ChatGPT Plus Personal', 3390, 1, 1, 1, 'CUSTOMER_OWNED', 0),
 (9004, 'Claude Pro Personal', 3390, 1, 1, 1, 'CUSTOMER_OWNED', 1),
 (9031, 'ChatGPT Go Personal', 1299, 1, 1, 1, 'CUSTOMER_OWNED', 2),
 (9037, 'Claude Max 5x Personal', 16790, 1, 1, 0, 'CUSTOMER_OWNED', 3),
 (9038, 'Claude Max 20x Personal', 33590, 1, 1, 0, 'CUSTOMER_OWNED', 4),
 (9039, 'Claude Team Standard — Workspace Seat', 4290, 1, 1, 0, 'AUTHORIZED_SEAT', 5);
INSERT INTO customers (id, name, phone, email) VALUES (77, 'Stored Rehearsal Person', '00000000077', 'stored@example.invalid');
-- The rest of the first catalogue, with the names the live list shows, so all 262 live plans are here.
INSERT INTO products (id, name, price_bdt, category_id, is_active, is_featured, commercial_state, sort_order) VALUES
 (9100, 'SuperGrok Standard Personal', 5090, 1, 1, 0, 'CUSTOMER_OWNED', 10),
 (9101, 'Perplexity Pro Personal', 3390, 1, 1, 0, 'CUSTOMER_OWNED', 11),
 (9102, 'Perplexity Max Personal', 33590, 1, 1, 0, 'CUSTOMER_OWNED', 12),
 (9103, 'Google AI Pro (Gemini Advanced)', 3390, 1, 1, 0, 'CUSTOMER_OWNED', 13),
 (9104, 'Midjourney Standard Personal', 5090, 1, 1, 0, 'CUSTOMER_OWNED', 14),
 (9105, 'Midjourney Pro Personal', 10090, 1, 1, 0, 'CUSTOMER_OWNED', 15),
 (9106, 'Midjourney Mega Personal', 20190, 1, 1, 0, 'CUSTOMER_OWNED', 16),
 (9107, 'Ideogram Pro Personal', 10090, 1, 1, 0, 'CUSTOMER_OWNED', 17),
 (9108, 'Runway Standard Personal', 2690, 1, 1, 0, 'CUSTOMER_OWNED', 18),
 (9109, 'Runway Pro Personal', 5890, 1, 1, 0, 'CUSTOMER_OWNED', 19),
 (9110, 'ElevenLabs Starter Personal', 1390, 1, 1, 0, 'CUSTOMER_OWNED', 20),
 (9111, 'ElevenLabs Pro Personal', 16690, 1, 1, 0, 'CUSTOMER_OWNED', 21),
 (9112, 'Suno AI Pro Personal', 1990, 1, 1, 0, 'CUSTOMER_OWNED', 22),
 (9113, 'Suno AI Premier Personal', 5090, 1, 1, 0, 'CUSTOMER_OWNED', 23),
 (9114, 'GitHub Copilot Pro Personal', 1990, 1, 1, 0, 'CUSTOMER_OWNED', 24),
 (9115, 'GitHub Copilot Pro+ Personal', 6590, 1, 1, 0, 'CUSTOMER_OWNED', 25),
 (9116, 'Cursor Pro Personal', 3390, 1, 1, 0, 'CUSTOMER_OWNED', 26),
 (9117, 'Cursor Pro+ Personal', 10090, 1, 1, 0, 'CUSTOMER_OWNED', 27),
 (9118, 'Replit Core Personal', 3390, 1, 1, 0, 'CUSTOMER_OWNED', 28);
