package com.dagantara.backend.modules.orders.service;

import com.dagantara.backend.common.api.PageableRules;
import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.orders.OrderAction;
import com.dagantara.backend.modules.orders.dto.OrderDtos.*;
import com.dagantara.backend.modules.orders.repository.OrderRepository;
import com.dagantara.backend.modules.users.dto.AccountSession;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderQueryService {
    private final OrderAccessService access; private final OrderRepository orders; private final OrderExpiryService expiry;
    public OrderQueryService(OrderAccessService access,OrderRepository orders,OrderExpiryService expiry){this.access=access;this.orders=orders;this.expiry=expiry;}
    @Transactional(readOnly=true)
    public Page<OrderSummary> list(UUID tenant, AccountSession actor, Pageable page){
        access.requireStaffTenant(tenant,actor,OrderAction.READ);
        return orders.list(tenant,PageableRules.enforce(page,java.util.Set.of()));
    }
    @Transactional
    public OrderView staffDetail(UUID tenant,UUID id,AccountSession actor){
        access.requireStaff(tenant,id,actor,OrderAction.READ); refreshExpiry(tenant,id);return orders.find(tenant,id).orElseThrow(OrderAccessService::notFound);
    }
    @Transactional
    public OrderView guestDetail(UUID tenant,UUID id,String token){
        access.requireGuest(tenant,id,token,OrderAction.READ);
        refreshExpiry(tenant,id);
        var o=orders.guest(tenant,id,hash(token)).orElseThrow(OrderAccessService::notFound);
        return new OrderView(o.id(),o.orderNumber(),o.createdAt(),o.transactionStatus(),o.fulfillmentStatus(),o.buyerName(),o.buyerPhone(),o.buyerEmail(),o.currency(),o.subtotalIdr(),o.shippingMethod(),o.shippingFeeIdr(),o.totalIdr(),o.paymentMethod(),o.transferInstructions(),o.reservationExpiresAt(),o.reservationExpired(),o.destination(),o.items(),o.carrier(),o.trackingNumber(),o.proofStatus(),o.reviewReason());
    }
    @Transactional(readOnly=true)
    public List<OrderHistoryView> history(UUID tenant,UUID id,AccountSession actor){access.requireStaff(tenant,id,actor,OrderAction.READ);return orders.history(tenant,id);}
    private static byte[] hash(String token){try{return java.security.MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8));}catch(Exception e){throw new IllegalStateException(e);}}
    private void refreshExpiry(UUID tenant,UUID id){orders.find(tenant,id).filter(o->"PENDING_PAYMENT".equals(o.transactionStatus())&&o.reservationExpired()).ifPresent(o->expiry.expireLocked(tenant,id));}
}
