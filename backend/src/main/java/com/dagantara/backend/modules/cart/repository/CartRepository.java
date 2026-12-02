package com.dagantara.backend.modules.cart.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.SqlArrayValue;
import org.springframework.stereotype.Repository;

@Repository
public class CartRepository {
    private final JdbcClient jdbc;

    public CartRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<UUID> find(UUID tenantId, byte[] tokenHash, boolean lock) {
        String sql = "SELECT id FROM guest_carts WHERE tenant_id = :tenantId AND token_hash = :tokenHash";
        return jdbc.sql(lock ? sql + " FOR UPDATE" : sql)
                .param("tenantId", tenantId).param("tokenHash", tokenHash).query(UUID.class).optional();
    }

    public UUID create(UUID tenantId, byte[] tokenHash) {
        UUID id = UUID.randomUUID();
        jdbc.sql("""
                INSERT INTO guest_carts (tenant_id, id, token_hash) VALUES (:tenantId, :id, :tokenHash)
                """).param("tenantId", tenantId).param("id", id).param("tokenHash", tokenHash).update();
        return id;
    }

    public List<StoredItem> items(UUID tenantId, UUID cartId) {
        return jdbc.sql("""
                SELECT variant_id, product_id, product_name, variant_labels, quantity
                FROM guest_cart_items
                WHERE tenant_id = :tenantId AND cart_id = :cartId
                ORDER BY variant_id
                """).param("tenantId", tenantId).param("cartId", cartId).query((row, index) -> {
                    var labels = row.getArray("variant_labels");
                    try {
                        return new StoredItem(row.getObject("variant_id", UUID.class),
                                row.getObject("product_id", UUID.class), row.getString("product_name"),
                                List.of((String[]) labels.getArray()), row.getLong("quantity"));
                    } finally {
                        labels.free();
                    }
                }).list();
    }

    public void insert(UUID tenantId, UUID cartId, StoredItem item) {
        jdbc.sql("""
                INSERT INTO guest_cart_items (tenant_id, cart_id, variant_id, product_id,
                                              product_name, variant_labels, quantity)
                VALUES (:tenantId, :cartId, :variantId, :productId, :productName, :variantLabels, :quantity)
                """).param("tenantId", tenantId).param("cartId", cartId).param("variantId", item.variantId())
                .param("productId", item.productId()).param("productName", item.productName())
                .param("variantLabels", new SqlArrayValue("text", item.variantLabels().toArray()))
                .param("quantity", item.quantity()).update();
        touch(tenantId, cartId);
    }

    public void updateQuantity(UUID tenantId, UUID cartId, UUID variantId, long quantity) {
        jdbc.sql("""
                UPDATE guest_cart_items SET quantity = :quantity
                WHERE tenant_id = :tenantId AND cart_id = :cartId AND variant_id = :variantId
                """).param("tenantId", tenantId).param("cartId", cartId).param("variantId", variantId)
                .param("quantity", quantity).update();
        touch(tenantId, cartId);
    }

    public void deleteItem(UUID tenantId, UUID cartId, UUID variantId) {
        int changed = jdbc.sql("""
                DELETE FROM guest_cart_items
                WHERE tenant_id = :tenantId AND cart_id = :cartId AND variant_id = :variantId
                """).param("tenantId", tenantId).param("cartId", cartId).param("variantId", variantId).update();
        if (changed > 0) {
            touch(tenantId, cartId);
        }
    }

    private void touch(UUID tenantId, UUID cartId) {
        jdbc.sql("""
                UPDATE guest_carts SET updated_at = clock_timestamp()
                WHERE tenant_id = :tenantId AND id = :cartId
                """).param("tenantId", tenantId).param("cartId", cartId).update();
    }

    public record StoredItem(UUID variantId, UUID productId, String productName, List<String> variantLabels,
                             long quantity) {
    }
}
