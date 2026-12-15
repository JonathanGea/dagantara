package com.dagantara.backend.modules.orders.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.orders.OrderAction;
import com.dagantara.backend.modules.orders.dto.OrderActor;
import com.dagantara.backend.modules.orders.repository.OrderRepository;
import com.dagantara.backend.modules.users.dto.AccountSession;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

@Service
public class OrderPaymentLockService {
    private final OrderRepository orders;private final OrderAccessService access;private final ObjectProvider<OrderReservationPort> reservations;
    public OrderPaymentLockService(OrderRepository orders,OrderAccessService access,ObjectProvider<OrderReservationPort> reservations){this.orders=orders;this.access=access;this.reservations=reservations;}
    @Transactional(propagation=Propagation.MANDATORY)
    public OrderPaymentMutation lockForProofMutation(UUID tenantId,UUID orderId,OrderActor actor,String guestToken,OrderAction action){
        UUID actorId=null;String actorType;
        if(actor instanceof OrderActor.Staff s){actorId=s.account().id();actorType="STAFF";access.requireStaff(tenantId,orderId,s.account(),action);}
        else {actorType="GUEST";access.requireGuest(tenantId,orderId,guestToken,action);}
        var order=orders.lock(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
        var expiry=order.reservationExpiresAt();
        var mutation=new OrderPaymentMutation(tenantId,orderId,actorId,actorType,order.transactionStatus(),order.totalIdr(),expiry,!expiry.isAfter(Instant.now()),new OrderPaymentMutation.OrderRepositoryAccess(){
            public boolean updatePending(UUID t,UUID o,boolean p){if(orders.proofPending(t,o)==p)return false;orders.proofPending(t,o,p);return true;}
            public void addHistory(UUID t,UUID o,String e,String a,UUID id,String r){orders.history(t,o,e,a,id,r);}
        });
        return mutation;
    }
    @Transactional(propagation=Propagation.MANDATORY)
    public void approve(UUID tenantId,UUID orderId,AccountSession staff){
        access.requireStaff(tenantId,orderId,staff,OrderAction.PAYMENT_REVIEW);
        var order=orders.lock(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
        if("PAID".equals(order.transactionStatus()))return;
        if(!"PENDING_PAYMENT".equals(order.transactionStatus()) || !orders.proofPending(tenantId,orderId))throw conflict();
        if(!order.reservationExpiresAt().isAfter(Instant.now()))throw conflict();
        reservations.getObject().commit(tenantId,orderId);
        orders.updateStatus(tenantId,orderId,"PAID","READY_TO_SHIP");
        orders.proofPending(tenantId,orderId,false);
        orders.history(tenantId,orderId,"PAYMENT_APPROVED","STAFF",staff.id(),"PAID");
    }
    @Transactional
    public void cancel(UUID tenantId,UUID orderId,AccountSession staff){
        access.requireStaff(tenantId,orderId,staff,OrderAction.CANCEL);
        var order=orders.lock(tenantId,orderId).orElseThrow(OrderAccessService::notFound);
        if("CANCELLED".equals(order.transactionStatus()))return;
        if(!"PENDING_PAYMENT".equals(order.transactionStatus())||orders.proofPending(tenantId,orderId))throw conflict();
        reservations.getObject().release(tenantId,orderId);
        orders.updateStatus(tenantId,orderId,"CANCELLED",null);
        orders.history(tenantId,orderId,"ORDER_CANCELLED","STAFF",staff.id(),"CANCELLED");
    }
    private static ApiException conflict(){return new ApiException(HttpStatus.CONFLICT,"ORDER_STATE_CONFLICT","Order state does not allow this action");}
}
