\getenv password UM_TEST_PASSWORD
CREATE EXTENSION IF NOT EXISTS pgcrypto;
BEGIN;

INSERT INTO tenants (id, name, owner_user_id)
VALUES ('00000000-0000-0000-0000-000000000001', 'AA Fixture A', '00000000-0000-0000-0000-000000000301'),
       ('00000000-0000-0000-0000-000000000002', 'AA Fixture B', '00000000-0000-0000-0000-000000000306');

INSERT INTO roles (id, tenant_id, code, name)
VALUES ('00000000-0000-0000-0000-000000000111', '00000000-0000-0000-0000-000000000001', 'TENANT_ADMIN', 'Tenant Admin A'),
       ('00000000-0000-0000-0000-000000000112', '00000000-0000-0000-0000-000000000001', 'AA_MANAGER', 'Access Manager A'),
       ('00000000-0000-0000-0000-000000000113', '00000000-0000-0000-0000-000000000001', 'AA_MEMBER', 'Access Member A'),
       ('00000000-0000-0000-0000-000000000114', '00000000-0000-0000-0000-000000000002', 'TENANT_ADMIN', 'Tenant Admin B'),
       ('00000000-0000-0000-0000-000000000115', '00000000-0000-0000-0000-000000000002', 'AA_MEMBER', 'Access Member B');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.id IN ('00000000-0000-0000-0000-000000000111', '00000000-0000-0000-0000-000000000112',
               '00000000-0000-0000-0000-000000000114')
  AND p.code IN ('users.create', 'users.read', 'users.role.assign', 'users.deactivate', 'users.activate',
                 'users.password.reset', 'users.archive', 'roles.create', 'roles.permissions.update',
                 'catalog.read', 'catalog.manage', 'inventory.read', 'inventory.receive',
                 'inventory.correct', 'store_settings.manage');

WITH password_hash AS MATERIALIZED (SELECT crypt(:'password', gen_salt('bf', 12)) AS value)
INSERT INTO users (id, tenant_id, role_id, username, password_hash, is_initial_platform_admin,
                   status, password_change_required, session_version)
SELECT '00000000-0000-0000-0000-000000000001', NULL, r.id, 'fixture-superadmin', h.value, true, 'ACTIVE', false, 0
FROM roles r CROSS JOIN password_hash h WHERE r.tenant_id IS NULL AND r.code = 'SUPERADMIN';

WITH password_hash AS MATERIALIZED (SELECT crypt(:'password', gen_salt('bf', 12)) AS value)
INSERT INTO users (id, tenant_id, role_id, username, password_hash, is_initial_platform_admin,
                   status, password_change_required, session_version)
SELECT v.id, v.tenant_id, v.role_id, v.username, h.value, false, 'ACTIVE', v.temporary, 0
FROM password_hash h CROSS JOIN (VALUES
    ('00000000-0000-0000-0000-000000000301'::uuid, '00000000-0000-0000-0000-000000000001'::uuid, '00000000-0000-0000-0000-000000000111'::uuid, 'aa-owner-a', false),
    ('00000000-0000-0000-0000-000000000302'::uuid, '00000000-0000-0000-0000-000000000001'::uuid, '00000000-0000-0000-0000-000000000113'::uuid, 'aa-member', false),
    ('00000000-0000-0000-0000-000000000303'::uuid, '00000000-0000-0000-0000-000000000001'::uuid, '00000000-0000-0000-0000-000000000112'::uuid, 'aa-manager', false),
    ('00000000-0000-0000-0000-000000000304'::uuid, '00000000-0000-0000-0000-000000000001'::uuid, '00000000-0000-0000-0000-000000000113'::uuid, 'aa-role-target', false),
    ('00000000-0000-0000-0000-000000000305'::uuid, '00000000-0000-0000-0000-000000000002'::uuid, '00000000-0000-0000-0000-000000000115'::uuid, 'aa-member-b', false),
    ('00000000-0000-0000-0000-000000000306'::uuid, '00000000-0000-0000-0000-000000000002'::uuid, '00000000-0000-0000-0000-000000000114'::uuid, 'aa-owner-b', false),
    ('00000000-0000-0000-0000-000000000307'::uuid, '00000000-0000-0000-0000-000000000001'::uuid, '00000000-0000-0000-0000-000000000113'::uuid, 'aa-temporary', true)
) AS v(id, tenant_id, role_id, username, temporary);

INSERT INTO tenant_domains (hostname, shop_path, tenant_id)
VALUES ('127.0.0.1', '', '00000000-0000-0000-0000-000000000001'),
       ('localhost', '/tenant-a', '00000000-0000-0000-0000-000000000001'),
       ('localhost', '/tenant-b', '00000000-0000-0000-0000-000000000002');

COMMIT;
