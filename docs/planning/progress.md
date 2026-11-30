# Progres Modul Dagantara

[Sedang dikerjakan](#sedang-dikerjakan) · [Siap dikerjakan](#siap-dikerjakan) · [Menunggu prasyarat](#menunggu-prasyarat) · [Selesai](#selesai) · [Backlog pasca-MVP](#backlog-pasca-mvp) · [Dependensi](development-dependencies.md) · [Roadmap](module-roadmap.md)

## Sedang dikerjakan

### Product Catalog / Discovery

- [ ] **PD-API — Tuntaskan API pencarian dan filter kategori.** Perubahan API dan fixture sudah ada di workspace lokal. Penerimaan masih terbuka. [Spec](../specs/product-discovery.md) · [Prasyarat](development-dependencies.md#pekerjaan-awal-mvp)

<details>
<summary>Prompt PD-API</summary>

```text
$implement-from-spec product-discovery

Lanjutkan API pencarian nama dan filter kategori dari perubahan lokal yang sudah ada. Tinjau git status dan diff sebelum mengedit. Selesaikan koleksi Bruno di bruno/product-discovery, jalankan PD-AT-01 sampai PD-AT-06, dan tautkan hasil verifikasi ke PD-API di docs/planning/progress.md. Kontrol halaman dan PD-AT-07 sampai PD-AT-09 dilacak di PD-UI.
```

</details>

## Siap dikerjakan

### Cart Management

- [ ] **CART-API — Bangun API keranjang tamu.** [Spec disetujui](../specs/cart-management.md) · [Prasyarat](development-dependencies.md#pekerjaan-awal-mvp)

<details>
<summary>Prompt CART-API</summary>

```text
$implement-from-spec cart-management

Implementasikan CART-01 sampai CART-05 sesuai docs/specs/cart-management.md. Verifikasi CART-AT-01 sampai CART-AT-05 dengan Bruno, termasuk pemisahan keranjang antartoko, dan tautkan hasilnya ke CART-API. Penerimaan CART-AT-06 dijalankan di TX-AT.
```

</details>

### Checkout Management

- [ ] **CHK-DATA — Sepakati data wajib untuk mengirim pesanan.** [Draf spec](../specs/checkout-management.md) · [Prasyarat](development-dependencies.md#pekerjaan-awal-mvp)

<details>
<summary>Prompt CHK-DATA</summary>

```text
$write-module-spec

Bahas data yang wajib diisi pembeli sebelum membuat pesanan. Mulai dari keputusan pembuka di docs/specs/checkout-management.md, dengan CM-03 dan CART-06 sebagai aturan yang berlaku. Ajukan satu keputusan per putaran, sertakan opsi dan rekomendasi, lalu catat jawaban di draf setelah saya setuju. Tentukan kebutuhan datanya agar pembahasan alamat dan kontrak pesanan bisa dimulai. Finalisasi spec Checkout dilacak di CHK-SPEC.
```

</details>

### Koneksi frontend lokal

- [ ] **FE-SMOKE — Verifikasi proxy Angular dengan Spring Boot lokal.** [Catatan verifikasi 0A](../../frontend/README.md#verifikasi-0a) · [Prasyarat](development-dependencies.md#pekerjaan-awal-mvp)

<details>
<summary>Prompt FE-SMOKE</summary>

```text
$spring-boot-run

Lanjutkan verifikasi lokal yang tercatat di frontend/README.md. Siapkan backend dan PostgreSQL lokal sesuai panduan repo, lalu periksa /actuator/health melalui ketiga dev server Angular. Jalankan smoke test Bruno dari bruno/. Catat hasil per aplikasi dan perbarui FE-SMOKE setelah pengecekan berhasil.
```

</details>

## Menunggu prasyarat

### Kontrak transaksi

- [ ] **TX-CONTRACT — Sepakati kontrak bersama Checkout dan Order.** [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt TX-CONTRACT</summary>

```text
$write-module-spec

Baca draf Checkout dan Order, hasil CHK-DATA, dan DEP-03, DEP-06, serta DEP-07 di docs/planning/development-dependencies.md. Mulai dari status awal pesanan saat Checkout berhasil. Bahas identitas pesanan, transisi dan pembatalan, idempotensi, snapshot harga, serta titik reservasi. Catat keputusan yang saya setujui dan tautkan hasilnya ke TX-CONTRACT.
```

</details>

### Address & Location Management

- [ ] **ADR-SPEC — Sepakati kontrak alamat tujuan dan asal kirim.** [Draf spec](../specs/address-location-management.md) · [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt ADR-SPEC</summary>

```text
$write-module-spec

Mulai dari data alamat tujuan minimum pada draf Address & Location, hasil CHK-DATA, dan DEP-05. Bahas kepemilikan alamat, nilai yang disalin ke pesanan, serta data asal yang dibutuhkan Shipping. Konfirmasikan spec dan tentukan tanggung jawab Checkout, Order, serta Shipping atas alamat.
```

</details>

### Payment Management

- [ ] **PAY-SPEC — Setujui spec transfer manual dan verifikasi admin.** [Draf spec](../specs/payment-management.md) · [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt PAY-SPEC</summary>

```text
$write-module-spec

Lengkapi docs/specs/payment-management.md memakai TX-CONTRACT. Mulai dari bukti transfer yang perlu disampaikan pembeli. Sepakati pilihan bayar yang dipakai Checkout, aksi verifikasi, dan pengaruh hasil verifikasi pada pesanan. Konfirmasikan hubungan dengan siklus reservasi sebelum menutup PAY-SPEC.
```

</details>

- [ ] **PAY-API — Implementasikan transfer manual dan verifikasi admin.** [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt PAY-API</summary>

```text
$implement-from-spec payment-management

Implementasikan cakupan yang disetujui pada PAY-SPEC terhadap kontrak Order. Verifikasi alur transfer manual, izin admin, dan isolasi tenant dengan Bruno sesuai kriteria penerimaan. Tautkan hasilnya ke PAY-API.
```

</details>

### Shipping Management

- [ ] **SHP-SPEC — Setujui spec ongkir dan pemenuhan pesanan.** [Draf spec](../specs/shipping-management.md) · [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt SHP-SPEC</summary>

```text
$write-module-spec

Lengkapi docs/specs/shipping-management.md memakai TX-CONTRACT dan ADR-SPEC. Mulai dari cara menghitung ongkir sebelum pesanan dibuat. Sepakati pilihan pengiriman untuk Checkout serta aksi pemenuhan dan status yang tercatat pada pesanan.
```

</details>

- [ ] **SHP-API — Implementasikan pilihan kirim dan pemenuhan pesanan.** [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt SHP-API</summary>

```text
$implement-from-spec shipping-management

Implementasikan cakupan yang disetujui pada SHP-SPEC, termasuk bagian alamat kirim yang menjadi tanggung jawab Shipping. Verifikasi ongkir, pemenuhan dan isolasi tenant dengan Bruno sesuai kriteria penerimaan. Tautkan hasilnya ke SHP-API.
```

</details>

### Inventory Management

- [ ] **INV-RES-SPEC — Setujui aturan siklus reservasi stok.** [Inventory v1](../specs/inventory-management.md) · [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt INV-RES-SPEC</summary>

```text
$write-module-spec

Bahas perubahan Inventory untuk reservasi stok dengan TX-CONTRACT, PAY-SPEC, dan DEP-03. Mulai dari kapan stok ditahan dan sampai kapan. Sepakati kapan stok dilepas atau dikomit, serta hasil yang harus terlihat saat ada permintaan bersamaan. Tautkan spec lanjutan yang disetujui ke INV-RES-SPEC.
```

</details>

- [ ] **INV-RES — Implementasikan reservasi stok.** [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt INV-RES</summary>

```text
$implement-from-spec

Implementasikan spec reservasi yang ditautkan pada INV-RES-SPEC. Verifikasi tahan, lepas, komit, kedaluwarsa, dan permintaan bersamaan sesuai kriteria yang disetujui. Tautkan hasilnya ke INV-RES. Verifikasi lintas modul dijalankan di TX-AT.
```

</details>

### Order Management

- [ ] **ORD-SPEC — Setujui spec siklus pesanan.** [Draf spec](../specs/order-management.md) · [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt ORD-SPEC</summary>

```text
$write-module-spec

Finalisasi docs/specs/order-management.md memakai TX-CONTRACT dan keputusan Address, Inventory, Payment, dan Shipping. Petakan transisi, aktor, snapshot dan idempotensi. Ikuti CM-03 untuk identitas pembeli per pesanan. Konfirmasikan cakupan serta kriteria penerimaan dan tautkan hasilnya ke ORD-SPEC.
```

</details>

- [ ] **ORD-API — Implementasikan pembuatan dan siklus pesanan.** [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt ORD-API</summary>

```text
$implement-from-spec order-management

Implementasikan cakupan yang disetujui pada ORD-SPEC. Simpan snapshot pesanan sesuai kontrak, termasuk identitas tamu dan alamat. Verifikasi idempotensi, transisi status, serta isolasi tenant sesuai kriteria penerimaan dan tautkan hasilnya ke ORD-API.
```

</details>

### Integrasi Checkout

- [ ] **CHK-SPEC — Setujui spec lengkap Checkout.** [Draf spec](../specs/checkout-management.md) · [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt CHK-SPEC</summary>

```text
$write-module-spec

Finalisasi docs/specs/checkout-management.md dengan hasil CHK-DATA dan kontrak yang ditautkan dari TX-CONTRACT, ORD-SPEC, PAY-SPEC, dan SHP-SPEC. Sepakati validasi, perhitungan total, dan hasil pengiriman pesanan. Masukkan CM-03 dan CART-06 beserta skenario penerimaannya. Konfirmasikan spec dan tautkan hasilnya ke CHK-SPEC.
```

</details>

- [ ] **CHK-API — Implementasikan validasi dan pengiriman pesanan.** [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt CHK-API</summary>

```text
$implement-from-spec checkout-management

Implementasikan cakupan yang disetujui pada CHK-SPEC. Pakai keranjang dan konteks tenant yang sama saat memvalidasi item dan mengirim pesanan. Jalankan penerimaan API sesuai spec. Tautkan hasilnya ke CHK-API dan lanjutkan penerimaan lintas modul lewat TX-AT setelah semua prasyaratnya selesai.
```

</details>

- [ ] **TX-AT — Verifikasi transaksi backend lintas modul.** [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi) · [Integration gates](development-dependencies.md#integration-gates--acceptance-scenarios)

<details>
<summary>Prompt TX-AT</summary>

```text
$bruno-api-testing

Jalankan penerimaan transaksi pada backend lokal melalui Bruno. Pakai kontrak Cart, Checkout, Order, Inventory, Payment, dan Shipping yang disetujui. Buktikan CART-AT-06 dan gate IG-03 sampai IG-07 yang berlaku, termasuk pesanan ganda, reservasi, pembayaran manual, dan pemenuhan terisolasi per tenant. Catat hasil per skenario pada TX-AT.
```

</details>

### Customer Management

- [ ] **CUS-AT — Verifikasi identitas tamu pada Cart, Checkout, dan Order.** [Spec disetujui](../specs/customer-management.md) · [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

<details>
<summary>Prompt CUS-AT</summary>

```text
$bruno-api-testing

Verifikasi CM-AT-01 sampai CM-AT-03 sesuai docs/specs/customer-management.md. Pakai alur Cart, Checkout, dan Order yang sudah terintegrasi dan buktikan aturan identitas tamu serta isolasi tenant. Tautkan hasil penerimaan ke CUS-AT.
```

</details>

### Fondasi Angular dan Tailwind

- [ ] **0B — Selesaikan rute Platform Admin, Tenant Admin, dan Storefront.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt 0B</summary>

```text
Kerjakan 0B di frontend/. Baca frontend/README.md serta kontrak konteks login pada User Management dan pemetaan toko pada Product Management. Pastikan Platform Admin memakai titik masuk tersendiri, sementara URL toko mengarah ke Tenant Admin atau Storefront sesuai jalur. Uji host langsung, prefiks toko, tautan langsung, dan muat ulang di browser. Tautkan hasilnya ke 0B.
```

</details>

- [ ] **0C — Review pola form dan tabel admin.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt 0C</summary>

```text
$design-ui

Rancang satu form login dan satu tabel akun sebagai pola bersama Platform Admin dan Tenant Admin. Gunakan kontrak User Management dan prototipe Tenant Admin sebagai acuan. Sertakan filter, keadaan memuat, kosong, gagal, dan fokus keyboard. Tautkan hasil review ke 0C.
```

</details>

- [ ] **1A — Review layout Platform Admin.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt 1A</summary>

```text
$design-ui

Rancang layout Platform Admin dengan pola 0C dan rute 0B. Gunakan daftar operator untuk meninjau navigasi, area kerja, dan tindakan sesuai izin dari User Management. Tautkan hasil review ke 1A.
```

</details>

- [ ] **1B — Review layout Tenant Admin yang sudah diprototipekan.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt 1B</summary>

```text
$design-ui

Tinjau prototipe layout di frontend/apps/tenant-admin terhadap pola 0C, rute 0B, dan User Management. Pakai daftar staf sebagai contoh untuk memeriksa nama toko, izin navigasi, dan perilaku desktop serta seluler. Tautkan hasil review ke 1B.
```

</details>

- [ ] **1C — Review layout Storefront.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt 1C</summary>

```text
$design-ui

Rancang kerangka Storefront yang disepakati pada SF-SPEC. Gunakan rute 0B, identitas dari Store Settings, dan daftar serta detail publik yang tersedia. Review katalog, navigasi, footer, dan keadaan toko nonaktif di layar kecil. Tautkan hasil review ke 1C.
```

</details>

### Admin

- [ ] **UI-PA-ACCESS — Integrasikan login Platform Admin dan alur baca operator.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-PA-ACCESS</summary>

```text
Lanjutkan layout 1A. Rinci dan implementasikan alur login Platform Admin, daftar operator, dan detail operator terhadap User Management. Gunakan API yang tersedia. Verifikasi titik masuk, akses sesuai izin, dan penolakan di browser. Tautkan hasilnya ke UI-PA-ACCESS.
```

</details>

- [ ] **UI-TA-ACCESS — Integrasikan login Tenant Admin dan alur baca staf.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-TA-ACCESS</summary>

```text
Lanjutkan layout 1B. Rinci dan implementasikan alur dari /admin pada URL toko, login dengan password sementara, penggantian password, dan pembukaan daftar staf. Buktikan sesi ditolak pada URL toko lain. Gunakan User Management sebagai kontrak dan tautkan hasil browser ke UI-TA-ACCESS.
```

</details>

- [ ] **UI-PA-ACCOUNTS — Integrasikan pengelolaan operator, role platform, dan Help Center.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-PA-ACCOUNTS</summary>

```text
Gunakan UI-PA-ACCESS dan tiket User Management untuk merinci serta mengintegrasikan aksi operator, role platform, dan Help Center yang sudah disetujui. Gunakan pola daftar, detail, dan aksi dari review admin. Verifikasi tindakan sesuai izin di browser dan tautkan hasilnya ke UI-PA-ACCOUNTS.
```

</details>

- [ ] **UI-TA-ACCOUNTS — Integrasikan pengelolaan staf dan role tenant.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-TA-ACCOUNTS</summary>

```text
Gunakan UI-TA-ACCESS dan tiket akun serta role tenant dari User Management untuk merinci dan mengintegrasikan aksi staf sesuai izin. Verifikasi daftar, detail, dan aksi yang diizinkan serta pemisahan toko di browser. Tautkan hasilnya ke UI-TA-ACCOUNTS.
```

</details>

- [ ] **UI-ONBOARD — Integrasikan pengajuan toko dan provisioning.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-ONBOARD</summary>

```text
Gunakan UM-08 dan tiket User 02 untuk merinci formulir pengajuan publik, peninjauan di Platform Admin, dan onboarding langsung. Hubungkan alur ke API yang disetujui. Verifikasi bahwa penyelesaian kedua jalur menghasilkan tenant, alamat final, dan akses pemilik sesuai izin. Tautkan hasil browser ke UI-ONBOARD.
```

</details>

- [ ] **UI-TENANTS — Integrasikan daftar tenant dan pengelolaan status.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-TENANTS</summary>

```text
Gunakan UI-PA-ACCESS dan TM-01 sampai TM-04 untuk menghubungkan daftar tenant serta aksi nonaktifkan dan aktifkan kembali ke API. Buktikan kontrol sesuai izin dan periksa kembali akses publik pada URL yang sama sesuai TM-AT-05. Tautkan hasil browser ke UI-TENANTS.
```

</details>

- [ ] **UI-SKU-PATTERN — Review pola pemilihan produk, varian, dan SKU.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-SKU-PATTERN</summary>

```text
$design-ui

Gunakan prototipe Produk, Product Management, dan Inventory Management untuk mereview cara admin memilih produk, varian, serta SKU. Sertakan contoh pemilihan untuk katalog dan penerimaan stok. Tautkan hasil review ke UI-SKU-PATTERN agar kedua integrasi dapat memakai pola yang sama.
```

</details>

- [ ] **UI-CATALOG — Integrasikan pengelolaan produk di Tenant Admin.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-CATALOG</summary>

```text
Gunakan prototipe Produk, UI-TA-ACCESS, dan tiket Product Management untuk merinci serta menghubungkan alur draft, kategori, varian, SKU, media, dan publikasi ke API yang tersedia. Gunakan hasil review UI-SKU-PATTERN. Verifikasi alurnya di browser dan tautkan hasilnya ke UI-CATALOG.
```

</details>

- [ ] **UI-INVENTORY — Integrasikan penerimaan, koreksi, dan saldo stok.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-INVENTORY</summary>

```text
Gunakan UI-TA-ACCESS, hasil review UI-SKU-PATTERN, dan tiket Inventory Management v1. Rinci dan hubungkan penerimaan serta koreksi stok ke saldo dan riwayat varian. Verifikasi alur dari pemilihan SKU hingga perubahan saldo di browser. Tautkan hasilnya ke UI-INVENTORY.
```

</details>

- [ ] **UI-IDENTITY — Integrasikan formulir identitas toko.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-IDENTITY</summary>

```text
Gunakan UI-TA-ACCESS dan kontrak Store Settings untuk merinci serta mengintegrasikan form nama, kontak publik, dan logo. Periksa bahwa perubahan oleh admin yang berwenang tampil di toko yang sesuai. Tautkan hasil verifikasi ke UI-IDENTITY.
```

</details>

### Storefront Management

- [ ] **SF-SPEC — Setujui navigasi dan susunan dasar Storefront.** [Draf spec](../specs/storefront-management.md) · [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt SF-SPEC</summary>

```text
$write-module-spec

Bahas draf docs/specs/storefront-management.md dengan melihat halaman publik yang sudah tersedia. Mulai dari navigasi yang dibutuhkan pengunjung saat membuka toko. Rujuk Store Settings untuk identitas publik serta Product Management dan Product Discovery untuk katalog.
```

</details>

- [ ] **SF-UI — Integrasikan kerangka, daftar, dan detail produk publik.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt SF-UI</summary>

```text
$implement-from-spec storefront-management

Implementasikan cakupan SF-SPEC dan layout yang direview pada 1C. Gunakan kontrak identitas toko, daftar produk terbit, detail produk, dan status stok varian yang tersedia. Verifikasi alur buka toko, pilih produk, buka detail, lalu pilih varian di browser. Tautkan hasilnya ke SF-UI.
```

</details>

- [ ] **PD-CATEGORIES — Sepakati sumber pilihan kategori publik.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt PD-CATEGORIES</summary>

```text
$write-module-spec

Bahas cara halaman /products memperoleh pilihan kategori sesuai bagian Perilaku tahap frontend di docs/specs/product-discovery.md. Sepakati kontrak sumber data kategori, termasuk tenant, kategori sekunder, produk terbit yang habis, dan kestabilan pilihan saat pencarian berubah. Tautkan keputusan ke PD-CATEGORIES.
```

</details>

- [ ] **PD-UI — Integrasikan pencarian dan filter kategori pada katalog publik.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt PD-UI</summary>

```text
$implement-from-spec product-discovery

Kerjakan cakupan frontend Product Discovery pada /products memakai SF-UI, API pencarian, dan sumber kategori yang disetujui. Verifikasi PD-AT-07 sampai PD-AT-09 di browser sesuai spec, termasuk hasil kosong, pagination, dan pemulihan filter dari URL. Tautkan hasilnya ke PD-UI.
```

</details>

### Alur pembelian di browser

- [ ] **UI-CART — Integrasikan keranjang tamu di Storefront.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-CART</summary>

```text
Rinci dan implementasikan alur keranjang tamu pada SF-UI memakai Cart Management v1. Verifikasi tambah, ubah, hapus, pemulihan keranjang, serta stok kurang dan pilihan yang ditarik. Gunakan API yang disetujui dan tautkan hasil browser ke UI-CART.
```

</details>

- [ ] **UI-CHECKOUT — Integrasikan checkout tamu sampai konfirmasi pesanan.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-CHECKOUT</summary>

```text
Rinci dan integrasikan form Checkout dari UI-CART. Gunakan kontrak yang disetujui untuk identitas, alamat, pilihan bayar dan kirim, validasi item, dan konfirmasi pesanan. Verifikasi alur berhasil serta perbaikan pilihan saat Checkout menolak pengiriman. Tautkan hasil browser ke UI-CHECKOUT.
```

</details>

- [ ] **UI-PAYMENT — Integrasikan bukti transfer dan verifikasi admin.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-PAYMENT</summary>

```text
Gunakan kontrak Order dan Payment untuk merinci serta mengintegrasikan penyerahan bukti transfer oleh pembeli dan verifikasi oleh Tenant Admin. Verifikasi izin tindakan admin dan status yang terlihat oleh pembeli di browser. Tautkan hasilnya ke UI-PAYMENT.
```

</details>

- [ ] **UI-SHIPPING — Integrasikan pemenuhan dan pelacakan pesanan.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

<details>
<summary>Prompt UI-SHIPPING</summary>

```text
Gunakan kontrak Order dan Shipping untuk merinci serta mengintegrasikan tindakan pemenuhan Tenant Admin dan informasi pengiriman bagi pembeli. Verifikasi perubahan status sesuai izin dan pembatasan tenant di browser. Tautkan hasilnya ke UI-SHIPPING.
```

</details>

- [ ] **MVP-AT — Verifikasi perjalanan pembeli dan operator toko secara utuh.** [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend) · [IG-08](development-dependencies.md#integration-gates--acceptance-scenarios)

<details>
<summary>Prompt MVP-AT</summary>

```text
Jalankan IG-08 dari docs/planning/development-dependencies.md pada aplikasi yang terintegrasi. Buktikan katalog toko, keranjang tamu, Checkout, konfirmasi Order, pembayaran manual dan verifikasi admin, hingga pemenuhan. Gunakan skenario penerimaan dan data tenant terpisah sesuai spec. Tautkan hasil browser dan Bruno yang relevan ke MVP-AT.
```

</details>

## Selesai

- [x] **User Management — Spec dan backend akses Platform serta Tenant.** [Spec dan lima tiket selesai](../specs/user-management.md#implementation-tickets)
- [x] **Product Management — Spec dan backend draft, SKU, media, serta publikasi.** [Spec dan tiga tiket selesai](../specs/product-management.md#implementation-tickets)
- [x] **Tenant Management — Spec dan backend penonaktifan serta aktivasi kembali.** [Spec](../specs/tenant-management.md) · [Verifikasi TM-AT-01 sampai TM-AT-05](../../bruno/tenant-management/README.md#hasil-verifikasi)
- [x] **Store Settings — Spec dan backend identitas publik toko.** [Spec dan dua tiket selesai](../specs/store-settings.md#implementation-tickets) · [Verifikasi gabungan](../tickets/store-settings/02-logo-toko.md#verifikasi-gabungan)
- [x] **Inventory Management — Spec dan backend penerimaan, koreksi, serta saldo.** [Spec dan dua tiket selesai](../specs/inventory-management.md#implementation-tickets)
- [x] **Product Discovery — Spec pencarian dan filter publik.** [Spec](../specs/product-discovery.md)
- [x] **Customer Management — Spec kebijakan checkout tamu v1.** [Spec](../specs/customer-management.md)
- [x] **Cart Management — Spec keranjang tamu dan ketersediaan stok.** [Spec](../specs/cart-management.md)
- [x] **0A — Bootstrap Angular dan Tailwind untuk tiga aplikasi.** [Verifikasi instalasi, dev, build, dan proxy dengan server uji](../../frontend/README.md#verifikasi-0a)
- [x] **Tenant Admin — Token tema warna terpusat.** [Spec](../specs/tenant-admin-color-theme.md) · [Implementasi theme.css](../../frontend/apps/tenant-admin/src/theme.css)
- [x] **Tenant Admin — Tema Light, Dark, dan Ikuti Sistem.** TA-MODE-AT-01 sampai TA-MODE-AT-04 tercatat lulus di Chromium desktop dan seluler. Build Tenant Admin lulus. [Skenario penerimaan](../specs/tenant-admin-light-dark-theme.md#testing-decisions)

## Backlog pasca-MVP

[Prioritas dan cakupan](module-roadmap.md#module-matrix) · [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

### Pricing & Promotion

- [ ] **PRICING-SPEC — Tentukan jenis promosi yang dibutuhkan untuk versi pertama.** [Draf spec](../specs/pricing-promotion.md)

<details>
<summary>Prompt PRICING-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/pricing-promotion.md sebagai draf. Bahas jenis promosi yang paling dibutuhkan toko dan dampaknya pada harga saat Checkout. Gunakan keputusan snapshot harga DEP-07 sebagai acuan. Catat cakupan dan kriteria yang saya setujui.
```

</details>

### Notification Management

- [ ] **NOTIF-SPEC — Tentukan pemberitahuan transaksi pertama.** [Draf spec](../specs/notification-management.md)

<details>
<summary>Prompt NOTIF-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/notification-management.md sebagai draf. Mulai dari pemberitahuan yang paling perlu diterima pembeli setelah pesanan dibuat. Bahas peristiwa pemicu dan data yang boleh dikirim. Catat cakupan dan kriteria yang saya setujui.
```

</details>

### Reporting & Analytics

- [ ] **REPORT-SPEC — Tentukan laporan pertama untuk pengelola toko.** [Draf spec](../specs/reporting-analytics.md)

<details>
<summary>Prompt REPORT-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/reporting-analytics.md sebagai draf. Mulai dari keputusan operasional yang perlu dibantu laporan. Bahas metrik dan cakupan data tenant serta platform. Catat cakupan dan kriteria yang saya setujui.
```

</details>

### Tax Management

- [ ] **TAX-SPEC — Tentukan kapan rincian pajak ditampilkan dan disimpan.** [Draf spec](../specs/tax-management.md)

<details>
<summary>Prompt TAX-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/tax-management.md sebagai draf. Mulai dari tahap Checkout saat pembeli perlu melihat rincian pajak. Rujuk keputusan DEP-07 dan snapshot total pada Order. Catat cakupan dan kriteria yang saya setujui.
```

</details>

### Platform Configuration

- [ ] **PLATFORM-CONFIG-SPEC — Tentukan pengaturan global pertama.** [Draf spec](../specs/platform-configuration.md)

<details>
<summary>Prompt PLATFORM-CONFIG-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/platform-configuration.md sebagai draf. Mulai dari pengaturan global pertama yang perlu diubah operator. Bahas izin, nilai bawaan, dan dampak perubahan terhadap tenant. Catat cakupan dan kriteria yang saya setujui.
```

</details>

### Return & Refund

- [ ] **RETURN-SPEC — Tentukan kebijakan pengembalian pesanan.** [Draf spec](../specs/return-refund.md)

<details>
<summary>Prompt RETURN-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/return-refund.md sebagai draf. Mulai dari kondisi pengajuan pengembalian. Rujuk status Order, hasil verifikasi Payment, dan dampak pengembalian pada Inventory. Catat cakupan dan kriteria yang saya setujui.
```

</details>

### POS Management

- [ ] **POS-SPEC — Tentukan cakupan penjualan kasir.** [Draf spec](../specs/pos-management.md)

<details>
<summary>Prompt POS-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/pos-management.md sebagai draf. Mulai dari kemampuan kasir saat koneksi terputus. Bahas dampaknya pada identitas varian, saldo stok, dan pencatatan transaksi. Catat cakupan dan kriteria yang saya setujui.
```

</details>

### Review & Rating

- [ ] **REVIEW-SPEC — Tentukan siapa yang dapat mengulas produk.** [Draf spec](../specs/review-rating.md)

<details>
<summary>Prompt REVIEW-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/review-rating.md sebagai draf. Mulai dari siapa yang berhak memberi ulasan. Bahas bagaimana transaksi tamu dapat membuktikan kelayakan secara tenant-scoped. Catat cakupan dan kriteria yang saya setujui.
```

</details>

### Audit & Activity Log

- [ ] **AUDIT-SPEC — Tentukan peristiwa audit prioritas.** [Draf spec](../specs/audit-activity-log.md)

<details>
<summary>Prompt AUDIT-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/audit-activity-log.md sebagai draf. Mulai dari peristiwa yang perlu dicatat pada versi pertama. Bahas aktor, data yang aman disimpan, dan izin melihat riwayat. Catat cakupan dan kriteria yang saya setujui.
```

</details>

### Subscription & Billing

- [ ] **BILLING-SPEC — Putuskan kebutuhan langganan SaaS.** [Draf spec](../specs/subscription-billing.md)

<details>
<summary>Prompt BILLING-SPEC</summary>

```text
$write-module-spec

Gunakan docs/specs/subscription-billing.md sebagai draf. Mulai dari keputusan apakah Dagantara akan memakai model langganan SaaS. Bahas cakupan billing setelah model bisnis dipilih. Catat cakupan dan kriteria yang saya setujui.
```

</details>
