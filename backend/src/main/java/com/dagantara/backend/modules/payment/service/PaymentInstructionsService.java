package com.dagantara.backend.modules.payment.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.payment.repository.PaymentRepository;
import com.dagantara.backend.modules.payment.repository.PaymentRepository.Instructions;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read-only Checkout contract; operational staff manage the underlying record out of band. */
@Service
public class PaymentInstructionsService {
    private final PaymentRepository payments;
    public PaymentInstructionsService(PaymentRepository payments) { this.payments=payments; }

    @Transactional(readOnly=true)
    public Instructions forCheckout(UUID tenantId) {
        if(tenantId==null) throw unavailable();
        return payments.instructions(tenantId).filter(PaymentInstructionsService::complete)
                .orElseThrow(PaymentInstructionsService::unavailable);
    }

    private static boolean complete(Instructions i) {
        return i.bankName()!=null&&!i.bankName().isBlank()&&i.accountNumber()!=null&&!i.accountNumber().isBlank()
                &&i.accountHolder()!=null&&!i.accountHolder().isBlank();
    }
    private static ApiException unavailable() {
        return new ApiException(HttpStatus.CONFLICT,"TRANSFER_INSTRUCTIONS_MISSING","Transfer instructions are not configured");
    }
}
