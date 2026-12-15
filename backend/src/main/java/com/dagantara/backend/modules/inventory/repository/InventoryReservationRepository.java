package com.dagantara.backend.modules.inventory.repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.SqlArrayValue;
import org.springframework.stereotype.Repository;

@Repository
public class InventoryReservationRepository {
    private final JdbcClient jdbc;

    public InventoryReservationRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void lockVariants(UUID tenantId, Collection<UUID> variantIds) {
        if (variantIds.isEmpty()) return;
        var sortedIds = variantIds.stream().distinct().sorted().toList();
        List<UUID> found = jdbc.sql("SELECT id FROM product_variants WHERE tenant_id = :tenantId AND id = ANY (:ids) ORDER BY id FOR NO KEY UPDATE")
                .param("tenantId", tenantId).param("ids", new SqlArrayValue("uuid", sortedIds.toArray()))
                .query(UUID.class).list();
        if (found.size() != sortedIds.size()) throw new IllegalArgumentException("Variant is not owned by tenant");
    }

    public boolean reservationExists(UUID tenantId, UUID orderId) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM inventory_stock_reservations WHERE tenant_id = :tenantId AND order_id = :orderId)")
                .param("tenantId", tenantId).param("orderId", orderId).query(Boolean.class).single();
    }

    public void insert(UUID reservationId, UUID tenantId, UUID orderId, UUID warehouseId,
                       Instant createdAt, Instant expiresAt) {
        jdbc.sql("""
                INSERT INTO inventory_stock_reservations
                    (id, tenant_id, order_id, warehouse_id, state, created_at, expires_at)
                VALUES (:id, :tenantId, :orderId, :warehouseId, 'ACTIVE', :createdAt, :expiresAt)
                """).param("id", reservationId).param("tenantId", tenantId).param("orderId", orderId)
                .param("warehouseId", warehouseId).param("createdAt", java.time.OffsetDateTime.ofInstant(createdAt, java.time.ZoneOffset.UTC))
                .param("expiresAt", java.time.OffsetDateTime.ofInstant(expiresAt, java.time.ZoneOffset.UTC)).update();
    }

    public void insertLines(UUID reservationId, UUID tenantId, UUID warehouseId, Map<UUID, Long> quantities) {
        quantities.forEach((variantId, quantity) -> jdbc.sql("""
                INSERT INTO inventory_stock_reservation_lines (reservation_id, tenant_id, warehouse_id, variant_id, quantity)
                VALUES (:reservationId, :tenantId, :warehouseId, :variantId, :quantity)
                """).param("reservationId", reservationId).param("tenantId", tenantId)
                .param("warehouseId", warehouseId).param("variantId", variantId).param("quantity", quantity).update());
    }

    public void ensureStockBalance(UUID tenantId, UUID warehouseId, UUID variantId) {
        jdbc.sql("""
                INSERT INTO inventory_stock_balances (tenant_id, warehouse_id, variant_id, quantity)
                VALUES (:tenantId, :warehouseId, :variantId, 0) ON CONFLICT (warehouse_id, variant_id) DO NOTHING
                """).param("tenantId", tenantId).param("warehouseId", warehouseId).param("variantId", variantId).update();
    }

    public void lockVariantIds(UUID tenantId, Collection<UUID> variantIds) {
        lockVariants(tenantId, variantIds);
    }

    public Reservation lock(UUID tenantId, UUID orderId) {
        return jdbc.sql("""
                SELECT id, warehouse_id, state, created_at, expires_at FROM inventory_stock_reservations
                WHERE tenant_id = :tenantId AND order_id = :orderId FOR UPDATE
                """).param("tenantId", tenantId).param("orderId", orderId)
                .query((rs, row) -> new Reservation(rs.getObject("id", UUID.class),
                        rs.getObject("warehouse_id", UUID.class), State.valueOf(rs.getString("state")),
                        rs.getObject("expires_at", java.time.OffsetDateTime.class).toInstant(),
                        rs.getObject("created_at", java.time.OffsetDateTime.class).toInstant()))
                .optional().orElse(null);
    }

    public List<Line> lines(UUID tenantId, UUID reservationId) {
        return jdbc.sql("""
                SELECT variant_id, quantity FROM inventory_stock_reservation_lines
                WHERE tenant_id = :tenantId AND reservation_id = :reservationId ORDER BY variant_id
                """).param("tenantId", tenantId).param("reservationId", reservationId)
                .query((rs, row) -> new Line(rs.getObject("variant_id", UUID.class), rs.getLong("quantity"))).list();
    }

    public boolean finalize(UUID tenantId, UUID reservationId, State state) {
        return jdbc.sql("""
                UPDATE inventory_stock_reservations SET state = :state, finalized_at = statement_timestamp()
                WHERE tenant_id = :tenantId AND id = :id AND state = 'ACTIVE'
                """).param("state", state.name()).param("tenantId", tenantId).param("id", reservationId).update() == 1;
    }

    public List<ExpiryCandidate> expiredCandidates(Instant asOf, int limit) {
        return jdbc.sql("""
                SELECT tenant_id, order_id, expires_at FROM inventory_stock_reservations
                WHERE state = 'ACTIVE' AND expires_at <= :asOf
                ORDER BY expires_at, tenant_id, order_id LIMIT :limit
                """).param("asOf", java.time.OffsetDateTime.ofInstant(asOf, java.time.ZoneOffset.UTC)).param("limit", limit)
                .query((rs, row) -> new ExpiryCandidate(rs.getObject("tenant_id", UUID.class),
                        rs.getObject("order_id", UUID.class),
                        rs.getObject("expires_at", java.time.OffsetDateTime.class).toInstant())).list();
    }

    public enum State { ACTIVE, RELEASED, COMMITTED, EXPIRED }
    public record Reservation(UUID id, UUID warehouseId, State state, Instant expiresAt, Instant createdAt) {}
    public record Line(UUID variantId, long quantity) {}
    public record ExpiryCandidate(UUID tenantId, UUID orderId, Instant expiresAt) {}
}
