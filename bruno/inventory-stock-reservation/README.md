# Inventory stock reservation acceptance

Tracks `INV-RES-AT-01` through `INV-RES-AT-06` from `docs/specs/inventory-stock-reservation.md`.

Checkout and Order endpoints do not exist in this branch. This folder records the required HTTP assertions and can be wired to the agreed Order API when it is available; do not run against a shared development database. Backend PostgreSQL coverage for hold, release, commit, expiry state, insufficient stock, tenant scoping, and correction-under-hold is in `InventoryPostgresTest.invResAt01To06HoldReleaseCommitExpiryAndTenantIsolation`.

## HTTP assertions to wire with ORD-API

- `INV-RES-AT-01`: checkout valid multi-variant cart -> one `PENDING_PAYMENT` order, expires at server-created time + 24h; retry same key/body returns same order and deadline; competing cart missing stock returns `409` with no order/reservation.
- `INV-RES-AT-02`: proof upload/revision/resubmission preserve deadline; at `expiresAt`, available stock includes the released units, order remains pending payment, response indicates `RESERVATION_EXPIRED`, approval fails, and authorized reads show `Reservasi kedaluwarsa`.
- `INV-RES-AT-03`: active approval commits once; proof review in progress blocks cancellation; valid cancellation releases once; after expiry cancellation changes order status without a second release.
- `INV-RES-AT-04`: two different carts racing for final unit yield exactly one success and one insufficient-stock conflict.
- `INV-RES-AT-05`: approval/cancellation/expiry races produce one final reservation outcome; a lock wait crossing expiry makes commit fail.
- `INV-RES-AT-06`: with 5 on hand and 4 held, correction to 3 is `409`, leaving balance 5 and available 1; tenant B cannot see or mutate A's reservation/order.

The Order expiry worker must consume `InventoryReservationService.expiredCandidates(limit)` as hints, lock Order first, then call `expireLockedOrder(tenantId, orderId)` in the same transaction. Inventory has no background expiry worker.
