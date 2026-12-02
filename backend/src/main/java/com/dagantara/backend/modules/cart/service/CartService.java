package com.dagantara.backend.modules.cart.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.cart.dto.CartDtos.CartItem;
import com.dagantara.backend.modules.cart.dto.CartDtos.CartResponse;
import com.dagantara.backend.modules.cart.dto.CartDtos.SetItemResult;
import com.dagantara.backend.modules.cart.dto.CartDtos.Status;
import com.dagantara.backend.modules.cart.repository.CartRepository;
import com.dagantara.backend.modules.cart.repository.CartRepository.CartLine;
import com.dagantara.backend.modules.cart.repository.CartRepository.StoreVariant;
import com.dagantara.backend.modules.inventory.repository.InventoryStockRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.security.SecureRandom;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final CartRepository carts;
    private final InventoryStockRepository stock;

    public CartService(CartRepository carts, InventoryStockRepository stock) {
        this.carts = carts;
        this.stock = stock;
    }

    @Transactional(readOnly = true)
    public CartResponse read(UUID tenantId, String token) {
        UUID cartId = token == null ? null : carts.findCart(tenantId, hash(token)).orElse(null);
        return cartId == null ? new CartResponse(List.of()) : response(tenantId, cartId);
    }

    @Transactional
    public SetItemResult set(UUID tenantId, String token, UUID variantId, int quantity) {
        String cartToken = token;
        UUID cartId = token == null ? null : carts.findCart(tenantId, hash(token)).orElse(null);
        if (cartId == null) {
            cartToken = newToken();
            cartId = carts.createCart(tenantId, hash(cartToken));
        }

        var current = carts.findItem(tenantId, cartId, variantId, true);
        StoreVariant variant = carts.findStoreVariant(tenantId, variantId).orElse(null);
        int currentQuantity = current.map(CartLine::quantity).orElse(0);
        boolean increases = quantity > currentQuantity;
        if (increases) {
            if (variant == null) {
                if (current.isPresent()) {
                    throw conflict("VARIANT_UNAVAILABLE", "This cart item is no longer available");
                }
                throw notFound();
            }
            if (!"PUBLISHED".equals(variant.status())) {
                if (current.isPresent()) {
                    throw conflict("ITEM_UNAVAILABLE", "This cart item is no longer available");
                }
                throw notFound();
            }
            long available = stock.quantities(tenantId, List.of(variantId)).getOrDefault(variantId, 0L);
            if (quantity > available) {
                throw new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK",
                        "Requested quantity exceeds available stock", Map.of("availableQuantity", available));
            }
        }

        if (quantity <= currentQuantity && current.isPresent() && variant == null) {
            var snapshot = new StoreVariant(current.get().productId(), current.get().productName(),
                    current.get().productStatus(), current.get().variantLabel());
            carts.setItem(tenantId, cartId, variantId, snapshot, quantity);
        } else if (variant != null) {
            carts.setItem(tenantId, cartId, variantId, variant, quantity);
        } else {
            throw notFound();
        }
        return new SetItemResult(response(tenantId, cartId), cartToken);
    }

    @Transactional
    public CartResponse remove(UUID tenantId, String token, UUID variantId) {
        if (token == null) {
            return new CartResponse(List.of());
        }
        carts.findCart(tenantId, hash(token)).ifPresent(cartId -> carts.removeItem(tenantId, cartId, variantId));
        UUID cartId = carts.findCart(tenantId, hash(token)).orElse(null);
        return cartId == null ? new CartResponse(List.of()) : response(tenantId, cartId);
    }

    private CartResponse response(UUID tenantId, UUID cartId) {
        List<CartLine> lines = carts.listItems(tenantId, cartId);
        Map<UUID, Long> quantities = stock.quantities(tenantId, lines.stream().map(CartLine::variantId).toList());
        List<CartItem> items = lines.stream().map(line -> {
            boolean available = line.variantExists() && "PUBLISHED".equals(line.productStatus());
            Long availableQuantity = available ? quantities.getOrDefault(line.variantId(), 0L) : null;
            Status status = !available ? Status.UNAVAILABLE
                    : line.quantity() <= availableQuantity ? Status.AVAILABLE : Status.INSUFFICIENT_STOCK;
            return new CartItem(line.productId(), line.variantId(), line.productName(), line.variantLabel(),
                    line.quantity(), status, availableQuantity);
        }).toList();
        return new CartResponse(items);
    }

    private static String newToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static byte[] hash(String token) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }

    private static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Resource not found");
    }

    private static ApiException conflict(String code, String message) {
        return new ApiException(HttpStatus.CONFLICT, code, message);
    }
}
