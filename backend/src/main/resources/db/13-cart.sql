BEGIN;

CREATE TABLE storefront_carts (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL REFERENCES tenants (id),
    token_hash bytea NOT NULL CHECK (octet_length(token_hash) = 32),
    created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, token_hash)
);

CREATE TABLE storefront_cart_items (
    tenant_id uuid NOT NULL,
    cart_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    product_id uuid NOT NULL,
    product_name varchar(255) NOT NULL,
    variant_label text NOT NULL,
    quantity integer NOT NULL CHECK (quantity > 0),
    updated_at timestamptz NOT NULL DEFAULT statement_timestamp(),
    PRIMARY KEY (cart_id, variant_id),
    FOREIGN KEY (tenant_id, cart_id) REFERENCES storefront_carts (tenant_id, id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id, product_id) REFERENCES products (tenant_id, id)
);

CREATE INDEX storefront_cart_items_tenant_cart ON storefront_cart_items (tenant_id, cart_id);

COMMIT;
