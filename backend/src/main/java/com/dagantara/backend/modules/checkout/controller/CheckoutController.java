package com.dagantara.backend.modules.checkout.controller;

import com.dagantara.backend.common.api.ApiResponse;
import com.dagantara.backend.common.api.ApiRoutes;
import com.dagantara.backend.common.exception.ProblemDetails;
import com.dagantara.backend.modules.checkout.dto.CheckoutRequests;
import com.dagantara.backend.modules.checkout.dto.CheckoutResponses;
import com.dagantara.backend.modules.checkout.service.CheckoutService;
import com.dagantara.backend.modules.tenants.service.TenantRequestContext;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.*;

@RestController
public class CheckoutController {
    private final TenantRequestContext contexts; private final CheckoutService checkout;
    public CheckoutController(TenantRequestContext contexts,CheckoutService checkout){this.contexts=contexts;this.checkout=checkout;}

    @PostMapping({ApiRoutes.STOREFRONT_CHECKOUT+"/quote",ApiRoutes.STOREFRONT_SHOP+ApiRoutes.STOREFRONT_CHECKOUT+"/quote"})
    public ResponseEntity<ApiResponse<CheckoutResponses.Quote>> quote(HttpServletRequest request,
            @PathVariable(required=false) String shopSlug,@Valid @RequestBody CheckoutRequests.Quote body){
        var result=checkout.quote(tenant(request),cartToken(request,shopSlug),body.destination());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.success("Checkout quote",result));
    }

    @PostMapping({ApiRoutes.STOREFRONT_CHECKOUT,ApiRoutes.STOREFRONT_SHOP+ApiRoutes.STOREFRONT_CHECKOUT})
    public ResponseEntity<ApiResponse<CheckoutResponses.Result>> submit(HttpServletRequest request,
            @PathVariable(required=false) String shopSlug,@Valid @RequestBody CheckoutRequests.Submit body){
        var base=checkout.submit(tenant(request),cartToken(request,shopSlug),body);
        var result=new CheckoutResponses.Result(base.order(),base.guestAccessToken(),(shopSlug==null?"":"/"+shopSlug)+"/api/v1/orders/"+base.order().id()+"/guest");
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header("Referrer-Policy","no-referrer")
                .body(ApiResponse.success("Checkout submitted",result));
    }
    @ExceptionHandler(com.dagantara.backend.modules.checkout.service.CheckoutStaleConflict.class)
    public ProblemDetail stale(com.dagantara.backend.modules.checkout.service.CheckoutStaleConflict exception,HttpServletRequest request){
        var problem=ProblemDetails.of(exception.getStatus(),exception.getErrorCode(),exception.getMessage(),request);
        problem.setProperty("latestQuote",exception.getQuote()); return problem;
    }
    @ExceptionHandler(com.dagantara.backend.modules.checkout.service.CheckoutItemsConflict.class)
    public ProblemDetail itemConflict(com.dagantara.backend.modules.checkout.service.CheckoutItemsConflict exception,HttpServletRequest request){
        var problem=ProblemDetails.of(exception.getStatus(),exception.getErrorCode(),exception.getMessage(),request);
        problem.setProperty("items",exception.getItems()); return problem;
    }
    private UUID tenant(HttpServletRequest request){return contexts.resolveActiveTenant(request).orElseThrow(()->new com.dagantara.backend.common.exception.ApiException(org.springframework.http.HttpStatus.NOT_FOUND,"NOT_FOUND","Store not found"));}
    private static String cartToken(HttpServletRequest request,String slug){
        if(request.getCookies()==null)return null; String name=slug==null?"dagantara_cart":"dagantara_cart_"+slug;String token=null;
        for(Cookie c:request.getCookies())if(name.equals(c.getName())){if(token!=null)return null;token=c.getValue();}return token;
    }
}
