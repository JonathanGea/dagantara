package com.dagantara.backend.modules.checkout.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.checkout.dto.CheckoutResponses;
import org.springframework.http.HttpStatus;

public class CheckoutStaleConflict extends ApiException {
    private final CheckoutResponses.Quote quote;
    public CheckoutStaleConflict(CheckoutResponses.Quote quote) {
        super(HttpStatus.CONFLICT,"CONFIRMATION_STALE","Checkout changed; review and confirm the latest summary");
        this.quote=quote;
    }
    public CheckoutResponses.Quote getQuote(){return quote;}
}
