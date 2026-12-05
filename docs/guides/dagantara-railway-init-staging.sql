-- Initialize an empty Dagantara staging database from the Railway SQL editor.
-- Based on dagantara-railway-init.sql with the staging demo hostnames filled in.
-- Set APP_PLATFORM_HOST=platfom-production.up.railway.app in the Backend service variables.
DO LANGUAGE plpgsql $dagantara_init$
DECLARE
    staging_tenant_admin_host text := 'tenant-admin-production-e4f9aa7a.up.railway.app';
    staging_storefront_host text := 'storefront-production-33931f39.up.railway.app';
    staging_password_hash constant text := '$2a$12$Mj1rc88uOncTpf.xiLvFk.lOqwVNI./O5dZ0k2fwNornQ2ouxFMr6';
    hostname_pattern constant text := '^[a-z0-9]+([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]+([a-z0-9-]*[a-z0-9])?)+$';
    staging_tenant_id uuid;
    staging_owner_id uuid;
    staging_role_id uuid;
    staging_admin_permissions constant text[] := ARRAY[
        'users.create', 'users.read', 'users.role.assign', 'users.deactivate',
        'users.activate', 'users.password.reset', 'users.archive',
        'roles.create', 'roles.permissions.update', 'catalog.read', 'catalog.manage',
        'inventory.read', 'inventory.receive', 'inventory.correct', 'store_settings.manage'
    ];
    permissions_added integer;
BEGIN
    staging_tenant_admin_host := lower(rtrim(staging_tenant_admin_host, '.'));
    staging_storefront_host := lower(rtrim(staging_storefront_host, '.'));
    IF staging_tenant_admin_host <> '' OR staging_storefront_host <> '' THEN
        IF char_length(staging_tenant_admin_host) > 253 OR char_length(staging_storefront_host) > 253
            OR staging_tenant_admin_host !~ hostname_pattern OR staging_storefront_host !~ hostname_pattern
            OR staging_tenant_admin_host = staging_storefront_host THEN
            RAISE EXCEPTION 'Isi dua hostname staging yang berbeda tanpa skema, port, atau path.';
        END IF;
    END IF;

-- 01-platform-accounts.sql
CREATE TABLE roles (
    id uuid PRIMARY KEY,
    tenant_id uuid,
    code varchar(128) NOT NULL,
    name varchar(255) NOT NULL,
    CONSTRAINT roles_scope_code_unique UNIQUE NULLS NOT DISTINCT (tenant_id, code)
);

CREATE TABLE users (
    id uuid PRIMARY KEY,
    tenant_id uuid,
    role_id uuid NOT NULL REFERENCES roles (id),
    username varchar(128) NOT NULL,
    password_hash varchar NOT NULL,
    is_initial_platform_admin boolean NOT NULL DEFAULT false,
    CONSTRAINT users_scope_username_unique UNIQUE NULLS NOT DISTINCT (tenant_id, username),
    CONSTRAINT users_initial_admin_is_platform CHECK (
        NOT is_initial_platform_admin OR tenant_id IS NULL
    )
);

CREATE UNIQUE INDEX users_one_initial_platform_admin
    ON users (is_initial_platform_admin) WHERE is_initial_platform_admin;

INSERT INTO roles (id, code, name)
VALUES (gen_random_uuid(), 'SUPERADMIN', 'Admin Platform');

-- 02-tenant-onboarding.sql
CREATE TABLE tenants (
    id uuid PRIMARY KEY,
    name varchar(255) NOT NULL,
    owner_user_id uuid NOT NULL
);

ALTER TABLE roles ADD CONSTRAINT roles_tenant_fk
    FOREIGN KEY (tenant_id) REFERENCES tenants (id);

ALTER TABLE users
    ADD CONSTRAINT users_tenant_fk FOREIGN KEY (tenant_id) REFERENCES tenants (id),
    ADD CONSTRAINT users_tenant_id_key UNIQUE (tenant_id, id),
    ADD COLUMN phone_number varchar(32),
    ADD COLUMN password_change_required boolean NOT NULL DEFAULT false,
    ADD COLUMN session_version integer NOT NULL DEFAULT 0;

ALTER TABLE tenants ADD CONSTRAINT tenants_owner_fk
    FOREIGN KEY (id, owner_user_id) REFERENCES users (tenant_id, id)
    DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE tenant_domains (
    hostname varchar(253) NOT NULL,
    shop_path varchar(64) NOT NULL,
    tenant_id uuid NOT NULL REFERENCES tenants (id),
    PRIMARY KEY (hostname, shop_path)
);

CREATE TABLE tenant_applications (
    id uuid PRIMARY KEY,
    store_name varchar(255) NOT NULL,
    phone_number varchar(32) NOT NULL,
    proposed_domain varchar(253) NOT NULL,
    status varchar(16) NOT NULL DEFAULT 'IN_REVIEW',
    tenant_id uuid UNIQUE REFERENCES tenants (id),
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT tenant_applications_state CHECK (
        (status IN ('IN_REVIEW', 'CLOSED') AND tenant_id IS NULL)
        OR (status = 'PROVISIONED' AND tenant_id IS NOT NULL)
    )
);

CREATE TABLE permissions (
    id uuid PRIMARY KEY,
    code varchar(128) NOT NULL UNIQUE
);

CREATE TABLE role_permissions (
    role_id uuid NOT NULL REFERENCES roles (id),
    permission_id uuid NOT NULL REFERENCES permissions (id),
    PRIMARY KEY (role_id, permission_id)
);

INSERT INTO permissions (id, code) VALUES (gen_random_uuid(), 'tenants.provision');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.tenant_id IS NULL AND r.code = 'SUPERADMIN' AND p.code = 'tenants.provision';

-- 03-platform-operators.sql
ALTER TABLE users ADD COLUMN status varchar(16) NOT NULL DEFAULT 'ACTIVE',
    ADD CONSTRAINT users_lifecycle_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'ARCHIVED')),
    ADD CONSTRAINT users_initial_admin_is_active CHECK (NOT is_initial_platform_admin OR status = 'ACTIVE');

WITH platform_permissions(code) AS (
    VALUES ('users.create'), ('users.read'), ('users.role.assign'), ('users.password.reset'),
           ('users.deactivate'), ('users.activate'), ('users.archive'), ('roles.create'),
           ('roles.permissions.update'), ('tenants.admins.password.reset')
), inserted_permissions AS (
    INSERT INTO permissions (id, code)
    SELECT gen_random_uuid(), code FROM platform_permissions
    RETURNING id
)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN inserted_permissions p
WHERE r.tenant_id IS NULL AND r.code = 'SUPERADMIN';

-- 04-tenant-accounts.sql
INSERT INTO permissions (id, code)
SELECT gen_random_uuid(), code
FROM (VALUES
    ('users.create'),
    ('users.read'),
    ('users.role.assign'),
    ('users.deactivate'),
    ('users.activate'),
    ('users.password.reset'),
    ('users.archive'),
    ('roles.create'),
    ('roles.permissions.update')
) AS tenant_permissions(code)
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r CROSS JOIN permissions p
WHERE r.tenant_id IS NOT NULL AND r.code = 'TENANT_ADMIN'
  AND p.code IN ('users.create', 'users.read', 'users.role.assign', 'users.deactivate',
                 'users.activate', 'users.password.reset', 'users.archive',
                 'roles.create', 'roles.permissions.update')
ON CONFLICT (role_id, permission_id) DO NOTHING;

ALTER TABLE roles ADD CONSTRAINT roles_tenant_id_key UNIQUE (tenant_id, id);

ALTER TABLE users ADD CONSTRAINT users_tenant_role_fk
    FOREIGN KEY (tenant_id, role_id) REFERENCES roles (tenant_id, id);

-- 05-help-center-recovery.sql
CREATE TABLE tenant_admin_recovery_audit (
    id uuid PRIMARY KEY,
    operator_id uuid NOT NULL REFERENCES users (id),
    tenant_id uuid NOT NULL,
    target_user_id uuid NOT NULL,
    verification_method varchar(32) NOT NULL CHECK (verification_method IN (
        'MATCHED_INCOMING_NUMBER', 'CALLBACK_TO_REGISTERED_NUMBER', 'KNOWN_REQUESTER'
    )),
    reset_at timestamptz NOT NULL DEFAULT statement_timestamp(),
    FOREIGN KEY (tenant_id, target_user_id) REFERENCES users (tenant_id, id),
    CHECK (operator_id <> target_user_id)
);

-- 06-product-catalog.sql
INSERT INTO permissions (id, code)
VALUES (gen_random_uuid(), 'catalog.read'), (gen_random_uuid(), 'catalog.manage')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r CROSS JOIN permissions p
WHERE r.tenant_id IS NOT NULL AND r.code = 'TENANT_ADMIN'
  AND p.code IN ('catalog.read', 'catalog.manage')
ON CONFLICT (role_id, permission_id) DO NOTHING;

CREATE TABLE categories (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL REFERENCES tenants (id),
    name varchar(255) NOT NULL,
    UNIQUE (tenant_id, id)
);

CREATE TABLE products (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL REFERENCES tenants (id),
    name varchar(255) NOT NULL,
    description text,
    price_idr bigint CHECK (price_idr >= 0),
    product_code text CHECK (product_code ~ '^[A-Z0-9]+$'),
    primary_category_id uuid NOT NULL,
    status varchar(9) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED')),
    CHECK (status <> 'PUBLISHED' OR price_idr IS NOT NULL),
    UNIQUE (tenant_id, id)
);

CREATE TABLE product_categories (
    tenant_id uuid NOT NULL,
    product_id uuid NOT NULL,
    category_id uuid NOT NULL,
    PRIMARY KEY (product_id, category_id),
    FOREIGN KEY (tenant_id, product_id) REFERENCES products (tenant_id, id),
    FOREIGN KEY (tenant_id, category_id) REFERENCES categories (tenant_id, id)
);

ALTER TABLE products ADD CONSTRAINT products_primary_category_fk
    FOREIGN KEY (id, primary_category_id) REFERENCES product_categories (product_id, category_id)
    DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE product_options (
    id uuid PRIMARY KEY,
    product_id uuid NOT NULL REFERENCES products (id),
    name varchar(255) NOT NULL,
    position integer NOT NULL CHECK (position >= 0),
    UNIQUE (product_id, id),
    UNIQUE (product_id, position)
);

CREATE TABLE product_option_values (
    id uuid PRIMARY KEY,
    product_id uuid NOT NULL,
    option_id uuid NOT NULL,
    label varchar(255) NOT NULL,
    code text CHECK (code ~ '^[A-Z0-9]+$'),
    FOREIGN KEY (product_id, option_id) REFERENCES product_options (product_id, id),
    UNIQUE (product_id, id),
    UNIQUE (product_id, option_id, id)
);

CREATE INDEX product_option_values_order ON product_option_values (product_id, option_id, id);

CREATE TABLE product_variants (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL,
    product_id uuid NOT NULL,
    sku varchar(255) NOT NULL CHECK (sku ~ '^[A-Z0-9._-]+$'),
    sku_mode varchar(6) NOT NULL CHECK (sku_mode IN ('AUTO', 'MANUAL')),
    combination_key uuid[] NOT NULL,
    first_stock_recorded_at timestamptz,
    FOREIGN KEY (tenant_id, product_id) REFERENCES products (tenant_id, id),
    UNIQUE (tenant_id, id),
    UNIQUE (product_id, id),
    CONSTRAINT product_variants_tenant_sku UNIQUE (tenant_id, sku),
    CONSTRAINT product_variants_combination UNIQUE (product_id, combination_key)
);

CREATE TABLE product_variant_option_values (
    product_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    option_id uuid NOT NULL,
    option_value_id uuid NOT NULL,
    PRIMARY KEY (variant_id, option_id),
    FOREIGN KEY (product_id, variant_id) REFERENCES product_variants (product_id, id),
    FOREIGN KEY (product_id, option_id, option_value_id) REFERENCES product_option_values (product_id, option_id, id)
);

CREATE INDEX categories_tenant_list ON categories (tenant_id, name, id);
CREATE INDEX products_tenant_list ON products (tenant_id, name, id);

-- 07-product-media.sql
CREATE TABLE product_media (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    product_id UUID NOT NULL,
    url TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    FOREIGN KEY (tenant_id, product_id) REFERENCES products (tenant_id, id),
    UNIQUE (product_id, id)
);

CREATE INDEX product_media_order ON product_media (tenant_id, product_id, created_at, id);

CREATE TABLE media_option_values (
    product_id UUID NOT NULL,
    media_id UUID NOT NULL,
    option_value_id UUID NOT NULL,
    PRIMARY KEY (media_id, option_value_id),
    FOREIGN KEY (product_id, media_id) REFERENCES product_media (product_id, id),
    FOREIGN KEY (product_id, option_value_id) REFERENCES product_option_values (product_id, id)
);

CREATE INDEX media_option_values_by_value ON media_option_values (product_id, option_value_id);

-- 08-inventory-receipts.sql
INSERT INTO permissions (id, code)
VALUES (gen_random_uuid(), 'inventory.read'),
       (gen_random_uuid(), 'inventory.receive'),
       (gen_random_uuid(), 'inventory.correct')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r CROSS JOIN permissions p
WHERE r.tenant_id IS NOT NULL AND r.code = 'TENANT_ADMIN'
  AND p.code IN ('inventory.read', 'inventory.receive', 'inventory.correct')
ON CONFLICT (role_id, permission_id) DO NOTHING;

CREATE TABLE inventory_warehouses (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL UNIQUE REFERENCES tenants (id),
    UNIQUE (tenant_id, id)
);

CREATE TABLE inventory_receipts (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL,
    warehouse_id uuid NOT NULL,
    received_by uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
    UNIQUE (tenant_id, id),
    UNIQUE (tenant_id, received_by, id),
    FOREIGN KEY (tenant_id, warehouse_id) REFERENCES inventory_warehouses (tenant_id, id),
    FOREIGN KEY (tenant_id, received_by) REFERENCES users (tenant_id, id)
);

CREATE INDEX inventory_receipts_history_idx ON inventory_receipts (tenant_id, created_at DESC, id DESC);

CREATE TABLE inventory_receipt_lines (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL,
    receipt_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    sku varchar(255) NOT NULL,
    quantity bigint NOT NULL CHECK (quantity > 0),
    UNIQUE (receipt_id, variant_id),
    UNIQUE (tenant_id, receipt_id, id),
    FOREIGN KEY (tenant_id, receipt_id) REFERENCES inventory_receipts (tenant_id, id),
    FOREIGN KEY (tenant_id, variant_id) REFERENCES product_variants (tenant_id, id)
);

CREATE TABLE inventory_stock_balances (
    tenant_id uuid NOT NULL,
    warehouse_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    quantity bigint NOT NULL CHECK (quantity >= 0),
    PRIMARY KEY (warehouse_id, variant_id),
    FOREIGN KEY (tenant_id, warehouse_id) REFERENCES inventory_warehouses (tenant_id, id),
    FOREIGN KEY (tenant_id, variant_id) REFERENCES product_variants (tenant_id, id)
);

CREATE TABLE inventory_receipt_keys (
    tenant_id uuid NOT NULL,
    account_id uuid NOT NULL,
    idempotency_key varchar(255) NOT NULL,
    request_hash bytea NOT NULL CHECK (octet_length(request_hash) = 32),
    receipt_id uuid NOT NULL,
    PRIMARY KEY (tenant_id, account_id, idempotency_key),
    FOREIGN KEY (tenant_id, account_id, receipt_id) REFERENCES inventory_receipts (tenant_id, received_by, id)
        DEFERRABLE INITIALLY DEFERRED
);

-- 09-inventory-corrections.sql
ALTER TABLE inventory_receipts ADD UNIQUE (tenant_id, id, warehouse_id);

CREATE TABLE inventory_corrections (
    id uuid PRIMARY KEY,
    tenant_id uuid NOT NULL,
    receipt_id uuid NOT NULL,
    warehouse_id uuid NOT NULL,
    corrected_by uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
    correction_order bigint GENERATED ALWAYS AS IDENTITY,
    reason text NOT NULL,
    UNIQUE (tenant_id, receipt_id, id),
    UNIQUE (tenant_id, corrected_by, id),
    FOREIGN KEY (tenant_id, receipt_id, warehouse_id) REFERENCES inventory_receipts (tenant_id, id, warehouse_id),
    FOREIGN KEY (tenant_id, corrected_by) REFERENCES users (tenant_id, id)
);

CREATE INDEX inventory_corrections_history_idx ON inventory_corrections (tenant_id, receipt_id, correction_order);

CREATE TABLE inventory_correction_lines (
    tenant_id uuid NOT NULL,
    receipt_id uuid NOT NULL,
    correction_id uuid NOT NULL,
    receipt_line_id uuid NOT NULL,
    previous_quantity bigint NOT NULL CHECK (previous_quantity >= 0),
    quantity bigint NOT NULL CHECK (quantity >= 0),
    delta bigint GENERATED ALWAYS AS (quantity - previous_quantity) STORED,
    PRIMARY KEY (correction_id, receipt_line_id),
    FOREIGN KEY (tenant_id, receipt_id, correction_id) REFERENCES inventory_corrections (tenant_id, receipt_id, id),
    FOREIGN KEY (tenant_id, receipt_id, receipt_line_id) REFERENCES inventory_receipt_lines (tenant_id, receipt_id, id)
);

CREATE INDEX inventory_correction_lines_receipt_idx
    ON inventory_correction_lines (tenant_id, receipt_id, receipt_line_id);

CREATE TABLE inventory_correction_keys (
    tenant_id uuid NOT NULL,
    account_id uuid NOT NULL,
    idempotency_key varchar(255) NOT NULL,
    request_hash bytea NOT NULL CHECK (octet_length(request_hash) = 32),
    correction_id uuid NOT NULL,
    PRIMARY KEY (tenant_id, account_id, idempotency_key),
    FOREIGN KEY (tenant_id, account_id, correction_id) REFERENCES inventory_corrections (tenant_id, corrected_by, id)
        DEFERRABLE INITIALLY DEFERRED
);

-- 10-store-settings.sql
INSERT INTO permissions (id, code)
VALUES (gen_random_uuid(), 'store_settings.manage')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r CROSS JOIN permissions p
WHERE r.tenant_id IS NOT NULL AND r.code = 'TENANT_ADMIN'
  AND p.code = 'store_settings.manage'
ON CONFLICT (role_id, permission_id) DO NOTHING;

CREATE TABLE store_settings (
    tenant_id uuid PRIMARY KEY REFERENCES tenants (id),
    display_name varchar(255),
    public_whatsapp varchar(16),
    public_email text
);

-- 11-store-settings-logo.sql
ALTER TABLE store_settings
    ADD COLUMN logo_id uuid UNIQUE,
    ADD COLUMN logo_content_type text,
    ADD CONSTRAINT store_settings_logo_check CHECK (
        (logo_id IS NULL AND logo_content_type IS NULL)
        OR (logo_id IS NOT NULL AND logo_content_type IS NOT NULL
            AND logo_content_type IN ('image/png', 'image/jpeg', 'image/webp'))
    );

-- 12-tenant-management.sql
ALTER TABLE tenants
    ADD COLUMN status varchar(16) NOT NULL DEFAULT 'ACTIVE',
    ADD CONSTRAINT tenants_lifecycle_status CHECK (status IN ('ACTIVE', 'INACTIVE'));

CREATE INDEX tenant_domains_tenant_address_idx ON tenant_domains (tenant_id, hostname, shop_path);

WITH inserted_permissions AS (
    INSERT INTO permissions (id, code)
    VALUES (gen_random_uuid(), 'tenants.read'),
           (gen_random_uuid(), 'tenants.deactivate'),
           (gen_random_uuid(), 'tenants.activate')
    RETURNING id
)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN inserted_permissions p
WHERE r.tenant_id IS NULL AND r.code = 'SUPERADMIN';

-- 13-cart-management.sql
CREATE TABLE guest_carts (
    tenant_id uuid NOT NULL REFERENCES tenants (id),
    id uuid NOT NULL,
    token_hash bytea NOT NULL CHECK (octet_length(token_hash) = 32),
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, id),
    UNIQUE (tenant_id, token_hash)
);

CREATE TABLE guest_cart_items (
    tenant_id uuid NOT NULL,
    cart_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    product_id uuid NOT NULL,
    product_name text NOT NULL,
    variant_labels text[] NOT NULL,
    quantity bigint NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (tenant_id, cart_id, variant_id),
    FOREIGN KEY (tenant_id, cart_id) REFERENCES guest_carts (tenant_id, id) ON DELETE CASCADE
);

-- Catalog identities and labels are snapshots. An item can outlive its catalog variant.

    -- Optional staging tenant. Use the same tenant permissions as the Backend.
    IF staging_tenant_admin_host <> '' THEN
        staging_tenant_id := gen_random_uuid();
        staging_owner_id := gen_random_uuid();
        staging_role_id := gen_random_uuid();

        INSERT INTO tenants (id, name, owner_user_id)
        VALUES (staging_tenant_id, 'Toko Staging', staging_owner_id);

        INSERT INTO tenant_domains (hostname, shop_path, tenant_id)
        VALUES (staging_tenant_admin_host, '', staging_tenant_id),
               (staging_storefront_host, '', staging_tenant_id);

        INSERT INTO roles (id, tenant_id, code, name)
        VALUES (staging_role_id, staging_tenant_id, 'TENANT_ADMIN', 'Admin Tenant');

        INSERT INTO role_permissions (role_id, permission_id)
        SELECT staging_role_id, id FROM permissions WHERE code = ANY (staging_admin_permissions);

        GET DIAGNOSTICS permissions_added = ROW_COUNT;
        IF permissions_added <> cardinality(staging_admin_permissions) THEN
            RAISE EXCEPTION 'Izin Admin Tenant belum lengkap.';
        END IF;

        INSERT INTO users (id, tenant_id, role_id, username, phone_number, password_hash, password_change_required)
        VALUES (staging_owner_id, staging_tenant_id, staging_role_id, 'pemilik-staging', '0000000000', staging_password_hash, true);
    END IF;
END;
$dagantara_init$;
