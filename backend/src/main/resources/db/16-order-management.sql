BEGIN;

INSERT INTO permissions (id, code)
VALUES (gen_random_uuid(), 'orders.read'),
       (gen_random_uuid(), 'orders.cancel'),
       (gen_random_uuid(), 'payments.submit'),
       (gen_random_uuid(), 'payments.verify'),
       (gen_random_uuid(), 'shipping.fulfill')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id,p.id FROM roles r CROSS JOIN permissions p
WHERE r.tenant_id IS NOT NULL AND r.code='TENANT_ADMIN'
  AND p.code IN ('orders.read','orders.cancel','payments.submit','payments.verify','shipping.fulfill')
ON CONFLICT (role_id,permission_id) DO NOTHING;

CREATE TABLE orders (
    tenant_id uuid NOT NULL REFERENCES tenants(id),
    id uuid NOT NULL,
    order_number text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    transaction_status text NOT NULL CHECK (transaction_status IN ('PENDING_PAYMENT','PAID','CANCELLED')),
    fulfillment_status text CHECK (fulfillment_status IN ('READY_TO_SHIP','SHIPPED','RECEIVED')),
    guest_token_hash bytea NOT NULL CHECK (octet_length(guest_token_hash) = 32),
    buyer_name text NOT NULL,
    buyer_phone text NOT NULL,
    buyer_email text,
    currency text NOT NULL,
    subtotal_idr bigint NOT NULL CHECK (subtotal_idr >= 0),
    shipping_method text NOT NULL,
    shipping_fee_idr bigint NOT NULL CHECK (shipping_fee_idr >= 0),
    total_idr bigint NOT NULL CHECK (total_idr = subtotal_idr + shipping_fee_idr),
    payment_method text NOT NULL,
    transfer_instructions jsonb NOT NULL,
    reservation_expires_at timestamptz NOT NULL,
    proof_pending boolean NOT NULL DEFAULT false,
    payment_proof_status text NOT NULL DEFAULT 'NOT_SUBMITTED' CHECK (payment_proof_status IN ('NOT_SUBMITTED','PENDING','CHANGES_REQUESTED','APPROVED')),
    payment_review_reason text,
    carrier text,
    tracking_number text,
    PRIMARY KEY (tenant_id, id),
    UNIQUE (tenant_id, order_number),
    UNIQUE (tenant_id, id, created_at),
    CHECK (payment_proof_status <> 'CHANGES_REQUESTED' OR payment_review_reason IS NOT NULL)
);

CREATE TABLE order_addresses (
    tenant_id uuid NOT NULL,
    order_id uuid NOT NULL,
    address_type text NOT NULL CHECK (address_type IN ('ORIGIN','DESTINATION')),
    detail text NOT NULL,
    province text NOT NULL,
    city text NOT NULL,
    district text NOT NULL,
    postal_code text NOT NULL,
    village text,
    landmark text,
    PRIMARY KEY (tenant_id, order_id, address_type),
    FOREIGN KEY (tenant_id, order_id) REFERENCES orders(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE order_items (
    tenant_id uuid NOT NULL,
    order_id uuid NOT NULL,
    line_number integer NOT NULL CHECK (line_number > 0),
    variant_id uuid NOT NULL,
    product_name text NOT NULL,
    variant_name text NOT NULL,
    sku text NOT NULL,
    quantity bigint NOT NULL CHECK (quantity > 0),
    currency text NOT NULL,
    unit_price_idr bigint NOT NULL CHECK (unit_price_idr >= 0),
    subtotal_idr bigint NOT NULL CHECK (subtotal_idr = unit_price_idr * quantity),
    PRIMARY KEY (tenant_id, order_id, line_number),
    FOREIGN KEY (tenant_id, order_id) REFERENCES orders(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE order_history (
    tenant_id uuid NOT NULL,
    order_id uuid NOT NULL,
    event_number bigint GENERATED ALWAYS AS IDENTITY,
    event_type text NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actor_type text NOT NULL CHECK (actor_type IN ('GUEST','STAFF','SYSTEM')),
    actor_id uuid,
    result text NOT NULL,
    PRIMARY KEY (tenant_id, order_id, event_number),
    FOREIGN KEY (tenant_id, order_id) REFERENCES orders(tenant_id, id) ON DELETE CASCADE
);

ALTER TABLE inventory_stock_reservations
    ADD CONSTRAINT inventory_stock_reservations_order_fk
    FOREIGN KEY (tenant_id, order_id) REFERENCES orders (tenant_id, id)
    DEFERRABLE INITIALLY DEFERRED;

CREATE INDEX orders_tenant_created_idx ON orders(tenant_id, created_at DESC, id);
CREATE INDEX order_history_tenant_order_idx ON order_history(tenant_id, order_id, event_number);

COMMIT;
