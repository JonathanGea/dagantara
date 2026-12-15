package com.dagantara.backend.modules.payment;

import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIfEnvironmentVariable(named="PAY_TEST_DB_URL",matches=".+")
class PaymentMigrationPostgresTest {
    private final String schema="payment_test_"+UUID.randomUUID().toString().replace("-","");
    private JdbcClient admin;
    private JdbcClient db;

    @BeforeAll void migrate() {
        String url=System.getenv("PAY_TEST_DB_URL"),user=System.getenv("PAY_TEST_DB_USERNAME"),password=System.getenv("PAY_TEST_DB_PASSWORD");
        admin=JdbcClient.create(new DriverManagerDataSource(url,user,password));
        admin.sql("CREATE SCHEMA "+schema).update();
        var scoped=new DriverManagerDataSource(url+(url.contains("?")?"&":"?")+"currentSchema="+schema,user,password);
        db=JdbcClient.create(scoped);
        var migrations=new ResourceDatabasePopulator();
        for(String name:new String[]{"01-platform-accounts","02-tenant-onboarding","03-platform-operators","04-tenant-accounts","05-help-center-recovery","06-product-catalog","07-product-media","08-inventory-receipts","09-inventory-corrections","10-store-settings","11-store-settings-logo","12-tenant-management","13-cart-management","15-inventory-stock-reservation","16-order-management"})
            migrations.addScript(new ClassPathResource("db/"+name+".sql"));
        migrations.execute(scoped);
        var tenantAdminFixture="""
                BEGIN;
                INSERT INTO tenants(id,name,owner_user_id) VALUES ('10000000-0000-4000-8000-000000000001','PAY Test','10000000-0000-4000-8000-000000000002');
                INSERT INTO roles(id,tenant_id,code,name) VALUES ('10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','TENANT_ADMIN','Admin Tenant');
                INSERT INTO users(id,tenant_id,role_id,username,password_hash) VALUES ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','pay-migration-test','unused');
                COMMIT;
                """;
        new ResourceDatabasePopulator(new ByteArrayResource(tenantAdminFixture.getBytes())).execute(scoped);
        new ResourceDatabasePopulator(new ClassPathResource("db/17-payment-management.sql")).execute(scoped);
    }

    @Test void paymentForeignKeysAndPermissionAreTenantScoped() {
        assertEquals(2,db.sql("SELECT count(*) FROM information_schema.table_constraints WHERE table_schema=:s AND table_name='order_payments' AND constraint_type='FOREIGN KEY'")
                .param("s",schema).query(Integer.class).single());
        assertEquals(1,db.sql("SELECT count(*) FROM permissions WHERE code='payments.verify'").query(Integer.class).single());
        assertEquals(1,db.sql("SELECT count(*) FROM role_permissions rp JOIN roles r ON r.id=rp.role_id JOIN permissions p ON p.id=rp.permission_id WHERE p.code='payments.verify' AND r.tenant_id IS NOT NULL AND r.code='TENANT_ADMIN'").query(Integer.class).single());
        assertFalse(db.sql("SELECT relrowsecurity FROM pg_class WHERE relname='order_payment_proofs' AND relnamespace=to_regnamespace(:s)")
                .param("s",schema).query(Boolean.class).single());
    }

    @AfterAll void cleanup(){if(admin!=null)admin.sql("DROP SCHEMA "+schema+" CASCADE").update();}
}
