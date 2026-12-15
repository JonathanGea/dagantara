package com.dagantara.backend.modules.shipping.repository;

import com.dagantara.backend.modules.shipping.dto.DomesticAddress;
import com.dagantara.backend.modules.shipping.dto.ShippingRateRequest;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class ShippingRepository {
    private final JdbcClient jdbc;

    public ShippingRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<DomesticAddress> findOrigin(UUID tenantId) {
        return jdbc.sql("""
                SELECT detail, province, city, district, postal_code, village, landmark
                FROM shipping_origins WHERE tenant_id = :tenantId
                """).param("tenantId", tenantId).query(ShippingRepository::address).optional();
    }

    public void saveOrigin(UUID tenantId, DomesticAddress address) {
        jdbc.sql("""
                INSERT INTO shipping_origins (tenant_id, detail, province, city, district, postal_code, village, landmark)
                VALUES (:tenantId, :detail, :province, :city, :district, :postalCode, :village, :landmark)
                ON CONFLICT (tenant_id) DO UPDATE SET detail = EXCLUDED.detail, province = EXCLUDED.province,
                    city = EXCLUDED.city, district = EXCLUDED.district, postal_code = EXCLUDED.postal_code,
                    village = EXCLUDED.village, landmark = EXCLUDED.landmark, updated_at = CURRENT_TIMESTAMP
                """).param("tenantId", tenantId).param("detail", address.detail())
                .param("province", address.province()).param("city", address.city())
                .param("district", address.district()).param("postalCode", address.postalCode())
                .param("village", address.village()).param("landmark", address.landmark()).update();
    }

    public List<Rate> listRates(UUID tenantId) {
        return jdbc.sql("""
                SELECT id, province, city, fee_idr FROM shipping_rates
                WHERE tenant_id = :tenantId ORDER BY lower(btrim(province)), lower(btrim(city)), id
                """).param("tenantId", tenantId).query((row, index) -> new Rate(row.getObject("id", UUID.class),
                row.getString("province"), row.getString("city"), row.getLong("fee_idr"))).list();
    }

    public void saveRate(UUID tenantId, ShippingRateRequest request) {
        jdbc.sql("""
                INSERT INTO shipping_rates (id, tenant_id, province, city, fee_idr)
                VALUES (:id, :tenantId, :province, :city, :fee)
                ON CONFLICT (tenant_id, (lower(btrim(province))), (lower(btrim(city))))
                DO UPDATE SET province = EXCLUDED.province, city = EXCLUDED.city,
                              fee_idr = EXCLUDED.fee_idr, updated_at = CURRENT_TIMESTAMP
                """).param("id", UUID.randomUUID()).param("tenantId", tenantId)
                .param("province", request.province().strip()).param("city", request.city().strip())
                .param("fee", request.feeIdr().longValueExact()).update();
    }

    public Optional<Long> findFee(UUID tenantId, String province, String city) {
        return jdbc.sql("""
                SELECT fee_idr FROM shipping_rates
                WHERE tenant_id = :tenantId AND lower(btrim(province)) = lower(btrim(:province))
                  AND lower(btrim(city)) = lower(btrim(:city))
                """).param("tenantId", tenantId).param("province", province).param("city", city)
                .query(Long.class).optional();
    }

    private static DomesticAddress address(ResultSet row, int index) throws SQLException {
        return new DomesticAddress(row.getString("detail"), row.getString("province"), row.getString("city"),
                row.getString("district"), row.getString("postal_code"), row.getString("village"),
                row.getString("landmark"));
    }

    public record Rate(UUID id, String province, String city, long feeIdr) {
    }
}
