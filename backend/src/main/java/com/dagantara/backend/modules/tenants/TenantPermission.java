package com.dagantara.backend.modules.tenants;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

public enum TenantPermission {
    CREATE_USERS("users.create"),
    READ_USERS("users.read"),
    ASSIGN_ROLES("users.role.assign"),
    DEACTIVATE_USERS("users.deactivate"),
    ACTIVATE_USERS("users.activate"),
    RESET_PASSWORDS("users.password.reset"),
    ARCHIVE_USERS("users.archive"),
    CREATE_ROLES("roles.create"),
    UPDATE_ROLE_PERMISSIONS("roles.permissions.update"),
    READ_CATALOG("catalog.read"),
    MANAGE_CATALOG("catalog.manage"),
    READ_INVENTORY("inventory.read"),
    READ_ORDERS("orders.read"),
    CANCEL_ORDERS("orders.cancel"),
    RECEIVE_INVENTORY("inventory.receive"),
    CORRECT_INVENTORY("inventory.correct"),
    MANAGE_STORE_SETTINGS("store_settings.manage"),
    VERIFY_PAYMENTS("payments.verify"),
    MANAGE_SHIPPING("shipping.manage"),
    MANAGE_FULFILLMENT("shipping.fulfill");

    public static final Set<String> CODES = Arrays.stream(values())
            .map(TenantPermission::code)
            .collect(Collectors.toUnmodifiableSet());

    private final String code;

    TenantPermission(String code) {
        this.code = code;
    }

    public String code() {
        return code;
    }
}
