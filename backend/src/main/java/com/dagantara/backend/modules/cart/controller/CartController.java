package com.dagantara.backend.modules.cart.controller;

import com.dagantara.backend.common.api.ApiResponse;
import com.dagantara.backend.common.exception.ProblemDetails;
import com.dagantara.backend.modules.cart.dto.CartResponse;
import com.dagantara.backend.modules.cart.dto.SetCartQuantityRequest;
import com.dagantara.backend.modules.cart.service.CartService;
import com.dagantara.backend.modules.cart.service.CartStockConflict;
import com.dagantara.backend.modules.tenants.service.TenantRequestContext;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import static com.dagantara.backend.common.api.ApiRoutes.STOREFRONT_CART;
import static com.dagantara.backend.common.api.ApiRoutes.STOREFRONT_CART_ITEM;
import static com.dagantara.backend.common.api.ApiRoutes.STOREFRONT_SHOP;

@RestController
public class CartController {
    private final TenantRequestContext contexts;
    private final CartService carts;

    public CartController(TenantRequestContext contexts, CartService carts) {
        this.contexts = contexts;
        this.carts = carts;
    }

    @GetMapping({STOREFRONT_CART, STOREFRONT_SHOP + STOREFRONT_CART})
    public ApiResponse<CartResponse> get(HttpServletRequest request, @PathVariable(required = false) String shopSlug) {
        return success(carts.get(tenantId(request), readToken(request, shopSlug)));
    }

    @PutMapping({STOREFRONT_CART_ITEM, STOREFRONT_SHOP + STOREFRONT_CART_ITEM})
    public ResponseEntity<ApiResponse<CartResponse>> put(
            HttpServletRequest request, @PathVariable(required = false) String shopSlug,
            @PathVariable UUID variantId, @Valid @RequestBody SetCartQuantityRequest body) {
        var result = carts.put(tenantId(request), readToken(request, shopSlug), variantId, body.quantity());
        var response = ResponseEntity.ok();
        if (result.newToken() != null) {
            String path = request.getContextPath() + (shopSlug == null ? "/" : "/" + shopSlug);
            var cookie = ResponseCookie.from(cookieName(shopSlug), result.newToken())
                    .path(path).httpOnly(true).secure(request.isSecure()).sameSite("Lax")
                    .maxAge(Duration.ofDays(400)).build();
            response.header(HttpHeaders.SET_COOKIE, cookie.toString());
        }
        return response.body(success(result.cart()));
    }

    @DeleteMapping({STOREFRONT_CART_ITEM, STOREFRONT_SHOP + STOREFRONT_CART_ITEM})
    public ApiResponse<CartResponse> delete(HttpServletRequest request,
                                           @PathVariable(required = false) String shopSlug,
                                           @PathVariable UUID variantId) {
        return success(carts.delete(tenantId(request), readToken(request, shopSlug), variantId));
    }

    @ExceptionHandler(CartStockConflict.class)
    public ProblemDetail handleStockConflict(CartStockConflict conflict, HttpServletRequest request) {
        var problem = ProblemDetails.of(conflict.getStatus(), conflict.getErrorCode(), conflict.getMessage(), request);
        problem.setProperty("availableQuantity", conflict.getAvailableQuantity());
        return problem;
    }

    private UUID tenantId(HttpServletRequest request) {
        return contexts.resolveActiveTenant(request).orElseThrow(CartService::notFound);
    }

    private static ApiResponse<CartResponse> success(CartResponse cart) {
        return ApiResponse.success("Cart", cart);
    }

    private static String readToken(HttpServletRequest request, String shopSlug) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        String name = cookieName(shopSlug);
        String token = null;
        for (Cookie cookie : cookies) {
            if (name.equals(cookie.getName())) {
                if (token != null) {
                    return null;
                }
                token = cookie.getValue();
            }
        }
        return token;
    }

    private static String cookieName(String shopSlug) {
        return shopSlug == null ? "dagantara_cart" : "dagantara_cart_" + shopSlug;
    }
}
