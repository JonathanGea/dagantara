package com.dagantara.backend.modules.shipping;

import com.dagantara.backend.DagantaraApplication;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.SecureRandom;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.servlet.context.ServletWebServerApplicationContext;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@EnabledIfEnvironmentVariable(named = "SHP_TEST_DB_URL", matches = ".+")
class ShippingPostgresTest {
    private static final String API = "/shp-a/api/v1/shipping";
    private static final String DESTINATION = """
            {"detail":" Jalan Mawar 8 ","province":" jawa barat ","city":" BANDUNG ",
             "district":"Coblong","postalCode":"40132","village":"Dago","landmark":"Near park"}
            """;
    private final String schema = "shp_test_" + UUID.randomUUID().toString().replace("-", "");
    private final String password = UUID.randomUUID().toString();
    private final UUID tenantA = UUID.randomUUID();
    private final UUID tenantB = UUID.randomUUID();
    private final UUID orderId = UUID.randomUUID();
    private final String guestAccess = UUID.randomUUID().toString() + UUID.randomUUID();
    private final HttpClient http = HttpClient.newHttpClient();
    private final ObjectMapper json = new ObjectMapper();
    private JdbcClient admin;
    private JdbcClient db;
    private ServletWebServerApplicationContext app;
    private String origin;
    private String tokenA;
    private String tokenB;
    private String limitedToken;

    @BeforeAll
    void bootAgainstIsolatedSchema() throws Exception {
        String url = System.getenv("SHP_TEST_DB_URL");
        String user = System.getenv("SHP_TEST_DB_USERNAME");
        String dbPassword = System.getenv("SHP_TEST_DB_PASSWORD");
        admin = JdbcClient.create(new DriverManagerDataSource(url, user, dbPassword));
        admin.sql("CREATE SCHEMA " + schema).update();
        String scopedUrl = url + (url.contains("?") ? "&" : "?") + "currentSchema=" + schema;
        var source = new DriverManagerDataSource(scopedUrl, user, dbPassword);
        db = JdbcClient.create(source);
        migrations(source, "01-platform-accounts", "02-tenant-onboarding", "03-platform-operators",
                "04-tenant-accounts", "05-help-center-recovery", "06-product-catalog", "07-product-media",
                "08-inventory-receipts", "09-inventory-corrections", "10-store-settings",
                "11-store-settings-logo", "12-tenant-management", "13-cart-management",
                "14-shipping-management", "15-inventory-stock-reservation", "16-order-management");
        var tx = new TransactionTemplate(new DataSourceTransactionManager(source));
        tx.executeWithoutResult(status -> {
            insertTenant(tenantA, "a", "owner-a");
            insertTenant(tenantB, "b", "owner-b");
            db.sql("INSERT INTO tenant_domains (hostname, shop_path, tenant_id) VALUES ('127.0.0.1', '', :tenant)")
                    .param("tenant", tenantA).update();
            insertOrder();
        });

        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        app = (ServletWebServerApplicationContext) new SpringApplicationBuilder(DagantaraApplication.class)
                .run("--spring.datasource.url=" + scopedUrl, "--spring.datasource.username=" + user,
                        "--spring.datasource.password=" + dbPassword, "--server.port=0", "--server.address=127.0.0.1",
                        "--app.tenant.platform-host=localhost", "--app.security.jwt.secret-base64="
                                + Base64.getEncoder().encodeToString(key));
        origin = "http://localhost:" + app.getWebServer().getPort();
        tokenA = login("a", "owner-a");
        tokenB = login("b", "owner-b");
        limitedToken = login("a", "limited-a");
    }

    @AfterAll
    void cleanSchema() {
        if (app != null) app.close();
        if (admin != null) admin.sql("DROP SCHEMA IF EXISTS " + schema + " CASCADE").update();
    }

    @BeforeEach
    void resetShipping() {
        db.sql("DELETE FROM shipping_rates WHERE tenant_id IN (:a, :b)")
                .param("a", tenantA).param("b", tenantB).update();
        db.sql("DELETE FROM shipping_origins WHERE tenant_id IN (:a, :b)")
                .param("a", tenantA).param("b", tenantB).update();
        db.sql("DELETE FROM order_history WHERE tenant_id = :tenant AND order_id = :order")
                .param("tenant", tenantA).param("order", orderId).update();
        db.sql("UPDATE orders SET transaction_status = 'PAID', fulfillment_status = 'READY_TO_SHIP', carrier = NULL, tracking_number = NULL WHERE tenant_id = :tenant AND id = :order")
                .param("tenant", tenantA).param("order", orderId).update();
    }

    @Test
    @Order(1)
    void shpAt01QuotesNormalizedDestinationAndAllowsZeroRate() throws Exception {
        assertFalse(quote().path("available").asBoolean());
        assertEquals(200, put(API + "/origin", tokenA, """
                {"detail":"Jalan Melati 1","province":"JAWA BARAT","city":"Bogor",
                 "district":"Bogor Tengah","postalCode":"16121","village":null,"landmark":null}
                """).statusCode());
        assertFalse(quote().path("available").asBoolean());
        var incomplete = send(HttpRequest.newBuilder(URI.create(origin + "/shp-a/api/v1/storefront/shipping/quote"))
                .header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString("""
                        {"destination":{"detail":"Jl. Mawar","province":"Jawa Barat","city":" ",
                         "district":"Coblong","postalCode":"40132"}}
                        """)), null);
        assertEquals(400, incomplete.statusCode());
        assertEquals(200, put(API + "/rates", tokenA,
                "{\"province\":\" Jawa Barat \",\"city\":\"Bandung\",\"feeIdr\":0}").statusCode());
        JsonNode quoted = quote();
        assertTrue(quoted.path("available").asBoolean());
        assertEquals(0, quoted.path("quote").path("feeIdr").asLong());
        assertEquals("REGULAR", quoted.path("quote").path("method").asText());
        assertEquals("IDR", quoted.path("quote").path("currency").asText());
        assertEquals("Jalan Melati 1", quoted.path("quote").path("origin").path("detail").asText());
        assertEquals("Jalan Mawar 8", quoted.path("quote").path("destination").path("detail").asText());

        assertEquals(200, put(API + "/rates", tokenA,
                "{\"province\":\"Jawa Tengah\",\"city\":\"Bandung\",\"feeIdr\":7000}").statusCode());
        JsonNode otherProvince = quote(DESTINATION.replace("jawa barat", "Jawa Tengah"));
        assertTrue(otherProvince.path("available").asBoolean());
        assertEquals(7000, otherProvince.path("quote").path("feeIdr").asLong());

        assertEquals(200, put(API + "/rates", tokenA,
                "{\"province\":\"JAWA BARAT\",\"city\":\"BANDUNG\",\"feeIdr\":12345}").statusCode());
        assertEquals(12345, quote().path("quote").path("feeIdr").asLong());
        assertEquals(200, put(API + "/origin", tokenA, """
                {"detail":"Jl. Baru 99","province":"Jawa Barat","city":"Bogor",
                 "district":"Bogor Tengah","postalCode":"16121","village":null,"landmark":null}
                """).statusCode());
        assertEquals("Jl. Baru 99", quote().path("quote").path("origin").path("detail").asText());
        assertFalse(quote("""
                {"detail":"x","province":"Jawa Timur","city":"Bandung","district":"x","postalCode":"1"}
                """).path("available").asBoolean());
    }

    @Test
    @Order(2)
    void shpAt01RejectsNegativeFractionAndBlankRequiredFieldsWithoutChangingRate() throws Exception {
        assertEquals(200, put(API + "/rates", tokenA,
                "{\"province\":\"Jawa Barat\",\"city\":\"Bandung\",\"feeIdr\":5}").statusCode());
        for (String invalid : new String[]{
                "{\"province\":\"Jawa Barat\",\"city\":\"Bandung\",\"feeIdr\":-1}",
                "{\"province\":\"Jawa Barat\",\"city\":\"Bandung\",\"feeIdr\":1.5}",
                "{\"province\":\"Jawa Barat\",\"city\":\"Bandung\",\"feeIdr\":9223372036854775808}",
                "{\"province\":\" \",\"city\":\"Bandung\",\"feeIdr\":4}"}) {
            assertEquals(400, put(API + "/rates", tokenA, invalid).statusCode());
            assertEquals(5, data(get(API + "/rates", tokenA), 200).get(0).path("feeIdr").asLong());
        }
    }

    @Test
    @Order(3)
    void shpAt07ScopesConfigurationAndQuoteToTenantAndRequiresStaffPermission() throws Exception {
        assertEquals(401, get(API + "/origin", null).statusCode());
        assertEquals(403, get("/shp-b/api/v1/shipping/origin", tokenA).statusCode());
        assertEquals(403, put("/shp-b/api/v1/shipping/origin", tokenA,
                "{\"detail\":\"x\",\"province\":\"x\",\"city\":\"x\",\"district\":\"x\",\"postalCode\":\"x\"}").statusCode());
        assertEquals(403, get(API + "/origin", limitedToken).statusCode());
        assertEquals(403, put(API + "/origin", limitedToken,
                "{\"detail\":\"x\",\"province\":\"x\",\"city\":\"x\",\"district\":\"x\",\"postalCode\":\"x\"}").statusCode());
        assertEquals(403, get("/unmapped/api/v1/shipping/origin", tokenA).statusCode());
        assertEquals(0, rows("shipping_origins", tenantA));
        assertEquals(0, rows("shipping_origins", tenantB));
        assertEquals(0, rows("shipping_rates", tenantA));
        assertEquals(0, rows("shipping_rates", tenantB));
    }

    @Test
    @Order(4)
    void shpAt05And07RejectsInvalidFulfillmentAndDoesNotChangeOrder() throws Exception {
        db.sql("UPDATE orders SET transaction_status = 'PENDING_PAYMENT', fulfillment_status = NULL WHERE tenant_id = :tenant AND id = :order")
                .param("tenant", tenantA).param("order", orderId).update();
        assertEquals(409, post("/shp-a/api/v1/orders/" + orderId + "/fulfillment/dispatch", tokenA,
                "{\"courierName\":\"Kurir Uji\",\"trackingNumber\":\"TRK-1\"}").statusCode());
        assertEquals("PENDING_PAYMENT", db.sql("SELECT transaction_status FROM orders WHERE tenant_id = :tenant AND id = :order")
                .param("tenant", tenantA).param("order", orderId).query(String.class).single());
        db.sql("UPDATE orders SET transaction_status = 'PAID', fulfillment_status = 'READY_TO_SHIP' WHERE tenant_id = :tenant AND id = :order")
                .param("tenant", tenantA).param("order", orderId).update();

        assertEquals(409, post("/shp-a/api/v1/orders/" + orderId + "/fulfillment/receive", tokenA, "{}").statusCode());
        assertEquals(403, get("/shp-a/api/v1/orders/" + orderId + "/fulfillment", limitedToken).statusCode());
        assertEquals(403, get("/shp-a/api/v1/orders/" + orderId + "/fulfillment", tokenB).statusCode());
        assertEquals(404, get("/shp-a/api/v1/orders/" + UUID.randomUUID() + "/fulfillment/guest", null).statusCode());
        assertEquals(0, orderHistoryCount());
        assertEquals("READY_TO_SHIP", orderFulfillmentStatus());
    }

    @Test
    @Order(5)
    void shpAt05AllowsDispatchWithoutTrackingNumber() throws Exception {
        var dispatched = data(post("/shp-a/api/v1/orders/" + orderId + "/fulfillment/dispatch", tokenA,
                "{\"courierName\":\"Kurir Reguler\"}"), 200);
        assertEquals("SHIPPED", dispatched.path("fulfillmentStatus").asText());
        assertTrue(dispatched.path("trackingNumber").isNull());
        var received = data(post("/shp-a/api/v1/orders/" + orderId + "/fulfillment/receive", tokenA, "{}"), 200);
        assertEquals("RECEIVED", received.path("fulfillmentStatus").asText());
        assertEquals(2, orderHistoryCount());
    }

    @Test
    @Order(6)
    void shpAt06ConcurrentDispatchAndReceiveCreateSingleHistoryEntry() {
        var dispatchRequests = IntStream.range(0, 8).mapToObj(index -> sendAsync(
                "/shp-a/api/v1/orders/" + orderId + "/fulfillment/dispatch", tokenA,
                "{\"courierName\":\"Kurir Reguler\",\"trackingNumber\":\"SHP-CONCURRENT-01\"}")).toList();
        for (var response : dispatchRequests) assertEquals(200, response.join().statusCode());
        assertEquals(1, orderHistoryCount());

        var receiveRequests = IntStream.range(0, 8).mapToObj(index -> sendAsync(
                "/shp-a/api/v1/orders/" + orderId + "/fulfillment/receive", tokenA, "{}")).toList();
        for (var response : receiveRequests) assertEquals(200, response.join().statusCode());
        assertEquals(2, orderHistoryCount());
        assertEquals("RECEIVED", orderFulfillmentStatus());
        assertEquals("PAID", db.sql("SELECT transaction_status FROM orders WHERE tenant_id = :tenant AND id = :order")
                .param("tenant", tenantA).param("order", orderId).query(String.class).single());
    }

    @Test
    @Order(7)
    void shpAt04GuestCanReadFulfillmentFromDirectStoreDomain() throws Exception {
        String directOrigin = "http://127.0.0.1:" + app.getWebServer().getPort();
        var request = HttpRequest.newBuilder(URI.create(directOrigin + "/api/v1/orders/" + orderId + "/fulfillment/guest"))
                .header("X-Order-Access", guestAccess).GET().build();
        var response = data(http.send(request, HttpResponse.BodyHandlers.ofString()), 200);
        assertEquals("READY_TO_SHIP", response.path("fulfillmentStatus").asText());
        assertFalse(response.has("origin"));
    }

    @Test
    @Order(8)
    @EnabledIfEnvironmentVariable(named = "SHP_BRUNO_NODE", matches = ".+")
    @EnabledIfEnvironmentVariable(named = "SHP_BRUNO_CLI", matches = ".+")
    void shpAt05And07ExecutesFulfillmentActionsForBruno() throws Exception {
        runBruno();
        assertEquals("PAID", db.sql("SELECT transaction_status FROM orders WHERE tenant_id = :tenant AND id = :order")
                .param("tenant", tenantA).param("order", orderId).query(String.class).single());
        assertEquals("RECEIVED", orderFulfillmentStatus());
        assertEquals(2, orderHistoryCount());
        assertEquals(0, rows("orders", tenantB));
    }

    private JsonNode quote() throws Exception { return quote(DESTINATION); }

    private JsonNode quote(String destination) throws Exception {
        return data(send(HttpRequest.newBuilder(URI.create(origin + "/shp-a/api/v1/storefront/shipping/quote"))
                .header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(
                        "{\"destination\":" + destination + "}")), null), 200);
    }

    private String login(String slug, String username) throws Exception {
        var response = send(HttpRequest.newBuilder(URI.create(origin + "/shp-" + slug + "/api/v1/auth/login"))
                .header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(
                        "{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}")), null);
        return data(response, 200).path("accessToken").asText();
    }

    private HttpResponse<String> put(String path, String token, String body) throws Exception {
        return send(HttpRequest.newBuilder(URI.create(origin + path)).header("Content-Type", "application/json")
                .PUT(HttpRequest.BodyPublishers.ofString(body)), token);
    }

    private HttpResponse<String> get(String path, String token) throws Exception {
        return send(HttpRequest.newBuilder(URI.create(origin + path)).GET(), token);
    }

    private HttpResponse<String> post(String path, String token, String body) throws Exception {
        return send(HttpRequest.newBuilder(URI.create(origin + path)).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body)), token);
    }

    private CompletableFuture<HttpResponse<String>> sendAsync(String path, String token, String body) {
        return http.sendAsync(HttpRequest.newBuilder(URI.create(origin + path))
                .header("Content-Type", "application/json").header("Authorization", "Bearer " + token)
                .POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
    }

    private void runBruno() throws Exception {
        Path reports = Path.of(System.getProperty("java.io.tmpdir"), "Dagantara", "Bruno-Reports");
        Files.createDirectories(reports);
        Path report = reports.resolve("shipping-SHP-AT-01.html");
        Path cliLog = reports.resolve("shipping-SHP-AT-01-cli.log");
        ProcessBuilder command = new ProcessBuilder(System.getenv("SHP_BRUNO_NODE"),
                System.getenv("SHP_BRUNO_CLI"), "run", "shipping-management/SHP-AT-01-quote-and-isolation",
                "--env", "Local", "--env-var", "baseUrl=" + origin, "--reporter-html", report.toString(),
                "--reporter-skip-all-headers", "--reporter-skip-body", "--bail")
                .directory(Path.of("..", "bruno").toAbsolutePath().normalize().toFile())
                .redirectErrorStream(true).redirectOutput(cliLog.toFile());
        command.environment().put("DAGANTARA_TEST_SHIPPING_USERNAME", "owner-a");
        command.environment().put("DAGANTARA_TEST_SHIPPING_PASSWORD", password);
        command.environment().put("DAGANTARA_TEST_SHIPPING_OTHER_USERNAME", "owner-b");
        command.environment().put("DAGANTARA_TEST_SHIPPING_OTHER_PASSWORD", password);
        command.environment().put("DAGANTARA_TEST_SHIPPING_LIMITED_USERNAME", "limited-a");
        command.environment().put("DAGANTARA_TEST_SHIPPING_LIMITED_PASSWORD", password);
        command.environment().put("DAGANTARA_TEST_SHIPPING_ORDER_ID", orderId.toString());
        command.environment().put("DAGANTARA_TEST_SHIPPING_ORDER_ACCESS", guestAccess);
        Process process = command.start();
        if (!process.waitFor(120, TimeUnit.SECONDS)) {
            process.destroyForcibly();
            assertTrue(false, "Bruno CLI timed out; see log " + cliLog);
        }
        assertEquals(0, process.exitValue(), "Bruno acceptance collection failed; see report " + report
                + " and CLI log " + cliLog);
        assertTrue(Files.isRegularFile(report), "Bruno HTML report was not created");
    }

    private int orderHistoryCount() {
        return db.sql("SELECT count(*) FROM order_history WHERE tenant_id = :tenant AND order_id = :order")
                .param("tenant", tenantA).param("order", orderId).query(Integer.class).single();
    }

    private String orderFulfillmentStatus() {
        return db.sql("SELECT fulfillment_status FROM orders WHERE tenant_id = :tenant AND id = :order")
                .param("tenant", tenantA).param("order", orderId).query(String.class).single();
    }

    private HttpResponse<String> send(HttpRequest.Builder builder, String token) throws Exception {
        if (token != null) builder.header("Authorization", "Bearer " + token);
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private JsonNode data(HttpResponse<String> response, int expected) throws Exception {
        assertEquals(expected, response.statusCode(), response.body());
        return json.readTree(response.body()).path("data");
    }

    private int rows(String table, UUID tenant) {
        return db.sql("SELECT count(*) FROM " + table + " WHERE tenant_id = :tenant")
                .param("tenant", tenant).query(Integer.class).single();
    }

    private void insertTenant(UUID tenant, String slug, String username) {
        UUID account = UUID.randomUUID();
        UUID role = UUID.randomUUID();
        db.sql("INSERT INTO tenants (id, name, owner_user_id) VALUES (:tenant, :name, :account)")
                .param("tenant", tenant).param("name", "Test store " + slug).param("account", account).update();
        db.sql("INSERT INTO roles (id, tenant_id, code, name) VALUES (:role, :tenant, 'TENANT_ADMIN', 'Admin Tenant')")
                .param("role", role).param("tenant", tenant).update();
        db.sql("""
                INSERT INTO role_permissions (role_id, permission_id)
                SELECT :role, id FROM permissions WHERE code IN ('shipping.manage', 'shipping.fulfill', 'orders.read')
                """).param("role", role).update();
        db.sql("INSERT INTO users (id, tenant_id, role_id, username, password_hash) VALUES (:id, :tenant, :role, :username, :hash)")
                .param("id", account).param("tenant", tenant).param("role", role).param("username", username)
                .param("hash", new BCryptPasswordEncoder(4).encode(password)).update();
        UUID limitedRole = UUID.randomUUID();
        UUID limitedUser = UUID.randomUUID();
        db.sql("INSERT INTO roles (id, tenant_id, code, name) VALUES (:role, :tenant, 'LIMITED', 'Limited')")
                .param("role", limitedRole).param("tenant", tenant).update();
        db.sql("INSERT INTO users (id, tenant_id, role_id, username, password_hash) VALUES (:id, :tenant, :role, 'limited-' || :slug, :hash)")
                .param("id", limitedUser).param("tenant", tenant).param("role", limitedRole).param("slug", slug)
                .param("hash", new BCryptPasswordEncoder(4).encode(password)).update();
        db.sql("INSERT INTO tenant_domains (hostname, shop_path, tenant_id) VALUES ('localhost', :path, :tenant)")
                .param("path", "/shp-" + slug).param("tenant", tenant).update();
    }

    private void insertOrder() {
        byte[] guestHash = digest(guestAccess);
        Instant created = Instant.now();
        db.sql("""
                INSERT INTO orders (tenant_id,id,order_number,created_at,transaction_status,fulfillment_status,
                    guest_token_hash,buyer_name,buyer_phone,buyer_email,currency,subtotal_idr,shipping_method,
                    shipping_fee_idr,total_idr,payment_method,transfer_instructions,reservation_expires_at)
                VALUES (:tenant,:id,'SHP-TEST-01',:created,'PAID','READY_TO_SHIP',:guest,'Pembeli Uji',
                    '+6281100000000','buyer@example.test','IDR',10000,'REGULAR',15000,25000,
                    'BANK_TRANSFER','{}'::jsonb,:expires)
                """).param("tenant", tenantA).param("id", orderId).param("created", Timestamp.from(created))
                .param("guest", guestHash).param("expires", Timestamp.from(created.plus(24, ChronoUnit.HOURS))).update();
        db.sql("""
                INSERT INTO order_addresses (tenant_id,order_id,address_type,detail,province,city,district,postal_code,village,landmark)
                VALUES (:tenant,:order,'ORIGIN','Jl. Melati 1','Jawa Barat','Bogor','Bogor Tengah','16121','Pabaton','Taman'),
                       (:tenant,:order,'DESTINATION','Jl. Mawar 8','Jawa Barat','Bandung','Coblong','40132','Dago','Taman')
                """).param("tenant", tenantA).param("order", orderId).update();
        db.sql("""
                INSERT INTO order_items (tenant_id,order_id,line_number,variant_id,product_name,variant_name,sku,quantity,currency,unit_price_idr,subtotal_idr)
                VALUES (:tenant,:order,1,:variant,'Produk Uji','Merah','SHP-TEST-SKU',1,'IDR',10000,10000)
                """).param("tenant", tenantA).param("order", orderId).param("variant", UUID.randomUUID()).update();
    }

    private static byte[] digest(String token) {
        try { return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)); }
        catch (Exception exception) { throw new IllegalStateException(exception); }
    }

    private static void migrations(DriverManagerDataSource source, String... names) {
        for (String name : names) new ResourceDatabasePopulator(migration(name)).execute(source);
    }

    private static ClassPathResource migration(String name) { return new ClassPathResource("db/" + name + ".sql"); }
}
