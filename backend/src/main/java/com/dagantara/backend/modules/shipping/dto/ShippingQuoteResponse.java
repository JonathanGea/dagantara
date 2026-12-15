package com.dagantara.backend.modules.shipping.dto;

public record ShippingQuoteResponse(boolean available, ShippingQuote quote) {
    public static ShippingQuoteResponse from(ShippingQuote quote) {
        return new ShippingQuoteResponse(quote != null, quote);
    }
}
