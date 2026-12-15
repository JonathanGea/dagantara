package com.dagantara.backend.modules.payment.controller;

import com.dagantara.backend.common.api.ApiResponse;
import com.dagantara.backend.modules.payment.dto.PaymentDtos.Proof;
import com.dagantara.backend.modules.payment.dto.PaymentDtos.ReviewSummary;
import com.dagantara.backend.modules.payment.dto.PaymentDtos.Summary;
import com.dagantara.backend.modules.payment.service.PaymentService;
import com.dagantara.backend.modules.tenants.service.TenantRequestContext;
import com.dagantara.backend.modules.users.dto.AccountSession;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.Part;
import java.util.UUID;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import static com.dagantara.backend.common.security.AccountSessionFilter.ACCOUNT_ATTRIBUTE;

@RestController
@RequestMapping({"", com.dagantara.backend.common.api.ApiRoutes.STOREFRONT_SHOP})
public class PaymentController {
    private final PaymentService payments;
    private final TenantRequestContext contexts;
    public PaymentController(PaymentService payments,TenantRequestContext contexts) { this.payments=payments;this.contexts=contexts; }

    @GetMapping("/api/v1/orders/{orderId}/payment")
    public ResponseEntity<ApiResponse<Summary>> guestSummary(@PathVariable UUID orderId,
            @RequestHeader(value="X-Order-Access",required=false) String token,HttpServletRequest request) {
        UUID tenant=tenantId(request);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header("Referrer-Policy","no-referrer")
                .body(ApiResponse.success("Payment",payments.guestSummary(tenant,orderId,token)));
    }

    @PostMapping(path="/api/v1/orders/{orderId}/payment/proofs",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Proof>> submit(@PathVariable UUID orderId,
            @RequestHeader(value="X-Order-Access",required=false) String token,
            @RequestPart("proof") List<Part> proof,HttpServletRequest request) {
        if(proof.size()!=1) throw new com.dagantara.backend.common.exception.ApiException(org.springframework.http.HttpStatus.BAD_REQUEST,"INVALID_PAYMENT_PROOF","Exactly one image is required");
        var result=payments.submit(tenantId(request),orderId,token,proof.getFirst());
        return ResponseEntity.status(201).cacheControl(CacheControl.noStore())
                .header("Referrer-Policy","no-referrer").body(ApiResponse.success("Payment proof received",result));
    }

    @GetMapping("/api/v1/tenant/orders/{orderId}/payment/proofs/{proofId}")
    public ResponseEntity<byte[]> staffProof(@PathVariable UUID orderId,@PathVariable UUID proofId,
            @RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor) {
        var proof=payments.proof(actor.tenantId(),orderId,proofId,actor);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header("Referrer-Policy","no-referrer")
                .header("X-Content-Type-Options","nosniff")
                .contentType(MediaType.parseMediaType(proof.contentType())).body(proof.bytes());
    }

    @GetMapping("/api/v1/tenant/orders/{orderId}/payment")
    public ResponseEntity<ApiResponse<ReviewSummary>> reviewSummary(@PathVariable UUID orderId,
            @RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.success("Payment review",payments.reviewSummary(actor.tenantId(),orderId,actor)));
    }

    @PostMapping("/api/v1/tenant/orders/{orderId}/payment/request-changes")
    public ResponseEntity<ApiResponse<Void>> requestChanges(@PathVariable UUID orderId,
            @RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor,@RequestBody ReviewRequest request) {
        payments.requestChanges(actor.tenantId(),orderId,actor,request.reason());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.success("Payment changes requested",null));
    }

    @PostMapping("/api/v1/tenant/orders/{orderId}/payment/approve")
    public ResponseEntity<ApiResponse<Void>> approve(@PathVariable UUID orderId,
            @RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor) {
        payments.approve(actor.tenantId(),orderId,actor);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.success("Payment approved",null));
    }

    private UUID tenantId(HttpServletRequest request) {
        return contexts.resolveActiveTenant(request).orElseThrow(() ->
                new com.dagantara.backend.common.exception.ApiException(org.springframework.http.HttpStatus.NOT_FOUND,
                        "NOT_FOUND","Resource not found"));
    }
    public record ReviewRequest(String reason) { }
}
