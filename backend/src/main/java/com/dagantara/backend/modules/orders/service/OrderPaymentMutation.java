package com.dagantara.backend.modules.orders.service;

import java.time.Instant;
import java.util.UUID;

public final class OrderPaymentMutation {
    private final UUID tenantId, orderId, actorId;
    private final String actorType, status;
    private final long amountIdr;
    private final Instant deadline;
    private final boolean expired;
    private final OrderRepositoryAccess repository;
    OrderPaymentMutation(UUID tenantId,UUID orderId,UUID actorId,String actorType,String status,long amountIdr,Instant deadline,boolean expired,OrderRepositoryAccess repository){this.tenantId=tenantId;this.orderId=orderId;this.actorId=actorId;this.actorType=actorType;this.status=status;this.amountIdr=amountIdr;this.deadline=deadline;this.expired=expired;this.repository=repository;}
    public UUID tenantId(){return tenantId;} public UUID orderId(){return orderId;} public String transactionStatus(){return status;} public long amountIdr(){return amountIdr;} public Instant deadline(){return deadline;} public boolean expired(){return expired;}
    public boolean setProofPending(boolean pending,String eventType,String result){if(!repository.updatePending(tenantId,orderId,pending))return false;repository.addHistory(tenantId,orderId,eventType,actorType,actorId,result);return true;}
    public void setPaymentSummary(String status,String reason){repository.updatePaymentSummary(tenantId,orderId,status,reason);}
    public boolean setProofPending(boolean pending,String eventType,String result,String reason){
        if(!repository.updatePending(tenantId,orderId,pending))return false;
        String status="PAYMENT_CHANGES_REQUESTED".equals(eventType)?"CHANGES_REQUESTED":"PENDING";
        repository.updatePaymentSummary(tenantId,orderId,status,reason);
        repository.addHistory(tenantId,orderId,eventType,actorType,actorId,result);return true;
    }
    interface OrderRepositoryAccess {boolean updatePending(UUID t,UUID o,boolean p);void addHistory(UUID t,UUID o,String e,String a,UUID actor,String r);void updatePaymentSummary(UUID t,UUID o,String s,String reason);}
}
