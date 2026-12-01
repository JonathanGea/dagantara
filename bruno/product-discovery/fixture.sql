-- Apply to an isolated database after migrations 01–12. No test user can log in.
\set tenant_a 'd0000000-0000-4000-8000-000000000001'
\set tenant_b 'd0000000-0000-4000-8000-000000000002'
\set tenant_ties 'd0000000-0000-4000-8000-000000000003'
\set owner_a 'd1000000-0000-4000-8000-000000000001'
\set owner_b 'd1000000-0000-4000-8000-000000000002'
\set owner_ties 'd1000000-0000-4000-8000-000000000003'
\set role_a 'd2000000-0000-4000-8000-000000000001'
\set role_b 'd2000000-0000-4000-8000-000000000002'
\set role_ties 'd2000000-0000-4000-8000-000000000003'
\set kopi_a 'd3000000-0000-4000-8000-000000000001'
\set oleh_oleh 'd3000000-0000-4000-8000-000000000002'
\set teh 'd3000000-0000-4000-8000-000000000003'
\set khusus_draft 'd3000000-0000-4000-8000-000000000004'
\set kopi_b 'd3000000-0000-4000-8000-000000000005'
\set kopi_ties 'd3000000-0000-4000-8000-000000000006'
\set arabika_a 'd4000000-0000-4000-8000-000000000001'
\set biji 'd4000000-0000-4000-8000-000000000002'
\set teh_gayo 'd4000000-0000-4000-8000-000000000003'
\set toraja 'd4000000-0000-4000-8000-000000000004'
\set arabika_b 'd4000000-0000-4000-8000-000000000005'
\set tie_first 'd4000000-0000-4000-8000-000000000006'
\set tie_second 'd4000000-0000-4000-8000-000000000007'
\set arabika_a_small 'd5000000-0000-4000-8000-000000000001'
\set arabika_a_large 'd5000000-0000-4000-8000-000000000002'
\set toraja_variant 'd5000000-0000-4000-8000-000000000004'
\set warehouse_a 'd6000000-0000-4000-8000-000000000001'
\set weight 'd7000000-0000-4000-8000-000000000001'
\set weight_small 'd8000000-0000-4000-8000-000000000001'
\set weight_large 'd8000000-0000-4000-8000-000000000002'

BEGIN;

INSERT INTO tenants (id, name, owner_user_id) VALUES
    (:'tenant_a', 'Toko A — Discovery', :'owner_a'),
    (:'tenant_b', 'Toko B — Discovery', :'owner_b'),
    (:'tenant_ties', 'Toko Urutan — Discovery', :'owner_ties');

INSERT INTO roles (id, tenant_id, code, name) VALUES
    (:'role_a', :'tenant_a', 'DISCOVERY_FIXTURE', 'Discovery fixture'),
    (:'role_b', :'tenant_b', 'DISCOVERY_FIXTURE', 'Discovery fixture'),
    (:'role_ties', :'tenant_ties', 'DISCOVERY_FIXTURE', 'Discovery fixture');

INSERT INTO users (id, tenant_id, role_id, username, password_hash) VALUES
    (:'owner_a', :'tenant_a', :'role_a', 'pd-fixture-a', '!'),
    (:'owner_b', :'tenant_b', :'role_b', 'pd-fixture-b', '!'),
    (:'owner_ties', :'tenant_ties', :'role_ties', 'pd-fixture-ties', '!');

INSERT INTO tenant_domains (hostname, shop_path, tenant_id) VALUES
    ('localhost', '/pd-v1', :'tenant_a'),
    ('127.0.0.1', '', :'tenant_b'),
    ('localhost', '/pd-ties', :'tenant_ties');

INSERT INTO categories (id, tenant_id, name) VALUES
    (:'kopi_a', :'tenant_a', 'Kopi'),
    (:'oleh_oleh', :'tenant_a', 'Oleh-oleh Gayo'),
    (:'teh', :'tenant_a', 'Teh'),
    (:'khusus_draft', :'tenant_a', 'Khusus Draft'),
    (:'kopi_b', :'tenant_b', 'Kopi'),
    (:'kopi_ties', :'tenant_ties', 'Kopi');

INSERT INTO products (id, tenant_id, name, description, price_idr, primary_category_id, status) VALUES
    (:'arabika_a', :'tenant_a', 'Kopi Arabika Gayo', NULL, 85000, :'kopi_a', 'PUBLISHED'),
    (:'biji', :'tenant_a', 'Biji Arabika 250 g', NULL, 72000, :'kopi_a', 'PUBLISHED'),
    (:'teh_gayo', :'tenant_a', 'Teh Gayo', 'Alternatif untuk kopi arabika.', 43000, :'teh', 'PUBLISHED'),
    (:'toraja', :'tenant_a', 'Arabika Toraja', NULL, 90000, :'kopi_a', 'DRAFT'),
    (:'arabika_b', :'tenant_b', 'Kopi Arabika Gayo', NULL, 92000, :'kopi_b', 'PUBLISHED'),
    (:'tie_second', :'tenant_ties', 'Séri Spesial', NULL, 55000, :'kopi_ties', 'PUBLISHED'),
    (:'tie_first', :'tenant_ties', 'Séri Spesial', NULL, 54000, :'kopi_ties', 'PUBLISHED');

INSERT INTO product_categories (tenant_id, product_id, category_id)
SELECT tenant_id, id, primary_category_id FROM products
WHERE tenant_id IN (:'tenant_a', :'tenant_b', :'tenant_ties');

INSERT INTO product_categories (tenant_id, product_id, category_id) VALUES
    (:'tenant_a', :'arabika_a', :'oleh_oleh'),
    (:'tenant_a', :'teh_gayo', :'kopi_a'),
    (:'tenant_a', :'toraja', :'khusus_draft');

INSERT INTO product_options (id, product_id, name, position)
VALUES (:'weight', :'arabika_a', 'Berat', 0);

INSERT INTO product_option_values (id, product_id, option_id, label) VALUES
    (:'weight_small', :'arabika_a', :'weight', '250 g'),
    (:'weight_large', :'arabika_a', :'weight', '500 g');

INSERT INTO product_variants (id, tenant_id, product_id, sku, sku_mode, combination_key)
SELECT CASE WHEN id = :'toraja' THEN :'toraja_variant'::uuid ELSE gen_random_uuid() END,
       tenant_id, id, 'PD-' || right(id::text, 2), 'MANUAL', '{}'::uuid[]
FROM products
WHERE tenant_id IN (:'tenant_a', :'tenant_b', :'tenant_ties') AND id <> :'arabika_a';

INSERT INTO product_variants (id, tenant_id, product_id, sku, sku_mode, combination_key) VALUES
    (:'arabika_a_small', :'tenant_a', :'arabika_a', 'PD-01-250', 'MANUAL', ARRAY[:'weight_small'::uuid]),
    (:'arabika_a_large', :'tenant_a', :'arabika_a', 'PD-01-500', 'MANUAL', ARRAY[:'weight_large'::uuid]);

INSERT INTO product_variant_option_values (product_id, variant_id, option_id, option_value_id) VALUES
    (:'arabika_a', :'arabika_a_small', :'weight', :'weight_small'),
    (:'arabika_a', :'arabika_a_large', :'weight', :'weight_large');

INSERT INTO inventory_warehouses (id, tenant_id) VALUES (:'warehouse_a', :'tenant_a');

INSERT INTO inventory_stock_balances (tenant_id, warehouse_id, variant_id, quantity) VALUES
    (:'tenant_a', :'warehouse_a', :'arabika_a_small', 0),
    (:'tenant_a', :'warehouse_a', :'toraja_variant', 5);

COMMIT;
