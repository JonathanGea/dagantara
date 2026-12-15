package com.dagantara.backend.modules.shipping.dto;

/** Immutable quote and the exact address snapshots used to derive its fee. */
public record ShippingQuote(
        String method,
        String methodName,
        String currency,
        long feeIdr,
        DomesticAddress origin,
        DomesticAddress destination
) {
    public static final String REGULAR = "REGULAR";
    public static final String METHOD_NAME = "Pengiriman Reguler";
}
