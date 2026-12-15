package com.dagantara.backend.modules.checkout.dto;

import com.dagantara.backend.modules.shipping.dto.DomesticAddress;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class CheckoutRequests {
    private CheckoutRequests() { }
    public record Quote(@Valid DomesticAddress destination) { }
    public record Submit(@NotBlank @Size(max=200) String idempotencyKey,
                         @NotBlank String confirmationFingerprint,
                         @NotBlank String buyerName, @NotBlank String buyerPhone,
                         @Email String buyerEmail, @Valid DomesticAddress destination) { }
}
