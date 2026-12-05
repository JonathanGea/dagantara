# Progres Modul Dagantara

Bilang **lanjutkan** untuk mengerjakan baris pertama yang belum dicentang. Buka **Prompt** pada baris itu. Setelah hasilnya tercatat dan terverifikasi sesuai tahap, centang baris yang sama dan tautkan buktinya.

[Panduan skill](../guides/skill-guide.md#mulai-dari-checklist) · [Prasyarat](development-dependencies.md#prasyarat-untuk-todo) · [Roadmap](module-roadmap.md)

## Lanjutkan

- [ ] `CHK-DATA` · Dokumen · Data wajib checkout tamu · [Prompt](progress-prompts.md#chk-data) <a id="checkout-management"></a>
- Prasyarat terpenuhi: CM-01–CM-03 dan CART-06 sudah disepakati. Implementasi API Cart juga sudah selesai. Lihat [peta dependensi](development-dependencies.md#pekerjaan-awal-mvp).

Jalur berikut juga siap dimulai secara terpisah berdasarkan prasyarat di [peta dependensi](development-dependencies.md#prasyarat-untuk-todo):

- `1A` — desain layout Platform Admin. Prasyarat 0B dan 0C sudah selesai.
- `UI-CATALOG` — implementasi pengelolaan produk. Desain UI, akses Tenant Admin, pola SKU, dan API Product sudah tersedia.
- `UI-INVENTORY` dan `UI-IDENTITY` — desain alur stok dan identitas toko. Akses Tenant Admin, pola SKU untuk stok, serta API Inventory dan Store Settings sudah tersedia. Implementasi masing-masing mengikuti desain yang disepakati.
- `UI-PA-ACCOUNTS` — implementasi pengelolaan operator, role platform, dan Help Center. Desain, akses Platform Admin, dan API User Management sudah tersedia.
- `UI-ONBOARD` dan `UI-TENANTS` — desain alur onboarding dan pengelolaan status toko. Akses Platform Admin dan API terkait sudah tersedia.

Untuk backend transaksi, selesaikan `CHK-DATA` lebih dulu. Setelah itu `TX-CONTRACT` dan `ADR-SPEC` dapat dibahas paralel. Pekerjaan sesudahnya masih bergantung pada kontrak tersebut dan keputusan DEP-03, DEP-05, DEP-06, serta DEP-07. `SF-SPEC` dan penerimaan MVP belum siap karena menunggu integrasi transaksi `TX-AT` dan `CUS-AT`.

## Backend transaksi

- [ ] `TX-CONTRACT` · Dokumen · Kontrak transaksi lintas modul · [Prompt](progress-prompts.md#tx-contract)
- [ ] `ADR-SPEC` · Dokumen · Alamat tujuan dan asal pengiriman · [Prompt](progress-prompts.md#adr-spec) <a id="address--location-management"></a>
- [ ] `PAY-SPEC` · Dokumen · Transfer manual dan verifikasi admin · [Prompt](progress-prompts.md#pay-spec) <a id="payment-management"></a>
- [ ] `SHP-SPEC` · Dokumen · Ongkir dan pemenuhan · [Prompt](progress-prompts.md#shp-spec) <a id="shipping-management"></a>
- [ ] `INV-RES-SPEC` · Dokumen · Siklus reservasi stok · [Prompt](progress-prompts.md#inv-res-spec) <a id="reservasi-stok"></a>
- [ ] `ORD-SPEC` · Dokumen · Siklus dan pembacaan pesanan · [Prompt](progress-prompts.md#ord-spec) <a id="order-management"></a>
- [ ] `CHK-SPEC` · Dokumen · Validasi checkout hingga pengiriman pesanan · [Prompt](progress-prompts.md#chk-spec)
- [ ] `INV-RES` · Implementasi · Reservasi stok · [Prompt](progress-prompts.md#inv-res)
- [ ] `PAY-API` · Implementasi · Transfer manual dan verifikasi admin · [Prompt](progress-prompts.md#pay-api)
- [ ] `SHP-API` · Implementasi · Pilihan kirim dan pemenuhan · [Prompt](progress-prompts.md#shp-api)
- [ ] `ORD-API` · Implementasi · Pembuatan, pembacaan, dan siklus pesanan · [Prompt](progress-prompts.md#ord-api)
- [ ] `CHK-API` · Implementasi · Validasi checkout dan pengiriman pesanan · [Prompt](progress-prompts.md#chk-api)
- [ ] `TX-AT` · Verifikasi transaksi lintas modul · [Prompt](progress-prompts.md#tx-at)
- [ ] `CUS-AT` · Verifikasi identitas tamu pada Cart, Checkout, dan Order · [Prompt](progress-prompts.md#cus-at)

## Tenant Admin

- [x] `UI-CATALOG` · Dokumen · Desain pengelolaan produk · [Desain UI](../design-notes/tenant-admin-product-catalog-ui.md) · [Prompt](progress-prompts.md#ui-catalog-dokumen)
- [x] `UI-CATALOG` · Implementasi · Pengelolaan produk · [Prompt](progress-prompts.md#ui-catalog-implementasi) <a id="ui-catalog"></a> · [Bukti build, skenario browser, dan cara mencoba](progress-prompts.md#bukti-ui-catalog)
- [x] `UI-INVENTORY` · Dokumen · Desain penerimaan, koreksi, dan saldo stok · [Desain UI](../design-notes/tenant-admin-inventory-ui.md) · [Tiket 01–02](../specs/inventory-management.md#implementation-tickets) · [Prompt](progress-prompts.md#ui-inventory-dokumen)
- [x] `UI-INVENTORY` · Implementasi · Penerimaan, koreksi, dan saldo stok · [Prompt](progress-prompts.md#ui-inventory-implementasi) · [Bukti build, skenario browser, dan cara mencoba](progress-prompts.md#bukti-ui-inventory) · [PR #61](https://github.com/JonathanGea/dagantara/pull/61)
- [x] `UI-IDENTITY` · Dokumen · Desain formulir identitas toko · [Prompt](progress-prompts.md#ui-identity-dokumen) · [Desain UI](../design-notes/tenant-admin-store-identity-ui.md) · [Tiket 01–02](../specs/store-settings.md#implementation-tickets)
- [x] `UI-IDENTITY` · Implementasi · Formulir identitas toko · [Prompt](progress-prompts.md#ui-identity-implementasi) · [Bukti build, skenario browser, dan cara mencoba](progress-prompts.md#bukti-ui-identity) · [PR #64](https://github.com/JonathanGea/dagantara/pull/64)

## Platform Admin

- [x] `1A` · Dokumen · Desain layout Platform Admin · [Prompt](progress-prompts.md#1a) · [Desain UI](../design-notes/platform-admin-layout.md)
- [x] `UI-PA-ACCESS` · Dokumen · Desain login, daftar, dan detail operator · [Prompt](progress-prompts.md#ui-pa-access-dokumen) · [Desain UI](../design-notes/platform-admin-access-ui.md)
- [x] `UI-PA-ACCESS` · Implementasi · Login, daftar, dan detail operator · [Prompt](progress-prompts.md#ui-pa-access-implementasi) · [Bukti build, browser, dan cara mencoba](progress-prompts.md#bukti-ui-pa-access)
- [x] `UI-PA-ACCOUNTS` · Dokumen · Desain pengelolaan operator, role, dan Help Center · [Prompt](progress-prompts.md#ui-pa-accounts-dokumen) <a id="ui-pa-accounts-dokumen"></a> · [Desain UI](../design-notes/platform-admin-accounts-ui.md) · [Skenario browser](../design-notes/platform-admin-accounts-ui.md#skenario-browser)
- [x] `UI-PA-ACCOUNTS` · Implementasi · Pengelolaan operator, role, dan Help Center · [Prompt](progress-prompts.md#ui-pa-accounts-implementasi) · [Bukti build, skenario browser, dan cara mencoba](progress-prompts.md#bukti-ui-pa-accounts) · [PR #59](https://github.com/JonathanGea/dagantara/pull/59)
- [x] `UI-ONBOARD` · Dokumen · Desain pengajuan dan provisioning toko <a id="ui-onboard-dokumen"></a> · [Prompt](progress-prompts.md#ui-onboard-dokumen) · [Desain UI](../design-notes/platform-admin-onboarding-ui.md) · [Skenario browser](../design-notes/platform-admin-onboarding-ui.md#skenario-browser)
- [x] `UI-ONBOARD` · Implementasi · Pengajuan dan provisioning toko · [Prompt](progress-prompts.md#ui-onboard-implementasi) · [Bukti build, skenario browser, dan cara mencoba](progress-prompts.md#bukti-ui-onboard) · [PR #60](https://github.com/JonathanGea/dagantara/pull/60)
- [x] `UI-TENANTS` · Dokumen · Desain daftar dan perubahan status tenant · [Prompt](progress-prompts.md#ui-tenants-dokumen) · [Desain UI dan skenario browser](../specs/tenant-management.md#desain-ui-ui-tenants)
- [x] `UI-TENANTS` · Implementasi · Daftar dan perubahan status tenant · [Prompt](progress-prompts.md#ui-tenants-implementasi) · [Bukti build, skenario browser, dan cara mencoba](progress-prompts.md#bukti-ui-tenants)

## Storefront dan transaksi di browser

- [ ] `SF-SPEC` · Dokumen · Navigasi dan sumber data Storefront · [Prompt](progress-prompts.md#sf-spec) <a id="storefront"></a>
- [ ] `1C` · Dokumen · Desain layout, daftar, dan detail produk publik · [Prompt](progress-prompts.md#1c)
- [ ] `PD-CATEGORIES` · Dokumen · Sumber pilihan kategori publik · [Prompt](progress-prompts.md#pd-categories)
- [ ] `SF-DATA` · Implementasi · Data identitas dan ketersediaan Storefront · [Prompt](progress-prompts.md#sf-data)
- [ ] `PD-CATEGORIES-DATA` · Implementasi · Sumber pilihan kategori publik · [Prompt](progress-prompts.md#pd-categories-data)
- [ ] `SF-UI` · Implementasi · Layout, daftar, dan detail produk publik · [Prompt](progress-prompts.md#sf-ui)
- [ ] `PD-UI` · Implementasi · Pencarian dan filter kategori publik · [Prompt](progress-prompts.md#pd-ui)
- [ ] `UI-CART` · Dokumen · Desain keranjang tamu · [Prompt](progress-prompts.md#ui-cart-dokumen)
- [ ] `UI-CART` · Implementasi · Keranjang tamu · [Prompt](progress-prompts.md#ui-cart-implementasi)
- [ ] `UI-CHECKOUT` · Dokumen · Desain checkout tamu · [Prompt](progress-prompts.md#ui-checkout-dokumen)
- [ ] `UI-CHECKOUT` · Implementasi · Checkout tamu hingga konfirmasi · [Prompt](progress-prompts.md#ui-checkout-implementasi)
- [ ] `UI-ORDER` · Dokumen · Desain pembacaan pesanan staf dan tamu · [Prompt](progress-prompts.md#ui-order-dokumen)
- [ ] `UI-ORDER` · Implementasi · Pembacaan pesanan staf dan tamu · [Prompt](progress-prompts.md#ui-order-implementasi)
- [ ] `UI-PAYMENT` · Dokumen · Desain bukti transfer dan verifikasi admin · [Prompt](progress-prompts.md#ui-payment-dokumen)
- [ ] `UI-PAYMENT` · Implementasi · Bukti transfer dan verifikasi admin · [Prompt](progress-prompts.md#ui-payment-implementasi)
- [ ] `UI-SHIPPING` · Dokumen · Desain pemenuhan dan pelacakan · [Prompt](progress-prompts.md#ui-shipping-dokumen)
- [ ] `UI-SHIPPING` · Implementasi · Pemenuhan dan pelacakan · [Prompt](progress-prompts.md#ui-shipping-implementasi)

## Penerimaan MVP

- [ ] `MVP-AT` · Verifikasi pembelian sampai pemenuhan · [Prompt](progress-prompts.md#mvp-at)
- [ ] `MVP-DEV-AT` · Verifikasi seluruh fitur MVP dengan dua tenant · [Prompt](progress-prompts.md#mvp-dev-at)

## Selesai sebelumnya

- [x] `DEV-TENANT-DATA` · Seed data lokal untuk dua tenant development · [Prompt dan hasil](progress-prompts.md#dev-tenant-data) · [Akun dan kredensial](../development/local-tenant-demo-credentials.md)
- [x] `USER-SPEC` · Dokumen akun, role, dan akses platform serta tenant · [Prompt](progress-prompts.md#user-spec) <a id="user-management"></a> · [Spec](../specs/user-management.md)
- [x] `USER-API` · Implementasi akun, role, onboarding, dan Help Center · [Prompt](progress-prompts.md#user-api) · [Tiket 01–05](../specs/user-management.md#implementation-tickets)
- [x] `PRODUCT-SPEC` · Dokumen katalog tenant, varian, media, dan publikasi · [Prompt](progress-prompts.md#product-spec) <a id="product-management"></a> · [Spec](../specs/product-management.md)
- [x] `PRODUCT-API` · Implementasi katalog, varian, media, dan publikasi · [Prompt](progress-prompts.md#product-api) · [Tiket 01–03](../specs/product-management.md#implementation-tickets)
- [x] `TENANT-SPEC` · Dokumen penonaktifan dan aktivasi kembali toko · [Prompt](progress-prompts.md#tenant-spec) <a id="tenant-management"></a> · [Spec](../specs/tenant-management.md)
- [x] `TENANT-API` · Implementasi penonaktifan dan aktivasi kembali toko · [Prompt](progress-prompts.md#tenant-api) · [Bukti](../../bruno/tenant-management/README.md#hasil-verifikasi)
- [x] `STORE-SETTINGS-SPEC` · Dokumen nama, kontak, dan logo toko · [Prompt](progress-prompts.md#store-settings-spec) <a id="store-settings"></a> · [Spec](../specs/store-settings.md)
- [x] `STORE-SETTINGS-API` · Implementasi nama, kontak, dan logo toko · [Prompt](progress-prompts.md#store-settings-api) · [Bukti](../tickets/store-settings/02-logo-toko.md#verifikasi-gabungan)
- [x] `INVENTORY-SPEC` · Dokumen penerimaan, koreksi, dan saldo stok v1 · [Prompt](progress-prompts.md#inventory-spec) <a id="inventory-management"></a> · [Spec](../specs/inventory-management.md)
- [x] `INVENTORY-API` · Implementasi penerimaan, koreksi, dan saldo stok v1 · [Prompt](progress-prompts.md#inventory-api) · [Tiket 01–02](../specs/inventory-management.md#implementation-tickets)
- [x] `PD-SPEC` · Dokumen pencarian produk dan filter kategori · [Prompt](progress-prompts.md#pd-spec) <a id="product-catalog--discovery"></a> · [Spec](../specs/product-discovery.md)
- [x] `PD-API` · Implementasi API pencarian produk dan filter kategori · [Prompt](progress-prompts.md#pd-api) · [Bukti](../../bruno/product-discovery/README.md#hasil-verifikasi)
- [x] `CUS-SPEC` · Dokumen identitas pembeli tamu · [Prompt](progress-prompts.md#cus-spec) <a id="customer-management"></a> · [Spec](../specs/customer-management.md)
- [x] `CART-SPEC` · Dokumen keranjang tamu dan ketersediaan stok · [Prompt](progress-prompts.md#cart-spec) <a id="cart-management"></a> · [Spec](../specs/cart-management.md)
- [x] `CART-API` · Implementasi API keranjang tamu · [Prompt](progress-prompts.md#cart-api) · [Bukti](../../bruno/cart-management/README.md#hasil-verifikasi)
- [x] `0A` · Implementasi workspace Angular untuk tiga aplikasi · [Prompt](progress-prompts.md#0a) <a id="fondasi-angular-dan-tailwind"></a> · [Bukti](../../frontend/README.md#verifikasi-0a)
- [x] `FE-SMOKE` · Verifikasi koneksi tiga aplikasi Angular ke Spring Boot · [Prompt](progress-prompts.md#fe-smoke) · [Bukti](progress-prompts.md#bukti-fe-smoke)
- [x] `0B` · Implementasi rute tiga aplikasi · [Prompt](progress-prompts.md#0b) · [Bukti](progress-prompts.md#bukti-0b)
- [x] `0C` · Dokumen pola login dan tabel admin · [Prompt](progress-prompts.md#0c) · [Desain](../design-notes/user-management-ui-patterns.md)
- [x] `ADMIN-ACCESS-SPEC` · Dokumen izin efektif dari sesi aktif · [Prompt](progress-prompts.md#admin-access-spec) · [Spec](../specs/admin-effective-access.md)
- [x] `ADMIN-ACCESS-DATA` · Implementasi sumber izin efektif · [Prompt](progress-prompts.md#admin-access-data) · [Bukti](progress-prompts.md#bukti-admin-access-data)
- [x] `1B` · Dokumen layout Tenant Admin · [Prompt](progress-prompts.md#1b) · [Desain](../design-notes/tenant-admin-layout.md)
- [x] `UI-SKU-PATTERN` · Dokumen pola pemilihan produk, varian, dan SKU · [Prompt](progress-prompts.md#ui-sku-pattern) · [Desain](../design-notes/tenant-admin-sku-selection.md)
- [x] `UI-TA-ACCESS` · Dokumen · Login dan akses daftar staf · [Prompt](progress-prompts.md#ui-ta-access-dokumen) · [Desain](../design-notes/tenant-admin-access-ui.md)
- [x] `UI-TA-ACCESS` · Implementasi · Halaman Staf dan verifikasi dua tenant lulus · [Prompt](progress-prompts.md#ui-ta-access-implementasi) <a id="ui-ta-access"></a> · [Bukti dan status verifikasi](progress-prompts.md#bukti-ui-ta-access)
- [x] `UI-TA-ACCOUNTS` · Dokumen · Pengelolaan staf dan role · [Prompt](progress-prompts.md#ui-ta-accounts-dokumen) · [Desain](../design-notes/tenant-admin-accounts.md)
- [x] `UI-TA-ACCOUNTS` · Implementasi · Pengelolaan staf dan role · [Prompt](progress-prompts.md#ui-ta-accounts-implementasi) <a id="ui-ta-accounts"></a> · [Bukti build dan verifikasi browser](progress-prompts.md#bukti-ui-ta-accounts)
- [x] `TA-THEME-DOC` · Dokumen tema Tenant Admin · [Prompt](progress-prompts.md#ta-theme-doc) <a id="tema-tenant-admin"></a> · [Palet](../specs/tenant-admin-color-theme.md) · [Mode](../specs/tenant-admin-light-dark-theme.md)
- [x] `TA-THEME-UI` · Implementasi tema Tenant Admin · [Prompt](progress-prompts.md#ta-theme-ui) · [Kode](../../frontend/apps/tenant-admin/src/theme.css) · [Bukti](../specs/tenant-admin-light-dark-theme.md#testing-decisions)

## Backlog pasca-MVP

Bahas setelah penerimaan MVP dan penetapan prioritas. [Roadmap](module-roadmap.md#module-matrix)

- `PRICING-SPEC` · Promosi dan diskon · [Prompt](progress-prompts.md#pricing-spec) <a id="pricing--promotion"></a>
- `NOTIF-SPEC` · Notifikasi · [Prompt](progress-prompts.md#notif-spec) <a id="notification-management"></a>
- `REPORT-SPEC` · Pelaporan dan analitik · [Prompt](progress-prompts.md#report-spec) <a id="reporting--analytics"></a>
- `TAX-SPEC` · Pajak · [Prompt](progress-prompts.md#tax-spec) <a id="tax-management"></a>
- `PLATFORM-CONFIG-SPEC` · Pengaturan platform · [Prompt](progress-prompts.md#platform-config-spec) <a id="platform-configuration"></a>
- `RETURN-SPEC` · Pengembalian dan pengembalian dana · [Prompt](progress-prompts.md#return-spec) <a id="return--refund"></a>
- `POS-SPEC` · Kasir POS · [Prompt](progress-prompts.md#pos-spec) <a id="pos-management"></a>
- `REVIEW-SPEC` · Ulasan dan rating · [Prompt](progress-prompts.md#review-spec) <a id="review--rating"></a>
- `AUDIT-SPEC` · Audit dan log aktivitas · [Prompt](progress-prompts.md#audit-spec) <a id="audit--activity-log"></a>
- `BILLING-SPEC` · Keputusan langganan dan penagihan · [Prompt](progress-prompts.md#billing-spec) <a id="subscription--billing"></a>
