-- Local rehearsal data only. The first catalogue rows are not in the migrations, so the ones the test opens are added here.
INSERT INTO products (id, name, price_bdt, category_id, is_active, is_featured, commercial_state, sort_order) VALUES
 (9002, 'ChatGPT Plus Personal', 3390, 1, 1, 1, 'CUSTOMER_OWNED', 0),
 (9004, 'Claude Pro Personal', 3390, 1, 1, 1, 'CUSTOMER_OWNED', 1),
 (9031, 'ChatGPT Go Personal', 1299, 1, 1, 1, 'CUSTOMER_OWNED', 2),
 (9037, 'Claude Max 5x Personal', 16790, 1, 1, 0, 'CUSTOMER_OWNED', 3),
 (9038, 'Claude Max 20x Personal', 33590, 1, 1, 0, 'CUSTOMER_OWNED', 4),
 (9039, 'Claude Team Standard — Workspace Seat', 4290, 1, 1, 0, 'AUTHORIZED_SEAT', 5);
INSERT INTO customers (id, name, phone, email) VALUES (77, 'Stored Rehearsal Person', '00000000077', 'stored@example.invalid');
INSERT INTO products (id, name, price_bdt, category_id, is_active, is_featured, commercial_state, sort_order) VALUES
 (9101, 'Midjourney Standard Personal', 5090, 1, 1, 0, 'CUSTOMER_OWNED', 6), (9102, 'Midjourney Pro Personal', 10090, 1, 1, 0, 'CUSTOMER_OWNED', 7),
 (9103, 'Midjourney Mega Personal', 20190, 1, 1, 0, 'CUSTOMER_OWNED', 8), (9104, 'Runway Standard Personal', 2690, 1, 1, 0, 'CUSTOMER_OWNED', 9),
 (9105, 'Runway Pro Personal', 5890, 1, 1, 0, 'CUSTOMER_OWNED', 10), (9106, 'Google AI Pro Personal', 3390, 1, 1, 1, 'CUSTOMER_OWNED', 11);
