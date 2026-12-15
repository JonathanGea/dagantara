package com.dagantara.backend.modules.inventory.repository;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.SqlArrayValue;
import org.springframework.stereotype.Repository;

@Repository
public class InventoryStockRepository {
    private final JdbcClient jdbc;
    public InventoryStockRepository(JdbcClient jdbc) { this.jdbc = jdbc; }

    public UUID ensureDefaultWarehouse(UUID tenantId) {
        var found = jdbc.sql("SELECT id FROM inventory_warehouses WHERE tenant_id=:tenantId")
                .param("tenantId", tenantId).query(UUID.class).optional();
        if (found.isPresent()) return found.get();
        jdbc.sql("INSERT INTO inventory_warehouses(id,tenant_id) VALUES(gen_random_uuid(),:tenantId) ON CONFLICT(tenant_id) DO NOTHING")
                .param("tenantId", tenantId).update();
        return jdbc.sql("SELECT id FROM inventory_warehouses WHERE tenant_id=:tenantId")
                .param("tenantId", tenantId).query(UUID.class).single();
    }

    public boolean addReceiptQuantity(UUID tenantId, UUID warehouseId, UUID variantId, long quantity) {
        return jdbc.sql("""
                INSERT INTO inventory_stock_balances AS stock(tenant_id,warehouse_id,variant_id,quantity)
                VALUES(:tenantId,:warehouseId,:variantId,:quantity)
                ON CONFLICT(warehouse_id,variant_id) DO UPDATE SET quantity=stock.quantity+EXCLUDED.quantity
                WHERE stock.quantity <= :maxPrevious
                """).param("tenantId", tenantId).param("warehouseId", warehouseId).param("variantId", variantId)
                .param("quantity", quantity).param("maxPrevious", Long.MAX_VALUE-quantity).update()==1;
    }

    public boolean applyCorrection(UUID tenantId, UUID warehouseId, UUID variantId, long delta) {
        return jdbc.sql("""
                UPDATE inventory_stock_balances SET quantity=quantity+:delta
                WHERE tenant_id=:tenantId AND warehouse_id=:warehouseId AND variant_id=:variantId
                  AND quantity BETWEEN :minimum AND :maximum
                  AND quantity+:delta >= COALESCE((SELECT sum(l.quantity)
                    FROM inventory_stock_reservations r JOIN inventory_stock_reservation_lines l ON l.reservation_id=r.id
                    WHERE r.tenant_id=:tenantId AND r.warehouse_id=:warehouseId AND l.variant_id=:variantId
                      AND r.state='ACTIVE' AND r.expires_at>statement_timestamp()),0)
                """).param("tenantId",tenantId).param("warehouseId",warehouseId).param("variantId",variantId)
                .param("delta",delta).param("minimum",Math.max(0,-delta))
                .param("maximum",Long.MAX_VALUE-Math.max(0,delta)).update()==1;
    }

    public boolean hasAvailableQuantity(UUID tenantId, UUID warehouseId, UUID variantId, long requested,
                                        java.time.OffsetDateTime asOf) {
        return jdbc.sql("""
                SELECT COALESCE(b.quantity,0)-COALESCE((SELECT sum(l.quantity)
                  FROM inventory_stock_reservations r JOIN inventory_stock_reservation_lines l ON l.reservation_id=r.id
                  WHERE r.tenant_id=:tenantId AND r.warehouse_id=:warehouseId AND l.variant_id=:variantId
                    AND r.state='ACTIVE' AND r.expires_at>:asOf),0)>=:requested
                FROM inventory_stock_balances b WHERE b.tenant_id=:tenantId AND b.warehouse_id=:warehouseId AND b.variant_id=:variantId
                """).param("tenantId",tenantId).param("warehouseId",warehouseId).param("variantId",variantId)
                .param("asOf",asOf).param("requested",requested).query(Boolean.class).optional().orElse(false);
    }

    public boolean subtractForCommit(UUID tenantId, UUID warehouseId, UUID variantId, long quantity) {
        return jdbc.sql("UPDATE inventory_stock_balances SET quantity=quantity-:quantity WHERE tenant_id=:tenantId AND warehouse_id=:warehouseId AND variant_id=:variantId AND quantity>=:quantity")
                .param("tenantId",tenantId).param("warehouseId",warehouseId).param("variantId",variantId).param("quantity",quantity).update()==1;
    }

    public Map<UUID,Long> quantities(UUID tenantId, Collection<UUID> ids) { return quantities(tenantId,ids,false,false); }
    public Map<UUID,Long> availableQuantities(UUID tenantId, Collection<UUID> ids) { return quantities(tenantId,ids,false,true); }
    public Map<UUID,Long> publishedQuantities(UUID tenantId, Collection<UUID> ids) { return quantities(tenantId,ids,true,false); }
    public Map<UUID,Long> publishedAvailableQuantities(UUID tenantId, Collection<UUID> ids) { return quantities(tenantId,ids,true,true); }

    private Map<UUID,Long> quantities(UUID tenantId, Collection<UUID> ids, boolean published, boolean available) {
        if (ids.isEmpty()) return Map.of();
        String held = available ? " LEFT JOIN LATERAL (SELECT sum(l.quantity) quantity FROM inventory_stock_reservations r JOIN inventory_stock_reservation_lines l ON l.reservation_id=r.id WHERE r.tenant_id=v.tenant_id AND r.warehouse_id=w.id AND l.variant_id=v.id AND r.state='ACTIVE' AND r.expires_at>statement_timestamp()) h ON true " : "";
        String pub = published ? " AND EXISTS(SELECT 1 FROM products p WHERE p.tenant_id=v.tenant_id AND p.id=v.product_id AND p.status='PUBLISHED') " : "";
        String physical = available ? "COALESCE(b.quantity,0)-COALESCE(h.quantity,0)" : "COALESCE(b.quantity,0)";
        String query = "SELECT v.id, " + physical + " quantity FROM product_variants v LEFT JOIN inventory_warehouses w ON w.tenant_id=v.tenant_id LEFT JOIN inventory_stock_balances b ON b.tenant_id=v.tenant_id AND b.warehouse_id=w.id AND b.variant_id=v.id " + held + " WHERE v.tenant_id=:tenantId AND v.id=ANY(:ids) " + pub;
        return jdbc.sql(query).param("tenantId",tenantId).param("ids",new SqlArrayValue("uuid",ids.toArray())).query(rs->{
            Map<UUID,Long> result=new HashMap<>(); while(rs.next()) result.put(rs.getObject("id",UUID.class),rs.getLong("quantity")); return Map.copyOf(result);
        });
    }
}
