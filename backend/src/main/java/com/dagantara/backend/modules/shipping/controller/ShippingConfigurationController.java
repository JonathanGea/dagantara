package com.dagantara.backend.modules.shipping.controller;

import com.dagantara.backend.common.api.ApiResponse;
import com.dagantara.backend.modules.shipping.dto.DomesticAddress;
import com.dagantara.backend.modules.shipping.dto.ShippingRateRequest;
import com.dagantara.backend.modules.shipping.service.ShippingConfigurationService;
import com.dagantara.backend.modules.shipping.repository.ShippingRepository.Rate;
import com.dagantara.backend.modules.users.dto.AccountSession;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static com.dagantara.backend.common.security.AccountSessionFilter.ACCOUNT_ATTRIBUTE;
import static com.dagantara.backend.common.api.ApiRoutes.STOREFRONT_SHOP;

@RestController
@RequestMapping({"/api/v1/shipping", STOREFRONT_SHOP + "/api/v1/shipping"})
public class ShippingConfigurationController {
    private final ShippingConfigurationService configuration;

    public ShippingConfigurationController(ShippingConfigurationService configuration) {
        this.configuration = configuration;
    }

    @GetMapping("/origin")
    public ApiResponse<DomesticAddress> readOrigin(@RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor) {
        return ApiResponse.success("Shipping origin", configuration.readOrigin(actor));
    }

    @PutMapping("/origin")
    public ApiResponse<DomesticAddress> saveOrigin(@RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor,
                                                    @Valid @RequestBody DomesticAddress address) {
        return ApiResponse.success("Shipping origin saved", configuration.saveOrigin(actor, address));
    }

    @GetMapping("/rates")
    public ApiResponse<List<Rate>> listRates(@RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor) {
        return ApiResponse.success("Shipping rates", configuration.listRates(actor));
    }

    @PutMapping("/rates")
    public ApiResponse<List<Rate>> saveRate(@RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor,
                                             @Valid @RequestBody ShippingRateRequest request) {
        return ApiResponse.success("Shipping rate saved", configuration.saveRate(actor, request));
    }
}
