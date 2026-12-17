# Progres Modul Dagantara

Bilang **lanjutkan** untuk mengambil baris pertama yang belum dicentang. Buka prompt dan periksa [prasyarat](development-dependencies.md#prasyarat-untuk-todo) sebelum mulai. Catat hasil dan tautkan bukti setelah tahapnya selesai. [Panduan skill](../guides/skill-guide.md#mulai-dari-checklist)

## Implementasi backend transaksi selesai

- [x] `SHP-API` · Implementasi · Asal dan tarif per tenant, pilihan Pengiriman Reguler, serta pemenuhan dengan snapshot alamat. Bruno lulus 23 request untuk tarif, pemenuhan, pengulangan aksi, dan isolasi. · [Prompt](progress-prompts.md#shp-api) · [Skenario Bruno](../../bruno/shipping-management/README.md) · [Commit](https://github.com/JonathanGea/dagantara/commit/6efd876)
- [x] `INV-RES` · Implementasi · Tahan, lepas, komit, kedaluwarsa, stok tersedia, dan perlindungan koreksi. Lulus 16 tes Inventory pada PostgreSQL, termasuk persaingan koreksi dan penahanan. Uji Checkout bersamaan membuktikan penahanan tanpa kelebihan alokasi. · [Prompt](progress-prompts.md#inv-res) · [Reservasi stok](#reservasi-stok) · [Bukti](../../bruno/inventory-stock-reservation/README.md) · [Commit](https://github.com/JonathanGea/dagantara/commit/0c0d98d)
- [x] `PAY-API` · Implementasi · Transfer manual, unggah bukti privat, permintaan perbaikan, dan verifikasi berizin. Lulus 7 tes PostgreSQL, termasuk Bruno untuk persetujuan, pengulangan, reservasi kedaluwarsa, dan penolakan akses. · [Prompt](progress-prompts.md#pay-api) · [Skenario Bruno](../../bruno/payment-management/README.md) · [Commit](https://github.com/JonathanGea/dagantara/commit/fb224a7)
- [x] `ORD-API` · Implementasi · Snapshot transaksi, daftar, detail, riwayat, akses tamu, serta transisi pembayaran, pembatalan, dan pemenuhan. Lulus tes PostgreSQL untuk akses tenant dan siklus reservasi serta Bruno untuk penolakan pembacaan tanpa autentikasi. · [Prompt](progress-prompts.md#ord-api) · [Tes PostgreSQL](../../backend/src/test/java/com/dagantara/backend/modules/orders/OrderMigrationPostgresTest.java) · [Skenario Bruno](../../bruno/order-management/ORD-AT-06-unauthenticated/) · [Commit](https://github.com/JonathanGea/dagantara/commit/41388ef)
- [x] `CHK-API` · Implementasi · Ringkasan harga, validasi data tamu, konfirmasi ulang, dan pembuatan pesanan atomik dengan reservasi dan Payment. Bruno lulus 9 request, termasuk pengulangan dan konflik kunci. Uji HTTP paralel pada PostgreSQL membuktikan satu pesanan per keranjang dan penolakan stok habis tanpa hasil sebagian. · [Prompt](progress-prompts.md#chk-api) · [Skenario dan verifikasi SQL](../../bruno/checkout-management/README.md) · [Commit](https://github.com/JonathanGea/dagantara/commit/303a8e7)

Verifikasi gabungan di `dev_orca` berhasil pada migrasi 01–18 dan 57 tes backend PostgreSQL melalui `mvnw.cmd -B -ntp clean verify`. Smoke Bruno dan 47 request regresi Cart lulus dengan environment `Local`. Smoke Bruno, Checkout, CART-AT-06, IG-03 sampai IG-07, dan CM-AT-01 sampai CM-AT-03 lulus pada database lokal dua tenant; [bukti dan laporan per skenario](tx-cus-acceptance-evidence.md#per-scenario-status) mencatat hasil.

## Keputusan transaksi yang sudah disepakati

- [x] `CHK-SPEC` · Dokumen · Validasi keranjang dan data checkout, konfirmasi total, instruksi transfer, dan hasil pengiriman pesanan disepakati. · [Prompt](progress-prompts.md#chk-spec) · [Spec Checkout Management](../specs/checkout-management.md) <a id="chk-spec"></a>

- [x] `ORD-SPEC` · Dokumen · Siklus pesanan, snapshot, idempotensi, izin baca staf, dan akses kembali pembeli tamu disepakati. · [Prompt](progress-prompts.md#ord-spec) · [Spec Order Management](../specs/order-management.md) <a id="order-management"></a>

- [x] `INV-RES-SPEC` · Dokumen · Tenggat 24 jam, kedaluwarsa, tahan, lepas, komit, dan hasil permintaan bersamaan disepakati. · [Prompt](progress-prompts.md#inv-res-spec) · [Spec Reservasi Stok](../specs/inventory-stock-reservation.md) <a id="reservasi-stok"></a>

- [x] `TX-CONTRACT` · Dokumen · Status dan akses pesanan, idempotensi, snapshot harga, serta pemicu reservasi dan verifikasi pembayaran disepakati. · [Prompt](progress-prompts.md#tx-contract) · [Kontrak Transaksi](../specs/transaction-contract.md)
- [x] `ADR-SPEC` · Dokumen · Kolom alamat tujuan dan asal, salinan di Order, serta tanggung jawab Checkout, Order, dan Shipping disepakati. · [Prompt](progress-prompts.md#adr-spec) · [Spec](../specs/address-location-management.md) <a id="address--location-management"></a>
- [x] `PAY-SPEC` · Dokumen · Transfer Bank Manual, bukti gambar, dan verifikasi pembayaran mengikuti pemicu TX-CONTRACT. · [Prompt](progress-prompts.md#pay-spec) · [Spec](../specs/payment-management.md) <a id="payment-management"></a>
- [x] `SHP-SPEC` · Dokumen · Tarif manual per kabupaten/kota, Pengiriman Reguler di Checkout, dan status pemenuhan hingga Diterima disepakati. · [Prompt](progress-prompts.md#shp-spec) · [Spec](../specs/shipping-management.md) <a id="shipping-management"></a>
- [x] `CHK-DATA` · Dokumen · Checkout tamu v1 membutuhkan nama, nomor HP, dan alamat tujuan. Email opsional. · [Prompt](progress-prompts.md#chk-data) · [Keputusan](../specs/checkout-management.md#data-wajib-checkout-tamu) <a id="checkout-management"></a>

## Sudah ada di kode

Ringkasan dari branch `dev`. Tautan bukti mengarah ke verifikasi yang sudah tercatat di repo.

### Platform Admin

- Login dan izin dari sesi aktif, daftar dan pengelolaan operator, role platform, serta pemulihan akun admin toko melalui Help Center. <a id="ui-pa-accounts-dokumen"></a> [`1A`](progress-prompts.md#1a) · `UI-PA-ACCESS` [desain](progress-prompts.md#ui-pa-access-dokumen), [implementasi](progress-prompts.md#ui-pa-access-implementasi), [bukti](progress-prompts.md#bukti-ui-pa-access) · `UI-PA-ACCOUNTS` [desain](progress-prompts.md#ui-pa-accounts-dokumen), [implementasi](progress-prompts.md#ui-pa-accounts-implementasi), [bukti](progress-prompts.md#bukti-ui-pa-accounts)
- Form pengajuan toko, peninjauan dan provisioning, onboarding langsung, daftar tenant, serta penonaktifan dan aktivasi kembali. <a id="ui-onboard-dokumen"></a> `UI-ONBOARD` [desain](progress-prompts.md#ui-onboard-dokumen), [implementasi](progress-prompts.md#ui-onboard-implementasi), [bukti](progress-prompts.md#bukti-ui-onboard) · `UI-TENANTS` [desain](progress-prompts.md#ui-tenants-dokumen), [implementasi](progress-prompts.md#ui-tenants-implementasi), [bukti](progress-prompts.md#bukti-ui-tenants)

### Tenant Admin

- Login dan pengelolaan staf serta role. <a id="ui-ta-access"></a><a id="ui-ta-accounts"></a> `UI-TA-ACCESS` [desain](progress-prompts.md#ui-ta-access-dokumen), [implementasi](progress-prompts.md#ui-ta-access-implementasi), [bukti](progress-prompts.md#bukti-ui-ta-access) · `UI-TA-ACCOUNTS` [desain](progress-prompts.md#ui-ta-accounts-dokumen), [implementasi](progress-prompts.md#ui-ta-accounts-implementasi), [bukti](progress-prompts.md#bukti-ui-ta-accounts)
- Pengelolaan produk, kategori, varian, SKU, media, dan publikasi. <a id="ui-catalog"></a> `UI-CATALOG` [desain](progress-prompts.md#ui-catalog-dokumen), [implementasi](progress-prompts.md#ui-catalog-implementasi), [bukti](progress-prompts.md#bukti-ui-catalog) · [`UI-SKU-PATTERN`](progress-prompts.md#ui-sku-pattern)
- Penerimaan, koreksi, riwayat, dan saldo stok. `UI-INVENTORY` [desain](progress-prompts.md#ui-inventory-dokumen), [implementasi](progress-prompts.md#ui-inventory-implementasi), [bukti](progress-prompts.md#bukti-ui-inventory)
- Pengaturan nama, kontak, dan logo toko. `UI-IDENTITY` [desain](progress-prompts.md#ui-identity-dokumen), [implementasi](progress-prompts.md#ui-identity-implementasi), [bukti](progress-prompts.md#bukti-ui-identity)
- Layout admin dan tema terang, gelap, atau mengikuti sistem. <a id="tema-tenant-admin"></a> [`1B`](progress-prompts.md#1b) · [`TA-THEME-DOC`](progress-prompts.md#ta-theme-doc) · [`TA-THEME-UI`](progress-prompts.md#ta-theme-ui) · [Verifikasi tema](../specs/tenant-admin-light-dark-theme.md#testing-decisions)

### Spring Boot dan Storefront

- API akun, role, izin sesi, pengajuan dan status tenant, katalog, stok, dan identitas toko mendukung kedua aplikasi admin.
  - <a id="user-management"></a><a id="tenant-management"></a> [`USER-SPEC`](progress-prompts.md#user-spec) · [`USER-API`](progress-prompts.md#user-api) · [`ADMIN-ACCESS-SPEC`](progress-prompts.md#admin-access-spec) · [`ADMIN-ACCESS-DATA`](progress-prompts.md#admin-access-data) · [`TENANT-SPEC`](progress-prompts.md#tenant-spec) · [`TENANT-API`](progress-prompts.md#tenant-api)
  - <a id="product-management"></a><a id="inventory-management"></a><a id="store-settings"></a> [`PRODUCT-SPEC`](progress-prompts.md#product-spec) · [`PRODUCT-API`](progress-prompts.md#product-api) · [`INVENTORY-SPEC`](progress-prompts.md#inventory-spec) · [`INVENTORY-API`](progress-prompts.md#inventory-api) · [`STORE-SETTINGS-SPEC`](progress-prompts.md#store-settings-spec) · [`STORE-SETTINGS-API`](progress-prompts.md#store-settings-api)
- Spring menyajikan halaman HTML daftar dan detail produk publik dengan identitas toko serta ketersediaan per varian di detail. API daftar mendukung pencarian nama dan filter kategori. <a id="product-catalog--discovery"></a> [Kode halaman Spring](../../backend/src/main/resources/storefront/products.html) · [`PD-SPEC`](progress-prompts.md#pd-spec) · [`PD-API`](progress-prompts.md#pd-api) · [Bukti Bruno](../../bruno/product-discovery/README.md#hasil-verifikasi)
- API keranjang tamu mendukung baca, tambah, ubah jumlah, dan hapus item. Penambahan dan perubahan jumlah mengecek stok. Checkout dan Order menyimpan identitas tamu per pesanan, dengan bukti penerimaan pada `CUS-AT`. UI keranjang masih menunggu `SF-UI`. <a id="cart-management"></a><a id="customer-management"></a> [`CART-SPEC`](progress-prompts.md#cart-spec) · [`CART-API`](progress-prompts.md#cart-api) · [Bukti Bruno](../../bruno/cart-management/README.md#hasil-verifikasi) · [`CUS-SPEC`](progress-prompts.md#cus-spec)
- Workspace Angular punya tiga aplikasi. Storefront Angular masih berupa rute dan halaman placeholder untuk daftar serta detail produk. <a id="fondasi-angular-dan-tailwind"></a> [Kode Storefront Angular](../../frontend/apps/storefront/src/app.ts) · [`0A`](progress-prompts.md#0a) · [`0B`](progress-prompts.md#0b) · [`0C`](progress-prompts.md#0c) · [`FE-SMOKE`](progress-prompts.md#fe-smoke) · [`DEV-TENANT-DATA`](progress-prompts.md#dev-tenant-data)

## Setelah prasyarat terpenuhi

### Backend transaksi

Checkout, Order, Payment, Shipping, dan reservasi stok sudah terintegrasi. `dev` pada `7d4472f` memuat bukti penerimaan backend lintas modul dengan dua tenant. Hasil di bawah berasal dari skenario Bruno terarah dan tes PostgreSQL. Rincian bukti juga mencatat keterbatasan percobaan koleksi Bruno penuh.

- [x] `TX-AT` · Verifikasi transaksi lintas modul · Skenario Bruno terarah dan tes PostgreSQL mencakup CART-AT-06 dan IG-03 sampai IG-07. Stok saat checkout bersamaan, snapshot, idempotensi, reservasi, verifikasi pembayaran, dan isolasi pemenuhan antar tenant terverifikasi. · [Prompt](progress-prompts.md#tx-at) · [Bukti per skenario](tx-cus-acceptance-evidence.md#per-scenario-status) · [Koleksi Bruno](../../bruno/customer-transaction-acceptance/README.md)
- [x] `CUS-AT` · Verifikasi identitas tamu pada Cart, Checkout, dan Order · CM-AT-01 sampai CM-AT-03 lulus pada database PostgreSQL dua tenant; identitas order tetap terpisah saat nomor HP digunakan ulang dan keranjang lintas tenant ditolak tanpa membuat pesanan. · [Prompt](progress-prompts.md#cus-at) · [Bukti per skenario](tx-cus-acceptance-evidence.md#per-scenario-status) · [Koleksi Bruno](../../bruno/customer-transaction-acceptance/README.md)

### Storefront dan transaksi di browser

Fase frontend sudah dibuka karena `PD-API`, `TX-AT`, dan `CUS-AT` selesai. Halaman Spring dan API pencarian serta filter tersedia sebagai acuan. `SF-DATA` masih perlu memeriksa identitas toko dan ketersediaan produk terhadap kontrak `SF-SPEC`. Sumber pilihan kategori dan integrasi Angular masih terbuka.

#### Pekerjaan yang bisa berjalan paralel

| Kapan | Pekerjaan | Ketergantungan hasil |
| --- | --- | --- |
| Sekarang | [`SF-SPEC`](progress-prompts.md#sf-spec) membahas navigasi, identitas pada katalog kosong, dan ketersediaan. [`PD-CATEGORIES`](progress-prompts.md#pd-categories) membahas sumber pilihan kategori. | Keduanya punya cakupan dokumen tersendiri dan bisa dibahas bersamaan. |
| Setelah kontrak masing-masing disepakati | `1C` dan `SF-DATA` bisa berjalan bersamaan setelah `SF-SPEC`. `PD-CATEGORIES-DATA` bisa mulai setelah `PD-CATEGORIES` dengan `PD-API` yang sudah tersedia. | `SF-UI` menunggu `1C` dan `SF-DATA`. `PD-CATEGORIES-DATA` berjalan di jalur terpisah hingga integrasi `PD-UI`. |
| Setelah `SF-UI` tersedia | `UI-CART` bisa dimulai dengan tahap desain. `PD-UI` bisa dikerjakan bersamaan jika `PD-CATEGORIES-DATA` sudah tersedia. | Sepakati titik perubahan pada rute dan tampilan katalog yang dipakai bersama. |
| Setelah `UI-ORDER` tersedia | `UI-PAYMENT` dan `UI-SHIPPING` bisa berjalan paralel, masing-masing dimulai dari desain dengan titik masuk pada halaman pesanan. | `MVP-AT` menunggu keduanya dan `PD-UI`. `MVP-DEV-AT` menyusul setelah `MVP-AT` dan prasyarat admin terpenuhi. |

Urutan transaksi di browser adalah `SF-UI` → `UI-CART` → `UI-CHECKOUT` → `UI-ORDER`. Setiap implementasi UI memakai hasil desainnya. Jika `SF-DATA` dan `PD-CATEGORIES-DATA` perlu mengubah berkas backend katalog yang sama, tetapkan satu penanggung jawab untuk perubahan bersama. [Prasyarat lengkap](development-dependencies.md#prasyarat-untuk-todo)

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

### Penerimaan MVP

- [ ] `MVP-AT` · Verifikasi pembelian sampai pemenuhan · [Prompt](progress-prompts.md#mvp-at)
- [ ] `MVP-DEV-AT` · Verifikasi seluruh fitur MVP dengan dua tenant · [Prompt](progress-prompts.md#mvp-dev-at)

[Bukti penerimaan MVP di development](mvp-acceptance.md)

## Pasca-MVP

Prioritas dan cakupan ada di [Roadmap](module-roadmap.md#module-matrix). Prompt draf dibuka setelah penerimaan MVP.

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
