# Progres Modul Dagantara

Status spesifikasi dan implementasi tiap modul. [Prasyarat pengembangan](development-dependencies.md#prasyarat-untuk-todo) · [Roadmap](module-roadmap.md)

Tracker ini mencakup pengerjaan aplikasi dan verifikasi di lingkungan development. Uji penerimaan memakai tenant dan data uji. Deployment dan penyiapan tenant operasional dibahas setelah tahap development. [Penerimaan MVP di development](mvp-acceptance.md)

## Sedang dikerjakan

Belum ada pekerjaan yang tercatat sedang dikerjakan.

## Siap dikerjakan

- [Cart Management](#cart-management) — Bangun API keranjang tamu.
- [Checkout Management](#checkout-management) — Bahas data wajib untuk mengirim pesanan.
- [Fondasi frontend](#fondasi-angular-dan-tailwind) — Verifikasi koneksi ketiga aplikasi Angular ke Spring Boot.

## Backend MVP

### User Management

- [x] Spec selesai — [Akses Platform dan Tenant](../specs/user-management.md)
- [x] Kode selesai — [Lima tiket implementasi](../specs/user-management.md#implementation-tickets)

### Product Management

- [x] Spec selesai — [Katalog produk, varian, media, dan publikasi](../specs/product-management.md)
- [x] Kode selesai — [Tiga tiket implementasi](../specs/product-management.md#implementation-tickets)

### Tenant Management

- [x] Spec selesai — [Penonaktifan dan aktivasi kembali](../specs/tenant-management.md)
- [x] Kode selesai — [TM-AT-01 sampai TM-AT-05](../../bruno/tenant-management/README.md#hasil-verifikasi)

### Store Settings

- [x] Spec selesai — [Identitas publik toko](../specs/store-settings.md)
- [x] Kode selesai — [Dua tiket implementasi](../specs/store-settings.md#implementation-tickets) · [Verifikasi gabungan](../tickets/store-settings/02-logo-toko.md#verifikasi-gabungan)

### Inventory Management

- [x] Spec selesai — [Penerimaan, koreksi, dan saldo v1](../specs/inventory-management.md)
- [x] Kode selesai — [Dua tiket implementasi](../specs/inventory-management.md#implementation-tickets)

### Reservasi stok

- [ ] Spec selesai — **Menunggu prasyarat** · [DEP-03](development-dependencies.md#open-decisions--blockers)

  <details>
  <summary>Prompt INV-RES-SPEC · Setujui aturan siklus reservasi stok</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $write-module-spec

  Bahas perubahan Inventory untuk reservasi stok dengan TX-CONTRACT, PAY-SPEC, dan DEP-03. Mulai dari kapan stok ditahan dan sampai kapan. Sepakati kapan stok dilepas atau dikomit, serta hasil yang harus terlihat saat ada permintaan bersamaan. Tautkan spec lanjutan yang disetujui ke INV-RES-SPEC.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec**

  <details>
  <summary>Prompt INV-RES · Implementasikan reservasi stok</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $implement-from-spec

  Implementasikan spec reservasi yang ditautkan pada INV-RES-SPEC. Verifikasi tahan, lepas, komit, kedaluwarsa, dan permintaan bersamaan sesuai kriteria yang disetujui. Tautkan hasilnya ke INV-RES. Verifikasi lintas modul dijalankan di TX-AT.
  ```

  </details>

### Product Catalog / Discovery

- [x] Spec selesai — [Pencarian dan filter produk publik](../specs/product-discovery.md)
- [x] Kode selesai — `PD-API` · [Verifikasi PD-AT-01 sampai PD-AT-06](../../bruno/product-discovery/README.md#hasil-verifikasi)

  <details>
  <summary>Prompt verifikasi ulang PD-API</summary>

  ```text
  $implement-from-spec product-discovery

  Verifikasi ulang API pencarian nama dan filter kategori sesuai bruno/product-discovery/README.md. Jalankan PD-AT-01 sampai PD-AT-06. Kontrol halaman dan PD-AT-07 sampai PD-AT-09 dilacak di PD-UI.
  ```

  </details>

### Customer Management

- [x] Spec selesai — [Checkout tamu v1](../specs/customer-management.md)
- [ ] Kode selesai — **Menunggu integrasi Cart, Checkout, dan Order** · [CM-AT-01 sampai CM-AT-03](../specs/customer-management.md#testing-decisions)

  <details>
  <summary>Prompt CUS-AT · Verifikasi identitas tamu pada Cart, Checkout, dan Order</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $bruno-api-testing

  Verifikasi CM-AT-01 sampai CM-AT-03 sesuai docs/specs/customer-management.md. Pakai alur Cart, Checkout, dan Order yang sudah terintegrasi dan buktikan aturan identitas tamu serta isolasi tenant. Tautkan hasil penerimaan ke CUS-AT.
  ```

  </details>

### Cart Management

- [x] Spec selesai — [Keranjang tamu dan ketersediaan stok](../specs/cart-management.md)
- [ ] Kode selesai — **Siap dikerjakan** · [CART-AT-01 sampai CART-AT-05](../specs/cart-management.md#testing-decisions)

  <details>
  <summary>Prompt CART-API · Bangun API keranjang tamu</summary>

  [Prasyarat](development-dependencies.md#pekerjaan-awal-mvp)

  ```text
  $implement-from-spec cart-management

  Implementasikan CART-01 sampai CART-05 sesuai docs/specs/cart-management.md. Verifikasi CART-AT-01 sampai CART-AT-05 dengan Bruno, termasuk pemisahan keranjang antartoko, dan tautkan hasilnya ke CART-API. Penerimaan CART-AT-06 dijalankan di TX-AT.
  ```

  </details>

### Checkout Management

- [ ] Spec selesai — **Pembahasan data wajib siap dimulai** · [Draf spec](../specs/checkout-management.md)

  - [ ] `CHK-DATA` · Sepakati data wajib untuk mengirim pesanan

    <details>
    <summary>Prompt CHK-DATA</summary>

    [Prasyarat](development-dependencies.md#pekerjaan-awal-mvp)

    ```text
    $write-module-spec

    Bahas data yang wajib diisi pembeli sebelum membuat pesanan. Mulai dari keputusan pembuka di docs/specs/checkout-management.md, dengan CM-03 dan CART-06 sebagai aturan yang berlaku. Ajukan satu keputusan per putaran, sertakan opsi dan rekomendasi, lalu catat jawaban di draf setelah saya setuju. Tentukan kebutuhan datanya agar pembahasan alamat dan kontrak pesanan bisa dimulai. Finalisasi spec Checkout dilacak di CHK-SPEC.
    ```

    </details>


  - [ ] `TX-CONTRACT` · Sepakati kontrak bersama Checkout dan Order

    <details>
    <summary>Prompt TX-CONTRACT</summary>

    [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

    ```text
    $write-module-spec

    Baca draf Checkout dan Order, hasil CHK-DATA, dan DEP-03, DEP-06, serta DEP-07 di docs/planning/development-dependencies.md. Mulai dari status awal pesanan saat Checkout berhasil. Bahas identitas pesanan, transisi dan pembatalan, idempotensi, serta snapshot harga. Sepakati tanggung jawab pemeriksaan akses pesanan yang digunakan Payment dan Shipping. Sepakati kapan reservasi dibuat dan hasil verifikasi pembayaran mana yang mengubah status pesanan serta memicu perubahan reservasi. Catat kontrak bersama yang saya setujui agar PAY-SPEC bisa berjalan dan INV-RES-SPEC bisa merinci durasi, kedaluwarsa, pelepasan, serta komit stok. Tautkan hasilnya ke TX-CONTRACT.
    ```

    </details>


  - [ ] `CHK-SPEC` · Setujui spec lengkap Checkout

    <details>
    <summary>Prompt CHK-SPEC</summary>

    [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

    ```text
    $write-module-spec

    Finalisasi docs/specs/checkout-management.md dengan hasil CHK-DATA dan kontrak yang ditautkan dari TX-CONTRACT, ORD-SPEC, PAY-SPEC, dan SHP-SPEC. Sepakati validasi, perhitungan total, dan hasil pengiriman pesanan. Masukkan CM-03 dan CART-06 beserta skenario penerimaannya. Konfirmasikan spec dan tautkan hasilnya ke CHK-SPEC.
    ```

    </details>
- [ ] Kode selesai — **Menunggu spec dan prasyarat integrasi**

  - [ ] `CHK-API` · Implementasikan validasi dan pengiriman pesanan

    <details>
    <summary>Prompt CHK-API</summary>

    [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

    ```text
    $implement-from-spec checkout-management

    Implementasikan cakupan yang disetujui pada CHK-SPEC. Pakai keranjang dan konteks tenant yang sama saat memvalidasi item dan mengirim pesanan. Jalankan penerimaan API sesuai spec. Tautkan hasilnya ke CHK-API dan lanjutkan penerimaan lintas modul lewat TX-AT setelah semua prasyaratnya selesai.
    ```

    </details>


  - [ ] `TX-AT` · Verifikasi transaksi backend lintas modul

    <details>
    <summary>Prompt TX-AT</summary>

    [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

    ```text
    $bruno-api-testing

    Jalankan penerimaan transaksi pada backend lokal melalui Bruno. Pakai kontrak Cart, Checkout, Order, Inventory, Payment, dan Shipping yang disetujui. Buktikan CART-AT-06 dan gate IG-03 sampai IG-07 yang berlaku, termasuk pesanan ganda, reservasi, pembayaran manual, dan pemenuhan terisolasi per tenant. Catat hasil per skenario pada TX-AT.
    ```

    </details>

### Order Management

- [ ] Spec selesai — **Menunggu kontrak transaksi** · [Draf spec](../specs/order-management.md)

  <details>
  <summary>Prompt ORD-SPEC · Setujui spec siklus pesanan</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $write-module-spec

  Finalisasi docs/specs/order-management.md memakai TX-CONTRACT dan keputusan Address, Inventory, Payment, dan Shipping. Petakan transisi, aktor, snapshot, dan idempotensi. Sepakati izin staf untuk membaca daftar, detail, dan riwayat pesanan, serta cara pembeli tamu membuka kembali pesanannya untuk melanjutkan pembayaran dan melihat pengiriman. Ikuti CM-03 untuk identitas pembeli per pesanan. Tetapkan data yang boleh terlihat untuk setiap aktor serta skenario akses sah dan penolakan untuk pesanan lain atau URL tenant lain. Konfirmasikan cakupan serta kriteria penerimaan dan tautkan hasilnya ke ORD-SPEC.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec**

  <details>
  <summary>Prompt ORD-API · Implementasikan pembuatan, pembacaan, dan siklus pesanan</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $implement-from-spec order-management

  Implementasikan cakupan yang disetujui pada ORD-SPEC, termasuk pembacaan daftar, detail, dan riwayat oleh staf serta akses kembali pembeli tamu. Simpan snapshot pesanan sesuai kontrak, termasuk identitas tamu dan alamat. Verifikasi dengan Bruno bahwa aktor yang berwenang memperoleh data sesuai cakupan dan percobaan akses yang tidak sah ditolak. Buktikan idempotensi, transisi status, dan isolasi tenant sesuai kriteria penerimaan. Tautkan hasilnya ke ORD-API.
  ```

  </details>

### Payment Management

- [ ] Spec selesai — **Menunggu kontrak transaksi** · [Draf spec](../specs/payment-management.md)

  <details>
  <summary>Prompt PAY-SPEC · Setujui spec transfer manual dan verifikasi admin</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $write-module-spec

  Lengkapi docs/specs/payment-management.md memakai TX-CONTRACT. Mulai dari bukti transfer yang perlu disampaikan pembeli. Sepakati pilihan bayar yang dipakai Checkout, aksi verifikasi, dan pengaruh hasil verifikasi pada pesanan. Gunakan pemicu perubahan pesanan dan reservasi yang sudah disepakati di TX-CONTRACT. Catat hasil verifikasi yang perlu diteruskan ke INV-RES-SPEC dan tautkan hasil pembahasan ke PAY-SPEC.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec**

  <details>
  <summary>Prompt PAY-API · Implementasikan transfer manual dan verifikasi admin</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $implement-from-spec payment-management

  Implementasikan cakupan yang disetujui pada PAY-SPEC terhadap kontrak Order. Verifikasi alur transfer manual, izin admin, dan isolasi tenant dengan Bruno sesuai kriteria penerimaan. Tautkan hasilnya ke PAY-API.
  ```

  </details>

### Shipping Management

- [ ] Spec selesai — **Menunggu kontrak transaksi dan alamat** · [Draf spec](../specs/shipping-management.md)

  <details>
  <summary>Prompt SHP-SPEC · Setujui spec ongkir dan pemenuhan pesanan</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $write-module-spec

  Lengkapi docs/specs/shipping-management.md memakai TX-CONTRACT dan ADR-SPEC. Mulai dari cara menghitung ongkir sebelum pesanan dibuat. Sepakati pilihan pengiriman untuk Checkout serta aksi pemenuhan dan status yang tercatat pada pesanan.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec**

  <details>
  <summary>Prompt SHP-API · Implementasikan pilihan kirim dan pemenuhan pesanan</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $implement-from-spec shipping-management

  Implementasikan cakupan yang disetujui pada SHP-SPEC, termasuk bagian alamat kirim yang menjadi tanggung jawab Shipping. Verifikasi ongkir, pemenuhan dan isolasi tenant dengan Bruno sesuai kriteria penerimaan. Tautkan hasilnya ke SHP-API.
  ```

  </details>

### Address & Location Management

- [ ] Spec selesai — **Menunggu pembahasan data Checkout** · [Draf spec](../specs/address-location-management.md)

  <details>
  <summary>Prompt ADR-SPEC · Sepakati kontrak alamat tujuan dan asal kirim</summary>

  [Prasyarat](development-dependencies.md#kontrak-dan-api-transaksi)

  ```text
  $write-module-spec

  Mulai dari data alamat tujuan minimum pada draf Address & Location, hasil CHK-DATA, dan DEP-05. Bahas kepemilikan alamat, nilai yang disalin ke pesanan, serta data asal yang dibutuhkan Shipping. Konfirmasikan spec dan tentukan tanggung jawab Checkout, Order, serta Shipping atas alamat.
  ```

  </details>
- [ ] Kode selesai — Penerapan dilacak di [Checkout](#checkout-management), [Order](#order-management), dan [Shipping](#shipping-management).

## Fondasi Angular dan Tailwind

- [ ] Spec selesai — Review pola UI bersama dan kontrak izin efektif masih terbuka.

  - [ ] `0C` · Review pola form dan tabel admin

    <details>
    <summary>Prompt 0C</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $design-ui

    Rancang satu form login dan satu tabel akun sebagai pola bersama Platform Admin dan Tenant Admin. Gunakan kontrak User Management dan prototipe Tenant Admin sebagai acuan. Sertakan filter, keadaan memuat, kosong, gagal, dan fokus keyboard. Tautkan hasil review ke 0C.
    ```

    </details>

  - [ ] `ADMIN-ACCESS-SPEC` · Sepakati sumber izin efektif untuk kedua aplikasi admin

    <details>
    <summary>Prompt ADMIN-ACCESS-SPEC</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $write-module-spec

    Tinjau kontrak login dan sumber permission efektif pada User Management. Sepakati cara Platform Admin dan Tenant Admin memperoleh izin aktor untuk navigasi dan tombol, termasuk saat halaman dimuat ulang dan setelah izin berubah. Pertahankan pemeriksaan izin dan konteks tenant di backend. Catat apakah kontrak yang ada cukup atau membutuhkan perubahan. Tautkan keputusan ke ADMIN-ACCESS-SPEC.
    ```

    </details>
- [ ] Kode selesai — **0A selesai** · [Bukti bootstrap](../../frontend/README.md#verifikasi-0a) · **FE-SMOKE siap** · Rute tiga aplikasi menunggu fase frontend.

  - [ ] `FE-SMOKE` · Verifikasi proxy Angular dengan Spring Boot lokal

    <details>
    <summary>Prompt FE-SMOKE</summary>

    [Prasyarat](development-dependencies.md#pekerjaan-awal-mvp)

    ```text
    $spring-boot-run

    Lanjutkan verifikasi lokal yang tercatat di frontend/README.md. Siapkan backend dan PostgreSQL lokal sesuai panduan repo, lalu periksa /actuator/health melalui ketiga dev server Angular. Jalankan smoke test Bruno dari bruno/. Catat hasil per aplikasi dan perbarui FE-SMOKE setelah pengecekan berhasil.
    ```

    </details>


  - [ ] `0B` · Selesaikan rute Platform Admin, Tenant Admin, dan Storefront

    <details>
    <summary>Prompt 0B</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Kerjakan 0B di frontend/. Baca frontend/README.md serta kontrak konteks login pada User Management dan pemetaan toko pada Product Management. Pastikan Platform Admin memakai titik masuk tersendiri, sementara URL toko mengarah ke Tenant Admin atau Storefront sesuai jalur. Uji host langsung, prefiks toko, tautan langsung, dan muat ulang di browser. Tautkan hasilnya ke 0B.
    ```

    </details>

  - [ ] `ADMIN-ACCESS-DATA` · Siapkan dan verifikasi sumber izin efektif

    <details>
    <summary>Prompt ADMIN-ACCESS-DATA</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec

    Gunakan kontrak yang ditautkan di ADMIN-ACCESS-SPEC. Verifikasi sumber data yang tersedia dan implementasikan perubahan backend jika diperlukan oleh kontrak. Jika memakai HTTP, buktikan dengan Bruno hasil untuk operator platform, staf tenant, perubahan izin, dan penolakan konteks tenant yang salah. Tautkan hasilnya ke ADMIN-ACCESS-DATA.
    ```

    </details>

## Frontend dan desain UI

Gunakan [fondasi Angular dan Tailwind](#fondasi-angular-dan-tailwind) untuk pekerjaan bersama dan [penerimaan MVP](mvp-acceptance.md) untuk uji lintas aplikasi.

### Platform Admin

- [ ] Spec selesai — Review layout menunggu fondasi frontend.

  <details>
  <summary>Prompt 1A · Review layout Platform Admin</summary>

  [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

  ```text
  $design-ui

  Rancang layout Platform Admin dengan pola 0C dan rute 0B. Gunakan daftar operator untuk meninjau navigasi, area kerja, dan tindakan sesuai izin dari User Management. Tautkan hasil review ke 1A.
  ```

  </details>
- [ ] Kode selesai — **Menunggu layout dan prasyarat integrasi** · [User Management](../specs/user-management.md) · [Tenant Management](../specs/tenant-management.md)

  - [ ] `UI-PA-ACCESS` · Integrasikan login Platform Admin dan alur baca operator

    <details>
    <summary>Prompt UI-PA-ACCESS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Lanjutkan layout 1A. Rinci dan implementasikan alur login Platform Admin, daftar operator, dan detail operator terhadap User Management. Gunakan ADMIN-ACCESS-DATA untuk navigasi dan tindakan sesuai izin efektif. Verifikasi titik masuk, muat ulang, perubahan izin, dan penolakan di browser. Tautkan hasilnya ke UI-PA-ACCESS.
    ```

    </details>


  - [ ] `UI-PA-ACCOUNTS` · Integrasikan pengelolaan operator, role platform, dan Help Center

    <details>
    <summary>Prompt UI-PA-ACCOUNTS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Gunakan UI-PA-ACCESS dan tiket User Management untuk merinci serta mengintegrasikan aksi operator, role platform, dan Help Center yang sudah disetujui. Gunakan pola daftar, detail, dan aksi dari review admin. Verifikasi tindakan sesuai izin di browser dan tautkan hasilnya ke UI-PA-ACCOUNTS.
    ```

    </details>


  - [ ] `UI-ONBOARD` · Integrasikan pengajuan toko dan provisioning

    <details>
    <summary>Prompt UI-ONBOARD</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Gunakan UM-08 dan tiket User 02 untuk merinci formulir pengajuan publik, peninjauan di Platform Admin, dan onboarding langsung. Hubungkan alur ke API yang disetujui. Verifikasi bahwa penyelesaian kedua jalur menghasilkan tenant, alamat final, dan akses pemilik sesuai izin. Tautkan hasil browser ke UI-ONBOARD.
    ```

    </details>


  - [ ] `UI-TENANTS` · Integrasikan daftar tenant dan pengelolaan status

    <details>
    <summary>Prompt UI-TENANTS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Gunakan UI-PA-ACCESS dan TM-01 sampai TM-04 untuk menghubungkan daftar tenant serta aksi nonaktifkan dan aktifkan kembali ke API. Buktikan kontrol sesuai izin dan periksa kembali akses publik pada URL yang sama sesuai TM-AT-05. Tautkan hasil browser ke UI-TENANTS.
    ```

    </details>

### Tenant Admin

- [ ] Spec selesai — Review layout dan pemilihan varian menunggu fondasi frontend.

  - [ ] `1B` · Review layout Tenant Admin yang sudah diprototipekan

    <details>
    <summary>Prompt 1B</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $design-ui

    Tinjau prototipe layout di frontend/apps/tenant-admin terhadap pola 0C, rute 0B, dan User Management. Pakai daftar staf sebagai contoh untuk memeriksa nama toko, izin navigasi, dan perilaku desktop serta seluler. Tautkan hasil review ke 1B.
    ```

    </details>


  - [ ] `UI-SKU-PATTERN` · Review pola pemilihan produk, varian, dan SKU

    <details>
    <summary>Prompt UI-SKU-PATTERN</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $design-ui

    Gunakan prototipe Produk, Product Management, dan Inventory Management untuk mereview cara admin memilih produk, varian, serta SKU. Sertakan contoh pemilihan untuk katalog dan penerimaan stok. Tautkan hasil review ke UI-SKU-PATTERN agar kedua integrasi dapat memakai pola yang sama.
    ```

    </details>
- [ ] Kode selesai — **Menunggu layout dan prasyarat integrasi** · [Product Management](../specs/product-management.md) · [Inventory Management](../specs/inventory-management.md) · [Store Settings](../specs/store-settings.md)

  - [ ] `UI-TA-ACCESS` · Integrasikan login Tenant Admin dan alur baca staf

    <details>
    <summary>Prompt UI-TA-ACCESS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Lanjutkan layout 1B. Rinci dan implementasikan alur dari /admin pada URL toko, login dengan password sementara, penggantian password, dan pembukaan daftar staf. Gunakan ADMIN-ACCESS-DATA untuk navigasi dan tindakan sesuai izin efektif. Buktikan perilaku saat muat ulang dan perubahan izin serta penolakan sesi pada URL toko lain. Gunakan User Management sebagai kontrak dan tautkan hasil browser ke UI-TA-ACCESS.
    ```

    </details>


  - [ ] `UI-TA-ACCOUNTS` · Integrasikan pengelolaan staf dan role tenant

    <details>
    <summary>Prompt UI-TA-ACCOUNTS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Gunakan UI-TA-ACCESS dan tiket akun serta role tenant dari User Management untuk merinci dan mengintegrasikan aksi staf sesuai izin. Verifikasi daftar, detail, dan aksi yang diizinkan serta pemisahan toko di browser. Tautkan hasilnya ke UI-TA-ACCOUNTS.
    ```

    </details>


  - [ ] `UI-CATALOG` · Integrasikan pengelolaan produk di Tenant Admin

    <details>
    <summary>Prompt UI-CATALOG</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Gunakan prototipe Produk, UI-TA-ACCESS, dan tiket Product Management untuk merinci serta menghubungkan alur draft, kategori, varian, SKU, media, dan publikasi ke API yang tersedia. Gunakan hasil review UI-SKU-PATTERN. Verifikasi alurnya di browser dan tautkan hasilnya ke UI-CATALOG.
    ```

    </details>


  - [ ] `UI-INVENTORY` · Integrasikan penerimaan, koreksi, dan saldo stok

    <details>
    <summary>Prompt UI-INVENTORY</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Gunakan UI-TA-ACCESS, hasil review UI-SKU-PATTERN, dan tiket Inventory Management v1. Rinci dan hubungkan penerimaan serta koreksi stok ke saldo dan riwayat varian. Verifikasi alur dari pemilihan SKU hingga perubahan saldo di browser. Tautkan hasilnya ke UI-INVENTORY.
    ```

    </details>


  - [ ] `UI-IDENTITY` · Integrasikan formulir identitas toko

    <details>
    <summary>Prompt UI-IDENTITY</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Gunakan UI-TA-ACCESS dan kontrak Store Settings untuk merinci serta mengintegrasikan form nama, kontak publik, dan logo. Periksa bahwa perubahan oleh admin yang berwenang tampil di toko yang sesuai. Tautkan hasil verifikasi ke UI-IDENTITY.
    ```

    </details>

#### Tema Tenant Admin

- [x] Spec selesai — [Token warna terpusat](../specs/tenant-admin-color-theme.md) · [Light, Dark, dan Ikuti Sistem](../specs/tenant-admin-light-dark-theme.md)
- [x] Kode selesai — [Token dalam theme.css](../../frontend/apps/tenant-admin/src/theme.css) · [TA-MODE-AT-01 sampai TA-MODE-AT-04 lulus di Chromium desktop dan seluler](../specs/tenant-admin-light-dark-theme.md#testing-decisions)

#### Pesanan, pembayaran, dan pengiriman

Todo di bawah mencakup tindakan staf di Tenant Admin dan alur pembeli pada [Storefront](#storefront).

- [ ] `UI-ORDER` · Integrasikan pembacaan pesanan staf dan akses kembali pembeli tamu

  <details>
  <summary>Prompt UI-ORDER</summary>

  [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

  ```text
  Rinci alur yang disetujui pada ORD-SPEC dengan $design-ui order-management. Lanjutkan dengan $implement-from-spec order-management pada cakupan UI-ORDER. Gunakan ORD-API untuk mengintegrasikan daftar, detail, dan riwayat pesanan bagi staf berizin, serta akses kembali pesanan bagi pembeli tamu dari alur UI-CHECKOUT. Verifikasi di browser akses yang sah dan penolakan atas pesanan lain atau URL tenant lain sesuai kontrak. Siapkan titik masuk bagi UI-PAYMENT dan UI-SHIPPING. Tautkan hasilnya ke UI-ORDER.
  ```

  </details>


- [ ] `UI-PAYMENT` · Integrasikan bukti transfer dan verifikasi admin

  <details>
  <summary>Prompt UI-PAYMENT</summary>

  [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

  ```text
  Gunakan halaman pesanan dari UI-ORDER dan kontrak Payment untuk merinci serta mengintegrasikan penyerahan bukti transfer oleh pembeli dan verifikasi oleh Tenant Admin. Verifikasi izin tindakan admin dan status yang terlihat oleh pembeli di browser. Tautkan hasilnya ke UI-PAYMENT.
  ```

  </details>


- [ ] `UI-SHIPPING` · Integrasikan pemenuhan dan pelacakan pesanan

  <details>
  <summary>Prompt UI-SHIPPING</summary>

  [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

  ```text
  Gunakan halaman pesanan dari UI-ORDER dan kontrak Shipping untuk merinci serta mengintegrasikan tindakan pemenuhan Tenant Admin dan informasi pengiriman bagi pembeli. Verifikasi perubahan status sesuai izin dan pembatasan tenant di browser. Tautkan hasilnya ke UI-SHIPPING.
  ```

  </details>

### Storefront

- [ ] Spec selesai — **Menunggu fase frontend** · [Draf spec](../specs/storefront-management.md)

  - [ ] `SF-SPEC` · Setujui navigasi dan susunan dasar Storefront

    <details>
    <summary>Prompt SF-SPEC</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $write-module-spec

    Bahas draf docs/specs/storefront-management.md dengan melihat halaman publik yang sudah tersedia. Mulai dari navigasi yang dibutuhkan pengunjung saat membuka toko. Sepakati sumber identitas publik untuk Angular dengan aturan Store Settings, termasuk ketika katalog kosong. Selaraskan status ketersediaan pada kartu daftar dengan PM-08 dan kontrak produk publik, lalu catat data yang diperlukan di daftar dan detail. Sumber pilihan kategori dilacak di PD-CATEGORIES.
    ```

    </details>


  - [ ] `1C` · Review layout Storefront

    <details>
    <summary>Prompt 1C</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $design-ui

    Rancang kerangka Storefront yang disepakati pada SF-SPEC. Gunakan rute 0B, identitas dari Store Settings, dan daftar serta detail publik yang tersedia. Review katalog, navigasi, footer, dan keadaan toko nonaktif di layar kecil. Tautkan hasil review ke 1C.
    ```

    </details>


  - [ ] `PD-CATEGORIES` · Sepakati sumber pilihan kategori publik

    <details>
    <summary>Prompt PD-CATEGORIES</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $write-module-spec

    Bahas cara halaman /products memperoleh pilihan kategori sesuai bagian Perilaku tahap frontend di docs/specs/product-discovery.md. Sepakati kontrak sumber data kategori, termasuk tenant, kategori sekunder, produk terbit yang habis, dan kestabilan pilihan saat pencarian berubah. Tautkan keputusan ke PD-CATEGORIES.
    ```

    </details>
- [ ] Kode selesai — **Menunggu layout dan prasyarat integrasi** · [Perilaku pencarian dan kategori](../specs/product-discovery.md#perilaku-tahap-frontend)

  - [ ] `SF-DATA` · Siapkan data identitas dan ketersediaan untuk Storefront

    <details>
    <summary>Prompt SF-DATA</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec storefront-management

    Siapkan sumber identitas publik dan data ketersediaan yang disepakati pada SF-SPEC. Verifikasi kontrak yang tersedia dan kerjakan perubahan backend yang dibutuhkan. Jika memakai HTTP, gunakan Bruno untuk memeriksa identitas saat katalog kosong, perilaku ketersediaan yang disepakati, serta pemetaan dan isolasi tenant. Tautkan bukti ke SF-DATA.
    ```

    </details>


  - [ ] `PD-CATEGORIES-DATA` · Siapkan sumber pilihan kategori publik

    <details>
    <summary>Prompt PD-CATEGORIES-DATA</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec product-discovery

    Siapkan dan verifikasi sumber pilihan kategori yang disepakati pada PD-CATEGORIES. Implementasikan perubahan backend sesuai kontrak bila diperlukan. Buktikan bahwa pilihan hanya memuat kategori yang memenuhi syarat di tenant yang sama, termasuk kategori sekunder dan kategori dengan produk terbit yang habis, serta tetap tersedia saat pencarian atau halaman berubah. Gunakan Bruno bila kontraknya memakai HTTP dan tautkan hasil ke PD-CATEGORIES-DATA.
    ```

    </details>


  - [ ] `SF-UI` · Integrasikan kerangka, daftar, dan detail produk publik

    <details>
    <summary>Prompt SF-UI</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec storefront-management

    Implementasikan cakupan SF-SPEC dan layout yang direview pada 1C. Gunakan SF-DATA serta API daftar dan detail produk terbit. Verifikasi identitas toko termasuk pada daftar kosong, ketersediaan sesuai kontrak, dan alur dari daftar hingga pemilihan varian di browser. Tautkan hasilnya ke SF-UI.
    ```

    </details>


  - [ ] `PD-UI` · Integrasikan pencarian dan filter kategori pada katalog publik

    <details>
    <summary>Prompt PD-UI</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec product-discovery

    Kerjakan cakupan frontend Product Discovery pada /products memakai SF-UI, API pencarian, dan sumber dari PD-CATEGORIES-DATA. Verifikasi PD-AT-07 sampai PD-AT-09 di browser sesuai spec, termasuk hasil kosong, pagination, dan pemulihan filter dari URL. Tautkan hasilnya ke PD-UI.
    ```

    </details>

  - [ ] `UI-CART` · Integrasikan keranjang tamu di Storefront

    <details>
    <summary>Prompt UI-CART</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Rinci dan implementasikan alur keranjang tamu pada SF-UI memakai Cart Management v1. Verifikasi tambah, ubah, hapus, pemulihan keranjang, serta stok kurang dan pilihan yang ditarik. Gunakan API yang disetujui dan tautkan hasil browser ke UI-CART.
    ```

    </details>


  - [ ] `UI-CHECKOUT` · Integrasikan checkout tamu sampai konfirmasi pesanan

    <details>
    <summary>Prompt UI-CHECKOUT</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    Rinci dan integrasikan form Checkout dari UI-CART. Gunakan kontrak yang disetujui untuk identitas, alamat, pilihan bayar dan kirim, validasi item, dan konfirmasi pesanan. Verifikasi alur berhasil serta perbaikan pilihan saat Checkout menolak pengiriman. Tautkan hasil browser ke UI-CHECKOUT.
    ```

    </details>

#### Pesanan, pembayaran, dan pengiriman untuk pembeli

Pekerjaan pembeli berikut memakai checklist bersama di [Pesanan, pembayaran, dan pengiriman](#pesanan-pembayaran-dan-pengiriman) pada bagian Tenant Admin.

- `UI-ORDER` · Buka kembali pesanan tamu setelah checkout.
- `UI-PAYMENT` · Kirim bukti transfer dan lihat hasil verifikasi.
- `UI-SHIPPING` · Lihat informasi dan status pengiriman.

## Backend pasca-MVP

[Prioritas](module-roadmap.md#module-matrix) · [Prasyarat pembahasan](development-dependencies.md#backlog-pasca-mvp)

### Pricing & Promotion

- [ ] Spec selesai — [Draf spec](../specs/pricing-promotion.md)

  <details>
  <summary>Prompt PRICING-SPEC · Tentukan jenis promosi yang dibutuhkan untuk versi pertama</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/pricing-promotion.md sebagai draf. Bahas jenis promosi yang paling dibutuhkan toko dan dampaknya pada harga saat Checkout. Gunakan keputusan snapshot harga DEP-07 sebagai acuan. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**

### Notification Management

- [ ] Spec selesai — [Draf spec](../specs/notification-management.md)

  <details>
  <summary>Prompt NOTIF-SPEC · Tentukan pemberitahuan transaksi pertama</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/notification-management.md sebagai draf. Mulai dari pemberitahuan yang paling perlu diterima pembeli setelah pesanan dibuat. Bahas peristiwa pemicu dan data yang boleh dikirim. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**

### Reporting & Analytics

- [ ] Spec selesai — [Draf spec](../specs/reporting-analytics.md)

  <details>
  <summary>Prompt REPORT-SPEC · Tentukan laporan pertama untuk pengelola toko</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/reporting-analytics.md sebagai draf. Mulai dari keputusan operasional yang perlu dibantu laporan. Bahas metrik dan cakupan data tenant serta platform. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**

### Tax Management

- [ ] Spec selesai — [Draf spec](../specs/tax-management.md)

  <details>
  <summary>Prompt TAX-SPEC · Tentukan kapan rincian pajak ditampilkan dan disimpan</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/tax-management.md sebagai draf. Mulai dari tahap Checkout saat pembeli perlu melihat rincian pajak. Rujuk keputusan DEP-07 dan snapshot total pada Order. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**

### Platform Configuration

- [ ] Spec selesai — [Draf spec](../specs/platform-configuration.md)

  <details>
  <summary>Prompt PLATFORM-CONFIG-SPEC · Tentukan pengaturan global pertama</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/platform-configuration.md sebagai draf. Mulai dari pengaturan global pertama yang perlu diubah operator. Bahas izin, nilai bawaan, dan dampak perubahan terhadap tenant. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**

### Return & Refund

- [ ] Spec selesai — [Draf spec](../specs/return-refund.md)

  <details>
  <summary>Prompt RETURN-SPEC · Tentukan kebijakan pengembalian pesanan</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/return-refund.md sebagai draf. Mulai dari kondisi pengajuan pengembalian. Rujuk status Order, hasil verifikasi Payment, dan dampak pengembalian pada Inventory. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**

### POS Management

- [ ] Spec selesai — [Draf spec](../specs/pos-management.md)

  <details>
  <summary>Prompt POS-SPEC · Tentukan cakupan penjualan kasir</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/pos-management.md sebagai draf. Mulai dari kemampuan kasir saat koneksi terputus. Bahas dampaknya pada identitas varian, saldo stok, dan pencatatan transaksi. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**

### Review & Rating

- [ ] Spec selesai — [Draf spec](../specs/review-rating.md)

  <details>
  <summary>Prompt REVIEW-SPEC · Tentukan siapa yang dapat mengulas produk</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/review-rating.md sebagai draf. Mulai dari siapa yang berhak memberi ulasan. Bahas bagaimana transaksi tamu dapat membuktikan kelayakan secara tenant-scoped. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**

### Audit & Activity Log

- [ ] Spec selesai — [Draf spec](../specs/audit-activity-log.md)

  <details>
  <summary>Prompt AUDIT-SPEC · Tentukan peristiwa audit prioritas</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/audit-activity-log.md sebagai draf. Mulai dari peristiwa yang perlu dicatat pada versi pertama. Bahas aktor, data yang aman disimpan, dan izin melihat riwayat. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**

### Subscription & Billing

- [ ] Spec selesai — [Draf spec](../specs/subscription-billing.md)

  <details>
  <summary>Prompt BILLING-SPEC · Putuskan kebutuhan langganan SaaS</summary>

  [Prasyarat](development-dependencies.md#backlog-pasca-mvp)

  ```text
  $write-module-spec

  Gunakan docs/specs/subscription-billing.md sebagai draf. Mulai dari keputusan apakah Dagantara akan memakai model langganan SaaS. Bahas cakupan billing setelah model bisnis dipilih. Catat cakupan dan kriteria yang saya setujui.
  ```

  </details>
- [ ] Kode selesai — **Menunggu spec dan persetujuan cakupan**
