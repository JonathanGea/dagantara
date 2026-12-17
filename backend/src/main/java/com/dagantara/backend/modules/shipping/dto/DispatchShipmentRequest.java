package com.dagantara.backend.modules.shipping.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DispatchShipmentRequest(@NotBlank @Size(max = 128) String courierName,
                                      @Size(max = 255) String trackingNumber) {
}
