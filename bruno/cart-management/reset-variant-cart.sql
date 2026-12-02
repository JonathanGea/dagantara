-- Reset the fixed cart snapshot used by the variant withdrawal acceptance case.
INSERT INTO storefront_cart_items (tenant_id, cart_id, variant_id, product_id, product_name, variant_label,
    quantity, updated_at) VALUES
    ('ca000000-0000-4000-8000-000000000001', 'cac00000-0000-4000-8000-000000000002',
        'ca700000-0000-4000-8000-000000000002', 'ca400000-0000-4000-8000-000000000001',
        'Kopi Arabika Gayo', 'Berat: 500 g', 1, statement_timestamp() - interval '8 days')
ON CONFLICT (cart_id, variant_id) DO UPDATE SET
    product_id = EXCLUDED.product_id,
    product_name = EXCLUDED.product_name,
    variant_label = EXCLUDED.variant_label,
    quantity = EXCLUDED.quantity,
    updated_at = EXCLUDED.updated_at;
