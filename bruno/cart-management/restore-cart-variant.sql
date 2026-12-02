-- Restore the test-only variant after CART-AT-05 verifies its stored cart snapshot.
BEGIN;
INSERT INTO product_variants (id, tenant_id, product_id, sku, sku_mode, combination_key) VALUES
    ('ca700000-0000-4000-8000-000000000002', 'ca000000-0000-4000-8000-000000000001',
     'ca400000-0000-4000-8000-000000000001', 'CART-A-500', 'MANUAL',
     ARRAY['ca600000-0000-4000-8000-000000000002'::uuid]);
INSERT INTO product_variant_option_values (product_id, variant_id, option_id, option_value_id) VALUES
    ('ca400000-0000-4000-8000-000000000001', 'ca700000-0000-4000-8000-000000000002',
     'ca500000-0000-4000-8000-000000000001', 'ca600000-0000-4000-8000-000000000002');
INSERT INTO inventory_stock_balances (tenant_id, warehouse_id, variant_id, quantity) VALUES
    ('ca000000-0000-4000-8000-000000000001', 'ca800000-0000-4000-8000-000000000001',
     'ca700000-0000-4000-8000-000000000002', 2);
COMMIT;
