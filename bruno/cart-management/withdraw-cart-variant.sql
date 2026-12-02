-- Test-only simulation of a variant removed from the storefront. Run only on the isolated CART database.
BEGIN;
DELETE FROM inventory_stock_balances WHERE tenant_id = 'ca000000-0000-4000-8000-000000000001'
    AND variant_id = 'ca700000-0000-4000-8000-000000000002';
DELETE FROM inventory_receipt_lines WHERE tenant_id = 'ca000000-0000-4000-8000-000000000001'
    AND variant_id = 'ca700000-0000-4000-8000-000000000002';
DELETE FROM product_variant_option_values WHERE product_id = 'ca400000-0000-4000-8000-000000000001'
    AND variant_id = 'ca700000-0000-4000-8000-000000000002';
DELETE FROM product_variants WHERE tenant_id = 'ca000000-0000-4000-8000-000000000001'
    AND id = 'ca700000-0000-4000-8000-000000000002';
COMMIT;
