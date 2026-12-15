package com.dagantara.backend.modules.orders.dto;

import com.dagantara.backend.modules.orders.dto.OrderDtos.OrderAddressSnapshot;
import com.dagantara.backend.modules.orders.dto.OrderDtos.OrderItemSnapshot;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Immutable checkout snapshot passed into the Order aggregate in the outer transaction. */
public record CreateOrderCommand(UUID tenantId, String orderNumber, String guestAccessToken,
                                 String buyerName, String buyerPhone, String buyerEmail,
                                 String currency, long subtotalIdr, String shippingMethod,
                                 long shippingFeeIdr, String paymentMethod,
                                 String transferInstructionsJson, OrderAddressSnapshot origin,
                                 OrderAddressSnapshot destination, List<OrderItemSnapshot> items,
                                 Map<UUID,Long> reservationQuantities) { }
