package com.dagantara.backend.modules.payment;

import com.dagantara.backend.DagantaraApplication;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Properties;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.net.Socket;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.servlet.context.ServletWebServerApplicationContext;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.env.MapPropertySource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@EnabledIfEnvironmentVariable(named="PAY_TEST_DB_URL",matches=".+")
class PaymentPostgresTest {
    private final String schema="payment_http_"+UUID.randomUUID().toString().replace("-","");
    private final UUID tenantA=UUID.randomUUID(),tenantB=UUID.randomUUID();
    private final UUID orderA=UUID.randomUUID(),orderB=UUID.randomUUID();
    private final String guestA="guest-access-token-for-payment-a",guestB="guest-access-token-for-payment-b";
    private final String password=UUID.randomUUID().toString();
    private final HttpClient http=HttpClient.newHttpClient();
    private final ObjectMapper json=new ObjectMapper();
    private JdbcClient admin,db;
    private ServletWebServerApplicationContext app;
    private TransactionTemplate tx;
    private String origin,reviewerToken,limitedToken;
    private Path proofFile,proofDirectory;
    private UUID variantA,variantB,warehouseA,warehouseB;

    @BeforeAll void startIsolatedBackend() throws Exception {
        String url=System.getenv("PAY_TEST_DB_URL"),user=System.getenv("PAY_TEST_DB_USERNAME"),dbPassword=System.getenv("PAY_TEST_DB_PASSWORD");
        admin=JdbcClient.create(new DriverManagerDataSource(url,user,dbPassword));admin.sql("CREATE SCHEMA "+schema).update();
        String scopedUrl=url+(url.contains("?")?"&":"?")+"currentSchema="+schema;
        var source=new DriverManagerDataSource(scopedUrl,user,dbPassword);db=JdbcClient.create(source);
        tx=new TransactionTemplate(new DataSourceTransactionManager(source));
        for(String name:new String[]{"01-platform-accounts","02-tenant-onboarding","03-platform-operators","04-tenant-accounts","05-help-center-recovery","06-product-catalog","07-product-media","08-inventory-receipts","09-inventory-corrections","10-store-settings","11-store-settings-logo","12-tenant-management","13-cart-management","14-shipping-management","15-inventory-stock-reservation","16-order-management","17-payment-management"})
            new ResourceDatabasePopulator(new ClassPathResource("db/"+name+".sql")).execute(source);
        tx.executeWithoutResult(s->{insertTenant(tenantA,"pay-a","pay-reviewer");insertTenant(tenantB,"pay-b","pay-owner-b");insertLimited();});
        byte[] key=new byte[32];new java.security.SecureRandom().nextBytes(key);
        proofDirectory=Path.of(System.getProperty("java.io.tmpdir"),"dagantara-pay-proofs-"+UUID.randomUUID());
        Map<String,Object> secretProperties=Map.of("spring.datasource.password",dbPassword,
                "app.security.jwt.secret-base64",Base64.getEncoder().encodeToString(key));
        app=(ServletWebServerApplicationContext)new SpringApplicationBuilder(DagantaraApplication.class)
                .initializers(context -> context.getEnvironment().getPropertySources()
                        .addFirst(new MapPropertySource("isolated-payment-test-secrets",secretProperties)))
                .run("--spring.datasource.url="+scopedUrl,"--spring.datasource.username="+user,
                        "--server.port=0","--server.address=127.0.0.1","--app.tenant.platform-host=localhost",
                        "--app.payment.proof-directory="+proofDirectory);
        origin="http://localhost:"+app.getWebServer().getPort();
        reviewerToken=login("pay-a","pay-reviewer");limitedToken=login("pay-a","limited-pay");
        proofFile=Path.of(System.getProperty("java.io.tmpdir"),"dagantara-pay-test.png");
        Files.write(proofFile,Base64.getDecoder().decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a5ZkAAAAASUVORK5CYII="));
    }

    @AfterAll void cleanup() throws Exception {
        if(app!=null)app.close();if(admin!=null)admin.sql("DROP SCHEMA IF EXISTS "+schema+" CASCADE").update();
        if(proofFile!=null)Files.deleteIfExists(proofFile);if(proofDirectory!=null&&Files.exists(proofDirectory))try(var files=Files.list(proofDirectory)){for(Path file:files.toList())Files.deleteIfExists(file);}
        if(proofDirectory!=null)Files.deleteIfExists(proofDirectory);
    }

    @BeforeEach void resetOrders() {
        tx.executeWithoutResult(s->{db.sql("UPDATE inventory_stock_balances SET quantity=5 WHERE tenant_id IN (:a,:b)").param("a",tenantA).param("b",tenantB).update();
            db.sql("DELETE FROM inventory_stock_reservation_lines WHERE tenant_id IN (:a,:b)").param("a",tenantA).param("b",tenantB).update();
            db.sql("DELETE FROM inventory_stock_reservations WHERE tenant_id IN (:a,:b)").param("a",tenantA).param("b",tenantB).update();
            db.sql("DELETE FROM orders WHERE tenant_id IN (:a,:b)").param("a",tenantA).param("b",tenantB).update();
            insertOrder(tenantA,orderA,guestA,"NOT_SUBMITTED",false);insertOrder(tenantB,orderB,guestB,"NOT_SUBMITTED",false);});
    }

    @Test @Order(1) @EnabledIfEnvironmentVariable(named="PAY_BRUNO_NODE",matches=".+") @EnabledIfEnvironmentVariable(named="PAY_BRUNO_CLI",matches=".+") void payAt02ProofSubmissionAndSnapshotThroughBruno() throws Exception {
        runBruno("payment-management/PAY-AT-02-proof-submit",commonVars(true));
        assertEquals(true,db.sql("SELECT proof_pending FROM orders WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).query(Boolean.class).single());
        assertEquals("PENDING",db.sql("SELECT payment_proof_status FROM orders WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
        assertEquals("PENDING",db.sql("SELECT proof_status FROM order_payments WHERE tenant_id=:t AND order_id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
    }

    @Test @Order(2) @EnabledIfEnvironmentVariable(named="PAY_BRUNO_NODE",matches=".+") @EnabledIfEnvironmentVariable(named="PAY_BRUNO_CLI",matches=".+") void payAt03ReviewAndResubmitThroughBruno() throws Exception {
        db.sql("UPDATE order_payments SET proof_status='PENDING' WHERE tenant_id=:t AND order_id=:o").param("t",tenantA).param("o",orderA).update();
        db.sql("UPDATE orders SET proof_pending=true WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).update();
        runBruno("payment-management/PAY-AT-03-review-and-resubmit",commonVars(true));
        assertEquals("PENDING",db.sql("SELECT proof_status FROM order_payments WHERE tenant_id=:t AND order_id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
        assertEquals(true,db.sql("SELECT proof_pending FROM orders WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).query(Boolean.class).single());
        assertEquals("PENDING",db.sql("SELECT payment_proof_status FROM orders WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
        assertEquals(null,db.sql("SELECT payment_review_reason FROM orders WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).query(String.class).optional().orElse(null));
    }

    @Test @Order(3) @EnabledIfEnvironmentVariable(named="PAY_BRUNO_NODE",matches=".+") @EnabledIfEnvironmentVariable(named="PAY_BRUNO_CLI",matches=".+") void payAt07TenantAndPermissionDenialsPreservePaymentState() throws Exception {
        db.sql("UPDATE order_payments SET proof_status='PENDING' WHERE tenant_id=:t AND order_id=:o").param("t",tenantA).param("o",orderA).update();
        db.sql("UPDATE orders SET proof_pending=true WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).update();
        var vars=commonVars(true);vars.add("foreignOrderId="+orderB);
        runBruno("payment-management/PAY-AT-07-access-denials",vars);
        assertEquals(0,db.sql("SELECT count(*) FROM order_payment_proofs WHERE tenant_id=:t AND order_id=:o").param("t",tenantA).param("o",orderA).query(Integer.class).single());
        assertEquals(true,db.sql("SELECT proof_pending FROM orders WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).query(Boolean.class).single());
    }

    @Test @Order(4) @EnabledIfEnvironmentVariable(named="PAY_BRUNO_NODE",matches=".+") @EnabledIfEnvironmentVariable(named="PAY_BRUNO_CLI",matches=".+") void payAt04ApprovalCommitsRealInventoryAndRetriesIdempotently() throws Exception {
        runBruno("payment-management/PAY-AT-02-proof-submit",commonVars(true));
        assertEquals(5L,stockQuantity(tenantA,variantA));
        runBruno("payment-management/PAY-AT-04-approve",commonVars(false));
        assertEquals("PAID",db.sql("SELECT transaction_status FROM orders WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
        assertEquals("APPROVED",db.sql("SELECT proof_status FROM order_payments WHERE tenant_id=:t AND order_id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
        assertEquals(4L,stockQuantity(tenantA,variantA));
        assertEquals("COMMITTED",db.sql("SELECT state FROM inventory_stock_reservations WHERE tenant_id=:t AND order_id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
        assertEquals(1,db.sql("SELECT count(*) FROM order_history WHERE tenant_id=:t AND order_id=:o AND event_type='PAYMENT_APPROVED'").param("t",tenantA).param("o",orderA).query(Integer.class).single());
        assertEquals("APPROVED",db.sql("SELECT payment_proof_status FROM orders WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
    }

    @Test @Order(5) void directHostPaymentSummaryAndProofRoutesAreAvailable() throws Exception {
        var summary=directHostRequest("GET","/api/v1/orders/"+orderA+"/payment",guestA,null,null);
        assertEquals(200,summary,"Direct-host payment summary should be available");
        String boundary="PAY-BOUNDARY-"+UUID.randomUUID();
        var body=new ByteArrayOutputStream();
        body.write(("--"+boundary+"\r\nContent-Disposition: form-data; name=\"proof\"; filename=\"receipt.png\"\r\nContent-Type: image/png\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        body.write(Files.readAllBytes(proofFile));body.write(("\r\n--"+boundary+"--\r\n").getBytes(StandardCharsets.UTF_8));
        var upload=directHostRequest("POST","/api/v1/orders/"+orderA+"/payment/proofs",guestA,"multipart/form-data; boundary="+boundary,body.toByteArray());
        assertEquals(201,upload,"Direct-host proof submission should be available");
    }

    @Test @Order(6) @EnabledIfEnvironmentVariable(named="PAY_BRUNO_NODE",matches=".+") @EnabledIfEnvironmentVariable(named="PAY_BRUNO_CLI",matches=".+") void payAt05InventoryCommitFailureRollsBackApproval() throws Exception {
        runBruno("payment-management/PAY-AT-02-proof-submit",commonVars(true));
        db.sql("UPDATE inventory_stock_reservations SET created_at=:created,expires_at=:expired WHERE tenant_id=:t AND order_id=:o")
                .param("created",java.sql.Timestamp.from(Instant.now().minusSeconds(7200)))
                .param("expired",java.sql.Timestamp.from(Instant.now().minusSeconds(3600))).param("t",tenantA).param("o",orderA).update();
        runBruno("payment-management/PAY-AT-05-expired-inventory-reservation",commonVars(false));
        assertEquals("PENDING_PAYMENT",db.sql("SELECT transaction_status FROM orders WHERE tenant_id=:t AND id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
        assertEquals("PENDING",db.sql("SELECT proof_status FROM order_payments WHERE tenant_id=:t AND order_id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
        assertEquals("ACTIVE",db.sql("SELECT state FROM inventory_stock_reservations WHERE tenant_id=:t AND order_id=:o").param("t",tenantA).param("o",orderA).query(String.class).single());
        assertEquals(5L,stockQuantity(tenantA,variantA));
        assertEquals(0,db.sql("SELECT count(*) FROM order_history WHERE tenant_id=:t AND order_id=:o AND event_type='PAYMENT_APPROVED'").param("t",tenantA).param("o",orderA).query(Integer.class).single());
    }

    private java.util.List<String> commonVars(boolean withProof) {
        var vars=new java.util.ArrayList<String>(java.util.List.of("baseUrl="+origin,"shopSlug=pay-a","orderId="+orderA,
                "expectedAmountMinor=12750"));
        if(withProof)vars.add("proofPath="+proofFile.toAbsolutePath());return vars;
    }
    private void runBruno(String folder,java.util.List<String> vars) throws Exception {
        Path reports=Path.of(System.getProperty("java.io.tmpdir"),"Dagantara","Bruno-Reports");Files.createDirectories(reports);
        Path report=reports.resolve("payment-"+folder.substring(folder.lastIndexOf('/')+1)+".html");
        var command=new java.util.ArrayList<String>(java.util.List.of(System.getenv("PAY_BRUNO_NODE"),System.getenv("PAY_BRUNO_CLI"),"run",folder,"--env","Local","--bail","--sandbox","developer","--reporter-html",report.toString(),"--reporter-skip-all-headers","--reporter-skip-body"));
        for(String v:vars){command.add("--env-var");command.add(v);}
        Path cliLog=reports.resolve("payment-"+folder.substring(folder.lastIndexOf('/')+1)+"-cli.log");
        ProcessBuilder builder=new ProcessBuilder(command).directory(Path.of("..","bruno").toAbsolutePath().normalize().toFile()).redirectErrorStream(true).redirectOutput(cliLog.toFile());
        builder.environment().put("DAGANTARA_TEST_PAYMENT_BUYER_ACCESS",guestA);
        builder.environment().put("DAGANTARA_TEST_PAYMENT_REVIEWER_ACCESS",reviewerToken);
        builder.environment().put("DAGANTARA_TEST_PAYMENT_LIMITED_ACCESS",limitedToken);
        Process process=builder.start();
        if(!process.waitFor(120,TimeUnit.SECONDS)){process.destroyForcibly();assertTrue(false,"Bruno timed out: "+folder+"; CLI log="+cliLog);}
        assertEquals(0,process.exitValue(),"Bruno failed: "+folder+" report="+report+"; CLI log="+cliLog);
        assertTrue(Files.isRegularFile(report),"Bruno HTML report missing: "+report);
    }
    private String login(String slug,String username) throws Exception {
        var response=http.send(HttpRequest.newBuilder(URI.create(origin+"/"+slug+"/api/v1/auth/login")).header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"username\":\""+username+"\",\"password\":\""+password+"\"}")).build(),HttpResponse.BodyHandlers.ofString());
        assertEquals(200,response.statusCode(),response.body());return json.readTree(response.body()).path("data").path("accessToken").asText();
    }
    private void insertTenant(UUID tenant,String slug,String username) {
        UUID owner=UUID.randomUUID(),role=UUID.randomUUID();
        db.sql("INSERT INTO tenants(id,name,owner_user_id) VALUES(:t,:name,:u)").param("t",tenant).param("name",slug).param("u",owner).update();
        db.sql("INSERT INTO roles(id,tenant_id,code,name) VALUES(:r,:t,'TENANT_ADMIN','Admin Tenant')").param("r",role).param("t",tenant).update();
        db.sql("INSERT INTO role_permissions(role_id,permission_id) SELECT :r,id FROM permissions WHERE code IN ('orders.read','payments.verify')").param("r",role).update();
        db.sql("INSERT INTO users(id,tenant_id,role_id,username,password_hash) VALUES(:u,:t,:r,:name,:hash)").param("u",owner).param("t",tenant).param("r",role).param("name",username).param("hash",new BCryptPasswordEncoder(4).encode(password)).update();
        db.sql("INSERT INTO tenant_domains(hostname,shop_path,tenant_id) VALUES('localhost',:path,:t)").param("path","/"+slug).param("t",tenant).update();
        if("pay-a".equals(slug)) db.sql("INSERT INTO tenant_domains(hostname,shop_path,tenant_id) VALUES('pay-a.test','',:t)").param("t",tenant).update();
        UUID category=UUID.randomUUID(),product=UUID.randomUUID(),variant=UUID.randomUUID(),warehouse=UUID.randomUUID();
        db.sql("INSERT INTO categories(id,tenant_id,name) VALUES(:id,:t,'Payment Test')").param("id",category).param("t",tenant).update();
        db.sql("INSERT INTO products(id,tenant_id,name,price_idr,primary_category_id,status) VALUES(:id,:t,'Payment Test',10000,:category,'PUBLISHED')")
                .param("id",product).param("t",tenant).param("category",category).update();
        db.sql("INSERT INTO product_categories(tenant_id,product_id,category_id) VALUES(:t,:p,:c)").param("t",tenant).param("p",product).param("c",category).update();
        db.sql("INSERT INTO product_variants(id,tenant_id,product_id,sku,sku_mode,combination_key) VALUES(:id,:t,:p,:sku,'MANUAL',ARRAY[]::uuid[])")
                .param("id",variant).param("t",tenant).param("p",product).param("sku","PAY"+slug.toUpperCase()).update();
        db.sql("INSERT INTO inventory_warehouses(id,tenant_id) VALUES(:id,:t)").param("id",warehouse).param("t",tenant).update();
        db.sql("INSERT INTO inventory_stock_balances(tenant_id,warehouse_id,variant_id,quantity) VALUES(:t,:w,:v,5)").param("t",tenant).param("w",warehouse).param("v",variant).update();
        if(tenant.equals(tenantA)){variantA=variant;warehouseA=warehouse;}else{variantB=variant;warehouseB=warehouse;}
    }
    private void insertLimited(){UUID role=UUID.randomUUID(),user=UUID.randomUUID();db.sql("INSERT INTO roles(id,tenant_id,code,name) VALUES(:r,:t,'LIMITED','Limited')").param("r",role).param("t",tenantA).update();db.sql("INSERT INTO users(id,tenant_id,role_id,username,password_hash) VALUES(:u,:t,:r,'limited-pay',:h)").param("u",user).param("t",tenantA).param("r",role).param("h",new BCryptPasswordEncoder(4).encode(password)).update();}
    private void insertOrder(UUID tenant,UUID order,String token,String proofStatus,boolean pending){
        byte[] hash;try{hash=MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8));}catch(Exception e){throw new IllegalStateException(e);}
        db.sql("INSERT INTO orders(tenant_id,id,order_number,transaction_status,guest_token_hash,buyer_name,buyer_phone,currency,subtotal_idr,shipping_method,shipping_fee_idr,total_idr,payment_method,transfer_instructions,reservation_expires_at,proof_pending) VALUES(:t,:o,:n,'PENDING_PAYMENT',:hash,'Buyer','08000000000','IDR',10000,'REGULAR',2750,12750,'MANUAL_BANK_TRANSFER',CAST('{\"bankName\":\"Bank Test\",\"accountNumber\":\"123456789\",\"accountHolder\":\"Test Holder\"}' AS jsonb),:expiry,:pending)")
                .param("t",tenant).param("o",order).param("n","PAY-"+order.toString().substring(0,8)).param("hash",hash).param("expiry",java.sql.Timestamp.from(Instant.now().plusSeconds(3600))).param("pending",pending).update();
        db.sql("INSERT INTO order_payments(tenant_id,order_id,currency,amount_minor,transfer_instructions,proof_status,review_reason,reviewed_at) VALUES(:t,:o,'IDR',12750,'{\"bankName\":\"Bank Test\",\"accountNumber\":\"123456789\",\"accountHolder\":\"Test Holder\"}',:status,NULL,NULL)")
                .param("t",tenant).param("o",order).param("status",proofStatus).update();
        UUID variant=tenant.equals(tenantA)?variantA:variantB,warehouse=tenant.equals(tenantA)?warehouseA:warehouseB;
        Instant created=Instant.now();UUID reservation=UUID.randomUUID();
        db.sql("INSERT INTO order_items(tenant_id,order_id,line_number,variant_id,product_name,variant_name,sku,quantity,currency,unit_price_idr,subtotal_idr) VALUES(:t,:o,1,:v,'Payment Test','Default','PAYTEST',1,'IDR',10000,10000)")
                .param("t",tenant).param("o",order).param("v",variant).update();
        db.sql("INSERT INTO inventory_stock_reservations(id,tenant_id,order_id,warehouse_id,state,created_at,expires_at) VALUES(:id,:t,:o,:w,'ACTIVE',:created,:expires)")
                .param("id",reservation).param("t",tenant).param("o",order).param("w",warehouse).param("created",java.sql.Timestamp.from(created))
                .param("expires",java.sql.Timestamp.from(Instant.now().plusSeconds(3600))).update();
        db.sql("INSERT INTO inventory_stock_reservation_lines(reservation_id,tenant_id,warehouse_id,variant_id,quantity) VALUES(:r,:t,:w,:v,1)")
                .param("r",reservation).param("t",tenant).param("w",warehouse).param("v",variant).update();
    }
    private long stockQuantity(UUID tenant,UUID variant){return db.sql("SELECT quantity FROM inventory_stock_balances WHERE tenant_id=:t AND variant_id=:v").param("t",tenant).param("v",variant).query(Long.class).single();}
    private int directHostRequest(String method,String path,String guestToken,String contentType,byte[] body) throws Exception {
        try(Socket socket=new Socket("127.0.0.1",app.getWebServer().getPort())) {
            var out=socket.getOutputStream();
            String headers=method+" "+path+" HTTP/1.1\r\nHost: pay-a.test\r\nX-Order-Access: "+guestToken+"\r\nConnection: close\r\n"+
                    (contentType==null?"":"Content-Type: "+contentType+"\r\n")+
                    (body==null?"":"Content-Length: "+body.length+"\r\n")+"\r\n";
            out.write(headers.getBytes(StandardCharsets.US_ASCII));if(body!=null)out.write(body);out.flush();
            var response=socket.getInputStream().readAllBytes();String firstLine=new String(response,0,Math.min(response.length,64),StandardCharsets.US_ASCII).split("\\r?\\n",2)[0];
            return Integer.parseInt(firstLine.split(" ")[1]);
        }
    }
}
