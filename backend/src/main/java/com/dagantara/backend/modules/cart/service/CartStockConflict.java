package com.dagantara.backend.modules.cart.service;

import com.dagantara.backend.common.exception.ApiException;
import org.springframework.http.HttpStatus;

public class CartStockConflict extends ApiException {
    private final long availableQuantity;

    public CartStockConflict(long availableQuantity) {
        super(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK", "Requested quantity exceeds available stock");
        this.availableQuantity = availableQuantity;
    }

    public long getAvailableQuantity() {
        return availableQuantity;
    }
}
