package com.dagantara.backend.modules.shipping.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record ShippingQuoteRequest(@NotNull @Valid DomesticAddress destination) {
}
