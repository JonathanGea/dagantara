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
