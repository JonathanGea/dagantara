const axios = require("axios");
const { execFileSync } = require("child_process");
const { Buffer } = require("buffer");
const { randomUUID } = require("crypto");
const { png, webp } = require("../store-settings/logo-fixture.js");

const store = "/api/v1/storefront";
const products = store + "/products";
const identity = store + "/identity";
const tenantA = "f0000000-0000-4000-8000-000000000001";
const category = "f3000000-0000-4000-8000-000000000001";
const ids = {
  mixed: "f4000000-0000-4000-8000-000000000001",
  empty: "f4000000-0000-4000-8000-000000000002",
  draft: "f4000000-0000-4000-8000-000000000003",
  other: "f4000000-0000-4000-8000-000000000004",
  last: "f4000000-0000-4000-8000-000000000005",
  unknown: "f4000000-0000-4000-8000-000000000099"
};
const variants = {
  medium: "f5000000-0000-4000-8000-000000000001",
  large: "f5000000-0000-4000-8000-000000000002",
  empty: "f5000000-0000-4000-8000-000000000003",
  draft: "f5000000-0000-4000-8000-000000000004",
  other: "f5000000-0000-4000-8000-000000000005",
  last: "f5000000-0000-4000-8000-000000000006"
};
const black = "f8000000-0000-4000-8000-000000000001";
const medium = "f8000000-0000-4000-8000-000000000003";
const large = "f8000000-0000-4000-8000-000000000004";
const xl = "f8000000-0000-4000-8000-000000000005";
const firstPhoto = "https://placehold.co/640x640/27272a/ffffff/png";
const inStock = "IN_STOCK";
const outOfStock = "OUT_OF_STOCK";
const cards = [
  card(ids.mixed, "Kaos Pilihan", 85000, firstPhoto, inStock),
  card(ids.empty, "Kaos Polos", 62000, null, outOfStock),
  card(ids.last, "Tas Satuan", 49000, null, inStock)
];
const otherCard = card(ids.other, "Kaos Toko B", 96000, null, inStock);

function card(id, name, priceIdr, imageUrl, availability) {
  return { id, name, priceIdr, imageUrl, availability };
}

function scenario(bru, expect, res) {
  expect(res.getStatus(), "Backend health").to.equal(200);
  expect(res.getBody().status).to.equal("UP");
  const base = bru.getEnvVar("baseUrl");
  const a = base + "/products";
  const b = base.replace("localhost", "127.0.0.1");
  const unmapped = base + "/sf-unmapped";
  const sql = statement => execFileSync(bru.getProcessEnv("SF_PSQL") || "psql",
    ["-X", "-qAt", "-w", "-v", "ON_ERROR_STOP=1"],
    { input: statement, encoding: "utf8", timeout: 10000 }).trim();

  function verifyDatabase() {
    expect(sql("SELECT count(*) FROM sf_clock.override_time;"), "Disposable Storefront fixture").to.equal("1");
  }

  async function request(url, path, { method = "GET", status = 200, data, headers = {}, binary = false } = {}) {
    const response = await axios({
      method, url: url + path, data, headers, validateStatus: () => true,
      responseType: binary ? "arraybuffer" : undefined, proxy: false, maxRedirects: 0, timeout: 10000
    });
    expect(response.status, method + " " + path).to.equal(status);
    if (response.headers["content-type"]?.includes("application/json")) {
      expect(response.data.success).to.equal(true);
    }
    return response;
  }

  async function get(url, path, options) {
    return (await request(url, path, options)).data;
  }

  async function missing(url, path) {
    const problem = await request(url, path, { status: 404 });
    expect(problem.headers["content-type"]).to.include("application/problem+json");
    expect(problem.data).to.include({ status: 404, errorCode: "NOT_FOUND", detail: "Resource not found" });
    expect(problem.data).not.to.have.any.keys("data", "name", "logoUrl", "publicWhatsapp", "publicEmail");
  }

  async function login(url) {
    const password = bru.getProcessEnv("SF_FIXTURE_PASSWORD");
    if (!password) throw new Error("Set SF_FIXTURE_PASSWORD for the isolated fixture");
    const { data } = await get(url, "/api/v1/auth/login", {
      method: "POST", data: { username: "sf-fixture-owner", password }
    });
    expect(data.passwordChangeRequired).to.equal(false);
    expect(Boolean(data.accessToken), "Local fixture account issued a token").to.equal(true);
    return { Authorization: "Bearer " + data.accessToken };
  }

  async function saveIdentity(url, headers, fields, image) {
    const boundary = "sf-" + randomUUID();
    const json = JSON.stringify({ ...fields, logoAction: image ? "REPLACE" : "REMOVE" });
    const parts = [Buffer.from("--" + boundary + '\r\nContent-Disposition: form-data; name="settings"\r\n'
      + "Content-Type: application/json\r\n\r\n" + json + "\r\n")];
    if (image) {
      parts.push(Buffer.from("--" + boundary + '\r\nContent-Disposition: form-data; name="logo"; filename="fixture"\r\n'
        + "Content-Type: application/octet-stream\r\n\r\n"), image, Buffer.from("\r\n"));
    }
    parts.push(Buffer.from("--" + boundary + "--\r\n"));
    const result = await get(url, "/api/v1/store-settings", {
      method: "PUT", data: Buffer.concat(parts),
      headers: { ...headers, "Content-Type": "multipart/form-data; boundary=" + boundary }
    });
    return result.data.logoUrl;
  }

  const aFields = { displayName: "Katalog A Publik", publicWhatsapp: "+6281234567890", publicEmail: "a@example.test" };
  const bFields = { displayName: "Katalog B Publik", publicWhatsapp: null, publicEmail: "b@example.test" };

  async function assertIdentity(url, name, logoUrl = null, publicWhatsapp = null, publicEmail = null) {
    expect((await get(url, identity)).data).to.deep.equal({ name, logoUrl, publicWhatsapp, publicEmail });
  }

  async function checkLogo(url, path, type, expected) {
    const response = await request(new URL(url).origin, path, { binary: true });
    expect(response.headers["content-type"]).to.equal(type);
    expect(Buffer.from(response.data).equals(expected), "Public logo matches the bytes uploaded by its owner")
      .to.equal(true);
  }

  async function checkPage(url, expectedCards, query = "", page = 0, size = 20, totalElements = expectedCards.length) {
    const totalPages = Math.ceil(totalElements / size);
    expect(await get(url, products + query)).to.deep.equal({
      success: true,
      message: "Products",
      data: expectedCards,
      meta: { page, size, totalElements, totalPages, first: page === 0, last: page + 1 >= totalPages }
    });
  }

  async function detail(url, expectedCard) {
    const { data } = await get(url, products + "/" + expectedCard.id);
    expect(data).to.have.all.keys("id", "name", "priceIdr", "description", "categories", "primaryCategoryId",
      "media", "options", "variants");
    expect(data).to.include({ id: expectedCard.id, name: expectedCard.name, priceIdr: expectedCard.priceIdr });
    return data;
  }

  async function emptyCatalogIdentity() {
    verifyDatabase();
    const headers = await login(a);
    const publicIds = cards.map(item => "'" + item.id + "'").join(",");
    let logo;
    try {
      await saveIdentity(a, headers, {});
      sql("DELETE FROM store_settings WHERE tenant_id='" + tenantA + "';"
        + " UPDATE products SET status='DRAFT' WHERE id IN (" + publicIds + ");");
      await assertIdentity(a, "Toko Katalog A");
      await checkPage(a, []);

      logo = await saveIdentity(a, headers, aFields, png);
      expect(logo).to.match(/^\/products\/api\/v1\/storefront\/logo\/[a-f0-9-]{36}$/);
      await assertIdentity(a, aFields.displayName, logo, aFields.publicWhatsapp, aFields.publicEmail);
      await checkPage(a, []);
      await checkLogo(a, logo, "image/png", png);
    } finally {
      sql("UPDATE products SET status='PUBLISHED' WHERE id IN (" + publicIds + ");");
    }
    await detail(a, cards[0]);
    await assertIdentity(a, aFields.displayName, logo, aFields.publicWhatsapp, aFields.publicEmail);
  }

  async function tenantIsolation() {
    verifyDatabase();
    const aAdmin = await login(a);
    const bAdmin = await login(b);
    const aLogo = await saveIdentity(a, aAdmin, aFields, png);
    const bLogo = await saveIdentity(b, bAdmin, bFields, webp);
    expect(aLogo).to.match(/^\/products\/api\/v1\/storefront\/logo\/[a-f0-9-]{36}$/);
    expect(bLogo).to.match(/^\/api\/v1\/storefront\/logo\/[a-f0-9-]{36}$/);
    await assertIdentity(a, aFields.displayName, aLogo, aFields.publicWhatsapp, aFields.publicEmail);
    await assertIdentity(b, bFields.displayName, bLogo, null, bFields.publicEmail);
    await checkPage(a, cards);
    await checkPage(b, [otherCard]);
    await detail(a, cards[0]);
    await detail(b, otherCard);
    await checkLogo(a, aLogo, "image/png", png);
    await checkLogo(b, bLogo, "image/webp", webp);
    await missing(b, aLogo.replace(/^\/products/, ""));
    await missing(base, "/products" + bLogo);
    await missing(b, products + "/" + ids.mixed);
    await missing(a, products + "/" + ids.other);
    expect(sql("SELECT quantity FROM inventory_stock_balances WHERE variant_id='" + variants.draft + "';")).to.equal("5");
    for (const id of [ids.draft, ids.unknown, "bukan-uuid"]) await missing(a, products + "/" + id);

    try {
      sql("UPDATE tenants SET status='INACTIVE' WHERE id='" + tenantA + "';");
      for (const path of [identity, products, products + "/" + ids.mixed]) {
        await missing(a, path);
        await missing(unmapped, path);
        await missing(base, path);
      }
      await missing(base, aLogo);
      await missing(unmapped, bLogo);
      const html = await request(a, "/products", { status: 404 });
      expect(html.headers["content-type"]).to.include("text/html");
      expect(html.data).to.include("Toko tidak tersedia");
      expect(html.data).not.to.include(aFields.displayName);
      await assertIdentity(b, bFields.displayName, bLogo, null, bFields.publicEmail);
      await checkPage(b, [otherCard]);
      await detail(b, otherCard);
      await checkLogo(b, bLogo, "image/webp", webp);
    } finally {
      sql("UPDATE tenants SET status='ACTIVE' WHERE id='" + tenantA + "';");
    }
    await assertIdentity(a, aFields.displayName, aLogo, aFields.publicWhatsapp, aFields.publicEmail);
    await checkPage(a, cards);
    await detail(a, cards[0]);
    await checkLogo(a, aLogo, "image/png", png);
  }

  async function listAndDetail() {
    await checkPage(a, cards);
    const criteria = "?q=kaos&categoryId=" + category + "&size=1";
    await checkPage(a, [cards[0]], criteria, 0, 1, 2);
    await checkPage(a, [cards[1]], criteria + "&page=1", 1, 1, 2);
    await checkPage(a, [], criteria + "&page=2", 2, 1, 2);
    const mixed = await detail(a, cards[0]);
    expect(mixed.media[0]).to.include({ url: firstPhoto });
    expect(mixed.media[0].optionValueIds).to.deep.equal([black]);
    expect(mixed.options.map(option => option.name)).to.deep.equal(["Warna", "Ukuran"]);
    expect(mixed.options[1].values.map(value => value.id)).to.include(xl);
    expect(mixed.variants).to.have.deep.members([
      { id: variants.medium, optionValueIds: [black, medium], availability: inStock },
      { id: variants.large, optionValueIds: [black, large], availability: outOfStock }
    ]);
    const empty = await detail(a, cards[1]);
    expect(empty.options).to.deep.equal([]);
    expect(empty.variants).to.deep.equal([{ id: variants.empty, optionValueIds: [], availability: outOfStock }]);
  }

  async function checkout() {
    const headers = { Origin: base, "Sec-Fetch-Site": "same-origin" };
    const cart = await request(a, store + "/cart/items/" + variants.last, {
      method: "PUT", data: { quantity: 1 }, headers
    });
    const cookie = cart.headers["set-cookie"]?.find(value => value.startsWith("dagantara_cart_products="));
    expect(Boolean(cookie), "Cart issued a shop-scoped cookie").to.equal(true);
    headers.Cookie = cookie.split(";")[0];
    const destination = { detail: "Tujuan Uji", province: "Aceh", city: "Aceh Tengah", district: "Bebesen", postalCode: "24519" };
    const quote = (await get(a, store + "/checkout/quote", { method: "POST", data: { destination }, headers })).data;
    expect(quote.totalIdr).to.equal(49000);
    expect(quote.items).to.have.length(1);
    expect(quote.items[0]).to.include({ variantId: variants.last, quantity: 1 });
    expect(quote.confirmationFingerprint).to.match(/^[A-Za-z0-9_-]{43}$/);
    const result = await get(a, store + "/checkout", { method: "POST", headers, data: {
      idempotencyKey: randomUUID(), confirmationFingerprint: quote.confirmationFingerprint,
      buyerName: "Pembeli Uji", buyerPhone: "081234560090", destination
    } });
    return result.data.order;
  }

  async function reservationAvailability() {
    verifyDatabase();
    const headers = await login(a);
    const resetClock = () => sql("UPDATE sf_clock.override_time SET as_of=NULL;");
    const physical = () => sql("SELECT quantity FROM inventory_stock_balances WHERE variant_id='" + variants.last + "';");
    const reservation = id => sql("SELECT r.state || ':' || l.quantity FROM inventory_stock_reservations r"
      + " JOIN inventory_stock_reservation_lines l ON l.reservation_id=r.id"
      + " WHERE r.order_id='" + id + "' AND r.tenant_id='" + tenantA + "' AND l.variant_id='" + variants.last + "';");
    const cancel = id => request(a, "/api/v1/orders/" + id + "/cancel", { method: "POST", status: 204, headers });
    async function assertAvailability(availability) {
      const lastCard = { ...cards[2], availability };
      await checkPage(a, [cards[0], cards[1], lastCard]);
      expect((await detail(a, lastCard)).variants)
        .to.deep.equal([{ id: variants.last, optionValueIds: [], availability }]);
      await checkPage(b, [otherCard]);
      expect((await detail(b, otherCard)).variants)
        .to.deep.equal([{ id: variants.other, optionValueIds: [], availability: inStock }]);
      expect(physical(), "Physical quantity of the last unit").to.equal("1");
    }

    let activeOrder;
    resetClock();
    try {
      await assertAvailability(inStock);
      const releasedOrder = await checkout();
      expect(releasedOrder.id).to.match(/^[a-f0-9-]{36}$/);
      activeOrder = releasedOrder.id;
      expect(releasedOrder.transactionStatus).to.equal("PENDING_PAYMENT");
      expect(reservation(activeOrder)).to.equal("ACTIVE:1");
      await assertAvailability(outOfStock);
      await cancel(activeOrder);
      expect(reservation(activeOrder)).to.equal("RELEASED:1");
      activeOrder = undefined;
      await assertAvailability(inStock);

      const expiringOrder = await checkout();
      expect(expiringOrder.id).to.match(/^[a-f0-9-]{36}$/);
      activeOrder = expiringOrder.id;
      expect(expiringOrder.transactionStatus).to.equal("PENDING_PAYMENT");
      const deadline = "SELECT expires_at FROM inventory_stock_reservations WHERE order_id='" + activeOrder + "'";
      sql("UPDATE sf_clock.override_time SET as_of=(" + deadline + ") - INTERVAL '1 microsecond';");
      expect(sql("SELECT sf_clock.statement_timestamp() < (" + deadline + ");")).to.equal("t");
      expect(reservation(activeOrder)).to.equal("ACTIVE:1");
      await assertAvailability(outOfStock);

      sql("UPDATE sf_clock.override_time SET as_of=(" + deadline + ");");
      expect(sql("SELECT sf_clock.statement_timestamp() = (" + deadline + ");")).to.equal("t");
      await assertAvailability(inStock);
      expect(reservation(activeOrder), "Reading at the deadline leaves reservation and physical balance intact")
        .to.equal("ACTIVE:1");
    } finally {
      resetClock();
      if (activeOrder && reservation(activeOrder) === "ACTIVE:1") await cancel(activeOrder);
    }
  }

  return { emptyCatalogIdentity, tenantIsolation, listAndDetail, reservationAvailability };
}

module.exports = { scenario };
