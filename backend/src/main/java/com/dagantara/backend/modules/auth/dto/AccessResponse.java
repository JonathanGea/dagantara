package com.dagantara.backend.modules.auth.dto;

import java.util.List;

public record AccessResponse(List<String> permissionCodes) {
    public AccessResponse {
        permissionCodes = List.copyOf(permissionCodes);
    }
}
