package com.dagantara.backend.modules.shipping.service;

import com.dagantara.backend.modules.shipping.dto.DomesticAddress;
import com.dagantara.backend.modules.shipping.dto.ShippingRateRequest;
import com.dagantara.backend.modules.shipping.repository.ShippingRepository;
import com.dagantara.backend.modules.shipping.repository.ShippingRepository.Rate;
import com.dagantara.backend.modules.users.dto.AccountSession;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.dagantara.backend.modules.tenants.TenantPermission.MANAGE_SHIPPING;

@Service
public class ShippingConfigurationService {
    private final ShippingAccess access;
    private final ShippingRepository shipping;

    public ShippingConfigurationService(ShippingAccess access, ShippingRepository shipping) {
        this.access = access;
        this.shipping = shipping;
    }

    @Transactional(readOnly = true)
    public DomesticAddress readOrigin(AccountSession actor) {
        return shipping.findOrigin(access.require(actor, MANAGE_SHIPPING)).orElse(null);
    }

    @Transactional
    public DomesticAddress saveOrigin(AccountSession actor, DomesticAddress address) {
        var tenantId = access.require(actor, MANAGE_SHIPPING);
        var normalized = address.normalized();
        shipping.saveOrigin(tenantId, normalized);
        return normalized;
    }

    @Transactional(readOnly = true)
    public List<Rate> listRates(AccountSession actor) {
        return shipping.listRates(access.require(actor, MANAGE_SHIPPING));
    }

    @Transactional
    public List<Rate> saveRate(AccountSession actor, ShippingRateRequest request) {
        access.require(actor, MANAGE_SHIPPING);
        shipping.saveRate(actor.tenantId(), request);
        return shipping.listRates(actor.tenantId());
    }
}
