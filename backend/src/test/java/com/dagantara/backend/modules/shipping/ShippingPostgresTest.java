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
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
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
                "14-shipping-management");
        var tx = new TransactionTemplate(new DataSourceTransactionManager(source));
        tx.executeWithoutResult(status -> {
            insertTenant(tenantA, "a", "owner-a");
            insertTenant(tenantB, "b", "owner-b");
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
    }

    @Test
    @Order(1)
    void shpAt01QuotesNormalizedDestinationAndAllowsZeroRate() throws Exception {
        assertFalse(quote().path("available").asBoolean());
        assertEquals(200, put(API + "/origin", tokenA, """
                {"detail":"Jalan Melati 1","province":"JAWA BARAT","city":"Bogor",
                 "district":"Bogor Tengah","postalCode":"16121","village":null,"landmark":null}
                """).statusCode());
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
                "{\"province\":\"JAWA BARAT\",\"city\":\"BANDUNG\",\"feeIdr\":12345}").statusCode());
        assertEquals(12345, quote().path("quote").path("feeIdr").asLong());
        assertFalse(quote("""
                {"detail":"x","province":"Jawa Tengah","city":"Bandung","district":"x","postalCode":"1"}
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
    void runsShippingAcceptanceCollectionWithBruno() throws Exception {
        Path reports = Path.of(System.getProperty("java.io.tmpdir"), "Dagantara", "Bruno-Reports");
        Files.createDirectories(reports);
        Path report = reports.resolve("shipping-SHP-AT-01.html");
        ProcessBuilder command = new ProcessBuilder("cmd.exe", "/c", "npx.cmd", "--yes", "@usebruno/cli", "run",
                "shipping-management/SHP-AT-01-quote-and-isolation", "--env", "Local", "--env-var",
                "baseUrl=" + origin, "--reporter-html", report.toString(), "--reporter-skip-all-headers",
                "--reporter-skip-body", "--bail")
                .directory(Path.of("..", "bruno").toAbsolutePath().normalize().toFile())
                .redirectErrorStream(true);
        command.environment().put("DAGANTARA_TEST_SHIPPING_USERNAME", "owner-a");
        command.environment().put("DAGANTARA_TEST_SHIPPING_PASSWORD", password);
        command.environment().put("DAGANTARA_TEST_SHIPPING_OTHER_USERNAME", "owner-b");
        command.environment().put("DAGANTARA_TEST_SHIPPING_OTHER_PASSWORD", password);
        command.environment().put("DAGANTARA_TEST_SHIPPING_LIMITED_USERNAME", "limited-a");
        command.environment().put("DAGANTARA_TEST_SHIPPING_LIMITED_PASSWORD", password);
        Process process = command.start();
        process.getOutputStream().close();
        process.getInputStream().transferTo(java.io.OutputStream.nullOutputStream());
        assertTrue(process.waitFor(120, TimeUnit.SECONDS), "Bruno CLI timed out");
        assertEquals(0, process.exitValue(), "Bruno acceptance collection failed; see HTML report in " + report);
        assertTrue(Files.isRegularFile(report), "Bruno HTML report was not created");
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
                SELECT :role, id FROM permissions WHERE code IN ('shipping.manage', 'shipping.fulfill')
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

    private static void migrations(DriverManagerDataSource source, String... names) {
        for (String name : names) new ResourceDatabasePopulator(migration(name)).execute(source);
    }

    private static ClassPathResource migration(String name) { return new ClassPathResource("db/" + name + ".sql"); }
}
