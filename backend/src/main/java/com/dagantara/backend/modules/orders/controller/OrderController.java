package com.dagantara.backend.modules.orders.controller;

import com.dagantara.backend.common.api.ApiResponse;
import com.dagantara.backend.common.api.ApiRoutes;
import com.dagantara.backend.modules.orders.dto.OrderDtos.*;
import com.dagantara.backend.modules.orders.service.OrderQueryService;
import com.dagantara.backend.modules.users.dto.AccountSession;
import com.dagantara.backend.modules.tenants.service.TenantRequestContext;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;
import static com.dagantara.backend.common.security.AccountSessionFilter.ACCOUNT_ATTRIBUTE;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/{shopSlug:[a-z0-9-]+}"+ApiRoutes.V1+"/orders")
public class OrderController {
    private final OrderQueryService orders;
    private final TenantRequestContext contexts;
    public OrderController(OrderQueryService orders,TenantRequestContext contexts){this.orders=orders;this.contexts=contexts;}
    @GetMapping public ApiResponse<List<OrderSummary>> list(@RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor,Pageable page){return ApiResponse.paged("Orders",orders.list(actor.tenantId(),actor,page));}
    @GetMapping("/{orderId}") public ApiResponse<OrderView> detail(@PathVariable UUID orderId,@RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor){return ApiResponse.success("Order",orders.staffDetail(actor.tenantId(),orderId,actor));}
    @GetMapping("/{orderId}/history") public ApiResponse<List<OrderHistoryView>> history(@PathVariable UUID orderId,@RequestAttribute(ACCOUNT_ATTRIBUTE) AccountSession actor){return ApiResponse.success("Order history",orders.history(actor.tenantId(),orderId,actor));}
    @GetMapping("/{orderId}/guest") public org.springframework.http.ResponseEntity<ApiResponse<OrderView>> guest(@PathVariable UUID orderId,@RequestHeader(value="X-Order-Access",required=false) String token,HttpServletRequest request){
        var tenant=contexts.resolveActiveTenant(request).orElseThrow(com.dagantara.backend.modules.orders.service.OrderAccessService::notFound);
        return org.springframework.http.ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore())
                .header("Referrer-Policy","no-referrer").body(ApiResponse.success("Order",orders.guestDetail(tenant,orderId,token)));
    }
}
