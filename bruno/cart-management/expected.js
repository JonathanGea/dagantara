const items = {
  arabika: {
    productId: "ca400000-0000-4000-8000-000000000001",
    variantId: "ca500000-0000-4000-8000-000000000001",
    productName: "Kopi Arabika Gayo",
    variantLabels: ["250 g"]
  },
  robusta: {
    productId: "ca400000-0000-4000-8000-000000000002",
    variantId: "ca500000-0000-4000-8000-000000000002",
    productName: "Kopi Robusta Gayo",
    variantLabels: ["250 g"]
  },
  teh: {
    productId: "ca400000-0000-4000-8000-000000000003",
    variantId: "ca500000-0000-4000-8000-000000000004",
    productName: "Teh Wangi Toko B",
    variantLabels: []
  }
};

function item(name, quantity, status, stock) {
  const result = { ...items[name], quantity, status };
  if (stock !== undefined) {
    result.availableQuantity = stock;
  }
  return result;
}

function expectCart(expect, res, expected) {
  expect(res.getStatus()).to.equal(200);
  expect(res.getHeader("cache-control")).to.equal("no-store");
  expect(res.getBody()).to.have.property("success", true);
  expect(res.getBody().data.items).to.have.deep.members(expected);
}

function expectProblem(expect, res, status, errorCode, stock) {
  expect(res.getStatus()).to.equal(status);
  expect(res.getHeader("cache-control")).to.equal("no-store");
  expect(res.getHeader("content-type")).to.match(/^application\/problem\+json/);
  expect(res.getBody()).to.include({ status, errorCode });
  expect(res.getHeader("set-cookie")).to.equal(undefined);
  if (stock === undefined) {
    expect(res.getBody()).not.to.have.property("availableQuantity");
  } else {
    expect(res.getBody()).to.have.property("availableQuantity", stock);
  }
}

function captureCookie(expect, res, bru, path, variable) {
  const header = res.getHeader("set-cookie");
  const cookie = Array.isArray(header) ? header[0] : header;
  const cookieName = path === "/" ? "dagantara_cart" : "dagantara_cart_" + path.slice(1);
  const segments = String(cookie).split(/;\s*/);
  // Assert shape without printing the marker in test failures or reports.
  expect(new RegExp("^" + cookieName + "=[A-Za-z0-9_-]{43}$").test(segments[0])).to.equal(true);
  expect(segments).to.include("Path=" + path);
  const attrs = segments.slice(1);
  expect(attrs).to.include("HttpOnly");
  expect(attrs).to.include("SameSite=Lax");
  expect(attrs.some(attribute => attribute.toLowerCase().startsWith("domain="))).to.equal(false);
  const maxAge = attrs.find(attribute => attribute.startsWith("Max-Age="));
  expect(Number(maxAge?.split("=")[1])).to.be.greaterThan(7 * 24 * 60 * 60);
  expect(attrs.includes("Secure")).to.equal(bru.getEnvVar("baseUrl").startsWith("https:"));
  bru.setVar(variable, segments[0].split("=")[1]);
}

module.exports = { item, expectCart, expectProblem, captureCookie };
