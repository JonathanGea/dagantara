-- Apply after migrations 01–13 in the isolated CART-API database.
\set tenant_a 'ca000000-0000-4000-8000-000000000001'
\set tenant_b 'ca000000-0000-4000-8000-000000000002'
\set owner_a 'ca100000-0000-4000-8000-000000000001'
\set owner_b 'ca100000-0000-4000-8000-000000000002'
\set role_a 'ca200000-0000-4000-8000-000000000001'
\set role_b 'ca200000-0000-4000-8000-000000000002'
\set category_a 'ca300000-0000-4000-8000-000000000001'
\set category_b 'ca300000-0000-4000-8000-000000000002'
\set arabika 'ca400000-0000-4000-8000-000000000001'
\set robusta 'ca400000-0000-4000-8000-000000000002'
\set teh 'ca400000-0000-4000-8000-000000000003'
\set arabika_250 'ca500000-0000-4000-8000-000000000001'
\set robusta_250 'ca500000-0000-4000-8000-000000000002'
\set robusta_500 'ca500000-0000-4000-8000-000000000003'
\set teh_default 'ca500000-0000-4000-8000-000000000004'
\set warehouse_a 'ca600000-0000-4000-8000-000000000001'
\set warehouse_b 'ca600000-0000-4000-8000-000000000002'
\set arabika_weight 'ca700000-0000-4000-8000-000000000001'
\set robusta_weight 'ca700000-0000-4000-8000-000000000002'
\set arabika_small 'ca800000-0000-4000-8000-000000000001'
\set robusta_small 'ca800000-0000-4000-8000-000000000002'
\set robusta_large 'ca800000-0000-4000-8000-000000000003'

BEGIN;

INSERT INTO tenants (id, name, owner_user_id) VALUES
    (:'tenant_a', 'Toko Kopi Gayo', :'owner_a'),
    (:'tenant_b', 'Toko B', :'owner_b');

INSERT INTO roles (id, tenant_id, code, name) VALUES
    (:'role_a', :'tenant_a', 'CART_FIXTURE', 'Cart fixture'),
    (:'role_b', :'tenant_b', 'CART_FIXTURE', 'Cart fixture');

INSERT INTO users (id, tenant_id, role_id, username, password_hash) VALUES
    (:'owner_a', :'tenant_a', :'role_a', 'cart-fixture-a', '!'),
    (:'owner_b', :'tenant_b', :'role_b', 'cart-fixture-b', '!');

INSERT INTO tenant_domains (hostname, shop_path, tenant_id) VALUES
    ('localhost', '/cart-gayo', :'tenant_a'),
    ('localhost', '/cart-gayo-second', :'tenant_a'),
    ('localhost', '/cart-toko-b', :'tenant_b'),
    ('127.0.0.1', '', :'tenant_b');

INSERT INTO categories (id, tenant_id, name) VALUES
    (:'category_a', :'tenant_a', 'Kopi'),
    (:'category_b', :'tenant_b', 'Teh');

INSERT INTO products (id, tenant_id, name, price_idr, primary_category_id, status) VALUES
    (:'arabika', :'tenant_a', 'Kopi Arabika Gayo', 85000, :'category_a', 'PUBLISHED'),
    (:'robusta', :'tenant_a', 'Kopi Robusta Gayo', 65000, :'category_a', 'PUBLISHED'),
    (:'teh', :'tenant_b', 'Teh Wangi Toko B', 45000, :'category_b', 'PUBLISHED');

INSERT INTO product_categories (tenant_id, product_id, category_id)
SELECT tenant_id, id, primary_category_id FROM products WHERE tenant_id IN (:'tenant_a', :'tenant_b');

INSERT INTO product_options (id, product_id, name, position) VALUES
    (:'arabika_weight', :'arabika', 'Berat', 0),
    (:'robusta_weight', :'robusta', 'Berat', 0);

INSERT INTO product_option_values (id, product_id, option_id, label) VALUES
    (:'arabika_small', :'arabika', :'arabika_weight', '250 g'),
    (:'robusta_small', :'robusta', :'robusta_weight', '250 g'),
    (:'robusta_large', :'robusta', :'robusta_weight', '500 g');

INSERT INTO product_variants (id, tenant_id, product_id, sku, sku_mode, combination_key) VALUES
    (:'arabika_250', :'tenant_a', :'arabika', 'CART-A-250', 'MANUAL', ARRAY[:'arabika_small'::uuid]),
    (:'robusta_250', :'tenant_a', :'robusta', 'CART-R-250', 'MANUAL', ARRAY[:'robusta_small'::uuid]),
    (:'robusta_500', :'tenant_a', :'robusta', 'CART-R-500', 'MANUAL', ARRAY[:'robusta_large'::uuid]),
    (:'teh_default', :'tenant_b', :'teh', 'CART-B', 'MANUAL', '{}'::uuid[]);

INSERT INTO product_variant_option_values (product_id, variant_id, option_id, option_value_id) VALUES
    (:'arabika', :'arabika_250', :'arabika_weight', :'arabika_small'),
    (:'robusta', :'robusta_250', :'robusta_weight', :'robusta_small'),
    (:'robusta', :'robusta_500', :'robusta_weight', :'robusta_large');

INSERT INTO inventory_warehouses (id, tenant_id) VALUES
    (:'warehouse_a', :'tenant_a'),
    (:'warehouse_b', :'tenant_b');

INSERT INTO inventory_stock_balances (tenant_id, warehouse_id, variant_id, quantity) VALUES
    (:'tenant_a', :'warehouse_a', :'arabika_250', 10),
    (:'tenant_a', :'warehouse_a', :'robusta_250', 8),
    (:'tenant_a', :'warehouse_a', :'robusta_500', 3),
    (:'tenant_b', :'warehouse_b', :'teh_default', 7);

COMMIT;
