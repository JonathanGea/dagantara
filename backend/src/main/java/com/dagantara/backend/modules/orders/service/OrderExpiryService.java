package com.dagantara.backend.modules.orders.service;

import com.dagantara.backend.modules.orders.repository.OrderRepository;
import java.time.Instant;
import java.util.UUID;
import com.dagantara.backend.modules.inventory.service.InventoryReservationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Applies Inventory expiry hints only after locking the owning Order row. */
@Service
public class OrderExpiryService {
    private final OrderRepository orders;
    private final InventoryReservationService reservations;
    public OrderExpiryService(OrderRepository orders,InventoryReservationService reservations){this.orders=orders;this.reservations=reservations;}
    @Transactional
    public int expireCandidates(int limit){
        int changed=0;
        for(var candidate:reservations.expiredCandidates(limit)){
            var order=orders.lock(candidate.tenantId(),candidate.orderId()).orElse(null);
            if(order==null||!"PENDING_PAYMENT".equals(order.transactionStatus())||order.reservationExpiresAt().isAfter(Instant.now()))continue;
            if(reservations.expireLockedOrder(candidate.tenantId(),candidate.orderId()).changed()){
                orders.history(candidate.tenantId(),candidate.orderId(),"ORDER_RESERVATION_EXPIRED","SYSTEM",null,"EXPIRED");changed++;
            }
        }
        return changed;
    }
    @Transactional
    public boolean expireLocked(UUID tenantId,UUID orderId){
        var order=orders.lock(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
        if(!"PENDING_PAYMENT".equals(order.transactionStatus())||order.reservationExpiresAt().isAfter(Instant.now()))return false;
        if(!reservations.expireLockedOrder(tenantId,orderId).changed())return false;
        orders.history(tenantId,orderId,"ORDER_RESERVATION_EXPIRED","SYSTEM",null,"EXPIRED");return true;
    }
}
