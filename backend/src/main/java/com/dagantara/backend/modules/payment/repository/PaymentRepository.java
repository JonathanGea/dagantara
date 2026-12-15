package com.dagantara.backend.modules.payment.repository;

import com.dagantara.backend.modules.payment.service.PaymentProofStorage.StoredProof;
import java.sql.Types;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class PaymentRepository {
    private final JdbcClient jdbc;
    public PaymentRepository(JdbcClient jdbc) { this.jdbc = jdbc; }

    /** Operational configuration reader used by Checkout when it snapshots a new order. */
    public Optional<Instructions> instructions(UUID tenantId) {
        return jdbc.sql("SELECT bank_name, account_number, account_holder FROM tenant_transfer_instructions WHERE tenant_id=:tenant")
                .param("tenant", tenantId).query((rs, n) -> new Instructions(rs.getString(1), rs.getString(2), rs.getString(3))).optional();
    }

    public Optional<StoredSummary> find(UUID tenantId, UUID orderId) {
        return jdbc.sql("""
                SELECT method,currency,amount_minor,proof_status,review_reason,reviewed_at,transfer_instructions
                FROM order_payments WHERE tenant_id=:tenant AND order_id=:order
                """).param("tenant", tenantId).param("order", orderId)
                .query((rs,n) -> new StoredSummary(rs.getString("method"), rs.getString("currency"),
                        rs.getLong("amount_minor"), rs.getString("proof_status"), rs.getString("review_reason"),
                        rs.getTimestamp("reviewed_at") == null ? null : rs.getTimestamp("reviewed_at").toInstant(),
                        rs.getString("transfer_instructions")))
                .optional();
    }

    public void createSnapshot(UUID tenantId, UUID orderId, String currency, long amount, String instructions) {
        jdbc.sql("""
                INSERT INTO order_payments (tenant_id,order_id,currency,amount_minor,transfer_instructions)
                VALUES (:tenant,:order,:currency,:amount,:instructions)
                ON CONFLICT (tenant_id,order_id) DO NOTHING
                """).param("tenant",tenantId).param("order",orderId).param("currency",currency)
                .param("amount",amount).param("instructions",instructions).update();
    }

    public void insertProof(UUID tenantId, UUID orderId, UUID proofId, StoredProof proof) {
        jdbc.sql("""
                INSERT INTO order_payment_proofs (tenant_id, order_id, id, object_key, content_type, byte_size, sha256)
                VALUES (:tenant, :order, :id, :key, :type, :size, decode(:sha, 'hex'))
                """).param("tenant", tenantId).param("order", orderId).param("id", proofId)
                .param("key", proof.objectKey()).param("type", proof.contentType()).param("size", proof.byteSize())
                .param("sha", proof.sha256()).update();
    }

    public Proof findProof(UUID tenantId, UUID orderId, UUID proofId) {
        return jdbc.sql("""
                SELECT id,object_key,content_type,byte_size,uploaded_at FROM order_payment_proofs
                WHERE tenant_id=:tenant AND order_id=:order AND id=:proof
                """).param("tenant",tenantId).param("order",orderId).param("proof",proofId)
                .query((rs,n)->new Proof(rs.getObject("id",UUID.class),rs.getString("object_key"),
                        rs.getString("content_type"),rs.getLong("byte_size"),rs.getTimestamp("uploaded_at").toInstant()))
                .optional().orElseThrow(PaymentRepository::notFound);
    }

    public Optional<UUID> latestProofId(UUID tenantId,UUID orderId) {
        return jdbc.sql("SELECT id FROM order_payment_proofs WHERE tenant_id=:tenant AND order_id=:order ORDER BY uploaded_at DESC,id DESC LIMIT 1")
                .param("tenant",tenantId).param("order",orderId).query(UUID.class).optional();
    }

    public int requestChanges(UUID tenantId, UUID orderId, String reason) {
        return jdbc.sql("""
                UPDATE order_payments SET proof_status='CHANGES_REQUESTED',review_reason=:reason,
                    reviewed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP
                WHERE tenant_id=:tenant AND order_id=:order AND proof_status='PENDING'
                """).param("tenant",tenantId).param("order",orderId).param("reason",reason,Types.VARCHAR).update();
    }

    public int approve(UUID tenantId, UUID orderId) {
        return jdbc.sql("""
                UPDATE order_payments SET proof_status='APPROVED',review_reason=NULL,
                    reviewed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP
                WHERE tenant_id=:tenant AND order_id=:order AND proof_status='PENDING'
                """).param("tenant",tenantId).param("order",orderId).update();
    }

    public int markPending(UUID tenantId, UUID orderId) {
        return jdbc.sql("""
                UPDATE order_payments SET proof_status='PENDING', review_reason=NULL,
                    reviewed_at=NULL, updated_at=CURRENT_TIMESTAMP
                WHERE tenant_id=:tenant AND order_id=:order AND proof_status IN ('NOT_SUBMITTED','CHANGES_REQUESTED','PENDING')
                """).param("tenant", tenantId).param("order", orderId).update();
    }

    public record Instructions(String bankName, String accountNumber, String accountHolder) { }
    public record StoredSummary(String method,String currency,long amountMinor,String proofStatus,String reviewReason,
                                java.time.Instant reviewedAt,String transferInstructions) { }
    public record Proof(UUID id,String objectKey,String contentType,long byteSize,java.time.Instant uploadedAt) { }
    private static com.dagantara.backend.common.exception.ApiException notFound() {
        return new com.dagantara.backend.common.exception.ApiException(org.springframework.http.HttpStatus.NOT_FOUND,"NOT_FOUND","Resource not found");
    }
}
