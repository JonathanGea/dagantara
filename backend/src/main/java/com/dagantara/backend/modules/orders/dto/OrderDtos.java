package com.dagantara.backend.modules.orders.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import com.fasterxml.jackson.databind.JsonNode;

public final class OrderDtos {
    private OrderDtos() { }
    public record OrderSummary(UUID id, String orderNumber, Instant createdAt, long totalIdr,
                               String transactionStatus, String fulfillmentStatus) { }
    public record OrderView(UUID id, String orderNumber, Instant createdAt, String transactionStatus,
                            String fulfillmentStatus, String buyerName, String buyerPhone, String buyerEmail,
                            String currency, long subtotalIdr, String shippingMethod, long shippingFeeIdr,
                            long totalIdr, String paymentMethod, JsonNode transferInstructions,
                            Instant reservationExpiresAt, boolean reservationExpired,
                            OrderAddressSnapshot destination, List<OrderItemSnapshot> items,
                            String carrier, String trackingNumber, String proofStatus, String reviewReason) { }
    public record OrderAddressSnapshot(String detail, String province, String city, String district,
                                       String postalCode, String village, String landmark) { }
    public record OrderItemSnapshot(UUID variantId, String productName, String variantName, String sku,
                                    long quantity, String currency, long unitPriceIdr, long subtotalIdr) { }
    public record OrderHistoryView(String eventType, Instant occurredAt, String actorType, UUID actorId,
                                   String result) { }
    public record FulfillmentContext(UUID tenantId, UUID orderId, String transactionStatus,
                                     String fulfillmentStatus, String currency, long shippingFeeIdr,
                                     String shippingMethod, OrderAddressSnapshot origin,
                                     OrderAddressSnapshot destination, String buyerName,
                                     String buyerPhone, String buyerEmail, List<OrderItemSnapshot> items,
                                     String carrier, String trackingNumber) { }
    public record PaymentContext(UUID tenantId, UUID orderId, String transactionStatus,
                                 String currency, long amountIdr, String paymentMethod,
                                 JsonNode transferInstructions, java.time.Instant deadline,
                                 boolean reservationExpired, String proofStatus, String reviewReason) { }
}
