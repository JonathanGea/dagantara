package com.dagantara.backend.modules.orders.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.orders.dto.CreateOrderCommand;
import com.dagantara.backend.modules.orders.dto.OrderDtos.OrderView;
import com.dagantara.backend.modules.orders.repository.OrderRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.UUID;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

@Service
public class OrderCreationService {
    private final OrderRepository orders; private final ObjectProvider<OrderReservationPort> reservations;
    public OrderCreationService(OrderRepository orders,ObjectProvider<OrderReservationPort> reservations){this.orders=orders;this.reservations=reservations;}
    /** Call within Checkout's transaction. Caller owns cart/idempotency lock and receives the raw guest token. */
    @Transactional(propagation=Propagation.MANDATORY)
    public OrderView create(CreateOrderCommand command){
        validate(command);
        UUID id=UUID.randomUUID(); Instant created=Instant.now(); Instant expires=created.plus(java.time.Duration.ofHours(24));
        byte[] tokenHash=sha256(command.guestAccessToken());
        orders.insert(command.tenantId(),id,command.orderNumber(),created,tokenHash,command.buyerName().trim(),command.buyerPhone().trim(),clean(command.buyerEmail()),command.currency(),command.subtotalIdr(),command.shippingMethod(),command.shippingFeeIdr(),command.paymentMethod(),command.transferInstructionsJson(),expires);
        orders.insertAddress(command.tenantId(),id,"ORIGIN",command.origin());
        orders.insertAddress(command.tenantId(),id,"DESTINATION",command.destination());
        int line=1; for(var item:command.items())orders.insertItem(command.tenantId(),id,line++,item);
        reservations.getObject().reserve(command.tenantId(),id,command.reservationQuantities(),created);
        orders.history(command.tenantId(),id,"ORDER_CREATED","GUEST",null,"PENDING_PAYMENT");
        return orders.find(command.tenantId(),id).orElseThrow(OrderAccessService::notFound);
    }
    private static void validate(CreateOrderCommand c){
        if(c==null||c.tenantId()==null||c.orderNumber()==null||c.orderNumber().isBlank()||c.guestAccessToken()==null||c.guestAccessToken().isBlank()||c.buyerName()==null||c.buyerName().isBlank()||c.buyerPhone()==null||c.buyerPhone().isBlank()||c.currency()==null||c.currency().isBlank()||c.subtotalIdr()<0||c.shippingFeeIdr()<0||c.shippingMethod()==null||c.paymentMethod()==null||c.transferInstructionsJson()==null||c.origin()==null||c.destination()==null||c.items()==null||c.items().isEmpty()||c.reservationQuantities()==null||c.reservationQuantities().isEmpty())throw new ApiException(HttpStatus.BAD_REQUEST,"INVALID_ORDER","Order snapshot is incomplete");
        long sum=0;for(var i:c.items()){if(i.quantity()<1||i.unitPriceIdr()<0||Math.multiplyExact(i.quantity(),i.unitPriceIdr())!=i.subtotalIdr())throw new ApiException(HttpStatus.BAD_REQUEST,"INVALID_ORDER","Order item snapshot is invalid");sum=Math.addExact(sum,i.subtotalIdr());}
        if(sum!=c.subtotalIdr()||Math.addExact(sum,c.shippingFeeIdr())<sum)throw new ApiException(HttpStatus.BAD_REQUEST,"INVALID_ORDER","Order totals do not match item snapshots");
    }
    private static String clean(String s){return s==null||s.isBlank()?null:s.trim();}
    private static byte[] sha256(String s){try{return MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));}catch(Exception e){throw new IllegalStateException(e);}}
}
