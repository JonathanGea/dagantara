# PAY-API: manual transfer and payment verification

Scenarios target the Order access and payment lock APIs described in [PAY-SPEC](../../docs/specs/payment-management.md), [ORD-SPEC](../../docs/specs/order-management.md), and [TX-CONTRACT](../../docs/specs/transaction-contract.md). Do not run against a shared development database; use the isolated `pay` database and `baseUrl` pointing at the backend connected to it.

The HTTP cases are in the `PAY-AT-*` folders. They require an isolated `pay` database, a ready order with active reservation, reviewer and limited staff tokens, guest access tokens, and an image file path supplied as Bruno variables. A checkout fixture must create a Payment snapshot together with the Order.

`17-payment-management.sql` creates tenant-scoped instructions, immutable order charge/proof metadata, and seeds `payments.verify` for existing tenant admins. New roles receive it through `TenantPermission.CODES`. Proof file bytes belong in the private `APP_PAYMENT_PROOF_DIRECTORY`; no public URL is stored or returned. Checkout reads instructions through `PaymentInstructionsService.forCheckout(UUID tenantId)` and snapshots them into Order as a JSON object with `bankName`, `accountNumber`, and `accountHolder`. Checkout calls `PaymentService.snapshot(UUID tenantId, UUID orderId, String currency, long amount, String transferInstructionsJson)` inside its outer transaction after `OrderCreationService.create`. Payment never changes operational account instructions. The payment row uses the order's immutable currency and total snapshot. `order_payments` has a composite FK to `orders(tenant_id,id)` and therefore migration 16 must run first.

Run each scenario folder from `bruno/` with `bru run payment-management/PAY-AT-02-proof-submit --env Local --env-var shopSlug=<slug> --env-var orderId=<pending-order-id> --env-var proofPath=<local-image>`. Set `DAGANTARA_TEST_PAYMENT_BUYER_ACCESS`, `DAGANTARA_TEST_PAYMENT_REVIEWER_ACCESS`, and `DAGANTARA_TEST_PAYMENT_LIMITED_ACCESS` in the process environment before running; scenario scripts read those values without placing tokens in CLI arguments. Use the redacted HTML reporter options in the Bruno skill for every run.

## PAY-AT mapping

| Spec case | Bruno assertion planned |
| --- | --- |
| PAY-AT-01 | Checkout response offers only manual transfer; charge remains the checkout total after catalog edits. CHK route is not part of this task's available integration. |
| PAY-AT-02 | Bruno verifies image submission, absence of public proof URL, payment's total/instruction snapshot, and that Order remains pending. Stock-effect assertion is not observable in the current Order/Inventory projection. |
| PAY-AT-03 | Bruno verifies authorized correction request, guest-visible reason, pending Order, corrected image reupload, and pending proof status. |
| PAY-AT-04 | Bruno approves and retries approval; the PostgreSQL harness verifies one `PAYMENT_APPROVED` history row, one committed reservation, and a single-unit stock decrement. |
| PAY-AT-05 | Bruno rejects approval after the Inventory reservation expires; the PostgreSQL harness checks order/payment state and stock remain unchanged. |
| PAY-AT-06 | Covered by Order cancellation API and Order lock; no Bruno race run yet. |
| PAY-AT-07 | Bruno verifies limited staff and foreign guest denial plus unchanged proof state. |

The opt-in backend test `PaymentPostgresTest` creates an isolated schema, runs migrations 01–17 (including Inventory migration 15 before Order migration 16), and starts a backend against it. Set `PAY_TEST_DB_URL`, `PAY_TEST_DB_USERNAME`, `PAY_TEST_DB_PASSWORD`, `PAY_BRUNO_NODE`, and `PAY_BRUNO_CLI` to enable its Bruno cases; CLI credentials are passed as process environment variables and reports omit headers and bodies. The harness runs PAY-AT-02/03/04/05/07, and separately checks direct-host Payment GET and proof POST routes; PAY-AT-01 remains owned by Checkout and PAY-AT-06 cancellation races remain owned by Order.
