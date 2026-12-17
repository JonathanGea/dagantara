package com.dagantara.backend.modules.orders;

import java.util.Properties;
import java.util.UUID;
import java.time.Instant;
import java.security.SecureRandom;
import java.util.Base64;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.boot.builder.SpringApplicationBuilder;
import com.dagantara.backend.DagantaraApplication;
import com.dagantara.backend.common.exception.ApiException;
import com.dagantara.backend.modules.orders.dto.OrderDtos.OrderAddressSnapshot;
import com.dagantara.backend.modules.orders.dto.OrderDtos.OrderItemSnapshot;
import com.dagantara.backend.modules.orders.dto.CreateOrderCommand;
import com.dagantara.backend.modules.orders.repository.OrderRepository;
import com.dagantara.backend.modules.orders.service.OrderAccessService;
import com.dagantara.backend.modules.orders.service.OrderCreationService;
import com.dagantara.backend.modules.orders.service.OrderPaymentLockService;
import com.dagantara.backend.modules.orders.service.OrderExpiryService;
import com.dagantara.backend.modules.orders.dto.OrderActor;
import com.dagantara.backend.modules.inventory.service.InventoryReservationService;
import com.dagantara.backend.modules.inventory.repository.InventoryStockRepository;
import com.dagantara.backend.modules.tenants.repository.TenantAccountRepository;
import com.dagantara.backend.modules.users.dto.AccountSession;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.jdbc.support.JdbcTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIfEnvironmentVariable(named="ORD_TEST_DB_URL",matches=".+")
class OrderMigrationPostgresTest {
    private final String schema="order_test_"+UUID.randomUUID().toString().replace("-","");
    private JdbcClient admin;
    private JdbcClient jdbc;
    private TransactionTemplate transactions;
    private ConfigurableApplicationContext application;
    private int port;
    @BeforeAll void migrate(){
        String url=System.getenv("ORD_TEST_DB_URL"), user=System.getenv("ORD_TEST_DB_USERNAME"), password=System.getenv("ORD_TEST_DB_PASSWORD");
        admin=JdbcClient.create(new DriverManagerDataSource(url,user,password)); admin.sql("CREATE SCHEMA "+schema).update();
        String scoped=url+(url.contains("?")?"&":"?")+"currentSchema="+schema;
        var source=new DriverManagerDataSource(scoped,user,password);
        new ResourceDatabasePopulator(m("01-platform-accounts"),m("02-tenant-onboarding"),m("03-platform-operators"),m("04-tenant-accounts"),m("05-help-center-recovery"),m("06-product-catalog"),m("07-product-media"),m("08-inventory-receipts"),m("09-inventory-corrections"),m("10-store-settings"),m("11-store-settings-logo"),m("12-tenant-management"),m("13-cart-management"),m("14-shipping-management"),m("15-inventory-stock-reservation"),m("16-order-management"),m("17-payment-management"),m("18-checkout-management")).execute(source);
        jdbc=JdbcClient.create(source);
        byte[] jwtKey=new byte[32];new SecureRandom().nextBytes(jwtKey);
        application=new SpringApplicationBuilder(DagantaraApplication.class).run(
                "--spring.datasource.url="+scoped,"--spring.datasource.username="+user,"--spring.datasource.password="+password,
                "--server.port=0","--server.address=127.0.0.1","--app.tenant.platform-host=localhost",
                "--app.security.jwt.secret-base64="+Base64.getEncoder().encodeToString(jwtKey));
        jdbc=application.getBean(JdbcClient.class);
        transactions=new TransactionTemplate(application.getBean(org.springframework.transaction.PlatformTransactionManager.class));
        port=application.getEnvironment().getProperty("local.server.port",Integer.class,0);
        if(port==0)port=application.getBean(org.springframework.boot.web.servlet.context.ServletWebServerApplicationContext.class).getWebServer().getPort();
    }
    @Test void migrationCreatesTenantScopedOrderTablesAndIndexes(){
        assertEquals(1,admin.sql("SELECT count(*) FROM information_schema.tables WHERE table_schema=:s AND table_name='orders'").param("s",schema).query(Integer.class).single());
        assertEquals(3,admin.sql("SELECT count(*) FROM information_schema.tables WHERE table_schema=:s AND table_name IN ('order_items','order_addresses','order_history')").param("s",schema).query(Integer.class).single());
        assertEquals(1,admin.sql("SELECT count(*) FROM pg_indexes WHERE schemaname=:s AND indexname='orders_tenant_created_idx'").param("s",schema).query(Integer.class).single());
    }
    @Test void checkoutMigrationAddsProcessingLockAndStableReplayKey(){
        assertEquals(1,jdbc.sql("SELECT count(*) FROM information_schema.columns WHERE table_schema=:s AND table_name='guest_carts' AND column_name='processed_order_id'").param("s",schema).query(Integer.class).single());
        assertEquals(1,jdbc.sql("SELECT count(*) FROM information_schema.tables WHERE table_schema=:s AND table_name='checkout_attempts'").param("s",schema).query(Integer.class).single());
        assertEquals(1,jdbc.sql("SELECT count(*) FROM information_schema.table_constraints WHERE table_schema=:s AND table_name='checkout_attempts' AND constraint_type='PRIMARY KEY'").param("s",schema).query(Integer.class).single());
        assertEquals(0,jdbc.sql("SELECT count(*) FROM information_schema.columns WHERE table_schema=:s AND table_name='checkout_attempts' AND column_name IN ('guest_access_token_hash','checkout_lock_version')").param("s",schema).query(Integer.class).single());
    }
    @Test void accessAndGuestTokenAreTenantScoped(){
        var a=fixture();var b=fixture();var oa=insertOrder(a.tenant,"guest-token-A","ORD-A");var ob=insertOrder(b.tenant,"guest-token-B","ORD-B");
        var access=new OrderAccessService(new TenantAccountRepository(jdbc),new OrderRepository(jdbc));
        var repo=new OrderRepository(jdbc);
        access.requireStaff(a.tenant,oa,a.session,OrderAction.READ);
        assertEquals(1,repo.list(a.tenant,org.springframework.data.domain.PageRequest.of(0,10)).getTotalElements());
        assertEquals(0,repo.list(UUID.randomUUID(),org.springframework.data.domain.PageRequest.of(0,10)).getTotalElements());
        access.requireGuest(a.tenant,oa,"guest-token-A",OrderAction.READ);
        assertThrows(ApiException.class,()->access.requireGuest(a.tenant,oa,"wrong-token",OrderAction.READ));
        assertThrows(ApiException.class,()->access.requireGuest(b.tenant,oa,"guest-token-A",OrderAction.READ));
        assertThrows(ApiException.class,()->access.requireStaff(b.tenant,oa,b.session,OrderAction.READ));
        jdbc.sql("DELETE FROM role_permissions WHERE role_id=(SELECT role_id FROM users WHERE id=:u) AND permission_id=(SELECT id FROM permissions WHERE code='orders.read')").param("u",a.session.id()).update();
        assertThrows(ApiException.class,()->access.requireStaff(a.tenant,oa,a.session,OrderAction.READ));
        assertEquals(ob,repo.find(b.tenant,ob).orElseThrow().id());
    }
    @Test void fulfillmentTransitionAndReplayAreAtomicAndTenantScoped(){
        var a=fixture();UUID id=insertOrder(a.tenant,"fulfill-token","ORD-FULFILL");
        var repo=application.getBean(OrderRepository.class);repo.updateStatus(a.tenant,id,"PAID","READY_TO_SHIP");
        var access=application.getBean(OrderAccessService.class);
        var shipped=access.dispatch(a.tenant,id,a.session,"Courier","TRACK-1");assertEquals("SHIPPED",shipped.fulfillmentStatus());
        assertEquals("SHIPPED",access.dispatch(a.tenant,id,a.session,"Courier","TRACK-1").fulfillmentStatus());
        assertEquals("RECEIVED",access.receive(a.tenant,id,a.session).fulfillmentStatus());
        assertEquals("RECEIVED",access.dispatch(a.tenant,id,a.session,"Courier","TRACK-1").fulfillmentStatus());
        assertThrows(ApiException.class,()->access.dispatch(a.tenant,id,a.session,"Other courier","TRACK-2"));
        assertEquals(1,jdbc.sql("SELECT count(*) FROM order_history WHERE tenant_id=:t AND order_id=:o AND event_type='ORDER_DISPATCHED'").param("t",a.tenant).param("o",id).query(Integer.class).single());
        assertEquals(1,jdbc.sql("SELECT count(*) FROM order_history WHERE tenant_id=:t AND order_id=:o AND event_type='ORDER_RECEIVED'").param("t",a.tenant).param("o",id).query(Integer.class).single());
    }
    @Test void inventoryReservationCommitCancelAndExpiryShareOrderLifecycle(){
        var f=fixture();UUID variant=variant(f.tenant,12L);
        var create=application.getBean(OrderCreationService.class);
        var first=transactions.execute(s->create.create(command(f.tenant,variant,"INV-COMMIT")));
        assertEquals("PENDING_PAYMENT",first.transactionStatus());
        assertEquals(true,first.transferInstructions().isObject());
        assertEquals("ACTIVE",jdbc.sql("SELECT state FROM inventory_stock_reservations WHERE tenant_id=:t AND order_id=:o").param("t",f.tenant).param("o",first.id()).query(String.class).single());
        assertEquals(12L,jdbc.sql("SELECT quantity FROM inventory_stock_balances WHERE tenant_id=:t AND variant_id=:v").param("t",f.tenant).param("v",variant).query(Long.class).single());
        var locks=application.getBean(OrderPaymentLockService.class);
        transactions.execute(s->{var mutation=locks.lockForProofMutation(f.tenant,first.id(),new OrderActor.Staff(f.session),null,OrderAction.PAYMENT_REVIEW);mutation.setProofPending(true,"PAYMENT_PROOF_RECEIVED","PENDING");locks.approve(f.tenant,first.id(),f.session);return null;});
        assertEquals("COMMITTED",jdbc.sql("SELECT state FROM inventory_stock_reservations WHERE tenant_id=:t AND order_id=:o").param("t",f.tenant).param("o",first.id()).query(String.class).single());
        assertEquals("PAID",new OrderRepository(jdbc).find(f.tenant,first.id()).orElseThrow().transactionStatus());
        assertEquals(10L,jdbc.sql("SELECT quantity FROM inventory_stock_balances WHERE tenant_id=:t AND variant_id=:v").param("t",f.tenant).param("v",variant).query(Long.class).single());
        assertEquals(1,jdbc.sql("SELECT count(*) FROM order_history WHERE tenant_id=:t AND order_id=:o AND event_type='PAYMENT_APPROVED'").param("t",f.tenant).param("o",first.id()).query(Integer.class).single());
        var second=transactions.execute(s->create.create(command(f.tenant,variant,"INV-RELEASE")));
        locks.cancel(f.tenant,second.id(),f.session);
        assertEquals("RELEASED",jdbc.sql("SELECT state FROM inventory_stock_reservations WHERE tenant_id=:t AND order_id=:o").param("t",f.tenant).param("o",second.id()).query(String.class).single());
        UUID expired=UUID.randomUUID();Instant created=Instant.now().minusSeconds(25*3600L);var repo=new OrderRepository(jdbc);
        transactions.execute(s->{insertOrderAt(f.tenant,expired,"INV-EXPIRED",created);application.getBean(InventoryReservationService.class).reserve(f.tenant,expired,java.util.Map.of(variant,1L),created);return null;});
        var expiry=application.getBean(OrderExpiryService.class);assertEquals(true,expiry.expireLocked(f.tenant,expired));assertEquals(false,expiry.expireLocked(f.tenant,expired));
        assertEquals("EXPIRED",jdbc.sql("SELECT state FROM inventory_stock_reservations WHERE tenant_id=:t AND order_id=:o").param("t",f.tenant).param("o",expired).query(String.class).single());
        assertEquals(1,jdbc.sql("SELECT count(*) FROM order_history WHERE tenant_id=:t AND order_id=:o AND event_type='ORDER_RESERVATION_EXPIRED'").param("t",f.tenant).param("o",expired).query(Integer.class).single());
        locks.cancel(f.tenant,expired,f.session);
        assertEquals("CANCELLED",repo.find(f.tenant,expired).orElseThrow().transactionStatus());
        assertEquals(1,jdbc.sql("SELECT count(*) FROM order_history WHERE tenant_id=:t AND order_id=:o AND event_type='ORDER_CANCELLED'").param("t",f.tenant).param("o",expired).query(Integer.class).single());
    }
    @Test void guestHttpRouteIsPublicOnlyForExactEndpointAndHasUniformDenial() throws Exception {
        var a=fixture();var b=fixture();var oa=insertOrder(a.tenant,"route-token-A","ORD-ROUTE-A");var ob=insertOrder(b.tenant,"route-token-B","ORD-ROUTE-B");
        assertEquals(oa,new OrderRepository(jdbc).guest(a.tenant,oa,java.security.MessageDigest.getInstance("SHA-256").digest("route-token-A".getBytes(java.nio.charset.StandardCharsets.UTF_8))).orElseThrow().id());
        assertEquals(a.tenant,application.getBean(com.dagantara.backend.modules.tenants.repository.TenantRepository.class).findActiveTenantAt("127.0.0.1","/shop-"+a.tenant.toString().substring(0,8)).orElseThrow());
        String path="/shop-"+a.tenant.toString().substring(0,8)+"/api/v1/orders/"+oa+"/guest";
        var valid=fetch(path,"route-token-A");assertEquals(200,valid.statusCode(),valid.body());
        assertEquals(200,valid.headers().firstValue("Referrer-Policy").map(v->v.equals("no-referrer")?200:500).orElse(500));
        var missing=fetch(path,null);var invalid=fetch(path,"bad-token");
        var foreign=fetch(path.replace(oa.toString(),ob.toString()),"route-token-B");
        assertEquals(404,missing.statusCode());assertEquals(missing.statusCode(),invalid.statusCode());assertEquals(missing.statusCode(),foreign.statusCode());
        assertEquals(401,fetch("/shop-"+a.tenant.toString().substring(0,8)+"/api/v1/orders",null).statusCode());
        runBrunoIfRequested();
    }
    private HttpResponse<String> fetch(String path,String token)throws Exception{
        var builder=HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+path)).GET();if(token!=null)builder.header("X-Order-Access",token);
        return HttpClient.newHttpClient().send(builder.build(),HttpResponse.BodyHandlers.ofString());
    }
    private void runBrunoIfRequested() throws Exception {
        if(!"1".equals(System.getenv("ORD_BRUNO_RUN")))return;
        var reports=new java.io.File(System.getProperty("java.io.tmpdir"),"Dagantara/Bruno-Reports");
        if(!reports.mkdirs()&&!reports.isDirectory())throw new IllegalStateException("Cannot create Bruno report directory");
        var report=new java.io.File(reports,"ord-auth-"+System.currentTimeMillis()+".html");
        var root=new java.io.File(System.getProperty("user.dir")).getParentFile();
        var builder=new ProcessBuilder("npx.cmd","--yes","@usebruno/cli","run","order-management/ORD-AT-06-unauthenticated",
                "--env","Local","--env-var","baseUrl=http://127.0.0.1:"+port,"--reporter-html",report.getAbsolutePath(),
                "--reporter-skip-all-headers","--reporter-skip-body").directory(new java.io.File(root,"bruno")).redirectErrorStream(true);
        var process=builder.start();String output=new String(process.getInputStream().readAllBytes(),java.nio.charset.StandardCharsets.UTF_8);int result=process.waitFor();
        assertEquals(0,result,output);System.out.println("Bruno report: "+report.getAbsolutePath());
    }
    private Fixture fixture(){
        UUID tenant=UUID.randomUUID(),user=UUID.randomUUID(),role=UUID.randomUUID();
        transactions.execute(s->{
            jdbc.sql("INSERT INTO tenants(id,name,owner_user_id) VALUES(:t,'Order test',:u)").param("t",tenant).param("u",user).update();
            jdbc.sql("INSERT INTO roles(id,tenant_id,code,name) VALUES(:r,:t,'TENANT_ADMIN','Admin')").param("r",role).param("t",tenant).update();
            jdbc.sql("INSERT INTO users(id,tenant_id,role_id,username,password_hash) VALUES(:u,:t,:r,:name,'unused')").param("u",user).param("t",tenant).param("r",role).param("name","order-"+user).update();
            jdbc.sql("INSERT INTO role_permissions(role_id,permission_id) SELECT :r,id FROM permissions WHERE code IN ('orders.read','orders.cancel','payments.verify','shipping.fulfill')").param("r",role).update();
            jdbc.sql("INSERT INTO tenant_domains(hostname,shop_path,tenant_id) VALUES('127.0.0.1',:path,:t)").param("path","/shop-"+tenant.toString().substring(0,8)).param("t",tenant).update();
            return null;
        });
        return new Fixture(tenant,new AccountSession(user,tenant,0,false));
    }
    private UUID insertOrder(UUID tenant,String token,String number){
        UUID id=UUID.randomUUID();byte[] hash;
        try{hash=java.security.MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8));}catch(Exception e){throw new IllegalStateException(e);}
        insertOrderAt(tenant,id,number,Instant.now(),hash);
        return id;
    }
    private void insertOrderAt(UUID tenant,UUID id,String number,Instant created){insertOrderAt(tenant,id,number,created,new byte[32]);}
    private void insertOrderAt(UUID tenant,UUID id,String number,Instant created,byte[] hash){
        var repo=new OrderRepository(jdbc);
        repo.insert(tenant,id,number,created,hash,"Guest","08123456789",null,"IDR",100,"REGULAR",0,"BANK_TRANSFER","{}",created.plusSeconds(86400));
        var address=new OrderAddressSnapshot("Street 1","Province","City","District","12345",null,null);
        repo.insertAddress(tenant,id,"ORIGIN",address);repo.insertAddress(tenant,id,"DESTINATION",address);
        repo.history(tenant,id,"ORDER_CREATED","GUEST",null,"PENDING_PAYMENT");
    }
    private UUID variant(UUID tenant,long stock){
        UUID category=UUID.randomUUID(),product=UUID.randomUUID(),variant=UUID.randomUUID(),warehouse=UUID.randomUUID();
        transactions.execute(s->{
            jdbc.sql("INSERT INTO categories(id,tenant_id,name) VALUES(:id,:t,'Order category')").param("id",category).param("t",tenant).update();
            jdbc.sql("INSERT INTO products(id,tenant_id,name,price_idr,product_code,primary_category_id,status) VALUES(:id,:t,'Order item',50,'ORDTEST',:c,'PUBLISHED')").param("id",product).param("t",tenant).param("c",category).update();
            jdbc.sql("INSERT INTO product_categories(tenant_id,product_id,category_id) VALUES(:t,:p,:c)").param("t",tenant).param("p",product).param("c",category).update();
            jdbc.sql("INSERT INTO product_variants(id,tenant_id,product_id,sku,sku_mode,combination_key) VALUES(:id,:t,:p,'ORDTEST-SKU','MANUAL',ARRAY[]::uuid[])").param("id",variant).param("t",tenant).param("p",product).update();
            jdbc.sql("INSERT INTO inventory_warehouses(id,tenant_id) VALUES(:w,:t)").param("w",warehouse).param("t",tenant).update();
            jdbc.sql("INSERT INTO inventory_stock_balances(tenant_id,warehouse_id,variant_id,quantity) VALUES(:t,:w,:v,:q)").param("t",tenant).param("w",warehouse).param("v",variant).param("q",stock).update();return null;
        });return variant;
    }
    private CreateOrderCommand command(UUID tenant,UUID variant,String number){
        return new CreateOrderCommand(tenant,number,"guest-"+number,"Guest buyer","08123456789",null,"IDR",100,"REGULAR",20,"BANK_TRANSFER","{}",
                new OrderAddressSnapshot("Origin address","P","C","D","12345",null,null),new OrderAddressSnapshot("Destination address","P","C","D","12345",null,null),
                java.util.List.of(new OrderItemSnapshot(variant,"Product snapshot","Variant snapshot","ORDTEST-SKU",2,"IDR",50,100)),java.util.Map.of(variant,2L));
    }
    private record Fixture(UUID tenant,AccountSession session){}
    @AfterAll void cleanup(){if(application!=null)application.close();if(admin!=null)admin.sql("DROP SCHEMA "+schema+" CASCADE").update();}
    private static ClassPathResource m(String name){return new ClassPathResource("db/"+name+".sql");}
}
