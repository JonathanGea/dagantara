package com.dagantara.backend.modules.shipping.dto;

import jakarta.validation.constraints.NotBlank;

/** Domestic destination and origin address shared with Checkout and Order snapshots. */
public record DomesticAddress(
        @NotBlank String detail,
        @NotBlank String province,
        @NotBlank String city,
        @NotBlank String district,
        @NotBlank String postalCode,
        String village,
        String landmark
) {
    public DomesticAddress normalized() {
        return new DomesticAddress(clean(detail), clean(province), clean(city), clean(district),
                clean(postalCode), cleanOptional(village), cleanOptional(landmark));
    }

    public boolean complete() {
        return hasText(detail) && hasText(province) && hasText(city) && hasText(district) && hasText(postalCode);
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private static String clean(String value) {
        return value == null ? null : value.strip();
    }

    private static String cleanOptional(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
