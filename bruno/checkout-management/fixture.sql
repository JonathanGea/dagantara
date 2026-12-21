\set ON_ERROR_STOP on
SELECT current_database() ~ '^dagantara_cart_fixture_checkout(_[a-z0-9]+)?$' AS fixture_database \gset
\if :fixture_database
\else
\echo 'Use a disposable dagantara_cart_fixture_checkout database.'
\quit
\endif

BEGIN;
INSERT INTO shipping_origins (tenant_id, detail, province, city, district, postal_code)
VALUES ('ca000000-0000-4000-8000-000000000001', 'Jalan Asal 1', 'Aceh',
        'Aceh Tengah', 'Bebesen', '24519');

INSERT INTO shipping_rates (id, tenant_id, province, city, fee_idr)
VALUES (gen_random_uuid(), 'ca000000-0000-4000-8000-000000000001', 'Aceh', 'Aceh Tengah', 0);

INSERT INTO tenant_transfer_instructions (tenant_id, bank_name, account_number, account_holder)
VALUES ('ca000000-0000-4000-8000-000000000001', 'Bank Fixture', '0000000000', 'Tenant Fixture');

-- CHK-AT-05 withdraws this variant. CHK-AT-04 keeps its own 500 g reservation history.
INSERT INTO product_option_values (id, product_id, option_id, label)
VALUES ('ca800000-0000-4000-8000-000000000005', 'ca400000-0000-4000-8000-000000000002',
        'ca700000-0000-4000-8000-000000000002', '750 g');

INSERT INTO product_variants (id, tenant_id, product_id, sku, sku_mode, combination_key)
VALUES ('ca500000-0000-4000-8000-000000000005', 'ca000000-0000-4000-8000-000000000001',
        'ca400000-0000-4000-8000-000000000002', 'CART-R-750', 'MANUAL',
        ARRAY['ca800000-0000-4000-8000-000000000005'::uuid]);

INSERT INTO product_variant_option_values (product_id, variant_id, option_id, option_value_id)
VALUES ('ca400000-0000-4000-8000-000000000002', 'ca500000-0000-4000-8000-000000000005',
        'ca700000-0000-4000-8000-000000000002', 'ca800000-0000-4000-8000-000000000005');

INSERT INTO inventory_stock_balances (tenant_id, warehouse_id, variant_id, quantity)
VALUES ('ca000000-0000-4000-8000-000000000001', 'ca600000-0000-4000-8000-000000000001',
        'ca500000-0000-4000-8000-000000000005', 3);

-- Tenant B setup enables cross-tenant Checkout attempts against a valid shop
-- configuration, so rejection proves cart ownership rather than missing setup.
INSERT INTO shipping_origins (tenant_id, detail, province, city, district, postal_code)
VALUES ('ca000000-0000-4000-8000-000000000002', 'Jalan Asal B', 'Aceh',
        'Aceh Tengah', 'Bebesen', '24519');

INSERT INTO shipping_rates (id, tenant_id, province, city, fee_idr)
VALUES (gen_random_uuid(), 'ca000000-0000-4000-8000-000000000002', 'Aceh', 'Aceh Tengah', 2500);

INSERT INTO tenant_transfer_instructions (tenant_id, bank_name, account_number, account_holder)
VALUES ('ca000000-0000-4000-8000-000000000002', 'Bank Fixture B', '1111111111', 'Tenant Fixture B');
COMMIT;
