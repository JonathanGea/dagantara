package com.dagantara.backend.modules.payment.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.payment.repository.PaymentRepository;
import com.dagantara.backend.modules.payment.repository.PaymentRepository.Instructions;
import com.dagantara.backend.modules.users.dto.AccountSession;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentConfigurationService {
    private final PaymentRepository payments;
    private final PaymentAccess access;
    public PaymentConfigurationService(PaymentRepository payments, PaymentAccess access) {
        this.payments = payments; this.access = access;
    }

    @Transactional(readOnly = true)
    public Instructions read(AccountSession actor) {
        UUID tenant = access.requireReviewer(actor);
        return payments.instructions(tenant).orElseThrow(PaymentConfigurationService::missing);
    }

    @Transactional
    public Instructions save(AccountSession actor, String bank, String number, String holder) {
        UUID tenant = access.requireReviewer(actor);
        Instructions value = validate(bank, number, holder);
        payments.saveInstructions(tenant, value);
        return value;
    }

    private static Instructions validate(String bank, String number, String holder) {
        if (blank(bank) || blank(number) || blank(holder) || bank.length() > 120 || number.length() > 80
                || holder.length() > 160) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Transfer instructions are incomplete");
        }
        return new Instructions(bank.trim(), number.trim(), holder.trim());
    }
    private static boolean blank(String value) { return value == null || value.isBlank(); }
    private static ApiException missing() { return new ApiException(HttpStatus.CONFLICT, "TRANSFER_INSTRUCTIONS_MISSING", "Transfer instructions are not configured"); }
}
