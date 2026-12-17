package com.dagantara.backend.modules.checkout.dto;

import com.dagantara.backend.modules.orders.dto.OrderDtos.OrderView;
import com.dagantara.backend.modules.shipping.dto.DomesticAddress;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import com.dagantara.backend.modules.payment.repository.PaymentRepository.Instructions;

public final class CheckoutResponses {
    private CheckoutResponses() { }
    public record Line(UUID variantId,String productName,String variantName,String sku,long quantity,
                       long unitPriceIdr,long subtotalIdr) { }
    public record Quote(List<Line> items,long subtotalIdr,String shippingMethod,long shippingFeeIdr,
                        long totalIdr,DomesticAddress origin,DomesticAddress destination,String paymentMethod,
                        Instructions transferInstructions,String confirmationFingerprint) { }
    public record Result(OrderView order,String guestAccessToken,String guestOrderPath) { }
}
