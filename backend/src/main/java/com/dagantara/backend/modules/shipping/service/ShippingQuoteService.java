package com.dagantara.backend.modules.shipping.service;

import com.dagantara.backend.modules.shipping.dto.DomesticAddress;
import com.dagantara.backend.modules.shipping.dto.ShippingQuote;
import com.dagantara.backend.modules.shipping.repository.ShippingRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ShippingQuoteService {
    private final ShippingRepository shipping;

    public ShippingQuoteService(ShippingRepository shipping) {
        this.shipping = shipping;
    }

    /** Re-evaluate current tenant configuration; no quote state is persisted. */
    @Transactional(readOnly = true)
    public Optional<ShippingQuote> quote(UUID tenantId, DomesticAddress destination) {
        if (tenantId == null || destination == null || !destination.complete()) return Optional.empty();
        DomesticAddress normalizedDestination = destination.normalized();
        Optional<DomesticAddress> origin = shipping.findOrigin(tenantId)
                .map(DomesticAddress::normalized).filter(DomesticAddress::complete);
        if (origin.isEmpty()) return Optional.empty();
        Optional<Long> fee = shipping.findFee(tenantId, normalizedDestination.province(), normalizedDestination.city());
        return fee.map(value -> new ShippingQuote(ShippingQuote.REGULAR, ShippingQuote.METHOD_NAME, "IDR", value,
                origin.get(), normalizedDestination));
    }
}
