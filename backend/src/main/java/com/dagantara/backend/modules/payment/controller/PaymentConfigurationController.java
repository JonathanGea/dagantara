package com.dagantara.backend.modules.payment.controller;

import com.dagantara.backend.common.api.ApiResponse;
import com.dagantara.backend.common.api.ApiRoutes;
import com.dagantara.backend.modules.payment.repository.PaymentRepository.Instructions;
import com.dagantara.backend.modules.payment.service.PaymentConfigurationService;
import com.dagantara.backend.modules.users.dto.AccountSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static com.dagantara.backend.common.security.AccountSessionFilter.ACCOUNT_ATTRIBUTE;

@RestController
@RequestMapping(ApiRoutes.V1 + "/tenant/payment-instructions")
public class PaymentConfigurationController {
    private final PaymentConfigurationService settings;
    public PaymentConfigurationController(PaymentConfigurationService settings) { this.settings = settings; }

    @GetMapping
    public ResponseEntity<ApiResponse<Instructions>> read(@RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.success("Transfer instructions", settings.read(actor)));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<Instructions>> save(@RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor,
                                                           @Valid @RequestBody Request request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.success(
                "Transfer instructions saved", settings.save(actor, request.bankName(), request.accountNumber(), request.accountHolder())));
    }

    public record Request(@NotBlank @Size(max = 120) String bankName,
                          @NotBlank @Size(max = 80) String accountNumber,
                          @NotBlank @Size(max = 160) String accountHolder) { }
}
