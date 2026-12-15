package com.dagantara.backend.modules.orders.repository;

import com.dagantara.backend.modules.orders.dto.OrderDtos.*;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.beans.factory.annotation.Autowired;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;

@Repository
public class OrderRepository {
    private final JdbcClient jdbc;
    private final ObjectMapper json;
    @Autowired
    public OrderRepository(JdbcClient jdbc,ObjectMapper json) { this.jdbc = jdbc;this.json=json; }
    public OrderRepository(JdbcClient jdbc) { this(jdbc,new ObjectMapper()); }

    public Page<OrderSummary> list(UUID tenant, Pageable page) {
        var items = jdbc.sql("""
                SELECT id, order_number, created_at, total_idr, transaction_status, fulfillment_status
                FROM orders WHERE tenant_id=:tenant ORDER BY created_at DESC,id DESC LIMIT :size OFFSET :offset
                """).param("tenant", tenant).param("size", page.getPageSize()).param("offset", page.getOffset())
                .query((rs,n) -> new OrderSummary(rs.getObject("id",UUID.class), rs.getString("order_number"),
                        rs.getTimestamp("created_at").toInstant(), rs.getLong("total_idr"),
                        rs.getString("transaction_status"), rs.getString("fulfillment_status"))).list();
        long total = jdbc.sql("SELECT count(*) FROM orders WHERE tenant_id=:tenant")
                .param("tenant",tenant).query(Long.class).single();
        return new PageImpl<>(items,page,total);
    }
    public Optional<OrderView> find(UUID tenant, UUID id) {
        return jdbc.sql("SELECT o.*, (SELECT r.state FROM inventory_stock_reservations r WHERE r.tenant_id=o.tenant_id AND r.order_id=o.id) AS reservation_state FROM orders o WHERE o.tenant_id=:tenant AND o.id=:id")
                .param("tenant",tenant).param("id",id).query(this::map).optional()
                .map(o -> withSnapshots(tenant,o));
    }
    public Optional<FulfillmentContext> fulfillment(UUID tenant, UUID id) {
        return find(tenant,id).map(o -> {
            var origin=jdbc.sql("SELECT * FROM order_addresses WHERE tenant_id=:t AND order_id=:o AND address_type='ORIGIN'")
                    .param("t",tenant).param("o",id).query((r,n)->new OrderAddressSnapshot(r.getString("detail"),r.getString("province"),r.getString("city"),r.getString("district"),r.getString("postal_code"),r.getString("village"),r.getString("landmark"))).optional().orElse(null);
            return new FulfillmentContext(tenant,id,o.transactionStatus(),o.fulfillmentStatus(),o.currency(),o.shippingFeeIdr(),o.shippingMethod(),origin,o.destination(),o.buyerName(),o.buyerPhone(),o.buyerEmail(),o.items(),o.carrier(),o.trackingNumber());
        });
    }
    public Optional<OrderView> guest(UUID tenant, UUID id, byte[] tokenHash) {
        return jdbc.sql("SELECT o.*, (SELECT r.state FROM inventory_stock_reservations r WHERE r.tenant_id=o.tenant_id AND r.order_id=o.id) AS reservation_state FROM orders o WHERE o.tenant_id=:tenant AND o.id=:id AND o.guest_token_hash=:hash")
                .param("tenant",tenant).param("id",id).param("hash",tokenHash)
                .query(this::map).optional().map(o -> withSnapshots(tenant,o));
    }
    public Optional<OrderView> lock(UUID tenant, UUID id) {
        return jdbc.sql("SELECT o.*, (SELECT r.state FROM inventory_stock_reservations r WHERE r.tenant_id=o.tenant_id AND r.order_id=o.id) AS reservation_state FROM orders o WHERE o.tenant_id=:tenant AND o.id=:id FOR UPDATE OF o")
                .param("tenant",tenant).param("id",id).query(this::map).optional();
    }
    public List<OrderHistoryView> history(UUID tenant, UUID id) {
        return jdbc.sql("SELECT event_type,occurred_at,actor_type,actor_id,result FROM order_history WHERE tenant_id=:tenant AND order_id=:id ORDER BY event_number")
                .param("tenant",tenant).param("id",id).query((r,n)->new OrderHistoryView(r.getString(1),r.getTimestamp(2).toInstant(),r.getString(3),r.getObject(4,UUID.class),r.getString(5))).list();
    }
    public void history(UUID tenant, UUID id, String type, String actorType, UUID actorId, String result) {
        jdbc.sql("INSERT INTO order_history(tenant_id,order_id,event_type,actor_type,actor_id,result) VALUES(:t,:o,:e,:a,:u,:r)")
                .param("t",tenant).param("o",id).param("e",type).param("a",actorType).param("u",actorId).param("r",result).update();
    }
    public void updateStatus(UUID tenant, UUID id, String tx, String fulfillment) {
        jdbc.sql("UPDATE orders SET transaction_status=:tx,fulfillment_status=:f WHERE tenant_id=:t AND id=:id")
                .param("tx",tx).param("f",fulfillment).param("t",tenant).param("id",id).update();
    }
    public void proofPending(UUID tenant,UUID id,boolean value){jdbc.sql("UPDATE orders SET proof_pending=:p WHERE tenant_id=:t AND id=:id").param("p",value).param("t",tenant).param("id",id).update();}
    public void paymentSummary(UUID tenant,UUID id,String status,String reason){jdbc.sql("UPDATE orders SET payment_proof_status=:s,payment_review_reason=:r WHERE tenant_id=:t AND id=:id").param("s",status).param("r",reason).param("t",tenant).param("id",id).update();}
    public boolean proofPending(UUID tenant,UUID id){return jdbc.sql("SELECT proof_pending FROM orders WHERE tenant_id=:t AND id=:id").param("t",tenant).param("id",id).query(Boolean.class).single();}
    public void updateStatusOnly(UUID tenant,UUID id,String tx,String fulfillment){updateStatus(tenant,id,tx,fulfillment);}
    public void insert(UUID tenant,UUID id,String number,java.time.Instant created,byte[] tokenHash,String name,String phone,String email,String currency,long subtotal,String shippingMethod,long fee,String paymentMethod,String instructions,java.time.Instant expires){
        jdbc.sql("""
                INSERT INTO orders(tenant_id,id,order_number,created_at,transaction_status,guest_token_hash,buyer_name,buyer_phone,buyer_email,currency,subtotal_idr,shipping_method,shipping_fee_idr,total_idr,payment_method,transfer_instructions,reservation_expires_at)
                VALUES(:t,:id,:n,:created,'PENDING_PAYMENT',:token,:name,:phone,:email,:currency,:subtotal,:method,:fee,:total,:pay,CAST(:instructions AS jsonb),:expires)
                """)
                .param("t",tenant).param("id",id).param("n",number).param("created",java.time.OffsetDateTime.ofInstant(created,java.time.ZoneOffset.UTC)).param("token",tokenHash).param("name",name).param("phone",phone).param("email",email).param("currency",currency).param("subtotal",subtotal).param("method",shippingMethod).param("fee",fee).param("total",subtotal+fee).param("pay",paymentMethod).param("instructions",instructions).param("expires",java.time.OffsetDateTime.ofInstant(expires,java.time.ZoneOffset.UTC)).update();
    }
    public void insertAddress(UUID t,UUID o,String type,OrderAddressSnapshot a){jdbc.sql("INSERT INTO order_addresses(tenant_id,order_id,address_type,detail,province,city,district,postal_code,village,landmark) VALUES(:t,:o,:type,:detail,:province,:city,:district,:postal,:village,:landmark)").param("t",t).param("o",o).param("type",type).param("detail",a.detail()).param("province",a.province()).param("city",a.city()).param("district",a.district()).param("postal",a.postalCode()).param("village",a.village()).param("landmark",a.landmark()).update();}
    public void insertItem(UUID t,UUID o,int line,OrderItemSnapshot i){jdbc.sql("INSERT INTO order_items(tenant_id,order_id,line_number,variant_id,product_name,variant_name,sku,quantity,currency,unit_price_idr,subtotal_idr) VALUES(:t,:o,:line,:variant,:product,:variantName,:sku,:quantity,:currency,:price,:subtotal)").param("t",t).param("o",o).param("line",line).param("variant",i.variantId()).param("product",i.productName()).param("variantName",i.variantName()).param("sku",i.sku()).param("quantity",i.quantity()).param("currency",i.currency()).param("price",i.unitPriceIdr()).param("subtotal",i.subtotalIdr()).update();}
    public void updateDispatch(UUID tenant, UUID id, String carrier, String tracking) {
        jdbc.sql("UPDATE orders SET fulfillment_status='SHIPPED',carrier=:c,tracking_number=:n WHERE tenant_id=:t AND id=:id")
                .param("c",carrier).param("n",tracking).param("t",tenant).param("id",id).update();
    }
    private OrderView withSnapshots(UUID tenant, OrderView o) {
        var addresses = jdbc.sql("SELECT * FROM order_addresses WHERE tenant_id=:t AND order_id=:o")
                .param("t",tenant).param("o",o.id()).query((r,n)->new AddressRow(r.getString("address_type"),new OrderAddressSnapshot(r.getString("detail"),r.getString("province"),r.getString("city"),r.getString("district"),r.getString("postal_code"),r.getString("village"),r.getString("landmark")))).list();
        var dest=addresses.stream().filter(a->a.type.equals("DESTINATION")).map(a->a.value).findFirst().orElse(null);
        var items=jdbc.sql("SELECT * FROM order_items WHERE tenant_id=:t AND order_id=:o ORDER BY line_number").param("t",tenant).param("o",o.id())
                .query((r,n)->new OrderItemSnapshot(r.getObject("variant_id",UUID.class),r.getString("product_name"),r.getString("variant_name"),r.getString("sku"),r.getLong("quantity"),r.getString("currency"),r.getLong("unit_price_idr"),r.getLong("subtotal_idr"))).list();
        return new OrderView(o.id(),o.orderNumber(),o.createdAt(),o.transactionStatus(),o.fulfillmentStatus(),o.buyerName(),o.buyerPhone(),o.buyerEmail(),o.currency(),o.subtotalIdr(),o.shippingMethod(),o.shippingFeeIdr(),o.totalIdr(),o.paymentMethod(),o.transferInstructions(),o.reservationExpiresAt(),o.reservationExpired(),dest,items,o.carrier(),o.trackingNumber(),o.proofStatus(),o.reviewReason());
    }
    private OrderView map(ResultSet r,int n) throws SQLException {
        var created=r.getTimestamp("created_at").toInstant(); var expires=r.getTimestamp("reservation_expires_at").toInstant();
        JsonNode instructions;
        try { instructions=json.readTree(r.getString("transfer_instructions")); }
        catch (java.io.IOException ex) { throw new SQLException("Invalid persisted transfer instruction JSON",ex); }
        String status=r.getString("transaction_status");String reservationState=r.getString("reservation_state");
        boolean expired="EXPIRED".equals(reservationState)||("PENDING_PAYMENT".equals(status)&&!expires.isAfter(java.time.Instant.now()));
        return new OrderView(r.getObject("id",UUID.class),r.getString("order_number"),created,status,r.getString("fulfillment_status"),r.getString("buyer_name"),r.getString("buyer_phone"),r.getString("buyer_email"),r.getString("currency"),r.getLong("subtotal_idr"),r.getString("shipping_method"),r.getLong("shipping_fee_idr"),r.getLong("total_idr"),r.getString("payment_method"),instructions,expires,expired,null,List.of(),r.getString("carrier"),r.getString("tracking_number"),r.getString("payment_proof_status"),r.getString("payment_review_reason"));
    }
    private record AddressRow(String type, OrderAddressSnapshot value) { }
}
