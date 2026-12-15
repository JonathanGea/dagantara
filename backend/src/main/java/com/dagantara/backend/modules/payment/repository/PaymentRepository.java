package com.dagantara.backend.modules.payment.repository;

import com.dagantara.backend.modules.payment.service.PaymentProofStorage.StoredProof;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class PaymentRepository {
    private final JdbcClient jdbc;
    public PaymentRepository(JdbcClient jdbc) { this.jdbc = jdbc; }

    public Optional<Instructions> instructions(UUID tenantId) {
        return jdbc.sql("SELECT bank_name, account_number, account_holder FROM tenant_transfer_instructions WHERE tenant_id=:tenant")
                .param("tenant", tenantId).query((rs, n) -> new Instructions(rs.getString(1), rs.getString(2), rs.getString(3))).optional();
    }

    public void saveInstructions(UUID tenantId, Instructions value) {
        jdbc.sql("""
                INSERT INTO tenant_transfer_instructions (tenant_id, bank_name, account_number, account_holder)
                VALUES (:tenant, :bank, :number, :holder)
                ON CONFLICT (tenant_id) DO UPDATE SET bank_name=EXCLUDED.bank_name,
                  account_number=EXCLUDED.account_number, account_holder=EXCLUDED.account_holder,
                  updated_at=CURRENT_TIMESTAMP
                """).param("tenant", tenantId).param("bank", value.bankName()).param("number", value.accountNumber())
                .param("holder", value.accountHolder()).update();
    }

    public void insertProof(UUID tenantId, UUID orderId, UUID proofId, StoredProof proof) {
        jdbc.sql("""
                INSERT INTO order_payment_proofs (tenant_id, order_id, id, object_key, content_type, byte_size, sha256)
                VALUES (:tenant, :order, :id, :key, :type, :size, decode(:sha, 'hex'))
                """).param("tenant", tenantId).param("order", orderId).param("id", proofId)
                .param("key", proof.objectKey()).param("type", proof.contentType()).param("size", proof.byteSize())
                .param("sha", proof.sha256()).update();
    }

    public void markPending(UUID tenantId, UUID orderId) {
        jdbc.sql("""
                UPDATE order_payments SET proof_status='PENDING', review_reason=NULL,
                    reviewed_at=NULL, updated_at=CURRENT_TIMESTAMP
                WHERE tenant_id=:tenant AND order_id=:order AND proof_status IN ('NOT_SUBMITTED','CHANGES_REQUESTED','PENDING')
                """).param("tenant", tenantId).param("order", orderId).update();
    }

    public record Instructions(String bankName, String accountNumber, String accountHolder) { }
}
