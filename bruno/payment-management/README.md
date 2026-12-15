# PAY-API: manual transfer and payment verification

Scenarios target the Order access and payment lock APIs described in [PAY-SPEC](../../docs/specs/payment-management.md), [ORD-SPEC](../../docs/specs/order-management.md), and [TX-CONTRACT](../../docs/specs/transaction-contract.md). Do not run against a shared development database; use the isolated `pay` database and `baseUrl` pointing at the backend connected to it.

The Order API is being integrated separately. Payment proof submission, buyer read, review, approval, and tenant boundary assertions remain blocked until its `OrderAccessService` and `OrderPaymentLockService` are present; the scenarios below define the intended HTTP acceptance points and must be wired to the agreed routes after that commit.

`17-payment-management.sql` creates tenant-scoped instructions, immutable order charge/proof metadata, and seeds `payments.verify` for tenant admins and the legacy platform superadmin. Proof file bytes belong in the private `APP_PAYMENT_PROOF_DIRECTORY`; no public URL is stored or returned. Checkout/Order reads instructions with `PaymentRepository.instructions(tenantId)` at checkout and snapshots them into `orders.transfer_instructions`; Payment never changes that configuration. The payment row must use the order's immutable currency and total snapshot. `order_payments` has a composite FK to `orders(tenant_id,id)` and therefore migration 16 must run first.

## PAY-AT mapping

| Spec case | Bruno assertion planned |
| --- | --- |
| PAY-AT-01 | Checkout response offers only manual transfer; charge remains the checkout total after catalog edits. |
| PAY-AT-02 | Valid guest proof accepted; response contains status only; order remains pending and no stock movement occurs. |
| PAY-AT-03 | Authorized reviewer supplies a reason; guest sees the reason and replaces proof; pending order and reservation remain. |
| PAY-AT-04/05 | Approval with a committable reservation transitions once; approval failure leaves order and stock unchanged. |
| PAY-AT-06 | Cancellation waits for proof review; concurrency yields one order transition. |
| PAY-AT-07 | Missing/foreign guest token, staff without review permission, and another tenant's order are denied without leaking proof or changing state. |

The HTTP cases cannot be executed until checkout/order routes and the isolated `pay` DB integration fixture are available.
