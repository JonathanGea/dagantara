package com.dagantara.backend.modules.shipping.dto;

import java.util.List;
import java.util.UUID;

public final class FulfillmentResponses {
    private FulfillmentResponses() {
    }

    public record FulfillmentDetails(UUID orderId, String transactionStatus, String fulfillmentStatus,
                                     String currency, long shippingFeeIdr, String shippingMethod,
                                     DomesticAddress origin, DomesticAddress destination,
                                     String recipientName, String recipientPhone, String recipientEmail,
                                     List<FulfillmentItem> items, String courierName, String trackingNumber) {
    }

    public record FulfillmentItem(UUID variantId, String productName, String variantName, String sku,
                                  long quantity) {
    }

    public record GuestFulfillment(String fulfillmentStatus, String courierName, String trackingNumber) {
    }
}
