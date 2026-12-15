BEGIN;

INSERT INTO permissions (id, code)
VALUES (gen_random_uuid(), 'shipping.manage'),
       (gen_random_uuid(), 'shipping.fulfill')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r CROSS JOIN permissions p
WHERE r.tenant_id IS NOT NULL AND r.code = 'TENANT_ADMIN'
  AND p.code IN ('shipping.manage', 'shipping.fulfill')
ON CONFLICT (role_id, permission_id) DO NOTHING;

CREATE TABLE shipping_origins (
    tenant_id uuid PRIMARY KEY REFERENCES tenants (id),
    detail text NOT NULL CHECK (length(btrim(detail)) > 0),
    province text NOT NULL CHECK (length(btrim(province)) > 0),
    city text NOT NULL CHECK (length(btrim(city)) > 0),
    district text NOT NULL CHECK (length(btrim(district)) > 0),
    postal_code text NOT NULL CHECK (length(btrim(postal_code)) > 0),
    village text CHECK (village IS NULL OR length(btrim(village)) > 0),
    landmark text CHECK (landmark IS NULL OR length(btrim(landmark)) > 0),
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE shipping_rates (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL REFERENCES tenants (id),
    province text NOT NULL CHECK (length(btrim(province)) > 0),
    city text NOT NULL CHECK (length(btrim(city)) > 0),
    fee_idr bigint NOT NULL CHECK (fee_idr >= 0),
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX shipping_rates_normalized_destination
    ON shipping_rates (tenant_id, lower(btrim(province)), lower(btrim(city)));

COMMIT;
