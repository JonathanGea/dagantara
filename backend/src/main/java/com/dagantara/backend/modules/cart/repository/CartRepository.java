package com.dagantara.backend.modules.cart.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class CartRepository {
    private final JdbcClient jdbc;

    public CartRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<UUID> findCart(UUID tenantId, byte[] tokenHash) {
        return jdbc.sql("SELECT id FROM storefront_carts WHERE tenant_id = :tenantId AND token_hash = :tokenHash")
                .param("tenantId", tenantId).param("tokenHash", tokenHash).query(UUID.class).optional();
    }

    public UUID createCart(UUID tenantId, byte[] tokenHash) {
        UUID id = UUID.randomUUID();
        jdbc.sql("INSERT INTO storefront_carts (id, tenant_id, token_hash) VALUES (:id, :tenantId, :tokenHash)")
                .param("id", id).param("tenantId", tenantId).param("tokenHash", tokenHash).update();
        return id;
    }

    public List<CartLine> listItems(UUID tenantId, UUID cartId) {
        return jdbc.sql("""
                SELECT cart.variant_id, cart.product_id, cart.product_name, cart.variant_label, cart.quantity,
                    product.status, variant.id AS available_variant_id
                FROM storefront_cart_items cart
                LEFT JOIN products product ON product.tenant_id = cart.tenant_id AND product.id = cart.product_id
                LEFT JOIN product_variants variant ON variant.tenant_id = cart.tenant_id
                    AND variant.product_id = cart.product_id AND variant.id = cart.variant_id
                WHERE cart.tenant_id = :tenantId AND cart.cart_id = :cartId
                ORDER BY cart.updated_at, cart.variant_id
                """).param("tenantId", tenantId).param("cartId", cartId).query((row, index) ->
                new CartLine(row.getObject("product_id", UUID.class), row.getObject("variant_id", UUID.class),
                        row.getString("product_name"), row.getString("variant_label"), row.getInt("quantity"),
                        row.getString("status"), row.getObject("available_variant_id", UUID.class) != null)).list();
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<StoreVariant> findStoreVariant(UUID tenantId, UUID variantId) {
        return jdbc.sql("""
                SELECT p.id AS product_id, p.name AS product_name, p.status,
                       COALESCE(string_agg(o.name || ': ' || v.label, ', ' ORDER BY o.position), 'Pilihan standar')
                           AS variant_label
                FROM product_variants variant
                JOIN products p ON p.tenant_id = variant.tenant_id AND p.id = variant.product_id
                LEFT JOIN product_variant_option_values selected ON selected.product_id = p.id
                    AND selected.variant_id = variant.id
                LEFT JOIN product_options o ON o.product_id = p.id AND o.id = selected.option_id
                LEFT JOIN product_option_values v ON v.product_id = p.id AND v.id = selected.option_value_id
                WHERE variant.tenant_id = :tenantId AND variant.id = :variantId
                GROUP BY p.id, p.name, p.status
                """).param("tenantId", tenantId).param("variantId", variantId)
                .query((row, index) -> new StoreVariant(row.getObject("product_id", UUID.class),
                        row.getString("product_name"), row.getString("status"), row.getString("variant_label")))
                .optional();
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public Optional<CartLine> findItem(UUID tenantId, UUID cartId, UUID variantId, boolean lock) {
        String suffix = lock ? " FOR UPDATE" : "";
        return jdbc.sql("""
                SELECT product_id, variant_id, product_name, variant_label, quantity,
                       NULL::varchar AS product_status, true AS variant_exists
                FROM storefront_cart_items
                WHERE tenant_id = :tenantId AND cart_id = :cartId AND variant_id = :variantId
                """ + suffix).param("tenantId", tenantId).param("cartId", cartId).param("variantId", variantId)
                .query((row, index) -> new CartLine(row.getObject("product_id", UUID.class),
                        row.getObject("variant_id", UUID.class), row.getString("product_name"),
                        row.getString("variant_label"), row.getInt("quantity"), row.getString("product_status"),
                        row.getBoolean("variant_exists"))).optional();
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void setItem(UUID tenantId, UUID cartId, UUID variantId, StoreVariant variant, int quantity) {
        jdbc.sql("""
                INSERT INTO storefront_cart_items (tenant_id, cart_id, variant_id, product_id, product_name,
                    variant_label, quantity)
                VALUES (:tenantId, :cartId, :variantId, :productId, :productName, :variantLabel, :quantity)
                ON CONFLICT (cart_id, variant_id) DO UPDATE SET quantity = EXCLUDED.quantity,
                    updated_at = statement_timestamp()
                """).param("tenantId", tenantId).param("cartId", cartId).param("variantId", variantId)
                .param("productId", variant.productId()).param("productName", variant.productName())
                .param("variantLabel", variant.variantLabel()).param("quantity", quantity).update();
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void removeItem(UUID tenantId, UUID cartId, UUID variantId) {
        jdbc.sql("DELETE FROM storefront_cart_items WHERE tenant_id = :tenantId AND cart_id = :cartId AND variant_id = :variantId")
                .param("tenantId", tenantId).param("cartId", cartId).param("variantId", variantId).update();
    }

    public record StoreVariant(UUID productId, String productName, String status, String variantLabel) {
    }

    public record CartLine(UUID productId, UUID variantId, String productName, String variantLabel, int quantity,
                           String productStatus, boolean variantExists) {
    }
}
