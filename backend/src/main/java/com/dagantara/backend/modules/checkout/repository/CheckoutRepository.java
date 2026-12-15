package com.dagantara.backend.modules.checkout.repository;

import com.dagantara.backend.modules.cart.repository.CartRepository.StoredItem;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class CheckoutRepository {
    private final JdbcClient jdbc;
    public CheckoutRepository(JdbcClient jdbc) { this.jdbc=jdbc; }

    public List<CurrentItem> currentItems(UUID tenant, List<StoredItem> stored) {
        if(stored.isEmpty()) return List.of();
        return jdbc.sql("""
            SELECT v.id variant_id,p.name product_name,p.price_idr,v.sku,
              COALESCE((SELECT string_agg(x.label, ' / ' ORDER BY o.position,o.id)
                FROM product_variant_option_values c JOIN product_options o ON o.product_id=c.product_id AND o.id=c.option_id
                JOIN product_option_values x ON x.product_id=c.product_id AND x.option_id=c.option_id AND x.id=c.option_value_id
                WHERE c.product_id=p.id AND c.variant_id=v.id),'') variant_name
            FROM product_variants v JOIN products p ON p.tenant_id=v.tenant_id AND p.id=v.product_id
            WHERE v.tenant_id=:tenant AND p.status='PUBLISHED' AND v.id IN (:ids)
            """).param("tenant",tenant).param("ids",stored.stream().map(StoredItem::variantId).toList())
            .query((rs,n)->new CurrentItem(rs.getObject("variant_id",UUID.class),rs.getString("product_name"),
                rs.getString("variant_name"),rs.getString("sku"),rs.getLong("price_idr"))).list();
    }

    /** Lock variant rows in Inventory's sorted order, then product rows holding publication and price. */
    public void lockCatalog(UUID tenant,List<StoredItem> items) {
        var ids=items.stream().map(StoredItem::variantId).distinct().sorted().toList();
        if(ids.isEmpty()) return;
        var found=jdbc.sql("SELECT id FROM product_variants WHERE tenant_id=:tenant AND id IN (:ids) ORDER BY id FOR NO KEY UPDATE")
                .param("tenant",tenant).param("ids",ids).query(UUID.class).list();
        if(found.size()!=ids.size()) return; // Current catalog validation returns an actionable unavailable result.
        var productIds=items.stream().map(StoredItem::productId).distinct().sorted().toList();
        jdbc.sql("SELECT id FROM products WHERE tenant_id=:tenant AND id IN (:ids) ORDER BY id FOR SHARE")
                .param("tenant",tenant).param("ids",productIds).query(UUID.class).list();
    }

    public Optional<Attempt> attempt(UUID tenant,UUID cart,String key) {
        return jdbc.sql("SELECT payload_hash,order_id,guest_access_token_hash FROM checkout_attempts WHERE tenant_id=:t AND cart_id=:c AND idempotency_key=:k")
            .param("t",tenant).param("c",cart).param("k",key)
            .query((rs,n)->new Attempt(rs.getBytes(1),rs.getObject(2,UUID.class))).optional();
    }
    public void saveAttempt(UUID tenant,UUID cart,String key,byte[] payload,UUID order) {
        jdbc.sql("INSERT INTO checkout_attempts(tenant_id,cart_id,idempotency_key,payload_hash,order_id) VALUES(:t,:c,:k,:p,:o)")
            .param("t",tenant).param("c",cart).param("k",key).param("p",payload).param("o",order).update();
    }
    public record CurrentItem(UUID variantId,String productName,String variantName,String sku,long priceIdr) { }
    public record Attempt(byte[] payloadHash,UUID orderId) { }
}
