package com.dagantara.backend.modules.cart.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

public final class CartDtos {
    private CartDtos() {
    }

    public record SetItemRequest(@NotNull @Min(1) Integer quantity) {
    }

    public record CartResponse(List<CartItem> items) {
    }

    public record SetItemResult(CartResponse cart, String token) {
    }

    public record CartItem(UUID productId, UUID variantId, String productName, String variantLabel, int quantity,
                           Status status, Long availableQuantity) {
    }

    public enum Status {
        AVAILABLE, INSUFFICIENT_STOCK, UNAVAILABLE
    }
}
