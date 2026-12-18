package com.dagantara.backend.modules.catalog.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.SqlArrayValue;
import org.springframework.stereotype.Repository;

@Repository
public class StorefrontRepository {
    private static final String PUBLISHED_FILTER = """
            WHERE p.tenant_id = :tenantId AND p.status = 'PUBLISHED'
              AND (:query = '' OR strpos(
                  lower(p.name COLLATE "und-x-icu"), lower(:query COLLATE "und-x-icu")) > 0)
              AND (CAST(:categoryId AS uuid) IS NULL OR EXISTS (
                  SELECT 1 FROM product_categories pc
                  WHERE pc.tenant_id = p.tenant_id AND pc.product_id = p.id AND pc.category_id = :categoryId
              ))
            """;

    private final JdbcClient jdbc;

    public StorefrontRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<PublishedVariant> findPublishedVariant(UUID tenantId, UUID variantId) {
        return jdbc.sql("""
                SELECT p.id AS product_id, p.name AS product_name,
                    ARRAY(
                        SELECT value.label
                        FROM product_variant_option_values choice
                        JOIN product_options opt ON opt.product_id = choice.product_id AND opt.id = choice.option_id
                        JOIN product_option_values value ON value.product_id = choice.product_id
                            AND value.option_id = choice.option_id AND value.id = choice.option_value_id
                        WHERE choice.product_id = p.id AND choice.variant_id = v.id
                        ORDER BY opt.position, opt.id
                    ) AS variant_labels
                FROM product_variants v
                JOIN products p ON p.tenant_id = v.tenant_id AND p.id = v.product_id
                WHERE v.tenant_id = :tenantId AND v.id = :variantId AND p.status = 'PUBLISHED'
                """).param("tenantId", tenantId).param("variantId", variantId)
                .query((row, index) -> {
                    var labels = row.getArray("variant_labels");
                    try {
                        return new PublishedVariant(row.getObject("product_id", UUID.class), row.getString("product_name"),
                                List.of((String[]) labels.getArray()));
                    } finally {
                        labels.free();
                    }
                }).optional();
    }

    public record PublishedVariant(UUID productId, String productName, List<String> variantLabels) {
    }

    public record PublishedProductRow(UUID id, String name, long priceIdr, String imageUrl) {
    }

    public record ProductVariantRow(UUID productId, UUID variantId) {
    }

    public List<ProductVariantRow> listVariantIds(UUID tenantId, List<UUID> productIds) {
        return jdbc.sql("""
                SELECT product_id, id
                FROM product_variants
                WHERE tenant_id = :tenantId AND product_id = ANY(:productIds)
                """).param("tenantId", tenantId).param("productIds", new SqlArrayValue("uuid", productIds.toArray()))
                .query((row, index) -> new ProductVariantRow(row.getObject("product_id", UUID.class),
                        row.getObject("id", UUID.class))).list();
    }

    public Page<PublishedProductRow> listPublished(UUID tenantId, Pageable page, String query, UUID categoryId) {
        List<PublishedProductRow> items = jdbc.sql("""
                SELECT p.id, p.name, p.price_idr, photo.url
                FROM products p
                LEFT JOIN LATERAL (
                    SELECT m.url FROM product_media m
                    WHERE m.tenant_id = p.tenant_id AND m.product_id = p.id
                    ORDER BY m.created_at, m.id LIMIT 1
                ) photo ON true
                """ + PUBLISHED_FILTER + """
                ORDER BY p.name, p.id LIMIT :size OFFSET :offset
                """).param("tenantId", tenantId).param("query", query).param("categoryId", categoryId)
                .param("size", page.getPageSize()).param("offset", page.getOffset())
                .query((row, index) -> new PublishedProductRow(row.getObject("id", UUID.class), row.getString("name"),
                        row.getLong("price_idr"), row.getString("url"))).list();
        long total = jdbc.sql("SELECT count(*) FROM products p " + PUBLISHED_FILTER)
                .param("tenantId", tenantId).param("query", query).param("categoryId", categoryId)
                .query(Long.class).single();
        return new PageImpl<>(items, page, total);
    }
}
