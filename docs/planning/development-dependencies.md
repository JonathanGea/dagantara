# Development Dependencies & Parallel Workstreams

> **Status: proposed execution plan.** This is an orchestration guide, not approval to implement unspecified features. Refer to each module specification for binding requirements. **P0** denotes MVP priority, not a strict sequential implementation order.

## Module Overview

This plan records interface contracts, integration gates, and workstream ownership. Approved module specifications define business behavior, UI navigation, and data models. Tenant isolation and server-side validation apply across workstreams.

## Prasyarat untuk todo

ID di bagian ini mengikuti [Progres Modul](progress.md). Pekerjaan dapat diambil setelah semua prasyarat mulai pada barisnya terpenuhi. Baris Implementasi juga memakai hasil dari baris Dokumen yang terkait. Pekerjaan yang membutuhkan kontrak dapat dimulai setelah kontraknya selesai disepakati. Untuk penerimaan terintegrasi, gunakan implementasi upstream yang sudah tersedia di branch kerja. Detail keputusan bisnis tetap dicatat di spec terkait.

### Pekerjaan awal MVP

| Todo | Prasyarat mulai |
| --- | --- |
| PD-API | Kontrak publikasi dan katalog publik dari Product Management serta status varian dari Inventory v1 tersedia. |
| CART-API | Pemetaan tenant, produk dan varian publik, saldo stok, [DEP-02](#dep-02-cart-item-availability), serta [DEP-04](#dep-04-guest-checkout-and-customer-identity) tersedia. DEP-07 berlaku pada snapshot harga di transaksi. |
| CHK-DATA | Kebijakan tamu CM-01 sampai CM-03 dan validasi item CART-06 sudah disetujui. Pembahasan data wajib dapat berjalan sambil API Cart dikerjakan. |
| FE-SMOKE | Workspace 0A dan proxy dev ketiga aplikasi tersedia. Penyiapan PostgreSQL dan Spring Boot lokal termasuk dalam pekerjaan ini. |

### Kontrak dan API transaksi

| Todo | Prasyarat mulai |
| --- | --- |
| TX-CONTRACT | CHK-DATA. Sepakati kontrak bersama untuk Order, Payment, Shipping, dan Inventory. Tetapkan tanggung jawab pemeriksaan akses pesanan, kapan stok ditahan, serta hasil verifikasi pembayaran yang mengubah status pesanan dan memicu pelepasan atau komit reservasi. Rujuk [DEP-03, DEP-06, dan DEP-07](#open-decisions--blockers). |
| ADR-SPEC | CHK-DATA. Sepakati data alamat tujuan untuk Checkout dan snapshot Order, serta data asal minimum bersama Shipping untuk [DEP-05](#open-decisions--blockers). |
| PAY-SPEC | TX-CONTRACT. Hubungkan bukti transfer dan hasil verifikasi dengan pemicu perubahan status pesanan dan reservasi yang telah disepakati. |
| SHP-SPEC | TX-CONTRACT dan ADR-SPEC. Hubungkan biaya dan metode pengiriman dengan alamat dan status Order. |
| INV-RES-SPEC | TX-CONTRACT dan PAY-SPEC. Rinci durasi, kedaluwarsa, serta aturan tahan, lepas, dan komit berdasarkan pemicu transaksi dan hasil verifikasi yang disepakati. |
| ORD-SPEC | TX-CONTRACT, ADR-SPEC, PAY-SPEC, SHP-SPEC, dan INV-RES-SPEC. Tetapkan transisi, snapshot, izin pembacaan staf, dan cara pembeli tamu mengakses kembali pesanannya. |
| CHK-SPEC | ORD-SPEC, PAY-SPEC, dan SHP-SPEC. Kontrak Order membawa hasil CHK-DATA, ADR-SPEC, dan INV-RES-SPEC. |
| PAY-API | PAY-SPEC dan INV-RES-SPEC. Kontrak Order dari TX-CONTRACT tersedia. |
| SHP-API | SHP-SPEC. Kontrak Order dan alamat dari TX-CONTRACT serta ADR-SPEC tersedia. |
| INV-RES | INV-RES-SPEC. Gunakan identitas varian dan saldo Inventory yang sudah ada. |
| ORD-API | ORD-SPEC. Gunakan kontrak reservasi serta kontrak pembuatan dan pembacaan pesanan yang disetujui. |
| CHK-API | CHK-SPEC dan CART-API. Mulai terhadap kontrak Order, Payment, dan Shipping yang disetujui. |
| TX-AT | CART-API, CHK-API, ORD-API, INV-RES, PAY-API, dan SHP-API telah terintegrasi. Jalankan CART-AT-06 dan [IG-03 sampai IG-07](#integration-gates--acceptance-scenarios) pada backend. |
| CUS-AT | Cart, Checkout, dan Order sudah terintegrasi dan Checkout dapat membuat pesanan dengan pilihan bayar dan kirim yang disetujui. Jalankan CM-AT-01 sampai CM-AT-03 dalam tahap penerimaan backend yang sama dengan TX-AT. |

ADR-SPEC menetapkan tanggung jawab modul atas alamat. Pekerjaan implementasinya dilacak melalui Checkout, Order, dan Shipping sesuai cakupan yang disetujui. PAY-API dan SHP-API dapat berjalan paralel dengan ORD-API setelah prasyarat masing-masing terpenuhi. CHK-API dan ORD-API dapat berjalan paralel setelah kontrak bersama stabil dan API Cart tersedia.

### Fondasi dan integrasi frontend

Rencana proyek menempatkan fase fitur frontend setelah backend MVP pada cakupan yang disepakati. Fase ini dibuka setelah PD-API, TX-AT, dan CUS-AT selesai. Bootstrap 0A, prototipe Tenant Admin, tema yang sudah tersedia, dan verifikasi koneksi lokal dapat dipakai untuk menyiapkan fase tersebut.

| Todo | Prasyarat mulai |
| --- | --- |
| 0B | Fase frontend dibuka dan 0A tersedia. Gunakan kontrak domain serta prefiks toko dari User Management, Product Management, dan Tenant Management. |
| 0C | Fase frontend dibuka. Kontrak User Management dan prototipe Tenant Admin tersedia. Review dapat berjalan paralel dengan 0B. |
| ADMIN-ACCESS-SPEC | Fase frontend dibuka. Gunakan kontrak login dan aturan permission efektif dari User Management. Pembahasan bisa berjalan bersamaan dengan 0B dan 0C. |
| ADMIN-ACCESS-DATA | ADMIN-ACCESS-SPEC dan backend User Management. Verifikasi sumber yang ada dan terapkan perubahan sesuai kontrak jika diperlukan. |
| 1A, 1B | 0B dan 0C. Review layout dapat berjalan paralel untuk kedua aplikasi admin. |
| SF-SPEC | Fase frontend dibuka. Halaman publik yang tersedia, Store Settings, dan kontrak Discovery menjadi acuan. |
| 1C | 0B dan SF-SPEC. Review layout publik memakai konteks toko, navigasi, dan identitas publik yang disepakati. |
| UI-PA-ACCESS | 1A, FE-SMOKE, ADMIN-ACCESS-DATA, dan backend User Management. |
| UI-TA-ACCESS | 1B, FE-SMOKE, ADMIN-ACCESS-DATA, dan backend User Management. |
| UI-PA-ACCOUNTS | UI-PA-ACCESS dan kontrak operator, role platform, serta Help Center dari tiket User Management. |
| UI-TA-ACCOUNTS | UI-TA-ACCESS dan kontrak akun serta role tenant dari tiket User Management. |
| UI-ONBOARD | UI-PA-ACCESS dan User 02. Gunakan konteks domain Dagantara untuk pengajuan publik. |
| UI-TENANTS | UI-PA-ACCESS dan backend Tenant Management. |
| UI-SKU-PATTERN | 1B dan kontrak produk, varian, serta SKU dari Product Management dan Inventory. [Catatan Desain UI — Pemilihan produk, varian, dan SKU](../design-notes/tenant-admin-sku-selection.md). |
| UI-CATALOG, UI-INVENTORY | UI-TA-ACCESS dan UI-SKU-PATTERN. Gunakan [catatan pola pemilihan SKU](../design-notes/tenant-admin-sku-selection.md). Integrasi katalog dan stok dapat berjalan paralel terhadap API masing-masing. |
| UI-IDENTITY | UI-TA-ACCESS dan backend Store Settings. Gunakan halaman publik yang tersedia untuk memeriksa hasil. |
| SF-DATA | SF-SPEC serta backend Store Settings, Product Management, dan Inventory. Siapkan sumber data identitas dan ketersediaan sesuai kontrak yang disetujui. |
| SF-UI | 1C, FE-SMOKE, SF-DATA, dan kontrak daftar serta detail produk publik. |
| PD-CATEGORIES | Fase frontend dibuka. Gunakan aturan kategori publik dari spec Discovery sebagai dasar kontrak. Pembahasan dapat berjalan paralel dengan review layout. |
| PD-CATEGORIES-DATA | PD-CATEGORIES dan PD-API. Verifikasi sumber yang ada dan terapkan perubahan sesuai kontrak jika diperlukan. |
| PD-UI | SF-UI, PD-API, dan PD-CATEGORIES-DATA. |
| UI-CART | SF-UI dan CART-API. |
| UI-CHECKOUT | UI-CART, TX-AT, dan CUS-AT. Gunakan kontrak Checkout, alamat, pilihan bayar dan kirim, serta konfirmasi Order. |
| UI-ORDER | UI-CHECKOUT, UI-TA-ACCESS, dan ORD-API. Gunakan kontrak akses staf dan pembeli tamu untuk menyiapkan halaman pesanan. |
| UI-PAYMENT | UI-ORDER dan PAY-API. |
| UI-SHIPPING | UI-ORDER dan SHP-API. Dapat berjalan paralel dengan UI-PAYMENT. |

### Penerimaan MVP di development

| Todo | Prasyarat mulai |
| --- | --- |
| [MVP-AT](mvp-acceptance.md#alur-pembelian-dan-pemenuhan) | PD-UI, UI-PAYMENT, dan UI-SHIPPING. Jalankan alur pembelian dan pemenuhan di [IG-08](#integration-gates--acceptance-scenarios). |
| [MVP-DEV-AT](mvp-acceptance.md#penerimaan-seluruh-fitur-p0) | MVP-AT, UI-ONBOARD, UI-TENANTS, UI-PA-ACCOUNTS, UI-TA-ACCOUNTS, UI-CATALOG, UI-INVENTORY, dan UI-IDENTITY. Jalankan IG-09 dengan data uji di lingkungan dev dan periksa bukti penerimaan P0, termasuk TX-AT, CUS-AT, dan tema Tenant Admin. |

### Backlog pasca-MVP

Pembahasan draf masuk ke antrean aktif setelah review MVP dan pemilihan prioritas sesuai [roadmap](module-roadmap.md#module-matrix). Gunakan hasil transaksi MVP untuk promosi, pajak, notifikasi, pelaporan, dan pengembalian. Pembahasan Subscription & Billing dimulai dari keputusan apakah Dagantara akan memakai model langganan SaaS. Tambahkan todo implementasi setelah spec dan cakupan dipilih serta disetujui.

## Dependency Semantics

- **Hard:** integration or correctness requires a stable upstream behavior or contract. Once the documented start prerequisites are met, a downstream task can use mocks based on the approved contract. Acceptance requires the real upstream behavior.
- **Soft:** improves the feature but can be deferred or replaced by an explicit MVP fallback.
- **Contract-first:** teams agree on tenant context, IDs, payloads, status transitions and ownership before editing independently.
- **Parallel:** implementation can proceed concurrently if file ownership, contracts, and database boundaries are separated.
- **Not a dependency:** documentation priority or menu ordering does not imply a technical prerequisite.

## Dependency Matrix (P0)

| Module | Hard dependencies for integration | Soft / optional dependencies | Parallel start conditions |
| --- | --- | --- | --- |
| Tenant Management | Platform identity/authorization contract | Domain verification automation | Define tenant ID, domain resolution and lifecycle first |
| User Management | Tenant identity and authorization boundaries for tenant users | Tenant Admin UI | Existing spec may advance against stable tenant contract |
| Product Management | Tenant isolation and product/variant identity contract | Categories/collections UI polish | Can advance alongside tenant setup using agreed tenant ID |
| Store Settings | Tenant identity | Storefront advanced theme editor | Contract for tenant settings and publication |
| Storefront Management (basic) | Tenant resolution, public settings contract | Advanced customization | Start from the frontend phase and the approved layout scope |
| Inventory Management | Tenant, product/variant IDs | Warehouse/multi-location | Variant identity for stock in v1. Reservation integration follows DEP-03. |
| Product Catalog / Discovery | Tenant resolution, published product/variant read contract | Live inventory badge, advanced filtering | Mock public catalog contract; final gate requires real product data |
| Customer Management | Tenant context and guest checkout policy | Buyer accounts and loyalty | [DEP-04](#dep-04-guest-checkout-and-customer-identity) defines guest identity per order |
| Address & Location | Tenant context and order address contract | External geocoding | Shipping address and origin schema agreed |
| Cart Management | Tenant context, product/variant eligibility and current stock quantity | Price snapshot contract for later Checkout integration (DEP-07) | [DEP-02](#dep-02-cart-item-availability) and [DEP-04](#dep-04-guest-checkout-and-customer-identity) define the initial Cart API scope |
| Checkout Management | Cart contract, order creation contract, payment/shipping selection contracts | Promotion engine | Shared checkout request/response and validation agreed |
| Order Management | Tenant, customer/guest identity, item/price snapshot, inventory reservation contract | Notification | State machine and idempotent order creation agreed |
| Payment Management | Order identity/amount/state contract | Gateway integrations | Manual transfer proof and verification contract agreed |
| Shipping Management | Order fulfillment/address contract | Courier API | Manual fee/fulfillment contract agreed |

**Important:** Catalog and Inventory are parallel workstreams, but product/variant identity must be stable. Payment and Shipping can be implemented in parallel after the Order contract is agreed, not after Order is fully coded. Checkout and Order may likewise be built in parallel contract-first.

## Dependency Diagram

```mermaid
flowchart TD
  T[Tenant context + auth contract] --> P[Product / variant contract]
  T --> S[Store settings + storefront shell]
  T --> C[Customer / guest contract]
  P --> I[Inventory + reservations]
  P --> D[Public catalog / discovery]
  P --> K[Cart]
  C --> K
  K --> X[Checkout]
  I --> O[Order + reservation integration]
  C --> O
  X --> O
  O --> M[Manual payment verification]
  O --> H[Shipping / fulfillment]
  M --> G[Purchase acceptance in development]
  H --> G
  D --> G
  S --> G
  T --> A[Platform Admin and Tenant Admin acceptance]
  A --> V[MVP acceptance in development]
  G --> V
```

Arrows show **integration prerequisites**. Use the [todo start prerequisites](#prasyarat-untuk-todo) to determine when approved contracts allow parallel coding.

## Parallel Development Plan

| Wave | Workstream / agent | Scope | Start gate | Integration gate |
| --- | --- | --- | --- | --- |
| 0 | Architecture / contracts | Tenant context, IDs, shared status model, API conventions, ownership | Existing decisions reviewed | Contract baseline accepted |
| 1 | A — Platform & identity | Tenant Management + User integration | Wave 0 | Tenant isolation and domain routing verified |
| 1 | B — Catalog data | Product Management + variant contract | Wave 0 | Published product/variant contract verified |
| 1 | C — Store experience | Store Settings + Storefront shell | Wave 0 | Correct tenant branding and route resolution |
| 1 | D — Customer | Guest checkout policy and buyer identity per order | Wave 0 | Verify agreed [DEP-04](#dep-04-guest-checkout-and-customer-identity) policy through Cart, Checkout and Order integration |
| 2 | E — Stock | Inventory, stock reservations | Variant contract | Reserve/release/commit semantics verified |
| 2 | F — Discovery | Public catalog, search/detail | Public product contract | Only correct tenant's published products visible |
| 2 | G — Cart | Cart and price snapshots | Variant + customer/guest contract | Valid cart items and tenant isolation |
| 2 | H — Transaction core | Order state machine + checkout contract | Order/checkout contract baseline | Idempotent order creation and reservation coordination |
| 3 | I — Payment | Manual transfer proof + admin verification | Order contract | Payment verification transitions safely |
| 3 | J — Fulfillment | Shipping rates, address, tracking | Order/address contract | Fulfillment state and shipping fees consistent |
| 4 | Integration | Platform Admin, Tenant Admin, dan Storefront terintegrasi pada lingkungan dev | Waves 1–3 integration gates | MVP-AT dan MVP-DEV-AT lulus |

**Parallelism:** Waves overlap where contracts permit. Wave 2 agents E/F/G/H need not wait for each other's implementation, only the agreed contracts. Wave 3 agents I/J can work in parallel against Order mocks.

## Contract Ownership & Conflict Avoidance

| Contract / shared resource | Primary owner | Consumers | Freeze before |
| --- | --- | --- | --- |
| Tenant ID, resolution, security context | Platform/Identity | All tenant modules | Parallel feature integration |
| Product/variant ID and publication | Catalog data | Inventory, Discovery, Cart, Order | Wave 2 |
| Stock reservation API and expiry | Inventory | Checkout, Order | Transaction integration |
| Guest checkout and buyer identity policy | Customer | Cart, Checkout, Order | Wave 2 |
| Order address snapshot | To be agreed in Checkout and Address & Location | Order, Shipping | Checkout/Order integration |
| Money, currency, pricing snapshot | Transaction core + Product | Cart, Checkout, Order, Payment | Wave 2 |
| Order ID, state transitions, idempotency | Order | Checkout, Payment, Shipping | Wave 3 |
| Manual payment proof and verification | Payment | Order, Tenant Admin | Wave 3 |
| Shipping fee and fulfillment contract | Shipping | Checkout, Order | Wave 3 |

Each agent owns its module files and tests. Shared DTOs, migrations, auth middleware and cross-module enums require a designated owner or a separately reviewed contract PR. Avoid simultaneous edits to the same files. Use isolated branches/worktrees and integrate small PRs into `dev` in dependency order; rebase or update from `dev` before merge.

## Integration Gates & Acceptance Scenarios

1. **IG-01 Tenant isolation:** Domain/tenant resolution is deterministic; no cross-tenant reads or writes, including public catalog and carts.
2. **IG-02 Catalog:** Only published and eligible products/variants are exposed to the correct storefront.
3. **IG-03 Inventory:** Concurrent order attempts do not oversell; reservations expire/release/commit according to an agreed lifecycle.
4. **IG-04 Cart and checkout:** Totals are validated server-side; price and address snapshots are persisted correctly.
5. **IG-05 Order:** Repeated checkout submission cannot create duplicate orders; state transitions are validated.
6. **IG-06 Payment:** Tenant admin verifies manual transfers only for own tenant; rejected/unpaid cases preserve correct order and stock states.
7. **IG-07 Shipping:** Fees and fulfillment state match the order; tenant isolation holds.
8. **IG-08 Pembelian:** Katalog → keranjang → checkout tamu → akses kembali pesanan → transfer manual → pemenuhan berjalan pada URL tenant uji.
9. **IG-09 Penerimaan MVP di development:** Platform Admin memprovisikan tenant uji. Pemilik masuk ke Tenant Admin, mengubah identitas, menerima stok, dan menerbitkan produk. Pembeli melihat hasil perubahan dan menyelesaikan pembelian sampai pemenuhan di Storefront. Dengan tenant uji kedua, verifikasi izin, isolasi, serta nonaktif dan aktif kembali sesuai spec. Gunakan browser dan Bruno serta bukti IG-01 sampai IG-08 untuk menutup pekerjaan P0 yang disepakati.

## Open Decisions / Blockers

| ID | Decision needed | Blocks |
| --- | --- | --- |
| DEP-03 | Resolved in [Inventory Stock Reservation](../specs/inventory-stock-reservation.md) | Inventory/Order/Payment integration follows INV-RES-01 through INV-RES-05 |
| DEP-05 | Shipping fee calculation, origin and delivery methods for MVP | Checkout/Shipping |
| DEP-06 | Order/payment/shipping state machine and cancellation rules | Order/Payment/Shipping |
| DEP-07 | Money, price snapshots, discount/tax treatment | Checkout/Order and Cart price integration |

Discovery already has the publication and availability rules it needs through [PM-07 and PM-08](../specs/product-management.md#publikasi-dan-storefront) and [IM-05](../specs/inventory-management.md#ketersediaan-untuk-storefront). [Product Discovery](../specs/product-discovery.md#tenant-publikasi-dan-stok) applies those rules to public search and filters.

Resolve blockers in their module specifications and link stable requirement IDs before implementation.

## Resolved Decisions

### DEP-01 Tenant lifecycle

[Tenant Management v1](../specs/tenant-management.md#implementation-decisions) defines how operators change tenant status, how inactive tenants retain their store address, and how storefront and internal access are suspended and restored. [Changing the store URL](../specs/tenant-management.md#further-notes) is a deferred enhancement.

### DEP-02 Cart item availability

[Cart Management v1](../specs/cart-management.md#item-dan-ketersediaan) preserves existing selections, reports current stock for eligible Cart items, rejects additions that cannot be fulfilled, and requires Checkout to revalidate all items before creating an order.

### DEP-04 Guest checkout and customer identity

[Customer Management v1](../specs/customer-management.md#implementation-decisions) requires guest checkout for all purchases, restricts cart use to the same tenant, and stores guest identity and contact details per order. Cart, Checkout and Order apply and verify this policy as their contracts become available.
