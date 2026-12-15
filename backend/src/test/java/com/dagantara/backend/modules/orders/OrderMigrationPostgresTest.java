package com.dagantara.backend.modules.orders;

import java.util.Properties;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import static org.junit.jupiter.api.Assertions.assertEquals;

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIfEnvironmentVariable(named="ORD_TEST_DB_URL",matches=".+")
class OrderMigrationPostgresTest {
    private final String schema="order_test_"+UUID.randomUUID().toString().replace("-","");
    private JdbcClient admin;
    @BeforeAll void migrate(){
        String url=System.getenv("ORD_TEST_DB_URL"), user=System.getenv("ORD_TEST_DB_USERNAME"), password=System.getenv("ORD_TEST_DB_PASSWORD");
        admin=JdbcClient.create(new DriverManagerDataSource(url,user,password)); admin.sql("CREATE SCHEMA "+schema).update();
        String scoped=url+(url.contains("?")?"&":"?")+"currentSchema="+schema;
        var source=new DriverManagerDataSource(scoped,user,password);
        new ResourceDatabasePopulator(m("01-platform-accounts"),m("02-tenant-onboarding"),m("03-platform-operators"),m("04-tenant-accounts"),m("05-help-center-recovery"),m("06-product-catalog"),m("07-product-media"),m("08-inventory-receipts"),m("09-inventory-corrections"),m("10-store-settings"),m("11-store-settings-logo"),m("12-tenant-management"),m("13-cart-management"),m("16-order-management")).execute(source);
    }
    @Test void migrationCreatesTenantScopedOrderTablesAndIndexes(){
        assertEquals(1,admin.sql("SELECT count(*) FROM information_schema.tables WHERE table_schema=:s AND table_name='orders'").param("s",schema).query(Integer.class).single());
        assertEquals(3,admin.sql("SELECT count(*) FROM information_schema.tables WHERE table_schema=:s AND table_name IN ('order_items','order_addresses','order_history')").param("s",schema).query(Integer.class).single());
        assertEquals(1,admin.sql("SELECT count(*) FROM pg_indexes WHERE schemaname=:s AND indexname='orders_tenant_created_idx'").param("s",schema).query(Integer.class).single());
    }
    @AfterAll void cleanup(){if(admin!=null)admin.sql("DROP SCHEMA "+schema+" CASCADE").update();}
    private static ClassPathResource m(String name){return new ClassPathResource("db/"+name+".sql");}
}
