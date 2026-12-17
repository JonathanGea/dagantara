# Integrated TX and customer acceptance cases

These scenarios run against the local backend and a disposable PostgreSQL database loaded with migrations 01â€“18, `cart-management/fixture.sql`, and `checkout-management/fixture.sql`. They require two tenants with a valid shipping origin/rate and manual transfer instructions; tenant B setup in `checkout-management/fixture.sql` is included so the CM-AT-02 rejection cannot pass merely because tenant B is unconfigured. The Cart fixture maps `/cart-gayo` and `/cart-gayo-second` to tenant A and `/cart-toko-b` to tenant B. Use a fresh database for repeatable run counts.

Run from `bruno/`, sequentially, so each flow owns its fixture state. The local PostgreSQL variables are consumed by the CART-AT-06 fixture mutation and CM-AT-02 final state checks. Do not place database passwords in command arguments.

```powershell
$reportDir = Join-Path $env:TEMP 'Dagantara/Bruno-Reports'
New-Item -ItemType Directory -Path $reportDir -Force | Out-Null
$common = @('--env', 'Local', '--env-var', 'baseUrl=http://localhost:18084',
  '--sandbox', 'developer', '--reporter-skip-all-headers', '--reporter-skip-body')
npm exec --yes --package=@usebruno/cli -- bru run smoke @common --reporter-html (Join-Path $reportDir 'smoke.html') --reporter-json (Join-Path $reportDir 'smoke.json')
npm exec --yes --package=@usebruno/cli -- bru run checkout-management/CHK-AT-01-submit-and-replay @common --reporter-html (Join-Path $reportDir 'checkout.html') --reporter-json (Join-Path $reportDir 'checkout.json')
npm exec --yes --package=@usebruno/cli -- bru run customer-transaction-acceptance/TX-AT-01-cart-revalidation @common --reporter-html (Join-Path $reportDir 'tx-cart06.html') --reporter-json (Join-Path $reportDir 'tx-cart06.json')
npm exec --yes --package=@usebruno/cli -- bru run customer-transaction-acceptance/TX-AT-02-stock-contention @common --reporter-html (Join-Path $reportDir 'tx-contention.html') --reporter-json (Join-Path $reportDir 'tx-contention.json')
npm exec --yes --package=@usebruno/cli -- bru run customer-transaction-acceptance/TX-AT-03-same-cart-concurrent-replay @common --reporter-html (Join-Path $reportDir 'tx-same-cart.html') --reporter-json (Join-Path $reportDir 'tx-same-cart.json')
npm exec --yes --package=@usebruno/cli -- bru run customer-transaction-acceptance/TX-AT-04-stale-price-shipping-quote @common --reporter-html (Join-Path $reportDir 'tx-stale-quote.html') --reporter-json (Join-Path $reportDir 'tx-stale-quote.json')
npm exec --yes --package=@usebruno/cli -- bru run customer-transaction-acceptance/CUS-AT-01-guest-checkout @common --reporter-html (Join-Path $reportDir 'cus-at-01.html') --reporter-json (Join-Path $reportDir 'cus-at-01.json')
npm exec --yes --package=@usebruno/cli -- bru run customer-transaction-acceptance/CUS-AT-02-cross-tenant-cart @common --reporter-html (Join-Path $reportDir 'cus-at-02.html') --reporter-json (Join-Path $reportDir 'cus-at-02.json')
npm exec --yes --package=@usebruno/cli -- bru run customer-transaction-acceptance/CUS-AT-03-reused-phone-per-order @common --reporter-html (Join-Path $reportDir 'cus-at-03.html') --reporter-json (Join-Path $reportDir 'cus-at-03.json')
```

`TX-AT-01-cart-revalidation` performs an isolated stock adjustment after quote, asserts checkout rejection and an unchanged cart with no checkout attempt, then reduces quantity and successfully submits. `CUS-AT-02` passes a valid tenant A cart token under tenant B's scoped cookie name and verifies both tenant order counts and the idempotency table remain unchanged. `CUS-AT-03` uses two tenant A storefront paths for distinct guest carts, then verifies the names/phone remain attached to their respective orders and the first guest token cannot open the second order.

For outcomes and scenario evidence, see [TX-AT and CUS-AT evidence](../../docs/planning/tx-cus-acceptance-evidence.md).

TX-AT-02-stock-contention concurrently submits two carts for the final unit and verifies the winning reservation. TX-AT-03-same-cart-concurrent-replay submits the same cart, key, and body twice and verifies both responses resolve to one order and one reservation. TX-AT-04-stale-price-shipping-quote changes catalog price and shipping rate after quoting, verifies the old confirmation is rejected without an attempt, then confirms the new total and checks Payment still uses the order amount after later price/rate changes. Run PaymentPostgresTest, ShippingPostgresTest, and OrderMigrationPostgresTest sequentially against the same local PostgreSQL database to verify proof review, approval and expiry, fulfillment isolation, and reservation commit, release, and expiry lifecycle.
