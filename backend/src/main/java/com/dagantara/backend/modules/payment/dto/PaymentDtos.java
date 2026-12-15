package com.dagantara.backend.modules.payment.dto;

import java.time.Instant;
import java.util.UUID;

public final class PaymentDtos {
    private PaymentDtos() { }

    public record Summary(UUID orderId, String method, String currency, long amountMinor,
                          String proofStatus, String reviewReason, Instant dueAt,
                          boolean reservationExpired, String transferInstructions) { }

    public record Proof(UUID id, String contentType, long byteSize, Instant uploadedAt) { }

    public record ReviewRequest(String reason) { }
}
