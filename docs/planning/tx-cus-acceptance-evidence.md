# TX-AT and CUS-AT acceptance attempt

## Outcome

**Partial acceptance.** The global `bru` command was unavailable, but the repository documented invocation worked: `npm exec --yes --package=@usebruno/cli -- bru ...`. A first broad `npm exec --yes --package=@usebruno/cli -- bru run --env Local` traversed the entire collection (513 requests), failed on unrelated unconfigured fixtures and a backend not yet started, and ran 0 assertions; it is not treated as smoke or acceptance evidence. After preparing an isolated database and backend, targeted smoke, Checkout, CART-AT-06, and all three CM-AT cases were run sequentially. `CUS-AT` passes; `TX-AT` remains incomplete and unchecked because transaction contention races, payment verification/rejection, and shipping fulfillment are not covered by the targeted runs.

## Branch and integration review

- Before verification, `dev_orca` was at pushed commit `11a3f44c6388a6c1b796c9b81f2c71c7a9c039eb`, already fast-forwarded from `origin/dev` to `bca84f23b3e4078e1cf56428af7f560eafbba820`. The worktree was clean before adding this acceptance work.
- Source inspection confirms the requested integrations are present: Cart API in `modules/cart/controller/CartController.java`; Checkout API in `modules/checkout/controller/CheckoutController.java` and `CheckoutService.java`; Order API in `modules/orders/controller/OrderController.java` and `OrderCreationService.java`; Inventory reservation in `modules/inventory/service/InventoryReservationService.java`; Payment API in `modules/payment/controller/PaymentController.java`; and Shipping quote/fulfillment in `modules/shipping/controller/ShippingQuoteController.java` and `ShippingFulfillmentController.java`.
- The integration path is explicit in code: `CheckoutService` invokes `OrderCreationService`, inventory reservation, Shipping quote, and payment snapshot. Migration `18-checkout-management.sql` adds tenant/cart idempotency records; migration `16-order-management.sql` stores buyer name and phone per order. This establishes implementation availability only, not acceptance pass status.
- Java 25 was used. A disposable PostgreSQL 16 instance was created at `127.0.0.1:15433` under `%LOCALAPPDATA%\Dagantara-TX-CUS`, with fixture database `dagantara_cart_fixture_checkout_tx`; the shared PostgreSQL instance was not changed. Backend PID 33216 served the fixture database at `http://localhost:18084` and reported health `UP`.
- The redacted HTML and JSON reports are outside the repository in `%TEMP%\Dagantara\Bruno-Reports`; the existing local report server returns HTTP 200 on `127.0.0.1:9323`. Reporter output was checked to ensure headers, bodies, guest tokens, and the test guest identities were absent.

## Per-scenario status

| Scenario | Result | Evidence |
| --- | --- | --- |
| Smoke | Pass, 1 request / 2 tests | [HTML report](http://127.0.0.1:9323/smoke.html) |
| CHK-AT-01 / IG-04, IG-05 | Pass, 9 requests / 9 tests; guest checkout totals, order/payment snapshot, guest access, same-key replay, conflicting replay, and foreign-tenant guest read denial | [HTML report](http://127.0.0.1:9323/checkout-integration.html) |
| CART-AT-06 | Pass, 7 requests / 7 tests; stock reduced after quote, submit rejected `409`, cart remains unchanged and insufficient, no checkout attempt row, quantity corrected, new quote confirmed, order succeeds | [HTML report](http://127.0.0.1:9323/tx-at-cart06-retry.html) |
| CM-AT-01 | Pass, 4 requests / 4 tests; guest adds two Arabika units, quotes 170,000 IDR, checks out without login, and reads the same identity/order | [HTML report](http://127.0.0.1:9323/cus-at-01.html) |
| CM-AT-02 | Pass, 2 requests / 2 tests; valid tenant A token is submitted to a fully configured tenant B, returns `404`, and database checks prove tenant A/B order counts are unchanged and no checkout attempt was stored | [HTML report](http://127.0.0.1:9323/cus-at-02-final.html) |
| CM-AT-03 | Pass, 9 requests / 9 tests; two guest orders on distinct tenant A paths reuse a phone, retain different names, and the first guest token cannot open the second order | [HTML report](http://127.0.0.1:9323/cus-at-03.html) |

Not run: IG-03 concurrent checkout contention and complete reservation lifecycle; the concurrency portion of IG-05; IG-06 manual transfer proof review/approval/rejection and resulting stock transitions; and IG-07 tenant-isolated shipping quote and fulfillment transitions. The successful checkout cases prove initial stock holds and snapshots, not the omitted contention/payment/shipping transitions. A broad full-collection run also failed before acceptance (0 assertions) because unrelated suites lacked their own environment and the backend was not yet listening; it is excluded from the pass evidence.

### Setup failures and reruns

- Broad command `npm exec --yes --package=@usebruno/cli -- bru run --env Local` from `bruno/`: **fail before acceptance**; 513 requests failed and 0/0 tests ran. The collection-wide default included unrelated suites and the default backend target was not listening. Subsequent runs selected smoke and acceptance folders with `baseUrl=http://localhost:18084`.
- First CART-AT-06 attempt without `--sandbox developer`: the pre-request stock mutation failed with `Cannot find module node:child_process`; expected `409`/insufficient stock, actual stock remained unchanged and the request proceeded to `200`. This was a fixture setup failure, not an application assertion. Rerunning with the repository's documented developer sandbox executed the stock adjustment and all seven requests passed.
- First CM-AT-02 attempt after CART-AT-06 used Arabika, whose remaining stock was zero after previous successful holds; setup `PUT` expected `200`, actual `409`. The fixture case was adjusted to use tenant A's Robusta 250 g variant, which had available stock, and rerun with database postcondition checks; both requests passed.

Added the two-tenant Checkout setup and repeatable CM-AT-01 through CM-AT-03 and CART-AT-06 Bruno folders under `bruno/customer-transaction-acceptance/`. The fixture gives tenant B valid shipping and payment settings, and a second tenant A path provides an independent guest cart while preserving tenant ownership. TX-AT remains unchecked until contention races, payment review outcomes, and shipping fulfillment are run.

## Required next step

Complete the missing transaction contention, payment review, and shipping fulfillment acceptance coverage against this isolated fixture or an equivalent fresh two-tenant database. Use sequential `npm exec --yes --package=@usebruno/cli -- bru run ... --env Local` invocations from `bruno/` and add redacted HTML/JSON reports for each run before checking TX-AT.
