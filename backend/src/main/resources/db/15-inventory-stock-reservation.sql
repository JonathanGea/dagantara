BEGIN;

CREATE TABLE inventory_stock_reservations (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL,
    order_id uuid NOT NULL,
    warehouse_id uuid NOT NULL,
    state varchar(16) NOT NULL CHECK (state IN ('ACTIVE', 'RELEASED', 'COMMITTED', 'EXPIRED')),
    created_at timestamptz NOT NULL,
    expires_at timestamptz NOT NULL,
    finalized_at timestamptz,
    UNIQUE (tenant_id, order_id),
    UNIQUE (tenant_id, warehouse_id, id),
    FOREIGN KEY (tenant_id, warehouse_id) REFERENCES inventory_warehouses (tenant_id, id),
    CHECK (expires_at > created_at),
    CHECK ((state = 'ACTIVE' AND finalized_at IS NULL) OR (state <> 'ACTIVE' AND finalized_at IS NOT NULL))
);

CREATE INDEX inventory_stock_reservations_expiry_idx
    ON inventory_stock_reservations (expires_at, tenant_id, order_id) WHERE state = 'ACTIVE';

CREATE TABLE inventory_stock_reservation_lines (
    reservation_id uuid NOT NULL REFERENCES inventory_stock_reservations (id),
    tenant_id uuid NOT NULL,
    warehouse_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    quantity bigint NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (reservation_id, variant_id),
    FOREIGN KEY (tenant_id, warehouse_id, reservation_id)
        REFERENCES inventory_stock_reservations (tenant_id, warehouse_id, id),
    FOREIGN KEY (tenant_id, variant_id) REFERENCES product_variants (tenant_id, id)
);

CREATE INDEX inventory_stock_reservation_lines_variant_idx
    ON inventory_stock_reservation_lines (tenant_id, warehouse_id, variant_id, reservation_id);

COMMIT;
