package com.dagantara.backend.modules.orders.service;
import java.util.UUID;
import java.time.Instant;
import java.util.Map;
public interface OrderReservationPort {
    void reserve(UUID tenantId,UUID orderId,Map<UUID,Long> quantities,Instant orderCreatedAt);
    void commit(UUID tenantId,UUID orderId);
    void release(UUID tenantId,UUID orderId);
}
