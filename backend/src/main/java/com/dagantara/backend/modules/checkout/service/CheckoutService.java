package com.dagantara.backend.modules.checkout.service;

import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.cart.repository.CartRepository;
import com.dagantara.backend.modules.checkout.dto.CheckoutRequests;
import com.dagantara.backend.modules.checkout.dto.CheckoutResponses;
import com.dagantara.backend.modules.checkout.repository.CheckoutRepository;
import com.dagantara.backend.modules.inventory.service.InventoryAvailabilityService;
import com.dagantara.backend.modules.orders.dto.CreateOrderCommand;
import com.dagantara.backend.modules.orders.dto.OrderDtos.*;
import com.dagantara.backend.modules.orders.service.OrderCreationService;
import com.dagantara.backend.modules.orders.service.OrderQueryService;
import com.dagantara.backend.modules.payment.repository.PaymentRepository.Instructions;
import com.dagantara.backend.modules.payment.service.PaymentInstructionsService;
import com.dagantara.backend.modules.payment.service.PaymentService;
import com.dagantara.backend.modules.shipping.dto.DomesticAddress;
import com.dagantara.backend.modules.shipping.service.ShippingQuoteService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CheckoutService {
    private final CartRepository carts; private final CheckoutRepository checkout;
    private final InventoryAvailabilityService inventory; private final ShippingQuoteService shipping;
    private final PaymentInstructionsService instructions; private final OrderCreationService orders;
    private final OrderQueryService orderQuery; private final PaymentService payments; private final ObjectMapper json;
    public CheckoutService(CartRepository carts,CheckoutRepository checkout,InventoryAvailabilityService inventory,
            ShippingQuoteService shipping,PaymentInstructionsService instructions,OrderCreationService orders,
            OrderQueryService orderQuery,PaymentService payments,ObjectMapper json){
        this.carts=carts;this.checkout=checkout;this.inventory=inventory;this.shipping=shipping;this.instructions=instructions;
        this.orders=orders;this.orderQuery=orderQuery;this.payments=payments;this.json=json;
    }

    @Transactional(readOnly=true)
    public CheckoutResponses.Quote quote(UUID tenant,String cartToken,DomesticAddress destination) {
        UUID cart=cartId(tenant,cartToken); var stored=carts.items(tenant,cart);
        if(stored.isEmpty()) throw error(HttpStatus.CONFLICT,"CART_EMPTY","Cart has no items");
        var current=checkout.currentItems(tenant,stored); var quantities=inventory.publishedQuantities(tenant,stored.stream().map(x->x.variantId()).toList());
        if(current.size()!=stored.size()||stored.stream().anyMatch(x->!quantities.containsKey(x.variantId())||quantities.get(x.variantId())<x.quantity())) {
            var issues=stored.stream().filter(x->!quantities.containsKey(x.variantId())||quantities.get(x.variantId())<x.quantity())
                    .map(x->new CheckoutItemsConflict.ItemIssue(x.variantId(),!quantities.containsKey(x.variantId())?"UNAVAILABLE":"INSUFFICIENT_STOCK",quantities.get(x.variantId()))).toList();
            throw new CheckoutItemsConflict(issues);
        }
        var q=shipping.quote(tenant,destination).orElseThrow(()->error(HttpStatus.CONFLICT,"SHIPPING_UNAVAILABLE","Shipping origin or destination rate is unavailable"));
        Instructions bank=instructions.forCheckout(tenant);
        var lines=new ArrayList<CheckoutResponses.Line>(); long subtotal=0;
        for(var item:stored){var p=current.stream().filter(x->x.variantId().equals(item.variantId())).findFirst().orElseThrow();long line=Math.multiplyExact(p.priceIdr(),item.quantity());subtotal=Math.addExact(subtotal,line);lines.add(new CheckoutResponses.Line(p.variantId(),p.productName(),p.variantName(),p.sku(),item.quantity(),p.priceIdr(),line));}
        var fingerprint=fingerprint(new QuotePayload(lines,subtotal,q.method(),q.feeIdr(),q.origin(),q.destination(),bank));
        return new CheckoutResponses.Quote(lines,subtotal,q.method(),q.feeIdr(),Math.addExact(subtotal,q.feeIdr()),q.origin(),q.destination(),"MANUAL_BANK_TRANSFER",bank,fingerprint);
    }

    @Transactional
    public CheckoutResponses.Result submit(UUID tenant,String cartToken,CheckoutRequests.Submit request) {
        if(cartToken==null||!cartToken.matches("[A-Za-z0-9_-]{43}")) throw error(HttpStatus.NOT_FOUND,"NOT_FOUND","Cart not found");
        if(request.idempotencyKey()==null||request.idempotencyKey().isBlank()) throw error(HttpStatus.BAD_REQUEST,"VALIDATION_ERROR","Idempotency key is required");
        String key=request.idempotencyKey().trim();
        byte[] cartHash=sha(cartToken); var state=carts.lockCheckoutCart(tenant,cartHash).orElseThrow(()->error(HttpStatus.NOT_FOUND,"NOT_FOUND","Cart not found"));
        var payloadHash=sha(canonicalSubmit(request,key));
        var prior=checkout.attempt(tenant,state.id(),key);
        if(prior.isPresent()) {
            var attempt=prior.get(); if(!MessageDigest.isEqual(payloadHash,attempt.payloadHash())) throw error(HttpStatus.CONFLICT,"IDEMPOTENCY_CONFLICT","Idempotency key was used with different input");
            String token=guestToken(cartToken,tenant,state.id(),key);
            return new CheckoutResponses.Result(orderQuery.guestDetail(tenant,attempt.orderId(),token),token,"/api/v1/orders/"+attempt.orderId()+"/guest");
        }
        if(state.processedOrderId()!=null) throw error(HttpStatus.CONFLICT,"CART_ALREADY_PROCESSED","Cart has already been submitted");
        if(blank(request.buyerName())||blank(request.buyerPhone())||request.destination()==null||!request.destination().complete()) throw error(HttpStatus.BAD_REQUEST,"CHECKOUT_FIELDS_REQUIRED","Buyer contact and complete destination are required");
        var cartItems=carts.items(tenant,state.id());
        if(cartItems.isEmpty()) throw error(HttpStatus.CONFLICT,"CART_EMPTY","Cart has no items");
        checkout.lockCatalog(tenant,cartItems);
        var quote=quote(tenant,cartToken,request.destination());
        if(!MessageDigest.isEqual(quote.confirmationFingerprint().getBytes(StandardCharsets.US_ASCII),request.confirmationFingerprint().getBytes(StandardCharsets.US_ASCII))) throw new CheckoutStaleConflict(quote);
        String instructionJson;
        try { instructionJson=json.writeValueAsString(quote.transferInstructions()); } catch(Exception e){throw new IllegalStateException(e);}
        List<OrderItemSnapshot> items=quote.items().stream().map(x->new OrderItemSnapshot(x.variantId(),x.productName(),x.variantName(),x.sku(),x.quantity(),"IDR",x.unitPriceIdr(),x.subtotalIdr())).toList();
        Map<UUID,Long> reserves=new LinkedHashMap<>();quote.items().forEach(x->reserves.put(x.variantId(),x.quantity()));
        String guest=guestToken(cartToken,tenant,state.id(),key);
        var command=new CreateOrderCommand(tenant,orderNumber(),guest,request.buyerName().trim(),request.buyerPhone().trim(),clean(request.buyerEmail()),"IDR",quote.subtotalIdr(),quote.shippingMethod(),quote.shippingFeeIdr(),"MANUAL_BANK_TRANSFER",instructionJson,address(quote.origin()),address(quote.destination()),items,reserves);
        var created=orders.create(command); payments.snapshot(tenant,created.id(),"IDR",quote.totalIdr(),instructionJson);
        if(carts.markProcessed(tenant,state.id(),created.id())!=1) throw error(HttpStatus.CONFLICT,"CART_ALREADY_PROCESSED","Cart has already been submitted");
        checkout.saveAttempt(tenant,state.id(),key,payloadHash,created.id());
        return new CheckoutResponses.Result(orderQuery.guestDetail(tenant,created.id(),guest),guest,"/api/v1/orders/"+created.id()+"/guest");
    }

    private UUID cartId(UUID tenant,String token){if(token==null||!token.matches("[A-Za-z0-9_-]{43}"))throw error(HttpStatus.NOT_FOUND,"NOT_FOUND","Cart not found");return carts.find(tenant,sha(token),false).orElseThrow(()->error(HttpStatus.NOT_FOUND,"NOT_FOUND","Cart not found"));}
    private static OrderAddressSnapshot address(DomesticAddress a){return new OrderAddressSnapshot(a.detail(),a.province(),a.city(),a.district(),a.postalCode(),a.village(),a.landmark());}
    private String fingerprint(Object payload){try{return Base64.getUrlEncoder().withoutPadding().encodeToString(sha(json.writeValueAsBytes(payload)));}catch(Exception e){throw new IllegalStateException(e);}}
    private String canonicalSubmit(CheckoutRequests.Submit r,String normalizedKey){try{return json.writeValueAsString(new SubmitPayload(normalizedKey,r.confirmationFingerprint(),clean(r.buyerName()),clean(r.buyerPhone()),clean(r.buyerEmail()),r.destination()==null?null:r.destination().normalized()));}catch(Exception e){throw new IllegalStateException(e);}}
    private static String guestToken(String cartToken,UUID tenant,UUID cart,String key){try{Mac mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec(cartToken.getBytes(StandardCharsets.US_ASCII),"HmacSHA256"));return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(("dagantara-checkout-guest-v1\n"+tenant+"\n"+cart+"\n"+key.trim()).getBytes(StandardCharsets.UTF_8)));}catch(Exception e){throw new IllegalStateException(e);}}
    private static byte[] sha(String value){return sha(value.getBytes(StandardCharsets.UTF_8));}
    private static byte[] sha(byte[] value){try{return MessageDigest.getInstance("SHA-256").digest(value);}catch(Exception e){throw new IllegalStateException(e);}}
    private static String orderNumber(){return "DG-"+UUID.randomUUID().toString().replace("-","").substring(0,16).toUpperCase(Locale.ROOT);}
    private static String clean(String s){return s==null||s.isBlank()?null:s.trim();} private static boolean blank(String s){return s==null||s.isBlank();}
    private static ApiException error(HttpStatus s,String c,String m){return new ApiException(s,c,m);}
    private record QuotePayload(List<CheckoutResponses.Line> items,long subtotal,String method,long fee,DomesticAddress origin,DomesticAddress destination,Instructions instructions) { }
    private record SubmitPayload(String key,String confirmation,String buyerName,String buyerPhone,String buyerEmail,DomesticAddress destination) { }
}
