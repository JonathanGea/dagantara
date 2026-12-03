package com.dagantara.backend.modules.users.repository;

import com.dagantara.backend.modules.tenants.TenantPermission;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class RolePermissionRepository {
    private final JdbcClient jdbc;

    public RolePermissionRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public boolean hasPlatformPermission(UUID accountId, String permission) {
        return jdbc.sql("""
                SELECT EXISTS (
                    SELECT 1 FROM users u
                    JOIN roles r ON r.id = u.role_id
                    JOIN role_permissions rp ON rp.role_id = r.id
                    JOIN permissions p ON p.id = rp.permission_id
                    WHERE u.id = :accountId AND u.tenant_id IS NULL AND r.tenant_id IS NULL
                      AND p.code = :permission
                )
                """).param("accountId", accountId).param("permission", permission)
                .query(Boolean.class).single();
    }

    public List<String> findEffectivePermissions(UUID accountId, UUID tenantId) {
        return jdbc.sql("""
                SELECT DISTINCT p.code
                FROM users u
                JOIN roles r ON r.id = u.role_id
                JOIN role_permissions rp ON rp.role_id = r.id
                JOIN permissions p ON p.id = rp.permission_id
                WHERE u.id = :accountId
                  AND u.tenant_id IS NOT DISTINCT FROM CAST(:tenantId AS uuid)
                  AND r.tenant_id IS NOT DISTINCT FROM u.tenant_id
                  AND u.status = 'ACTIVE'
                ORDER BY p.code
                """).param("accountId", accountId).param("tenantId", tenantId)
                .query(String.class).list();
    }

    public UUID createTenantAdminRole(UUID tenantId) {
        UUID roleId = UUID.randomUUID();
        jdbc.sql("""
                INSERT INTO roles (id, tenant_id, code, name)
                VALUES (:id, :tenantId, 'TENANT_ADMIN', 'Admin Tenant')
                """).param("id", roleId).param("tenantId", tenantId).update();
        jdbc.sql("""
                INSERT INTO role_permissions (role_id, permission_id)
                SELECT :roleId, id FROM permissions WHERE code IN (:codes)
                """).param("roleId", roleId).param("codes", TenantPermission.CODES).update();
        return roleId;
    }
}
