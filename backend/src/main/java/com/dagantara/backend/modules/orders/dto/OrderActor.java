package com.dagantara.backend.modules.orders.dto;

import com.dagantara.backend.modules.users.dto.AccountSession;

public sealed interface OrderActor permits OrderActor.Staff, OrderActor.Guest {
    record Staff(AccountSession account) implements OrderActor { }
    record Guest(String accessToken) implements OrderActor { }
}
