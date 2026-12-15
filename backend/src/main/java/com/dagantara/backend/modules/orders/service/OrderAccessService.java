package com.dagantara.backend.modules.orders.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.orders.OrderAction;
import com.dagantara.backend.modules.orders.dto.OrderActor;
import com.dagantara.backend.modules.orders.dto.OrderDtos.OrderView;
import com.dagantara.backend.modules.orders.repository.OrderRepository;
import com.dagantara.backend.modules.tenants.repository.TenantAccountRepository;
import com.dagantara.backend.modules.users.dto.AccountSession;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderAccessService {
    private final TenantAccountRepository accounts;
    private final OrderRepository orders;
    public OrderAccessService(TenantAccountRepository accounts, OrderRepository orders) { this.accounts=accounts;this.orders=orders; }

    public UUID requireStaffTenant(UUID tenantId, AccountSession session, OrderAction action) {
        if (tenantId == null || session == null || !tenantId.equals(session.tenantId())) throw forbidden();
        var manager=accounts.findManager(session).orElseThrow(()->new ApiException(HttpStatus.UNAUTHORIZED,"UNAUTHORIZED","Session is no longer valid"));
        String permission = switch(action) { case READ -> "orders.read"; case PAYMENT_SUBMIT -> "payments.submit"; case PAYMENT_REVIEW -> "payments.verify"; case CANCEL -> "orders.cancel"; case FULFILL -> "shipping.fulfill"; };
        if (!manager.permissions().contains(permission)) throw forbidden();
        return tenantId;
    }
    public UUID requireStaff(UUID tenantId, UUID orderId, AccountSession session, OrderAction action) {
        if (tenantId == null || session == null || !tenantId.equals(session.tenantId())) throw forbidden();
        var manager=accounts.findManager(session).orElseThrow(()->new ApiException(HttpStatus.UNAUTHORIZED,"UNAUTHORIZED","Session is no longer valid"));
        String permission = switch(action) { case READ -> "orders.read"; case PAYMENT_SUBMIT -> "payments.submit"; case PAYMENT_REVIEW -> "payments.verify"; case CANCEL -> "orders.cancel"; case FULFILL -> "shipping.fulfill"; };
        if (!manager.permissions().contains(permission)) throw forbidden();
        if (orders.find(tenantId,orderId).isEmpty()) throw notFound();
        return tenantId;
    }
    public UUID requireGuest(UUID tenantId, UUID orderId, String accessToken, OrderAction action) {
        if (action != OrderAction.READ && action != OrderAction.PAYMENT_SUBMIT) throw notFound();
        if (accessToken == null || accessToken.isBlank()) throw notFound();
        try {
            byte[] hash=MessageDigest.getInstance("SHA-256").digest(accessToken.getBytes(StandardCharsets.UTF_8));
            if (orders.guest(tenantId,orderId,hash).isEmpty()) throw notFound();
        } catch (java.security.NoSuchAlgorithmException impossible) { throw new IllegalStateException(impossible); }
        return tenantId;
    }
    public com.dagantara.backend.modules.orders.dto.OrderDtos.FulfillmentContext fulfillmentContext(UUID tenantId, UUID orderId, OrderActor actor) {
        if (actor instanceof OrderActor.Staff s) requireStaff(tenantId,orderId,s.account(),OrderAction.FULFILL);
        else requireGuest(tenantId,orderId,((OrderActor.Guest)actor).accessToken(),OrderAction.READ);
        return orders.fulfillment(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
    }
    public com.dagantara.backend.modules.orders.dto.OrderDtos.PaymentContext paymentContext(UUID tenantId,UUID orderId,OrderActor actor){
        if(actor instanceof OrderActor.Staff s) requireStaff(tenantId,orderId,s.account(),OrderAction.PAYMENT_REVIEW);
        else requireGuest(tenantId,orderId,((OrderActor.Guest)actor).accessToken(),OrderAction.READ);
        var o=orders.find(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
        return new com.dagantara.backend.modules.orders.dto.OrderDtos.PaymentContext(tenantId,orderId,o.transactionStatus(),o.currency(),o.totalIdr(),o.paymentMethod(),o.transferInstructions(),o.reservationExpiresAt(),o.reservationExpired(),o.proofStatus(),o.reviewReason());
    }
    @Transactional
    public OrderView dispatch(UUID tenantId, UUID orderId, AccountSession staff, String carrier, String trackingNumber) {
        requireStaff(tenantId,orderId,staff,OrderAction.FULFILL);
        var order=orders.lock(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
        String c=carrier==null?"":carrier.trim(); if(c.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST,"INVALID_CARRIER","Carrier is required");
        if ("SHIPPED".equals(order.fulfillmentStatus()) || "RECEIVED".equals(order.fulfillmentStatus())) {
            if(c.equals(order.carrier()) && java.util.Objects.equals(clean(trackingNumber),order.trackingNumber())) return orders.find(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
            throw conflict();
        }
        if (!"PAID".equals(order.transactionStatus()) || !"READY_TO_SHIP".equals(order.fulfillmentStatus())) throw conflict();
        orders.updateDispatch(tenantId,orderId,c,clean(trackingNumber));
        orders.history(tenantId,orderId,"ORDER_DISPATCHED","STAFF",staff.id(),"SHIPPED");
        return orders.find(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
    }
    @Transactional
    public OrderView receive(UUID tenantId, UUID orderId, AccountSession staff) {
        requireStaff(tenantId,orderId,staff,OrderAction.FULFILL);
        var order=orders.lock(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
        if("RECEIVED".equals(order.fulfillmentStatus())) return orders.find(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
        if(!"SHIPPED".equals(order.fulfillmentStatus())) throw conflict();
        orders.updateStatus(tenantId,orderId,"PAID","RECEIVED");
        orders.history(tenantId,orderId,"ORDER_RECEIVED","STAFF",staff.id(),"RECEIVED");
        return orders.find(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
    }
    private static String clean(String x){return x==null||x.isBlank()?null:x.trim();}
    static ApiException forbidden(){return new ApiException(HttpStatus.FORBIDDEN,"FORBIDDEN","Insufficient order permissions");}
    public static ApiException notFound(){return new ApiException(HttpStatus.NOT_FOUND,"ORDER_NOT_FOUND","Order not found");}
    static ApiException conflict(){return new ApiException(HttpStatus.CONFLICT,"ORDER_STATE_CONFLICT","Order state does not allow this action");}
}
