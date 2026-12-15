BEGIN;

-- A cart row is the serialization point for every checkout attempt against it.
ALTER TABLE guest_carts ADD COLUMN processed_order_id uuid;
ALTER TABLE guest_carts ADD COLUMN checkout_lock_version bigint NOT NULL DEFAULT 0;
ALTER TABLE guest_carts ADD CONSTRAINT guest_carts_processed_order_fk
    FOREIGN KEY (tenant_id, processed_order_id) REFERENCES orders (tenant_id, id)
    DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE checkout_attempts (
    tenant_id uuid NOT NULL REFERENCES tenants(id),
    cart_id uuid NOT NULL,
    idempotency_key varchar(200) NOT NULL,
    payload_hash bytea NOT NULL CHECK (octet_length(payload_hash)=32),
    order_id uuid NOT NULL,
    guest_access_token_hash bytea NOT NULL CHECK (octet_length(guest_access_token_hash)=32),
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, cart_id, idempotency_key),
    FOREIGN KEY (tenant_id, cart_id) REFERENCES guest_carts(tenant_id,id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id, order_id) REFERENCES orders(tenant_id,id) DEFERRABLE INITIALLY DEFERRED
);

COMMIT;
