const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");

const gayo = "ca000000-0000-4000-8000-000000000001";
const warehouse = "ca600000-0000-4000-8000-000000000001";
const arabika = "ca400000-0000-4000-8000-000000000001";
const robusta = "ca400000-0000-4000-8000-000000000002";
const arabika250 = "ca500000-0000-4000-8000-000000000001";
const robusta250 = "ca500000-0000-4000-8000-000000000002";
const weight = "ca700000-0000-4000-8000-000000000002";
const small = "ca800000-0000-4000-8000-000000000002";

function sql(bru, statement) {
  const tool = bru.getProcessEnv("CART_PSQL") || "psql";
  const database = bru.getProcessEnv("PGDATABASE");
  if (!database || !/^dagantara_cart_fixture(?:_[a-z0-9_]+)?$/.test(database)) {
    throw new Error("PGDATABASE must identify an isolated dagantara_cart_fixture database");
  }
  const args = ["-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-w", "-d", database];
  return execFileSync(tool, args, {
    input: statement, encoding: "utf8", timeout: 10000
  }).trim();
}

function assertMutated(bru, statement) {
  if (sql(bru, statement) !== "1") {
    throw new Error("Expected exactly one Cart fixture row to change");
  }
}

function setStock(bru, quantity) {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error("Invalid fixture stock");
  }
  assertMutated(bru, `
    UPDATE inventory_stock_balances SET quantity = ${quantity}
    WHERE tenant_id = '${gayo}' AND warehouse_id = '${warehouse}' AND variant_id = '${arabika250}'
    RETURNING 1;
  `);
}

function ageCart(bru, token) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    throw new Error("Cart fixture token missing or invalid");
  }
  const hash = createHash("sha256").update(token).digest("hex");
  assertMutated(bru, `
    UPDATE guest_carts SET updated_at = now() - interval '8 days'
    WHERE tenant_id = '${gayo}' AND token_hash = decode('${hash}', 'hex')
    RETURNING (updated_at < now() - interval '7 days')::int;
  `);
}

function setPublished(bru, published) {
  assertMutated(bru, `
    UPDATE products SET status = '${published ? "PUBLISHED" : "DRAFT"}'
    WHERE tenant_id = '${gayo}' AND id = '${arabika}' RETURNING 1;
  `);
}

function withdrawVariant(bru) {
  sql(bru, `
    BEGIN;
    DELETE FROM inventory_stock_balances WHERE tenant_id = '${gayo}' AND variant_id = '${robusta250}';
    DELETE FROM product_variant_option_values WHERE product_id = '${robusta}' AND variant_id = '${robusta250}';
    DELETE FROM product_variants WHERE tenant_id = '${gayo}' AND id = '${robusta250}';
    COMMIT;
  `);
}

function restoreVariant(bru) {
  sql(bru, `
    BEGIN;
    INSERT INTO product_variants (id, tenant_id, product_id, sku, sku_mode, combination_key)
    VALUES ('${robusta250}', '${gayo}', '${robusta}', 'CART-R-250', 'MANUAL', ARRAY['${small}'::uuid])
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO product_variant_option_values (product_id, variant_id, option_id, option_value_id)
    VALUES ('${robusta}', '${robusta250}', '${weight}', '${small}')
    ON CONFLICT DO NOTHING;
    INSERT INTO inventory_stock_balances (tenant_id, warehouse_id, variant_id, quantity)
    VALUES ('${gayo}', '${warehouse}', '${robusta250}', 8)
    ON CONFLICT DO NOTHING;
    COMMIT;
  `);
}

module.exports = { ageCart, setStock, setPublished, withdrawVariant, restoreVariant };
