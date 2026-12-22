const axios = require("axios");
const { execFileSync } = require("node:child_process");
const { createHash, randomUUID } = require("node:crypto");

const tenant = "ca000000-0000-4000-8000-000000000001";
const arabika = "ca500000-0000-4000-8000-000000000001";
const robusta = "ca500000-0000-4000-8000-000000000002";
const largeRobusta = "ca500000-0000-4000-8000-000000000003";
const withdrawalVariant = "ca500000-0000-4000-8000-000000000005";
const robustaProduct = "ca400000-0000-4000-8000-000000000002";
const robustaWeight = "ca700000-0000-4000-8000-000000000002";
const withdrawalOption = "ca800000-0000-4000-8000-000000000005";
const warehouse = "ca600000-0000-4000-8000-000000000001";
const shop = "/cart-gayo";
const destination = {
  detail: "Alamat Uji", province: "Aceh", city: "Aceh Tengah",
  district: "Bebesen", postalCode: "24519"
};

function check(condition, label) {
  if (!condition) throw new Error(label);
}

function fixture(bru) {
  const base = bru.getEnvVar("baseUrl");
  const database = bru.getProcessEnv("PGDATABASE");
  const host = bru.getProcessEnv("PGHOST");
  const port = bru.getProcessEnv("PGPORT");
  check(/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base), "Backend must be local");
  check(/^dagantara_cart_fixture_checkout(_[a-z0-9]+)?$/.test(database)
    && host === "127.0.0.1" && /^\d+$/.test(port), "Checkout needs an isolated local fixture");

  function sql(statement) {
    try {
      return execFileSync(bru.getProcessEnv("CART_PSQL") || "psql",
        ["-X", "-qAt", "-w", "-v", "ON_ERROR_STOP=1", "-h", host, "-p", port, "-d", database],
        { input: statement, encoding: "utf8", timeout: 10000, stdio: ["pipe", "pipe", "pipe"] }).trim();
    } catch {
      throw new Error("PostgreSQL fixture operation failed");
    }
  }

  async function request(method, path, { data, cookie, access } = {}) {
    const headers = { Origin: base, "Sec-Fetch-Site": "same-origin" };
    if (cookie) headers.Cookie = cookie;
    if (access) headers["X-Order-Access"] = access;
    try {
      return await axios({ method, url: base + path, headers, data, timeout: 10000, validateStatus: () => true });
    } catch {
      throw new Error("Fixture HTTP request failed to complete");
    }
  }

  async function add(cart, variant, quantity) {
    const cookie = cart && cart.cookie;
    const response = await request("put", shop + "/api/v1/storefront/cart/items/" + variant,
      { data: { quantity }, cookie });
    check(response.status === 200 && response.data.data?.items.some(item =>
      item.variantId === variant && item.quantity === quantity && item.status === "AVAILABLE"),
    "Fixture cart update must persist the available item and quantity");
    if (cart) return cart;
    const newCookie = response.headers["set-cookie"]?.[0]?.split(";")[0];
    check(/^dagantara_cart_cart-gayo=[A-Za-z0-9_-]{43}$/.test(newCookie), "Fixture cart cookie missing");
    return { cookie: newCookie };
  }

  async function quote(cart, address = destination) {
    const response = await request("post", shop + "/api/v1/storefront/checkout/quote",
      { cookie: cart.cookie, data: { destination: address } });
    check(response.status === 200 && /^[A-Za-z0-9_-]{43}$/.test(response.data.data?.confirmationFingerprint),
      "Checkout fixture quote must return a usable fingerprint");
    return response.data.data;
  }

  function submit(cart, body) {
    return request("post", shop + "/api/v1/storefront/checkout", { cookie: cart?.cookie, data: body });
  }

  function orderState() {
    return sql(`SELECT json_build_array(
      (SELECT count(*) FROM orders), (SELECT count(*) FROM order_addresses),
      (SELECT count(*) FROM order_items), (SELECT count(*) FROM order_payments),
      (SELECT count(*) FROM checkout_attempts), (SELECT count(*) FROM inventory_stock_reservations),
      (SELECT count(*) FROM inventory_stock_reservation_lines),
      (SELECT count(*) FROM guest_carts WHERE processed_order_id IS NOT NULL),
      (SELECT sum(quantity) FROM inventory_stock_balances));`);
  }

  function activeCart(cart, items) {
    const hash = createHash("sha256").update(cart.cookie.split("=")[1]).digest("hex");
    check(sql(`SELECT count(*) FROM guest_carts c
      WHERE c.tenant_id = '${tenant}' AND c.token_hash = decode('${hash}', 'hex')
        AND c.processed_order_id IS NULL
        AND (SELECT count(*) FROM guest_cart_items i WHERE i.cart_id = c.id) = ${items};`) === "1",
    "Rejected checkout must leave the cart active with its items");
  }

  function unchanged(before) {
    check(orderState() === before, "Order, Payment, attempt, reservation, processed-cart and balance state must stay unchanged");
  }

  return { sql, request, add, quote, submit, orderState, activeCart, unchanged };
}

function payload(quote) {
  return {
    idempotencyKey: randomUUID(), confirmationFingerprint: quote.confirmationFingerprint,
    buyerName: "Tamu Fixture", buyerPhone: "081000000000", destination: { ...destination }
  };
}

function problem(response, status, code) {
  check(response.status === status && response.data.errorCode === code,
    `Expected HTTP ${status} / ${code}; got HTTP ${response.status} / ${response.data.errorCode || "no code"}`);
}

function placed(response, total) {
  const result = response.data.data;
  check(response.status === 200 && result?.order.transactionStatus === "PENDING_PAYMENT"
    && result.order.totalIdr === total && /^[a-f0-9-]{36}$/.test(result.order.id)
    && /^[A-Za-z0-9_-]{43}$/.test(result.guestAccessToken),
  "Successful checkout must return a payable order, expected total and guest access");
  return result;
}

async function requiredFields(f, record) {
  const cart = await f.add(null, arabika, 1);
  const quote = await f.quote(cart);
  const valid = payload(quote);
  const before = f.orderState();
  problem(await f.submit(null, valid), 404, "NOT_FOUND");
  f.unchanged(before);
  await f.request("delete", shop + "/api/v1/storefront/cart/items/" + arabika, { cookie: cart.cookie });
  f.activeCart(cart, 0);
  problem(await f.submit(cart, valid), 409, "CART_EMPTY");
  f.unchanged(before);
  record("Missing cookie and empty persisted cart create no records");

  await f.add(cart, arabika, 1);
  for (const field of ["buyerName", "buyerPhone", "detail", "province", "city", "district", "postalCode"]) {
    for (const value of ["", "   "]) {
      const body = { ...valid, destination: { ...destination } };
      (field.startsWith("buyer") ? body : body.destination)[field] = value;
      const response = await f.submit(cart, body);
      problem(response, 400, "VALIDATION_ERROR");
      check(response.data.violations?.some(violation =>
        violation.field === (field.startsWith("buyer") ? field : "destination." + field)),
      "Validation error must name the expected contact or destination field");
      f.unchanged(before);
      f.activeCart(cart, 1);
    }
    record("Empty and whitespace rejected for " + field);
  }

  problem(await f.submit(cart, { ...valid, destination: null }), 400, "CHECKOUT_FIELDS_REQUIRED");
  const invalidEmail = await f.submit(cart, { ...valid, buyerEmail: "invalid-email" });
  problem(invalidEmail, 400, "VALIDATION_ERROR");
  check(invalidEmail.data.violations?.some(violation => violation.field === "buyerEmail"),
    "Validation error must identify invalid email");
  f.unchanged(before);
  const order = placed(await f.submit(cart, { ...valid, buyerEmail: "" }), quote.totalIdr).order;
  check(order.buyerEmail == null, "Blank optional email must be stored as absent");
  record("Missing destination and malformed email rejected; blank email accepted");
}

async function missingConfiguration(f, record) {
  const cart = await f.add(null, robusta, 1);
  const confirmed = await f.quote(cart);
  const before = f.orderState();
  const cases = [
    ["shipping_rates", "city", "'No Fixture Rate'", "'Aceh Tengah'", "SHIPPING_UNAVAILABLE"],
    ["shipping_origins", "detail", "chr(9)", "'Jalan Asal 1'", "SHIPPING_UNAVAILABLE"],
    ["tenant_transfer_instructions", "bank_name", "chr(9)", "'Bank Fixture'", "TRANSFER_INSTRUCTIONS_MISSING"]
  ];
  for (const [table, field, missing, original, code] of cases) {
    const set = (value) => f.sql(`UPDATE ${table} SET ${field} = ${value}
      WHERE tenant_id = '${tenant}' RETURNING 1;`);
    try {
      check(set(missing) === "1", "Exactly one configuration fixture row must change");
      problem(await f.request("post", shop + "/api/v1/storefront/checkout/quote",
        { cookie: cart.cookie, data: { destination } }), 409, code);
      problem(await f.submit(cart, payload(confirmed)), 409, code);
      f.unchanged(before);
      f.activeCart(cart, 1);
    } finally {
      check(set(original) === "1", "Configuration fixture must be restored");
    }
    check((await f.quote(cart)).confirmationFingerprint === confirmed.confirmationFingerprint,
      "Restored configuration must allow a new quote");
    record(table + " rejection and recovery");
  }
}

async function sameTotal(f, record) {
  const cart = await f.add(null, robusta, 1);
  const first = await f.quote(cart);
  const before = f.orderState();
  const removed = await f.request("delete", shop + "/api/v1/storefront/cart/items/" + robusta, { cookie: cart.cookie });
  check(removed.status === 200 && removed.data.data?.items.length === 0, "Original variant must be removed");
  await f.add(cart, largeRobusta, 1);
  const replaced = await stale(first);
  check(replaced.items[0]?.variantId === largeRobusta, "Updated quote must show the replacement variant");
  record("Equal-price variant replacement requires reconfirmation");

  function setOrigin(detail) {
    check(f.sql(`UPDATE shipping_origins SET detail = '${detail}' WHERE tenant_id = '${tenant}' RETURNING 1;`) === "1",
      "Exactly one origin fixture row must change");
  }
  try {
    setOrigin("Asal Baru Fixture");
    const latest = await stale(replaced);
    check(latest.origin.detail === "Asal Baru Fixture", "Updated quote must show the new origin");
    const order = placed(await f.submit(cart, payload(latest)), latest.totalIdr).order;
    const origin = f.sql(`SELECT detail FROM order_addresses WHERE tenant_id = '${tenant}'
      AND order_id = '${order.id}' AND address_type = 'ORIGIN';`);
    check(origin === latest.origin.detail && order.items[0]?.variantId === largeRobusta,
      "Explicit reconfirmation must persist the new origin and variant");
  } finally {
    setOrigin("Jalan Asal 1");
  }
  record("New origin at unchanged fee requires reconfirmation and becomes the order snapshot");

  async function stale(previous) {
    const response = await f.submit(cart, payload(previous));
    problem(response, 409, "CONFIRMATION_STALE");
    const latest = response.data.latestQuote;
    check(latest.totalIdr === previous.totalIdr && latest.shippingFeeIdr === previous.shippingFeeIdr
      && latest.confirmationFingerprint !== previous.confirmationFingerprint,
    "Unchanged total and fee still require a new fingerprint");
    f.unchanged(before);
    f.activeCart(cart, 1);
    return latest;
  }
}

async function publication(f, record) {
  const fixtures = require("../cart-management/fixture.js");
  const cart = await f.add(null, arabika, 1);
  await f.add(cart, robusta, 1);
  const first = await f.quote(cart);
  try {
    fixtures.setPublished(f.bru, false);
    await rejected(first, arabika);
    const removed = await f.request("delete", shop + "/api/v1/storefront/cart/items/" + arabika, { cookie: cart.cookie });
    check(removed.status === 200 && removed.data.data?.items.length === 1
      && removed.data.data.items[0].variantId === robusta, "Removing Draft item must preserve the other item");
  } finally {
    fixtures.setPublished(f.bru, true);
  }
  const recovered = await f.quote(cart);
  placed(await f.submit(cart, payload(recovered)), recovered.totalIdr);
  record("Draft product rejected; removing the affected item recovers checkout");

  const withdrawalCart = await f.add(null, withdrawalVariant, 1);
  await f.add(withdrawalCart, arabika, 1);
  const beforeWithdrawal = await f.quote(withdrawalCart);
  check(f.sql(`SELECT count(*) FROM inventory_stock_reservation_lines WHERE variant_id = '${withdrawalVariant}';`) === "0",
    "Variant withdrawal requires its dedicated fixture without reservation history");
  const withdrawn = f.sql(`
    BEGIN;
    DELETE FROM inventory_stock_balances WHERE tenant_id = '${tenant}' AND variant_id = '${withdrawalVariant}';
    DELETE FROM product_variant_option_values WHERE variant_id = '${withdrawalVariant}';
    DELETE FROM product_variants WHERE tenant_id = '${tenant}' AND id = '${withdrawalVariant}' RETURNING 1;
    COMMIT;`);
  try {
    check(withdrawn === "1", "Exactly one fixture variant must be withdrawn");
    await rejected(beforeWithdrawal, withdrawalVariant, withdrawalCart);
  } finally {
    f.sql(`BEGIN;
      INSERT INTO product_variants (id, tenant_id, product_id, sku, sku_mode, combination_key)
      VALUES ('${withdrawalVariant}', '${tenant}', '${robustaProduct}', 'CART-R-750', 'MANUAL', ARRAY['${withdrawalOption}'::uuid]);
      INSERT INTO product_variant_option_values (product_id, variant_id, option_id, option_value_id)
      VALUES ('${robustaProduct}', '${withdrawalVariant}', '${robustaWeight}', '${withdrawalOption}');
      INSERT INTO inventory_stock_balances (tenant_id, warehouse_id, variant_id, quantity)
      VALUES ('${tenant}', '${warehouse}', '${withdrawalVariant}', 3);
      COMMIT;`);
  }
  const restored = await f.quote(withdrawalCart);
  placed(await f.submit(withdrawalCart, payload(restored)), restored.totalIdr);
  record("Unavailable variant rejected; restoring the variant recovers checkout");

  async function rejected(previous, variantId, target = cart) {
    const before = f.orderState();
    const response = await f.submit(target, payload(previous));
    problem(response, 409, "CART_ITEMS_UNAVAILABLE");
    check(response.data.items?.length === 1 && response.data.items[0].variantId === variantId
      && response.data.items[0].reason === "UNAVAILABLE", "Rejection must identify exactly the unavailable item");
    f.unchanged(before);
    f.activeCart(target, 2);
  }
}

async function replay(f, record) {
  const cart = await f.add(null, arabika, 1);
  const quote = await f.quote(cart);
  const body = payload(quote);
  const original = placed(await f.submit(cart, body), quote.totalIdr);
  const settled = f.orderState();
  const update = (price, fee, origin, bank, account, holder) => f.sql(`
    BEGIN;
    UPDATE products SET price_idr = ${price} WHERE tenant_id = '${tenant}'
      AND id = 'ca400000-0000-4000-8000-000000000001';
    UPDATE shipping_rates SET fee_idr = ${fee} WHERE tenant_id = '${tenant}';
    UPDATE shipping_origins SET detail = '${origin}' WHERE tenant_id = '${tenant}';
    UPDATE tenant_transfer_instructions SET bank_name = '${bank}', account_number = '${account}',
      account_holder = '${holder}' WHERE tenant_id = '${tenant}';
    COMMIT;`);
  try {
    update(92000, 3500, "Asal Replay Baru", "Bank Replay Baru", "2222222222", "Pemilik Replay Baru");
    const retried = placed(await f.submit(cart, body), quote.totalIdr);
    check(JSON.stringify(retried) === JSON.stringify(original), "Replay must preserve the order, token and complete snapshot");
    const guest = await f.request("get", retried.guestOrderPath, { access: retried.guestAccessToken });
    check(guest.status === 200 && JSON.stringify(guest.data.data) === JSON.stringify(original.order),
      "Private Order read must return the original snapshot without cart cookie");
    problem(await f.request("get", retried.guestOrderPath), 404, "ORDER_NOT_FOUND");
    const originalOrigin = f.sql(`SELECT detail FROM order_addresses WHERE tenant_id = '${tenant}'
      AND order_id = '${original.order.id}' AND address_type = 'ORIGIN';`);
    check(originalOrigin === quote.origin.detail, "Replay must preserve the persisted origin");
    const payment = await f.request("get", retried.guestOrderPath.replace(/\/guest$/, "/payment"),
      { access: retried.guestAccessToken });
    check(payment.status === 200 && payment.data.data?.amountMinor === quote.totalIdr,
      "Payment must preserve the original bill after configuration changes");
    problem(await f.submit(cart, { ...body, buyerName: "Nama Fixture Berubah" }), 409, "IDEMPOTENCY_CONFLICT");
    f.unchanged(settled);
    record("Same key and body preserve the complete snapshot; changed body creates no extra records");

    const newCart = await f.add(null, arabika, 1);
    const latest = await f.quote(newCart);
    check(latest.subtotalIdr === 92000 && latest.shippingFeeIdr === 3500 && latest.totalIdr === 95500
      && latest.origin.detail === "Asal Replay Baru" && latest.transferInstructions.bankName === "Bank Replay Baru",
    "Fresh checkout must see new price, fee, origin and transfer instructions");
    placed(await f.submit(newCart, payload(latest)), 95500);
    record("Fresh cart quotes and submits with the newer tenant configuration");
  } finally {
    update(85000, 0, "Jalan Asal 1", "Bank Fixture", "0000000000", "Tenant Fixture");
  }
}

async function atomicity(f, record) {
  const cart = await f.add(null, arabika, 1);
  await f.add(cart, robusta, 1);
  const quote = await f.quote(cart);
  const before = f.orderState();
  try {
    // Make the second balance unavailable after the Order INSERT, after Checkout's validation.
    f.sql(`CREATE FUNCTION ui_checkout_fixture_reduce_stock() RETURNS trigger LANGUAGE plpgsql AS $fixture$
      BEGIN
        IF NEW.tenant_id = '${tenant}' THEN
          UPDATE inventory_stock_balances SET quantity = 0
          WHERE tenant_id = NEW.tenant_id AND variant_id = '${robusta}';
        END IF;
        RETURN NEW;
      END $fixture$;
      CREATE TRIGGER ui_checkout_fixture_reduce_stock AFTER INSERT ON orders
      FOR EACH ROW EXECUTE FUNCTION ui_checkout_fixture_reduce_stock();`);
    problem(await f.submit(cart, payload(quote)), 409, "INSUFFICIENT_STOCK");
    f.unchanged(before);
    f.activeCart(cart, 2);
  } finally {
    f.sql(`DROP TRIGGER IF EXISTS ui_checkout_fixture_reduce_stock ON orders;
      DROP FUNCTION IF EXISTS ui_checkout_fixture_reduce_stock();`);
  }
  record("Reservation-stage insufficient stock rolls back Order, balances and both item holds");

  const body = payload(quote);
  const responses = await Promise.all([f.submit(cart, body), f.submit(cart, { ...body, idempotencyKey: randomUUID() })]);
  const winner = responses.find(response => response.status === 200);
  const loser = responses.find(response => response !== winner);
  placed(winner || responses[0], quote.totalIdr);
  problem(loser, 409, "CART_ALREADY_PROCESSED");
  const initialCounts = JSON.parse(before);
  const increments = JSON.parse(f.orderState()).map((count, index) => count - initialCounts[index]);
  check(increments.join() === "1,2,2,1,1,1,2,1,0",
    "One order, two addresses/items, one payment, one attempt, one reservation with two lines and one processed cart must persist");
  record("Concurrent different keys commit one order with both item holds and one processed cart");
}

const scenarios = { requiredFields, missingConfiguration, sameTotal, publication, replay, atomicity };

async function run(bru, name) {
  const completed = [];
  const f = { ...fixture(bru), bru };
  await scenarios[name](f, label => completed.push(label));
  return completed;
}

module.exports = { run };
