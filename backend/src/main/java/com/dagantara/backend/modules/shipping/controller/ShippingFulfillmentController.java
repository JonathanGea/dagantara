package com.dagantara.backend.modules.shipping.controller;

import com.dagantara.backend.common.api.ApiResponse;
import com.dagantara.backend.modules.shipping.dto.DispatchShipmentRequest;
import com.dagantara.backend.modules.shipping.dto.FulfillmentResponses.FulfillmentDetails;
import com.dagantara.backend.modules.shipping.dto.FulfillmentResponses.GuestFulfillment;
import com.dagantara.backend.modules.shipping.service.ShippingFulfillmentService;
import com.dagantara.backend.modules.tenants.service.TenantRequestContext;
import com.dagantara.backend.modules.users.dto.AccountSession;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static com.dagantara.backend.common.api.ApiRoutes.STOREFRONT_SHOP;
import static com.dagantara.backend.common.security.AccountSessionFilter.ACCOUNT_ATTRIBUTE;

@RestController
@RequestMapping({"/api/v1/orders/{orderId}/fulfillment", STOREFRONT_SHOP + "/api/v1/orders/{orderId}/fulfillment"})
public class ShippingFulfillmentController {
    private final TenantRequestContext contexts;
    private final ShippingFulfillmentService fulfillment;

    public ShippingFulfillmentController(TenantRequestContext contexts, ShippingFulfillmentService fulfillment) {
        this.contexts = contexts;
        this.fulfillment = fulfillment;
    }

    @GetMapping
    public ApiResponse<FulfillmentDetails> details(@PathVariable UUID orderId,
            @RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor, HttpServletRequest request) {
        return ApiResponse.success("Order fulfillment", fulfillment.staffDetails(tenant(request), orderId, actor));
    }

    @PostMapping("/dispatch")
    public ApiResponse<FulfillmentDetails> dispatch(@PathVariable UUID orderId,
            @RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor, HttpServletRequest request,
            @Valid @RequestBody DispatchShipmentRequest body) {
        return ApiResponse.success("Order marked as shipped",
                fulfillment.dispatch(tenant(request), orderId, actor, body));
    }

    @PostMapping("/receive")
    public ApiResponse<FulfillmentDetails> receive(@PathVariable UUID orderId,
            @RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor, HttpServletRequest request) {
        return ApiResponse.success("Order marked as received", fulfillment.receive(tenant(request), orderId, actor));
    }

    @GetMapping("/guest")
    public ResponseEntity<ApiResponse<GuestFulfillment>> guestDetails(@PathVariable UUID orderId,
            @RequestHeader(value = "X-Order-Access", required = false) String accessToken,
            HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .body(ApiResponse.success("Order fulfillment",
                        fulfillment.guestDetails(tenant(request), orderId, accessToken)));
    }

    private UUID tenant(HttpServletRequest request) {
        return contexts.resolveActiveTenant(request)
                .orElseThrow(com.dagantara.backend.modules.orders.service.OrderAccessService::notFound);
    }
}
