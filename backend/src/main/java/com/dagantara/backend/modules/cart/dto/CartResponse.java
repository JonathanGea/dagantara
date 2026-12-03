package com.dagantara.backend.modules.cart.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;
import java.util.UUID;

public record CartResponse(List<Item> items) {
    public record Item(UUID productId, UUID variantId, String productName, List<String> variantLabels,
                       long quantity, Status status,
                       @JsonInclude(JsonInclude.Include.NON_NULL) Long availableQuantity) {
    }

    public enum Status {
        AVAILABLE, INSUFFICIENT_STOCK, UNAVAILABLE
    }
}
