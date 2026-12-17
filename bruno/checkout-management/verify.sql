DO $$
DECLARE
    tenant constant uuid := 'ca000000-0000-4000-8000-000000000001';
    order_id_found uuid;
    reservation_id_found uuid;
BEGIN
    SELECT id INTO STRICT order_id_found
    FROM orders
    WHERE tenant_id = tenant AND transaction_status = 'PENDING_PAYMENT' AND total_idr = 235000;

    IF (SELECT count(*) FROM orders) <> 1 THEN
        RAISE EXCEPTION 'Expected a single order after retry and conflict';
    END IF;

    SELECT id INTO STRICT reservation_id_found
    FROM inventory_stock_reservations
    WHERE tenant_id = tenant AND order_id = order_id_found AND state = 'ACTIVE'
      AND expires_at - created_at = interval '24 hours';

    IF (SELECT count(*) FROM inventory_stock_reservations) <> 1
        OR (SELECT count(*) FROM inventory_stock_reservation_lines
            WHERE reservation_id = reservation_id_found) <> 2
        OR (SELECT sum(quantity) FROM inventory_stock_reservation_lines
            WHERE reservation_id = reservation_id_found) <> 3 THEN
        RAISE EXCEPTION 'Expected one reservation holding all three units across two variants';
    END IF;

    IF (SELECT count(*) FROM order_items WHERE tenant_id = tenant AND order_id = order_id_found) <> 2
        OR (SELECT count(*) FROM order_payments WHERE tenant_id = tenant AND order_id = order_id_found
            AND amount_minor = 235000 AND proof_status = 'NOT_SUBMITTED') <> 1
        OR (SELECT count(*) FROM guest_carts WHERE tenant_id = tenant AND processed_order_id = order_id_found) <> 1
        OR (SELECT count(*) FROM checkout_attempts WHERE tenant_id = tenant AND order_id = order_id_found) <> 1 THEN
        RAISE EXCEPTION 'Expected exactly one persisted order, payment, processed cart, and attempt';
    END IF;
END $$;
