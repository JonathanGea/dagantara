package com.dagantara.backend.modules.checkout.service;

import com.dagantara.backend.common.exception.ApiException;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;

public class CheckoutItemsConflict extends ApiException {
    private final List<ItemIssue> items;
    public CheckoutItemsConflict(List<ItemIssue> items){super(HttpStatus.CONFLICT,"CART_ITEMS_UNAVAILABLE","Adjust unavailable or insufficient cart items before checkout");this.items=List.copyOf(items);}
    public List<ItemIssue> getItems(){return items;}
    public record ItemIssue(UUID variantId,String reason,Long availableQuantity) { }
}
