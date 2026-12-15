package com.dagantara.backend.modules.cart.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.cart.dto.CartResponse;
import com.dagantara.backend.modules.cart.dto.CartResponse.Item;
import com.dagantara.backend.modules.cart.dto.CartResponse.Status;
import com.dagantara.backend.modules.cart.repository.CartRepository;
import com.dagantara.backend.modules.cart.repository.CartRepository.StoredItem;
import com.dagantara.backend.modules.catalog.repository.StorefrontRepository;
import com.dagantara.backend.modules.inventory.service.InventoryAvailabilityService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {
    private static final Pattern TOKEN = Pattern.compile("[A-Za-z0-9_-]{43}");
    private final SecureRandom random = new SecureRandom();
    private final CartRepository carts;
    private final StorefrontRepository storefront;
    private final InventoryAvailabilityService inventory;

    public CartService(CartRepository carts, StorefrontRepository storefront, InventoryAvailabilityService inventory) {
        this.carts = carts;
        this.storefront = storefront;
        this.inventory = inventory;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public CartResponse get(UUID tenantId, String token) {
        return find(tenantId, token, false)
                .map(id -> response(tenantId, id)).orElseGet(() -> new CartResponse(List.of()));
    }

    @Transactional
    public UpdatedCart put(UUID tenantId, String token, UUID variantId, long quantity) {
        if (quantity <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Quantity must be positive");
        }
        // Serialize writers on the cart before comparing the requested and stored quantities.
        UUID cartId = find(tenantId, token, true).orElse(null);
        if(cartId!=null && carts.processed(tenantId,cartId)) throw new ApiException(HttpStatus.CONFLICT,"CART_ALREADY_PROCESSED","Cart has already been submitted");
        StoredItem stored = cartId == null ? null : carts.items(tenantId, cartId).stream()
                .filter(item -> item.variantId().equals(variantId)).findFirst().orElse(null);

        String newToken = null;
        if (stored == null) {
            var variant = storefront.findPublishedVariant(tenantId, variantId).orElseThrow(CartService::notFound);
            requireStock(tenantId, variantId, quantity, false);
            if (cartId == null) {
                byte[] bytes = new byte[32];
                random.nextBytes(bytes);
                newToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
                cartId = carts.create(tenantId, hash(newToken));
            }
            carts.insert(tenantId, cartId, new StoredItem(variantId, variant.productId(),
                    variant.productName(), variant.variantLabels(), quantity));
        } else if (quantity != stored.quantity()) {
            if (quantity > stored.quantity()) {
                requireStock(tenantId, variantId, quantity, true);
            }
            carts.updateQuantity(tenantId, cartId, variantId, quantity);
        }
        return new UpdatedCart(response(tenantId, cartId), newToken);
    }

    @Transactional
    public CartResponse delete(UUID tenantId, String token, UUID variantId) {
        return find(tenantId, token, true).map(id -> {
            if(carts.processed(tenantId,id)) throw new ApiException(HttpStatus.CONFLICT,"CART_ALREADY_PROCESSED","Cart has already been submitted");
            carts.deleteItem(tenantId, id, variantId);
            return response(tenantId, id);
        }).orElseGet(() -> new CartResponse(List.of()));
    }

    private Optional<UUID> find(UUID tenantId, String token, boolean lock) {
        if (token == null || !TOKEN.matcher(token).matches()) {
            return Optional.empty();
        }
        return carts.find(tenantId, hash(token), lock);
    }

    private void requireStock(UUID tenantId, UUID variantId, long quantity, boolean alreadyStored) {
        Long stock = inventory.publishedQuantities(tenantId, List.of(variantId)).get(variantId);
        if (stock == null) {
            if (alreadyStored) {
                throw new ApiException(HttpStatus.CONFLICT, "UNAVAILABLE", "This cart item is no longer sold");
            }
            throw notFound();
        }
        if (quantity > stock) {
            throw new CartStockConflict(stock);
        }
    }

    private CartResponse response(UUID tenantId, UUID cartId) {
        List<StoredItem> stored = carts.items(tenantId, cartId);
        Map<UUID, Long> quantities = inventory.publishedQuantities(tenantId,
                stored.stream().map(StoredItem::variantId).toList());
        return new CartResponse(stored.stream().map(item -> toResponse(item, quantities.get(item.variantId()))).toList());
    }

    private static Item toResponse(StoredItem item, Long stock) {
        Status status = stock == null ? Status.UNAVAILABLE
                : stock < item.quantity() ? Status.INSUFFICIENT_STOCK : Status.AVAILABLE;
        return new Item(item.productId(), item.variantId(), item.productName(), item.variantLabels(),
                item.quantity(), status, stock);
    }

    private static byte[] hash(String token) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }

    public static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Resource not found");
    }

    public record UpdatedCart(CartResponse cart, String newToken) {
    }
}
