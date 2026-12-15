package com.dagantara.backend.modules.payment.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.tenants.TenantPermission;
import com.dagantara.backend.modules.users.repository.RolePermissionRepository;
import com.dagantara.backend.modules.users.dto.AccountSession;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class PaymentAccess {
    private final RolePermissionRepository permissions;
    public PaymentAccess(RolePermissionRepository permissions) { this.permissions = permissions; }

    public UUID requireReviewer(AccountSession actor) {
        if (actor == null || actor.tenantId() == null) throw forbidden();
        if (!permissions.findEffectivePermissions(actor.id(), actor.tenantId()).contains(TenantPermission.VERIFY_PAYMENTS.code())) {
            throw forbidden();
        }
        return actor.tenantId();
    }
    private static ApiException forbidden() { return new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Insufficient tenant permissions"); }
}
