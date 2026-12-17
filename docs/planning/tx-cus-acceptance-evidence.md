# TX-AT and CUS-AT acceptance evidence

## Outcome

**Acceptance passed.** The global bru command is not installed, but the repository documented invocation npm exec --yes --package=@usebruno/cli -- bru ... works. Targeted Bruno folders and PostgreSQL-backed Payment, Order, and Shipping harnesses passed sequentially on the local PostgreSQL 16 instance. TX-AT and CUS-AT are complete; no application defects were observed.

## Branch, integration, and local environment

- Started from pushed commit 885f774ed6670e6b647f9d15ed58f6ab4ae15c7f on dev_orca; fetch and fast-forward from origin/dev were current, and the worktree was clean.
- Source review confirms CART-API, CHK-API, ORD-API, INV-RES, PAY-API, and SHP-API are integrated. CheckoutService connects Cart validation, Order creation, Inventory reservation, Shipping quote, and Payment snapshot; migrations 16 and 18 store guest identities and checkout idempotency.
- Used Java 25 and a disposable PostgreSQL 16 instance on 127.0.0.1:15433, with database dagantara_cart_fixture_checkout_tx and the two tenant fixtures. This did not modify the shared PostgreSQL instance.
- The baseline backend used for targeted Bruno cases ran on http://localhost:18084, health UP. PaymentPostgresTest, ShippingPostgresTest, and OrderMigrationPostgresTest each used an isolated schema in the same local PostgreSQL database.
- Redacted reports are outside the repository in %TEMP%/Dagantara/Bruno-Reports. The report server on 127.0.0.1:9323 returned HTTP 200 for each linked report. Reporter output omits headers and request/response bodies; checks found no credentials, access tokens, or guest identities.

## Per-scenario results

| Scenario / gate | Result | Evidence |
| --- | --- | --- |
| Smoke | Pass, 1 request / 2 tests | [HTML report](http://127.0.0.1:9323/smoke.html) |
| CHK-AT-01, IG-04 and sequential IG-05 | Pass, 9 requests / 9 tests; checkout totals, Order and Payment snapshots, guest access, identical replay, changed-payload conflict, foreign-tenant guest read denial | [HTML report](http://127.0.0.1:9323/checkout-integration.html) |
| CART-AT-06 | Pass, 7 requests / 7 tests; post-quote stock reduction returned 409, cart and attempt state remained unchanged, quantity was corrected, and checkout succeeded | [HTML report](http://127.0.0.1:9323/tx-at-cart06-retry.html) |
| IG-03 final-unit contention | Pass, 5 requests / 5 tests; two tenant A carts submitted concurrently for one available unit, yielding one 200, one 409, and one active reservation line | [HTML report](http://127.0.0.1:9323/tx-at-stock-contention.html) |
| IG-03 reservation lifecycle | Pass, OrderMigrationPostgresTest: 6/6 PostgreSQL tests cover reserve, commit on payment, release on cancellation, expiry, and cancellation after expiry | [Maven report](http://127.0.0.1:9323/orders.OrderMigrationPostgresTest-postgres.txt) |
| IG-04 stale price/rate and snapshots | Pass, 6 requests / 6 tests; stale quote rejected without an attempt, revised quote totals 70,000 item + 3,000 shipping, Order preserves destination and total 73,000, Payment remains 73,000 after catalog/rate changes | [HTML report](http://127.0.0.1:9323/tx-at-stale-price-shipping.html) |
| IG-05 simultaneous idempotency | Pass, 3 requests / 3 tests; concurrent same-cart requests with the same key and payload both returned the same order; PostgreSQL showed one attempt, one order, and one active reservation | [HTML report](http://127.0.0.1:9323/tx-at-same-cart-concurrent.html) |
| IG-06 manual transfer and tenant/payment guards | Pass, PaymentPostgresTest: 6/6 PostgreSQL tests; PAY-AT-02: 3/3, PAY-AT-03: 5/5, PAY-AT-04: 4/4, PAY-AT-05: 3/3, PAY-AT-07: 3/3. Approval committed stock once; expired approval left payment, order, and stock unchanged. | [Maven report](http://127.0.0.1:9323/payment.PaymentPostgresTest-postgres.txt), [PAY-AT-02](http://127.0.0.1:9323/payment-PAY-AT-02-proof-submit.html), [PAY-AT-03](http://127.0.0.1:9323/payment-PAY-AT-03-review-and-resubmit.html), [PAY-AT-04](http://127.0.0.1:9323/payment-PAY-AT-04-approve.html), [PAY-AT-05](http://127.0.0.1:9323/payment-PAY-AT-05-expired-inventory-reservation.html), [PAY-AT-07](http://127.0.0.1:9323/payment-PAY-AT-07-access-denials.html) |
| IG-07 shipping and fulfillment isolation | Pass, ShippingPostgresTest: 8/8 PostgreSQL tests; SHP-AT-01: 23/23 Bruno requests cover tenant-specific quote/config, foreign and limited-staff denials, READY_TO_SHIP → SHIPPED → RECEIVED, replay, and guest access | [Maven report](http://127.0.0.1:9323/shipping.ShippingPostgresTest-postgres.txt), [HTML report](http://127.0.0.1:9323/shipping-SHP-AT-01.html) |
| CM-AT-01 | Pass, 4 requests / 4 tests; guest checked out two Arabika units without login and read the saved identity/order | [HTML report](http://127.0.0.1:9323/cus-at-01.html) |
| CM-AT-02 | Pass, 2 requests / 2 tests; valid tenant A cart token submitted to configured tenant B was rejected with 404, order counts remained unchanged, and no attempt was stored | [HTML report](http://127.0.0.1:9323/cus-at-02-final.html) |
| CM-AT-03 | Pass, 9 requests / 9 tests; two tenant A guest orders reused a phone, retained different names, and the first guest token could not open the second order | [HTML report](http://127.0.0.1:9323/cus-at-03.html) |

The TX-AT and CUS-AT requirements are satisfied. The initial broad collection command npm exec --yes --package=@usebruno/cli -- bru run --env Local remains a failed, excluded attempt: it selected 513 requests across unrelated suites before their fixtures and the default backend were ready, and ran zero tests. Targeted scenarios ran separately and sequentially.

## Verification commands

From backend/, with database passwords supplied only through process environment variables:

    .\mvnw.cmd -B -ntp '-Dtest=PaymentPostgresTest' test
    .\mvnw.cmd -B -ntp '-Dtest=ShippingPostgresTest' test
    .\mvnw.cmd -B -ntp '-Dtest=OrderMigrationPostgresTest' test

Payment used PAY_TEST_DB_URL, PAY_TEST_DB_USERNAME, PAY_TEST_DB_PASSWORD, PAY_BRUNO_NODE, and PAY_BRUNO_CLI. Shipping used SHP_TEST_DB_URL, SHP_TEST_DB_USERNAME, SHP_TEST_DB_PASSWORD, SHP_BRUNO_NODE, and SHP_BRUNO_CLI. Order used ORD_TEST_DB_URL, ORD_TEST_DB_USERNAME, and ORD_TEST_DB_PASSWORD.

Targeted Bruno folders ran from bruno/ with:

    npm exec --yes --package=@usebruno/cli -- bru run <scenario> --env Local --env-var baseUrl=http://localhost:18084 --sandbox developer --reporter-html <temp-report> --reporter-json <temp-json> --reporter-skip-all-headers --reporter-skip-body

Every linked report returned HTTP 200 from the local report server. Reports omit headers and request/response bodies; checks found no credentials, access tokens, or guest identities.

## Setup errors and reruns

- The global bru command was unavailable, but npm exec downloaded and ran Bruno CLI 4.4.0.
- The broad collection run failed because it included unrelated fixtures and the default backend URL was not listening; it is excluded from the acceptance results.
- The first CART-AT-06 attempt without --sandbox developer could not load node:child_process in Bruno's default sandbox. The stock mutation did not execute, so state expectations failed. With the documented developer sandbox, the stock mutation ran and all seven requests passed.
- The first CM-AT-02 attempt used Arabika after earlier runs exhausted available quantity; cart setup returned 409. The case switched to tenant A Robusta 250 g, and the final run passed with database order-count postconditions.
- One initial Payment Maven launch used an invalid guessed JAVA_HOME and stopped before tests. The corrected launch used the active JDK 25 and all six Payment tests passed.
- No feature defect was reproduced.

TX-AT and CUS-AT are complete. The linked reports are ready for review.