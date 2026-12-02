-- Stable test sessions support the aged-cart and withdrawn-variant acceptance cases.
INSERT INTO storefront_carts (id, tenant_id, token_hash, created_at) VALUES
    ('cac00000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-000000000001',
        decode('22b217f141ea5731e87b75c58cc475e369046c4731c52087ce23a50ba6561ade', 'hex'),
        statement_timestamp() - interval '8 days'),
    ('cac00000-0000-4000-8000-000000000002', 'ca000000-0000-4000-8000-000000000001',
        decode('825a883de0d5cf6b679d15082b70ce6e0ee3d353e939826c04884121c7487235', 'hex'),
        statement_timestamp() - interval '8 days');

INSERT INTO storefront_cart_items (tenant_id, cart_id, variant_id, product_id, product_name, variant_label,
    quantity, updated_at) VALUES
    ('ca000000-0000-4000-8000-000000000001', 'cac00000-0000-4000-8000-000000000001',
        'ca700000-0000-4000-8000-000000000001', 'ca400000-0000-4000-8000-000000000001',
        'Kopi Arabika Gayo', 'Berat: 250 g', 2, statement_timestamp() - interval '8 days'),
    ('ca000000-0000-4000-8000-000000000001', 'cac00000-0000-4000-8000-000000000002',
        'ca700000-0000-4000-8000-000000000002', 'ca400000-0000-4000-8000-000000000001',
        'Kopi Arabika Gayo', 'Berat: 500 g', 1, statement_timestamp() - interval '8 days');
