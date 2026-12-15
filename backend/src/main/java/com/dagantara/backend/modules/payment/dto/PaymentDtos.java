package com.dagantara.backend.modules.payment.dto;

import java.time.Instant;
import java.util.UUID;
import com.fasterxml.jackson.databind.JsonNode;

public final class PaymentDtos {
    private PaymentDtos() { }

    public record Summary(UUID orderId, String method, String currency, long amountMinor,
                          String proofStatus, String reviewReason, Instant dueAt,
                          boolean reservationExpired, JsonNode transferInstructions) { }

    public record Proof(UUID id, String contentType, long byteSize, Instant uploadedAt) { }

    public record ReviewSummary(UUID orderId,String method,String currency,long amountMinor,String proofStatus,
                                String reviewReason,Instant dueAt,boolean reservationExpired,UUID latestProofId) { }

    public record ReviewRequest(String reason) { }
}
