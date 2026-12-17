# TX-AT and CUS-AT acceptance attempt

## Outcome

**Not run — blocked before scenario execution.** On 2026-12-17, the required command `bru run --env Local` from `bruno/` returned PowerShell `CommandNotFoundException`: `bru` is not recognized as a cmdlet, function, script file, or operable program. No HTTP requests, acceptance assertions, scenario outcomes, or HTML reports were produced; TX-AT and CUS-AT remain unchecked. The repository skill `.agents/skills/bruno-api-testing/SKILL.md` was available and followed for the attempted command and reporting requirements.

## Branch and integration review

- Before verification, `dev_orca` was fast-forwarded from `origin/dev` to `bca84f23b3e4078e1cf56428af7f560eafbba820`. The worktree was clean (`git status --short --branch` showed `## dev_orca...origin/dev_orca [ahead 1]`).
- Source inspection confirms the requested integrations are present: Cart API in `modules/cart/controller/CartController.java`; Checkout API in `modules/checkout/controller/CheckoutController.java` and `CheckoutService.java`; Order API in `modules/orders/controller/OrderController.java` and `OrderCreationService.java`; Inventory reservation in `modules/inventory/service/InventoryReservationService.java`; Payment API in `modules/payment/controller/PaymentController.java`; and Shipping quote/fulfillment in `modules/shipping/controller/ShippingQuoteController.java` and `ShippingFulfillmentController.java`.
- The integration path is explicit in code: `CheckoutService` invokes `OrderCreationService`, inventory reservation, Shipping quote, and payment snapshot. Migration `18-checkout-management.sql` adds tenant/cart idempotency records; migration `16-order-management.sql` stores buyer name and phone per order. This establishes implementation availability only, not acceptance pass status.
- Local Java 25 and a running local PostgreSQL 16 Windows service were present. No acceptance database was created or modified because Bruno was unavailable and no scenario could be executed.

## Per-scenario status

All requested cases are **not run**, rather than passed or failed: CART-AT-06; IG-03 inventory contention and reservation lifecycle; IG-04 server-side totals and order snapshots; IG-05 duplicate checkout/idempotency; IG-06 manual payment verification and unpaid/rejected state; IG-07 shipping/fulfillment tenant isolation; CM-AT-01 guest purchase; CM-AT-02 cross-tenant cart denial; and CM-AT-03 per-order guest identity persistence for reused phone numbers.

The tracked Bruno Checkout collection contains a one-tenant fixture (`cart-management/fixture.sql` plus `checkout-management/fixture.sql`) and CHK-AT-01 submission/replay cases. It does not provide the requested complete two-tenant integrated cases for CM-AT-02, reused-phone identity persistence, or the full TX-AT set. Those missing acceptance scenarios have not been added or represented as passing.

## Required next step

Install or expose the Bruno CLI version used by the repository, then run the exact command `bru run --env Local` from `bruno/`. Prepare a disposable PostgreSQL acceptance database with both tenant fixtures and a backend pointed at that database; add and execute repeatable two-tenant cases for the missing coverage, then record each actual result and generate redacted per-run HTML reports as required by `.agents/skills/bruno-api-testing/SKILL.md`.
