package com.dagantara.backend.modules.shipping.service;

import com.dagantara.backend.modules.orders.dto.OrderActor;
import com.dagantara.backend.modules.orders.dto.OrderDtos.FulfillmentContext;
import com.dagantara.backend.modules.orders.service.OrderAccessService;
import com.dagantara.backend.modules.shipping.dto.DispatchShipmentRequest;
import com.dagantara.backend.modules.shipping.dto.DomesticAddress;
import com.dagantara.backend.modules.shipping.dto.FulfillmentResponses.FulfillmentDetails;
import com.dagantara.backend.modules.shipping.dto.FulfillmentResponses.FulfillmentItem;
import com.dagantara.backend.modules.shipping.dto.FulfillmentResponses.GuestFulfillment;
import com.dagantara.backend.modules.users.dto.AccountSession;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ShippingFulfillmentService {
    private final OrderAccessService orders;

    public ShippingFulfillmentService(OrderAccessService orders) {
        this.orders = orders;
    }

    @Transactional(readOnly = true)
    public FulfillmentDetails staffDetails(UUID tenantId, UUID orderId, AccountSession staff) {
        return staffResponse(context(tenantId, orderId, staff));
    }

    @Transactional
    public FulfillmentDetails dispatch(UUID tenantId, UUID orderId, AccountSession staff,
                                       DispatchShipmentRequest request) {
        orders.dispatch(tenantId, orderId, staff, request.courierName(), request.trackingNumber());
        return staffDetails(tenantId, orderId, staff);
    }

    @Transactional
    public FulfillmentDetails receive(UUID tenantId, UUID orderId, AccountSession staff) {
        orders.receive(tenantId, orderId, staff);
        return staffDetails(tenantId, orderId, staff);
    }

    @Transactional(readOnly = true)
    public GuestFulfillment guestDetails(UUID tenantId, UUID orderId, String accessToken) {
        FulfillmentContext fulfillment = orders.fulfillmentContext(tenantId, orderId,
                new OrderActor.Guest(accessToken));
        return new GuestFulfillment(fulfillment.fulfillmentStatus(), fulfillment.carrier(),
                fulfillment.trackingNumber());
    }

    private FulfillmentContext context(UUID tenantId, UUID orderId, AccountSession staff) {
        return orders.fulfillmentContext(tenantId, orderId, new OrderActor.Staff(staff));
    }

    private static FulfillmentDetails staffResponse(FulfillmentContext order) {
        return new FulfillmentDetails(order.orderId(), order.transactionStatus(), order.fulfillmentStatus(),
                order.currency(), order.shippingFeeIdr(), order.shippingMethod(), address(order.origin()),
                address(order.destination()), order.buyerName(), order.buyerPhone(), order.buyerEmail(),
                order.items().stream().map(item -> new FulfillmentItem(item.variantId(), item.productName(),
                        item.variantName(), item.sku(), item.quantity())).toList(), order.carrier(),
                order.trackingNumber());
    }

    private static DomesticAddress address(com.dagantara.backend.modules.orders.dto.OrderDtos.OrderAddressSnapshot address) {
        return address == null ? null : new DomesticAddress(address.detail(), address.province(), address.city(),
                address.district(), address.postalCode(), address.village(), address.landmark());
    }
}
