package com.dagantara.backend.modules.shipping.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Digits;
import java.math.BigDecimal;

public record ShippingRateRequest(@NotBlank String province, @NotBlank String city,
                                  @NotNull @PositiveOrZero @Digits(integer = 19, fraction = 0)
                                  BigDecimal feeIdr) {
}
