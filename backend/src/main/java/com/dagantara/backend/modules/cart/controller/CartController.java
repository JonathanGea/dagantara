package com.dagantara.backend.modules.cart.controller;

import com.dagantara.backend.common.api.ApiResponse;
import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.cart.dto.CartDtos.CartResponse;
import com.dagantara.backend.modules.cart.dto.CartDtos.SetItemRequest;
import com.dagantara.backend.modules.cart.dto.CartDtos.SetItemResult;
import com.dagantara.backend.modules.cart.service.CartService;
import com.dagantara.backend.modules.tenants.service.TenantRequestContext;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.Arrays;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import static com.dagantara.backend.common.api.ApiRoutes.STOREFRONT_API_CART;
import static com.dagantara.backend.common.api.ApiRoutes.STOREFRONT_SHOP;

@RestController
public class CartController {
    private static final String CART_COOKIE = "DAGANTARA_CART";
    private static final String COOKIE_MAX_AGE = "315360000";
    private final TenantRequestContext contexts;
    private final CartService carts;

    public CartController(TenantRequestContext contexts, CartService carts) {
        this.contexts = contexts;
        this.carts = carts;
    }

    @GetMapping({STOREFRONT_API_CART, STOREFRONT_SHOP + STOREFRONT_API_CART})
    public ResponseEntity<ApiResponse<CartResponse>> read(HttpServletRequest request, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        UUID tenantId = tenantId(request);
        return ResponseEntity.ok(ApiResponse.success("Cart", carts.read(tenantId, cookieToken(request))));
    }

    @PutMapping({STOREFRONT_API_CART + "/items/{variantId}",
            STOREFRONT_SHOP + STOREFRONT_API_CART + "/items/{variantId}"})
    public ResponseEntity<ApiResponse<CartResponse>> set(HttpServletRequest request, HttpServletResponse response,
                                                          @PathVariable UUID variantId,
                                                          @Valid @RequestBody SetItemRequest body) {
        response.setHeader("Cache-Control", "no-store");
        requireSameOrigin(request);
        UUID tenantId = tenantId(request);
        SetItemResult result = carts.set(tenantId, cookieToken(request), variantId, body.quantity());
        ResponseCookie cookie = cookie(request, result.token());
        return ResponseEntity.ok().header("Set-Cookie", cookie.toString())
                .body(ApiResponse.success("Cart updated", result.cart()));
    }

    @DeleteMapping({STOREFRONT_API_CART + "/items/{variantId}",
            STOREFRONT_SHOP + STOREFRONT_API_CART + "/items/{variantId}"})
    public ResponseEntity<ApiResponse<CartResponse>> remove(HttpServletRequest request, HttpServletResponse response,
                                                             @PathVariable UUID variantId) {
        response.setHeader("Cache-Control", "no-store");
        requireSameOrigin(request);
        UUID tenantId = tenantId(request);
        return ResponseEntity.ok(ApiResponse.success("Cart item removed",
                carts.remove(tenantId, cookieToken(request), variantId)));
    }

    private UUID tenantId(HttpServletRequest request) {
        return contexts.resolveActiveTenant(request).orElseThrow(CartController::notFound);
    }

    private static String cookieToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        return cookies == null ? null : Arrays.stream(cookies)
                .filter(cookie -> CART_COOKIE.equals(cookie.getName())).map(Cookie::getValue)
                .filter(value -> value.length() <= 128 && value.matches("[A-Za-z0-9_-]{32,128}"))
                .findFirst().orElse(null);
    }

    private static ResponseCookie cookie(HttpServletRequest request, String token) {
        String route = STOREFRONT_API_CART;
        String uri = request.getRequestURI().substring(request.getContextPath().length());
        int routeStart = uri.lastIndexOf(route);
        String path = routeStart <= 0 ? "/" : uri.substring(0, routeStart);
        return ResponseCookie.from(CART_COOKIE, token).httpOnly(true).secure(request.isSecure())
                .sameSite("Lax").path(path).maxAge(Long.parseLong(COOKIE_MAX_AGE)).build();
    }

    private static void requireSameOrigin(HttpServletRequest request) {
        String origin = request.getHeader("Origin");
        if (origin == null || origin.isBlank()) {
            return;
        }
        try {
            URI parsed = URI.create(origin);
            int port = parsed.getPort() == -1 ? ("https".equalsIgnoreCase(parsed.getScheme()) ? 443 : 80)
                    : parsed.getPort();
            int requestPort = request.getServerPort();
            boolean secure = request.isSecure();
            String requestScheme = secure ? "https" : "http";
            int effectiveRequestPort = requestPort == -1 ? (secure ? 443 : 80) : requestPort;
            if (parsed.getRawUserInfo() != null || parsed.getRawPath() != null && !parsed.getRawPath().isEmpty()
                    || parsed.getRawQuery() != null || parsed.getRawFragment() != null
                    || !requestScheme.equalsIgnoreCase(parsed.getScheme())
                    || !request.getServerName().equalsIgnoreCase(parsed.getHost()) || port != effectiveRequestPort) {
                throw new IllegalArgumentException("Origin mismatch");
            }
        } catch (IllegalArgumentException ex) {
            throw new ApiException(HttpStatus.FORBIDDEN, "CROSS_ORIGIN_MUTATION", "Cross-origin cart mutation denied");
        }
    }

    private static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Resource not found");
    }
}
