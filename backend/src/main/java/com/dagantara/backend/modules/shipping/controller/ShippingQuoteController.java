package com.dagantara.backend.modules.shipping.controller;

import com.dagantara.backend.common.api.ApiResponse;
import com.dagantara.backend.modules.shipping.dto.ShippingQuoteResponse;
import com.dagantara.backend.modules.shipping.dto.ShippingQuoteRequest;
import com.dagantara.backend.modules.shipping.service.ShippingQuoteService;
import com.dagantara.backend.modules.tenants.service.TenantRequestContext;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import static com.dagantara.backend.common.api.ApiRoutes.STOREFRONT_SHOP;

@RestController
public class ShippingQuoteController {
    private static final String QUOTE_PATH = "/api/v1/storefront/shipping/quote";
    private final TenantRequestContext contexts;
    private final ShippingQuoteService quotes;

    public ShippingQuoteController(TenantRequestContext contexts, ShippingQuoteService quotes) {
        this.contexts = contexts;
        this.quotes = quotes;
    }

    @PostMapping({QUOTE_PATH, STOREFRONT_SHOP + QUOTE_PATH})
    public ApiResponse<ShippingQuoteResponse> quote(HttpServletRequest request,
            @PathVariable(required = false) String shopSlug, @Valid @RequestBody ShippingQuoteRequest body) {
        UUID tenantId = contexts.resolveActiveTenant(request).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND));
        var quote = quotes.quote(tenantId, body.destination()).orElse(null);
        return ApiResponse.success("Shipping quote", ShippingQuoteResponse.from(quote));
    }
}
