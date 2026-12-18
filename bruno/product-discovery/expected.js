// Expected cards for the products seeded in fixture.sql.
const cards = {
  arabikaA: card("001", "Kopi Arabika Gayo", 85000),
  biji: card("002", "Biji Arabika 250 g", 72000),
  tehGayo: card("003", "Teh Gayo", 43000),
  arabikaB: card("005", "Kopi Arabika Gayo", 92000),
  tieFirst: card("006", "Séri Spesial", 54000),
  tieSecond: card("007", "Séri Spesial", 55000)
};

function card(suffix, name, priceIdr) {
  return { id: "d4000000-0000-4000-8000-000000000" + suffix, name, priceIdr, imageUrl: null,
    availability: "OUT_OF_STOCK" };
}

function expectPage(expect, res, expectedCards, { totalElements = expectedCards.length, page = 0, size = 20 } = {}) {
  const totalPages = Math.ceil(totalElements / size);
  expect(res.getStatus()).to.equal(200);
  expect(res.getBody()).to.deep.equal({
    success: true,
    message: "Products",
    data: expectedCards,
    meta: { page, size, totalElements, totalPages, first: page === 0, last: page + 1 >= totalPages }
  });
}

function expectNotFound(expect, res) {
  expect(res.getStatus()).to.equal(404);
  expect(res.getBody()).to.include({ status: 404, errorCode: "NOT_FOUND" });
}

module.exports = { cards, expectPage, expectNotFound };
