package com.dagantara.backend.modules.payment.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.orders.OrderAction;
import com.dagantara.backend.modules.orders.dto.OrderActor;
import com.dagantara.backend.modules.orders.service.OrderPaymentLockService;
import com.dagantara.backend.modules.orders.service.OrderAccessService;
import com.dagantara.backend.modules.payment.dto.PaymentDtos.Proof;
import com.dagantara.backend.modules.payment.repository.PaymentRepository;
import com.dagantara.backend.modules.payment.repository.PaymentRepository.StoredSummary;
import com.dagantara.backend.modules.payment.dto.PaymentDtos.Summary;
import com.dagantara.backend.modules.payment.service.PaymentProofStorage.StoredProof;
import com.dagantara.backend.modules.users.dto.AccountSession;
import jakarta.servlet.http.Part;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class PaymentService {
    private final PaymentRepository payments;
    private final PaymentAccess access;
    private final PaymentProofStorage storage;
    private final OrderPaymentLockService orderLocks;
    private final OrderAccessService orderAccess;

    public PaymentService(PaymentRepository payments, PaymentAccess access, PaymentProofStorage storage,
                          OrderPaymentLockService orderLocks,OrderAccessService orderAccess) {
        this.payments=payments;this.access=access;this.storage=storage;this.orderLocks=orderLocks;this.orderAccess=orderAccess;
    }

    /** Called in the Order creation transaction with values from the just-created snapshot. */
    @Transactional
    public void snapshot(UUID tenantId, UUID orderId, String currency, long amount, String instructions) {
        if(currency==null || currency.length()!=3 || amount<0 || instructions==null || instructions.isBlank())
            throw new ApiException(HttpStatus.BAD_REQUEST,"PAYMENT_SNAPSHOT_INVALID","Payment snapshot is incomplete");
        payments.createSnapshot(tenantId,orderId,currency,amount,instructions);
    }

    @Transactional
    public Proof submit(UUID tenantId, UUID orderId, String guestToken, Part image) {
        var mutation=orderLocks.lockForProofMutation(tenantId,orderId,new OrderActor.Guest(guestToken),guestToken,OrderAction.PAYMENT_SUBMIT);
        requirePending(mutation.transactionStatus());
        var stored=storage.write(image);
        UUID id=UUID.randomUUID();
        try {
            boolean first=payments.find(tenantId,orderId)
                    .map(existing -> "NOT_SUBMITTED".equals(existing.proofStatus()) || "CHANGES_REQUESTED".equals(existing.proofStatus()))
                    .orElse(false);
            payments.insertProof(tenantId,orderId,id,stored);
            payments.markPending(tenantId,orderId);
            mutation.setProofPending(true,first?"PAYMENT_PROOF_RECEIVED":"PAYMENT_PROOF_RESUBMITTED","PENDING");
            cleanupAfterCompletion(stored.objectKey(),false);
        } catch (RuntimeException failure) {
            storage.discard(stored.objectKey());
            throw failure;
        }
        return new Proof(id,stored.contentType(),stored.byteSize(),java.time.Instant.now());
    }

    @Transactional(readOnly=true)
    public Summary guestSummary(UUID tenantId,UUID orderId,String token) {
        orderAccess.requireGuest(tenantId,orderId,token,OrderAction.READ);
        var mutation=orderLocks.lockForProofMutation(tenantId,orderId,new OrderActor.Guest(token),token,OrderAction.READ);
        StoredSummary stored=payments.find(tenantId,orderId).orElseThrow(PaymentService::notFound);
        return new Summary(orderId,stored.method(),stored.currency(),stored.amountMinor(),stored.proofStatus(),
                stored.reviewReason(),mutation.deadline(),mutation.expired(),stored.transferInstructions());
    }

    @Transactional
    public void requestChanges(UUID tenantId,UUID orderId,AccountSession staff,String reason) {
        access.requireReviewer(staff);
        var mutation=orderLocks.lockForProofMutation(tenantId,orderId,new OrderActor.Staff(staff),null,OrderAction.PAYMENT_REVIEW);
        requirePending(mutation.transactionStatus());
        if(reason==null || reason.isBlank() || reason.trim().length()>1000)
            throw new ApiException(HttpStatus.BAD_REQUEST,"VALIDATION_ERROR","A review reason is required");
        if(payments.find(tenantId,orderId).filter(p->"PENDING".equals(p.proofStatus())).isEmpty()) throw conflict();
        payments.requestChanges(tenantId,orderId,reason.trim());
        mutation.setProofPending(false,"PAYMENT_CHANGES_REQUESTED","CHANGES_REQUESTED");
    }

    @Transactional
    public void approve(UUID tenantId,UUID orderId,AccountSession staff) {
        access.requireReviewer(staff);
        var mutation=orderLocks.lockForProofMutation(tenantId,orderId,new OrderActor.Staff(staff),null,OrderAction.PAYMENT_REVIEW);
        requirePending(mutation.transactionStatus());
        if(mutation.expired()) throw conflict();
        StoredSummary summary=payments.find(tenantId,orderId).orElseThrow(PaymentService::notFound);
        if(!"PENDING".equals(summary.proofStatus()) || summary.amountMinor()!=mutation.amountIdr()) throw conflict();
        orderLocks.approve(tenantId,orderId,staff);
        if(payments.approve(tenantId,orderId)!=1) throw conflict();
    }

    @Transactional(readOnly=true)
    public PrivateProof proof(UUID tenantId,UUID orderId,UUID proofId,AccountSession staff) {
        access.requireReviewer(staff);
        orderLocks.lockForProofMutation(tenantId,orderId,new OrderActor.Staff(staff),null,OrderAction.PAYMENT_REVIEW);
        var proof=payments.findProof(tenantId,orderId,proofId);
        return new PrivateProof(proof.contentType(),storage.read(proof.objectKey()));
    }

    private void cleanupAfterCompletion(String key,boolean discardOnCommit) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCompletion(int status) {
                if ((status==STATUS_COMMITTED)==discardOnCommit) storage.discard(key);
            }
        });
    }
    private static void requirePending(String status) {
        if(!"PENDING_PAYMENT".equals(status)) throw conflict();
    }
    private static ApiException conflict(){return new ApiException(HttpStatus.CONFLICT,"PAYMENT_STATE_CONFLICT","Order is not available for this payment action");}
    private static ApiException notFound(){return new ApiException(HttpStatus.NOT_FOUND,"NOT_FOUND","Resource not found");}
    public record PrivateProof(String contentType,byte[] bytes) { }
}
