# Progres Modul Dagantara

Status spesifikasi dan implementasi tiap modul. [Prasyarat pengembangan](development-dependencies.md#prasyarat-untuk-todo) · [Roadmap](module-roadmap.md)

Tracker ini mencakup pengerjaan aplikasi dan verifikasi di lingkungan development. Uji penerimaan memakai tenant dan data uji. Deployment dan penyiapan tenant operasional dibahas setelah tahap development. [Penerimaan MVP di development](mvp-acceptance.md)

## Sedang dikerjakan

Belum ada pekerjaan yang tercatat sedang dikerjakan.

## Siap dikerjakan

- [Tenant Admin · UI-TA-ACCESS](#ui-ta-access) — Tuntaskan akses staf dan uji dua toko sebelum mengintegrasikan pengelolaan staf dan role.
- [Checkout Management](#checkout-management) — Bahas data wajib untuk mengirim pesanan.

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
- [x] Kode selesai — `CART-API` · [Verifikasi CART-AT-01 sampai CART-AT-05](../../bruno/cart-management/README.md#hasil-verifikasi)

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

- [x] Spec selesai — Pola UI bersama dan kontrak izin efektif tercatat.

  - [x] `0C` · Review pola form dan tabel admin

    [Catatan Desain UI — Login dan Tabel Akun](../design-notes/user-management-ui-patterns.md) · [Skenario login](../design-notes/user-management-ui-patterns.md#skenario-login-kondisi--aksi--hasil) · [Skenario tabel akun](../design-notes/user-management-ui-patterns.md#skenario-tabel-akun-kondisi--aksi--hasil)

    <details>
    <summary>Prompt 0C</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $design-ui Rinci pola bersama form login dan tabel akun untuk 0C.
    Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta Role, permission, dan akun yang dilindungi.
    Gunakan prototipe di @frontend/apps/tenant-admin sebagai rujukan layout.
    Rinci satu form login dan satu tabel akun dengan filter, kondisi memuat, kosong, gagal, dan fokus keyboard.
    Tautkan catatan Desain UI dan skenario kondisi → aksi → hasil ke 0C.
    ```

    </details>

  - [x] `ADMIN-ACCESS-SPEC` · Sepakati sumber izin efektif untuk kedua aplikasi admin

    [Keputusan kontrak dan perilaku UI](../specs/admin-effective-access.md#implementation-decisions) · [Kriteria penerimaan Bruno dan browser](../specs/admin-effective-access.md#testing-decisions)

    <details>
    <summary>Prompt ADMIN-ACCESS-SPEC</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $write-module-spec Bahas sumber izin efektif bagi kedua aplikasi admin untuk ADMIN-ACCESS-SPEC.
    Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta Role, permission, dan akun yang dilindungi.
    Tinjau respons login dan pemeriksaan izin yang tersedia di backend.
    Sepakati sumber izin efektif untuk menu dan tombol, termasuk muat ulang dan perubahan izin.
    Pertahankan pemeriksaan izin dan tenant di server. Tautkan keputusan dan kriteria penerimaan yang disepakati ke ADMIN-ACCESS-SPEC.
    ```

    </details>
- [x] Kode selesai — **0A selesai** · [Bukti bootstrap](../../frontend/README.md#verifikasi-0a) · **FE-SMOKE selesai** · Rute tiga aplikasi selesai di `0B` · Pola UI bersama selesai di `0C`.

  - [x] `FE-SMOKE` · Verifikasi proxy Angular dengan Spring Boot lokal

    Hasil 2026-12-03: PostgreSQL 16 lokal aktif di `127.0.0.1:5433`; migrasi 01–12 diterapkan; Spring Boot berjalan dengan PID 19076 di `http://localhost:8080`.
    - Platform Admin — `http://localhost:4200/actuator/health`: HTTP 200, `UP`.
    - Tenant Admin — `http://localhost:4201/actuator/health`: HTTP 200, `UP`.
    - Storefront — `http://localhost:4202/actuator/health`: HTTP 200, `UP`.
    - Bruno — `npm exec --yes --package=@usebruno/cli -- bru run smoke --env Local --reporter-html $reportPath --reporter-json $jsonPath --reporter-skip-all-headers --reporter-skip-body`: PASS, 1 request dan 2 tes lulus. HTML bawaan Bruno CLI 4.4.0 hanya berisi template tanpa data run; [ringkasan HTML hasil smoke](http://127.0.0.1:9323/smoke-20261203-final.html) dibuat dari JSON reporter yang sama.

    <details>
    <summary>Prompt FE-SMOKE</summary>

    [Prasyarat](development-dependencies.md#pekerjaan-awal-mvp)

    ```text
    $spring-boot-run Siapkan backend Dagantara lokal untuk FE-SMOKE.
    Baca @backend/README.md bagian Development dan @frontend/README.md bagian Koneksi API lokal.
    Siapkan PostgreSQL lokal bila diperlukan, lalu periksa /actuator/health melalui ketiga dev server Angular.
    Gunakan $bruno-api-testing untuk menjalankan bru run smoke --env Local dari bruno/.
    Catat hasil health per aplikasi dan hasil smoke test di FE-SMOKE.
    ```

    </details>


  - [x] `0B` · Selesaikan rute Platform Admin, Tenant Admin, dan Storefront

    Hasil 2026-12-03 · UM-06, PM-08, TM-03: Platform Admin membuka `/login`; Tenant Admin mendukung `/admin` dan `/{shopSlug}/admin`; Storefront mendukung `/products`, `/products/{productId}`, `/{shopSlug}/products`, dan detail berprefiks. Tautan detail dan navigasi kembali Tenant Admin mempertahankan prefiks toko.

    Build lulus di `frontend/`: `npm run build:platform-admin`, `npm run build:tenant-admin`, dan `npm run build:storefront`. Dev server uji: `npm run dev:platform-admin -- --port=4300`, `npm run dev:tenant-admin -- --port=4301`, `npm run dev:storefront -- --port=4302`.

    Browser Orca lulus untuk host langsung, prefiks toko, tautan langsung, dan reload. Cara mencoba:
    - Platform Admin: [`http://localhost:4300/`](http://localhost:4300/) → `/login`.
    - Tenant Admin langsung: [`/admin`](http://localhost:4301/admin) → `/admin/katalog/produk`; buka tautan produk lalu muat ulang detail.
    - Tenant Admin berprefiks: [`/kopi-gayo/admin/katalog/produk`](http://localhost:4301/kopi-gayo/admin/katalog/produk); tautan detail dan `Daftar Produk` tetap berada di bawah `/kopi-gayo/admin/` setelah diklik dan dimuat ulang.
    - Storefront langsung: [`http://localhost:4302/`](http://localhost:4302/) → `/products`; tautan langsung [`/products/kopi-gayo-250g`](http://localhost:4302/products/kopi-gayo-250g) tetap tampil setelah reload.
    - Storefront berprefiks: [`/kopi-gayo`](http://localhost:4302/kopi-gayo) → `/kopi-gayo/products`; detail langsung [`/kopi-gayo/products/kopi-gayo-250g`](http://localhost:4302/kopi-gayo/products/kopi-gayo-250g) tetap tampil setelah reload.

    Isi login dan data katalog belum diintegrasikan dalam cakupan routing ini; lihat UI-PA-ACCESS, UI-TA-ACCESS, dan SF-DATA.

    <details>
    <summary>Prompt 0B</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec @docs/specs/user-management.md
    Fokus pada routing frontend dalam cakupan 0B. Baca bagian Login dan konteks tenant
    serta bagian Publikasi dan storefront di @docs/specs/product-management.md dan Status tenant dan pemetaan URL di @docs/specs/tenant-management.md.
    Baca @frontend/README.md bagian Koneksi API lokal. Selesaikan titik masuk Platform Admin dan rute aplikasi pada URL toko.
    Build ketiga aplikasi dan uji host langsung, prefiks toko, tautan langsung, dan muat ulang di browser.
    Tautkan perintah, hasil, dan cara mencoba rute ke 0B.
    ```

    </details>

  - [x] `ADMIN-ACCESS-DATA` · Implementasi dan penerimaan izin efektif selesai

    [Kontrak endpoint akses](../specs/admin-effective-access.md#kontrak-akses-akun-sendiri)

    Hasil 2026-12-03 · `GET /api/v1/auth/access` membaca permission terkini melalui role aktif, mengembalikan kode unik, dan memakai `Cache-Control: no-store`. Sesi operator platform, staf tenant, URL domain langsung/berprefiks, akun tanpa izin, perubahan permission dan role, sesi tidak valid/dicabut, password sementara, konteks tenant yang salah, serta penolakan perubahan akun pemilik tanpa efek samping lulus.

    Smoke dan AA-AT-01–04 lulus di backend worktree pada `http://localhost:18082` memakai database fixture terisolasi. Perintah Bruno: `npm exec --yes --package=@usebruno/cli -- bru run <folder> --env Local --env-var baseUrl=http://localhost:18082 --reporter-html <laporan> --reporter-skip-all-headers --reporter-skip-body` dari `bruno/`.

    Laporan HTML: [smoke](http://127.0.0.1:9323/smoke-final-20261203-111742-580.html) · [AA-AT-01](http://127.0.0.1:9323/AA-AT-01-platform-operator-20261203-112306-467.html) · [AA-AT-02](http://127.0.0.1:9323/AA-AT-02-verified-20261203-111832-654.html) · [AA-AT-03](http://127.0.0.1:9323/AA-AT-03-checked-20261203-112051-976.html) · [AA-AT-04](http://127.0.0.1:9323/AA-AT-04-final-20261203-112547-628.html).

    <details>
    <summary>Prompt ADMIN-ACCESS-DATA</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec @docs/specs/admin-effective-access.md
    Fokus pada endpoint akses dan penerimaan Bruno dalam cakupan ADMIN-ACCESS-DATA.
    Baca kontrak endpoint dan skenario AA-AT-01 sampai AA-AT-04
    dan aturan role, permission, dan konteks tenant di @docs/specs/user-management.md.
    Verifikasi sumber izin yang tersedia dan kerjakan perubahan backend hanya jika dibutuhkan oleh kontrak.
    Jika memakai HTTP, gunakan $bruno-api-testing untuk menguji operator platform, staf tenant, perubahan izin, dan penolakan konteks tenant yang salah.
    Tautkan bukti ke ADMIN-ACCESS-DATA.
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
  $design-ui Review layout Platform Admin untuk 1A.
  Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta UM-04, UM-05, dan UM-10.
  Gunakan titik masuk dari 0B dan pola form serta tabel 0C di @docs/planning/progress.md.
  Rinci navigasi, area kerja, serta aksi sesuai izin dengan daftar operator sebagai contoh.
  Tautkan catatan Desain UI dan skenario browser kondisi → aksi → hasil ke 1A.
  ```

  </details>
- [ ] Kode selesai — **Menunggu layout dan prasyarat integrasi** · [User Management](../specs/user-management.md) · [Tenant Management](../specs/tenant-management.md)

  - [ ] `UI-PA-ACCESS` · Integrasikan login Platform Admin dan alur baca operator

    <details>
    <summary>Prompt UI-PA-ACCESS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci login serta daftar dan detail operator untuk UI-PA-ACCESS di Platform Admin.
    Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta UM-05 dan UM-10.
    Gunakan kontrak operator di @docs/tickets/user-management/03-operator-platform.md, layout 1A, dan sumber izin ADMIN-ACCESS-DATA.
    Rinci titik masuk, form login, daftar dan detail, serta keadaan saat sesi atau izin ditolak.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/user-management.md
    Fokus pada frontend UI-PA-ACCESS di Platform Admin untuk login serta daftar dan detail operator.
    Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta UM-05 dan UM-10.
    Gunakan kontrak operator di @docs/tickets/user-management/03-operator-platform.md, layout 1A, dan sumber izin ADMIN-ACCESS-DATA.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Platform Admin dan skenario browser dengan backend lokal.
    Periksa login, daftar dan detail, muat ulang, serta perubahan izin dan penolakan akses.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-PA-ACCESS.
    ```

    </details>


  - [ ] `UI-PA-ACCOUNTS` · Integrasikan pengelolaan operator, role platform, dan Help Center

    <details>
    <summary>Prompt UI-PA-ACCOUNTS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci pengelolaan operator, role platform, dan pemulihan lewat Help Center untuk UI-PA-ACCOUNTS di Platform Admin.
    Baca @docs/specs/user-management.md bagian Role, permission, dan akun yang dilindungi serta Siklus akun dan pemulihan password.
    Gunakan @docs/tickets/user-management/03-operator-platform.md
    dan @docs/tickets/user-management/05-pemulihan-help-center.md untuk kontrak aksi.
    Rinci tindakan operator, pengelolaan role, dan alur reset Help Center sesuai izin dan aturan akun yang dilindungi.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/user-management.md
    Fokus pada frontend UI-PA-ACCOUNTS di Platform Admin untuk pengelolaan operator, role platform, dan pemulihan lewat Help Center.
    Baca @docs/specs/user-management.md bagian Role, permission, dan akun yang dilindungi serta Siklus akun dan pemulihan password.
    Gunakan @docs/tickets/user-management/03-operator-platform.md
    dan @docs/tickets/user-management/05-pemulihan-help-center.md untuk kontrak aksi.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Platform Admin dan skenario browser dengan backend lokal.
    Uji aksi yang diizinkan dan ditolak, termasuk pemulihan sesuai kontrak Help Center.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-PA-ACCOUNTS.
    ```

    </details>


  - [ ] `UI-ONBOARD` · Integrasikan pengajuan toko dan provisioning

    <details>
    <summary>Prompt UI-ONBOARD</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci pengajuan publik dan provisioning toko untuk UI-ONBOARD di Platform Admin.
    Baca UM-08 dan bagian Pengajuan dan provisioning tenant di @docs/specs/user-management.md.
    Gunakan kontrak kedua jalur di @docs/tickets/user-management/02-onboarding-tenant.md.
    Rinci formulir pengajuan pada situs Dagantara, peninjauan pengajuan, dan onboarding langsung.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/user-management.md
    Fokus pada frontend UI-ONBOARD di Platform Admin untuk pengajuan publik dan provisioning toko.
    Baca UM-08 dan bagian Pengajuan dan provisioning tenant di @docs/specs/user-management.md.
    Gunakan kontrak kedua jalur di @docs/tickets/user-management/02-onboarding-tenant.md.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Platform Admin dan skenario browser dengan backend lokal.
    Buktikan kedua jalur menghasilkan tenant, alamat final, dan akses pemilik sesuai izin.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-ONBOARD.
    ```

    </details>


  - [ ] `UI-TENANTS` · Integrasikan daftar tenant dan pengelolaan status

    <details>
    <summary>Prompt UI-TENANTS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci daftar dan pengelolaan status tenant untuk UI-TENANTS di Platform Admin.
    Baca TM-01 sampai TM-04 serta skenario TM-AT-05 di @docs/specs/tenant-management.md.
    Gunakan pola daftar dan akses operator dari UI-PA-ACCESS.
    Rinci daftar, aksi nonaktifkan dan aktifkan kembali, serta kondisi saat operator tidak berizin.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/tenant-management.md
    Fokus pada frontend UI-TENANTS di Platform Admin untuk daftar dan pengelolaan status tenant.
    Baca TM-01 sampai TM-04 serta skenario TM-AT-05 di @docs/specs/tenant-management.md.
    Gunakan pola daftar dan akses operator dari UI-PA-ACCESS.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Platform Admin dan skenario browser dengan backend lokal.
    Uji kontrol izin dan cek akses publik pada URL toko yang sama sesuai TM-AT-05.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-TENANTS.
    ```

    </details>

### Tenant Admin

**Tuntaskan `UI-TA-ACCESS` terlebih dahulu.** Tempatkan daftar Staf pada rutenya, tangani akses dari tautan langsung, dan muat ulang izin saat pindah halaman atau kembali ke tab. Gunakan dua tenant uji untuk memeriksa login pemilik dan staf, ganti password sementara, daftar berpaginasi, pencabutan izin, dan penolakan sesi di URL toko lain. Setelah alur ini lulus, lanjut ke `UI-TA-ACCOUNTS` dengan API tiket 04 yang sudah tersedia. [Kriteria akses Tenant Admin](../design-notes/tenant-admin-access-ui.md#alur-dan-keputusan) · [Prasyarat integrasi](development-dependencies.md#fondasi-dan-integrasi-frontend)

| Pekerjaan | Status | Kode dan bukti |
| --- | --- | --- |
| `1B`, `UI-SKU-PATTERN`, tema | Selesai dalam cakupan masing-masing | Layout dan pola SKU sudah ditinjau. Tema sudah diimplementasikan dan diuji. [Layout](../design-notes/tenant-admin-layout.md) · [Pola SKU](../design-notes/tenant-admin-sku-selection.md) · [Bukti tema](../specs/tenant-admin-light-dark-theme.md#testing-decisions) |
| <a id="ui-ta-access"></a>`UI-TA-ACCESS` | Kode masuk `dev`, penerimaan parsial | Login dan ganti password sementara, baca izin efektif, daftar staf berpaginasi, retry izin, refresh izin pada navigasi/kembali ke tab, serta pembersihan sesi/data usang sudah diimplementasikan. Daftar masih dirender dari komponen utama. Penerimaan dua tenant dengan kredensial nyata masih perlu dijalankan. [Kode Tenant Admin](../../frontend/apps/tenant-admin/src/app/app.ts) |
| <a id="ui-ta-accounts"></a>`UI-TA-ACCOUNTS` | Desain masuk `dev`, frontend belum diimplementasikan | API daftar, detail, pembuatan staf, penetapan role, reset, siklus akun, dan izin role tersedia. Detail staf, form, tindakan, dan halaman Role masih perlu dihubungkan di Angular. [Desain UI tiket 04](../tickets/user-management/04-akun-dan-role-tenant.md#desain-ui) · [Skenario browser](../design-notes/tenant-admin-accounts.md#skenario-browser) |
| `UI-CATALOG` | API tersedia, Angular masih prototipe | Daftar dan detail Produk memakai data contoh. [Kode prototipe Produk](../../frontend/apps/tenant-admin/src/app/features/product-management/product-preview.ts) · [Kontrak Product Management](../specs/product-management.md) |
| `UI-INVENTORY` | API tersedia, Angular masih placeholder | Rute saldo, riwayat, dan penerimaan tersedia. Integrasi penerimaan, koreksi, dan saldo masih terbuka. [Rute Angular](../../frontend/apps/tenant-admin/src/app/app.routes.ts) · [Kontrak Inventory Management](../specs/inventory-management.md) |
| `UI-IDENTITY` | API dan halaman Spring Boot tersedia, Angular masih placeholder | Halaman Spring Boot `/admin/store-settings` sudah ada. Rute Angular Pengaturan Toko masih perlu dihubungkan ke API. [Halaman Spring Boot](../../backend/src/main/java/com/dagantara/backend/modules/storesettings/controller/StoreSettingsPageController.java) · [Kontrak Store Settings](../specs/store-settings.md) |

Daftar tenant dan perubahan status tenant dilacak di `UI-TENANTS` pada Platform Admin. Bagian Tenant Admin melacak aplikasi yang dipakai pemilik dan staf toko. [Tenant Management](#tenant-management) · [Platform Admin](#platform-admin)

<details>
<summary>Checklist, bukti, dan prompt Tenant Admin</summary>

- [x] Spec selesai — **1B dan UI-SKU-PATTERN selesai** · Pola pemilihan varian tercatat untuk integrasi katalog dan inventaris.

  - [x] `1B` · Review layout Tenant Admin yang sudah diprototipekan

    [Catatan Desain UI — Layout Tenant Admin](../design-notes/tenant-admin-layout.md) · [Skenario browser kondisi → aksi → hasil](../design-notes/tenant-admin-layout.md#skenario-browser-kondisi--aksi--hasil)

    <details>
    <summary>Prompt 1B</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $design-ui Review prototipe layout Tenant Admin untuk 1B.
    Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta Role, permission, dan akun yang dilindungi.
    Tinjau @frontend/apps/tenant-admin dengan rute 0B dan pola 0C di @docs/planning/progress.md.
    Gunakan daftar staf untuk memeriksa identitas toko, izin navigasi, dan perilaku desktop serta seluler.
    Tautkan catatan Desain UI dan skenario browser kondisi → aksi → hasil ke 1B.
    ```

    </details>


  - [x] `UI-SKU-PATTERN` · Review pola pemilihan produk, varian, dan SKU

    [Catatan Desain UI — Pemilihan produk, varian, dan SKU](../design-notes/tenant-admin-sku-selection.md) · [Skenario browser kondisi → aksi → hasil](../design-notes/tenant-admin-sku-selection.md#skenario-browser-kondisi--aksi--hasil)

    <details>
    <summary>Prompt UI-SKU-PATTERN</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $design-ui Rinci pola pemilihan produk, varian, dan SKU di Tenant Admin untuk UI-SKU-PATTERN.
    Baca @docs/specs/product-management.md bagian Opsi, varian, dan SKU dan @docs/specs/inventory-management.md bagian Penerimaan barang.
    Tinjau prototipe Produk di @frontend/apps/tenant-admin.
    Buat contoh pemilihan untuk katalog dan penerimaan stok, lalu catat skenario kondisi → aksi → hasil.
    Tautkan catatan Desain UI ke UI-SKU-PATTERN agar dapat dipakai oleh UI-CATALOG dan UI-INVENTORY.
    ```

    </details>
- [ ] Kode selesai — **Akses staf terintegrasi sebagian. Pengelolaan staf, katalog, inventaris, dan identitas toko masih terbuka.**

  - [ ] `UI-TA-ACCESS` · Integrasikan login Tenant Admin dan alur baca staf

    [Desain UI — Akses Tenant Admin](../design-notes/tenant-admin-access-ui.md) · [Skenario browser](../design-notes/tenant-admin-access-ui.md#skenario-browser-kondisi--aksi--hasil)

    - **Build.** `npm run build:tenant-admin` lulus pada 2026-12-03.
    - **Pemeriksaan browser.** Pada `http://localhost:4303/admin` dan `http://localhost:4303/kopi-gayo/admin`, login tampil tanpa sidebar. Form kosong ditolak; kredensial uji yang salah ditolak secara generik saat backend aktif. Sesi password sementara UI sintetis dipulihkan setelah reload beserta username; sesi biasa sintetis yang tidak valid dibersihkan setelah `401`.
    - **Backend lokal.** Health `UP` pada `http://localhost:8080` (PID 24548); PostgreSQL 16 tersedia pada port 5433.
    - **Masih perlu dibuktikan dengan fixture dua tenant.** Login valid, ganti password lewat backend, daftar staf, perubahan izin, dan penolakan sesi lintas toko belum dijalankan karena `DAGANTARA_TEST_ADMIN_USERNAME` dan `DAGANTARA_TEST_ADMIN_PASSWORD` tidak tersedia.
    - **Catatan kontrak.** `POST /auth/password` menerima `newPassword`; sesi sementara dicabut dan UI masuk ulang dengan password baru. Daftar memakai username karena respons akun tidak menyediakan nama.
    - **URL untuk mencoba UI.** `http://localhost:4303/admin` atau `http://localhost:4303/kopi-gayo/admin`.

    <details>
    <summary>Prompt UI-TA-ACCESS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci login pemilik dan staf serta akses daftar staf untuk UI-TA-ACCESS di Tenant Admin.
    Baca @docs/specs/user-management.md bagian Login dan konteks tenant, Siklus akun dan pemulihan password, serta UM-AT-09.
    Gunakan kontrak akun dari @docs/tickets/user-management/04-akun-dan-role-tenant.md, layout 1B, dan ADMIN-ACCESS-DATA untuk izin.
    Rinci alur dari /admin pada URL toko, login sementara, penggantian password, dan daftar staf.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/user-management.md
    Fokus pada frontend UI-TA-ACCESS di Tenant Admin untuk login pemilik dan staf serta akses daftar staf.
    Baca @docs/specs/user-management.md bagian Login dan konteks tenant, Siklus akun dan pemulihan password, serta UM-AT-09.
    Gunakan kontrak akun dari @docs/tickets/user-management/04-akun-dan-role-tenant.md, layout 1B, dan ADMIN-ACCESS-DATA untuk izin.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Tenant Admin dan skenario browser dengan backend lokal.
    Uji penggantian password, daftar staf, muat ulang, perubahan izin, dan penolakan sesi pada URL toko lain.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-TA-ACCESS.
    ```

    </details>


  - [ ] `UI-TA-ACCOUNTS` · Integrasikan pengelolaan staf dan role tenant

    <details>
    <summary>Prompt UI-TA-ACCOUNTS</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci pengelolaan akun dan role staf untuk UI-TA-ACCOUNTS di Tenant Admin.
    Baca @docs/specs/user-management.md bagian Role, permission, dan akun yang dilindungi serta Siklus akun dan pemulihan password.
    Gunakan cakupan dan skenario dari @docs/tickets/user-management/04-akun-dan-role-tenant.md.
    Rinci daftar dan detail, pembuatan staf dengan role dan password sementara, serta aksi lain dalam kontrak tiket 04.
    Jelaskan kondisi memuat, simpan berhasil, validasi gagal, dan izin ditolak.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/user-management.md
    Fokus pada frontend UI-TA-ACCOUNTS di Tenant Admin untuk pengelolaan akun dan role staf.
    Baca @docs/specs/user-management.md bagian Role, permission, dan akun yang dilindungi serta Siklus akun dan pemulihan password.
    Gunakan cakupan dan skenario dari @docs/tickets/user-management/04-akun-dan-role-tenant.md.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Tenant Admin dan skenario browser dengan backend lokal.
    Uji daftar, detail, tindakan yang boleh dilakukan, penolakan, dan pemisahan antar toko.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-TA-ACCOUNTS.
    ```

    </details>


  - [ ] `UI-CATALOG` · Integrasikan pengelolaan produk di Tenant Admin

    <details>
    <summary>Prompt UI-CATALOG</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci pengelolaan katalog produk untuk UI-CATALOG di Tenant Admin.
    Baca @docs/specs/product-management.md bagian Functional Specification, Kontrak HTTP, dan Acceptance Scenarios.
    Gunakan tautan tiket 01–03 pada bagian Implementation Tickets untuk kontrak draft, media, dan publikasi.
    Tinjau prototipe Produk di @frontend/apps/tenant-admin dan catatan pemilihan dari UI-SKU-PATTERN.
    Rinci alur draft, kategori, varian, SKU, media, serta penerbitan dan penarikan produk.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/product-management.md
    Fokus pada frontend UI-CATALOG di Tenant Admin untuk pengelolaan katalog produk.
    Baca @docs/specs/product-management.md bagian Functional Specification, Kontrak HTTP, dan Acceptance Scenarios.
    Gunakan tautan tiket 01–03 pada bagian Implementation Tickets untuk kontrak draft, media, dan publikasi.
    Tinjau prototipe Produk di @frontend/apps/tenant-admin dan catatan pemilihan dari UI-SKU-PATTERN.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Tenant Admin dan skenario browser dengan backend lokal.
    Buktikan alur dari produk draft hingga publikasi serta penolakan sesuai skenario spec.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-CATALOG.
    ```

    </details>


  - [ ] `UI-INVENTORY` · Integrasikan penerimaan, koreksi, dan saldo stok

    <details>
    <summary>Prompt UI-INVENTORY</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci penerimaan, koreksi, dan saldo stok untuk UI-INVENTORY di Tenant Admin.
    Baca @docs/specs/inventory-management.md bagian Penerimaan barang, Koreksi penerimaan, Saldo dan total per opsi, dan Acceptance Scenarios.
    Gunakan tiket 01–02 dari bagian Implementation Tickets dan catatan pemilihan dari UI-SKU-PATTERN.
    Rinci pemilihan SKU, penerimaan dan koreksi barang, serta cara staf membaca saldo dan riwayatnya.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/inventory-management.md
    Fokus pada frontend UI-INVENTORY di Tenant Admin untuk penerimaan, koreksi, dan saldo stok.
    Baca @docs/specs/inventory-management.md bagian Penerimaan barang, Koreksi penerimaan, Saldo dan total per opsi, dan Acceptance Scenarios.
    Gunakan tiket 01–02 dari bagian Implementation Tickets dan catatan pemilihan dari UI-SKU-PATTERN.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Tenant Admin dan skenario browser dengan backend lokal.
    Periksa alur dari pemilihan SKU hingga perubahan saldo dan riwayat, termasuk koreksi yang ditolak sesuai spec.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-INVENTORY.
    ```

    </details>


  - [ ] `UI-IDENTITY` · Integrasikan formulir identitas toko

    <details>
    <summary>Prompt UI-IDENTITY</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci formulir identitas toko untuk UI-IDENTITY di Tenant Admin.
    Baca @docs/specs/store-settings.md bagian Akses dan kepemilikan, Isian, penyimpanan, dan tampilan, serta skenario SS-AT.
    Gunakan tiket 01–02 dari bagian Implementation Tickets untuk kontrak form, kontak, dan logo.
    Rinci pengisian nama dan kontak publik, pilihan mempertahankan, mengganti, atau menghapus logo, dan hasil simpan.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/store-settings.md
    Fokus pada frontend UI-IDENTITY di Tenant Admin untuk formulir identitas toko.
    Baca @docs/specs/store-settings.md bagian Akses dan kepemilikan, Isian, penyimpanan, dan tampilan, serta skenario SS-AT.
    Gunakan tiket 01–02 dari bagian Implementation Tickets untuk kontrak form, kontak, dan logo.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Tenant Admin dan skenario browser dengan backend lokal.
    Periksa bahwa perubahan yang sah tampil pada toko yang sesuai serta data sebelumnya bertahan saat validasi gagal.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-IDENTITY.
    ```

    </details>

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

  **Desain UI**

  ```text
  $design-ui Rinci daftar dan riwayat pesanan staf serta akses kembali pesanan tamu untuk UI-ORDER di Tenant Admin dan Storefront.
  Baca kontrak akses dan pembacaan yang disepakati pada ORD-SPEC di @docs/specs/order-management.md.
  Gunakan ORD-API dan titik masuk dari konfirmasi pesanan pada UI-CHECKOUT.
  Rinci daftar, detail, dan riwayat bagi staf, serta pembukaan kembali pesanan bagi tamu.
  Tunjukkan titik masuk di halaman pesanan untuk UI-PAYMENT dan UI-SHIPPING.
  Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
  Tuliskan skenario browser dalam format kondisi → aksi → hasil.
  ```

  **Implementasi frontend**

  ```text
  $implement-from-spec @docs/specs/order-management.md
  Fokus pada frontend UI-ORDER di Tenant Admin dan Storefront untuk daftar dan riwayat pesanan staf serta akses kembali pesanan tamu.
  Baca kontrak akses dan pembacaan yang disepakati pada ORD-SPEC di @docs/specs/order-management.md.
  Gunakan ORD-API dan titik masuk dari konfirmasi pesanan pada UI-CHECKOUT.
  Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
  Jalankan build kedua aplikasi dan skenario browser dengan backend lokal.
  Uji pembacaan yang sah serta penolakan akses pesanan lain atau URL tenant lain sesuai kontrak.
  Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-ORDER.
  ```

  </details>


- [ ] `UI-PAYMENT` · Integrasikan bukti transfer dan verifikasi admin

  <details>
  <summary>Prompt UI-PAYMENT</summary>

  [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

  **Desain UI**

  ```text
  $design-ui Rinci penyerahan bukti transfer dan verifikasi staf untuk UI-PAYMENT di Tenant Admin dan Storefront.
  Baca @docs/specs/payment-management.md untuk bukti transfer, izin verifikasi, serta dampak hasil verifikasi pada pesanan.
  Gunakan aturan akses dan status pada @docs/specs/order-management.md, halaman UI-ORDER, dan kontrak PAY-API.
  Rinci penyerahan bukti, tindakan staf, dan hasil verifikasi yang dilihat pembeli.
  Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
  Tuliskan skenario browser dalam format kondisi → aksi → hasil.
  ```

  **Implementasi frontend**

  ```text
  $implement-from-spec @docs/specs/payment-management.md
  Fokus pada frontend UI-PAYMENT di Tenant Admin dan Storefront untuk penyerahan bukti transfer dan verifikasi staf.
  Baca @docs/specs/payment-management.md untuk bukti transfer, izin verifikasi, serta dampak hasil verifikasi pada pesanan.
  Gunakan aturan akses dan status pada @docs/specs/order-management.md, halaman UI-ORDER, dan kontrak PAY-API.
  Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
  Jalankan build kedua aplikasi dan skenario browser dengan backend lokal.
  Uji pengiriman bukti dari halaman pesanan, verifikasi oleh staf berizin, penolakan sesuai izin, serta hasil yang terlihat bagi pembeli.
  Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-PAYMENT.
  ```

  </details>


- [ ] `UI-SHIPPING` · Integrasikan pemenuhan dan pelacakan pesanan

  <details>
  <summary>Prompt UI-SHIPPING</summary>

  [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

  **Desain UI**

  ```text
  $design-ui Rinci pemenuhan dan pelacakan pesanan untuk UI-SHIPPING di Tenant Admin dan Storefront.
  Baca @docs/specs/shipping-management.md untuk tindakan pemenuhan, status, dan informasi pengiriman yang disepakati.
  Gunakan aturan akses dan transisi dari @docs/specs/order-management.md, halaman UI-ORDER, dan kontrak SHP-API.
  Rinci tindakan pemenuhan untuk staf dan informasi pengiriman yang dapat dibuka pembeli.
  Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
  Tuliskan skenario browser dalam format kondisi → aksi → hasil.
  ```

  **Implementasi frontend**

  ```text
  $implement-from-spec @docs/specs/shipping-management.md
  Fokus pada frontend UI-SHIPPING di Tenant Admin dan Storefront untuk pemenuhan dan pelacakan pesanan.
  Baca @docs/specs/shipping-management.md untuk tindakan pemenuhan, status, dan informasi pengiriman yang disepakati.
  Gunakan aturan akses dan transisi dari @docs/specs/order-management.md, halaman UI-ORDER, dan kontrak SHP-API.
  Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
  Jalankan build kedua aplikasi dan skenario browser dengan backend lokal.
  Uji perubahan status sesuai izin, akses informasi pengiriman, dan pembatasan antar tenant.
  Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-SHIPPING.
  ```

  </details>

### Storefront

- [ ] Spec selesai — **Menunggu fase frontend** · [Draf spec](../specs/storefront-management.md)

  - [ ] `SF-SPEC` · Setujui navigasi dan susunan dasar Storefront

    <details>
    <summary>Prompt SF-SPEC</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $write-module-spec Bahas navigasi dasar dan sumber data Storefront untuk SF-SPEC.
    Mulai dari keputusan pembuka di @docs/specs/storefront-management.md dan tinjau daftar serta detail publik yang tersedia.
    Baca @docs/specs/store-settings.md bagian Isian, penyimpanan, dan tampilan
    serta PM-08 dan bagian Publikasi dan storefront di @docs/specs/product-management.md.
    Sepakati navigasi, sumber identitas pada katalog kosong, serta data ketersediaan pada daftar dan detail.
    Tautkan keputusan serta skenario penerimaan yang disepakati ke SF-SPEC. Pilihan kategori dibahas di PD-CATEGORIES.
    ```

    </details>


  - [ ] `1C` · Review layout Storefront

    <details>
    <summary>Prompt 1C</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $design-ui Rinci layout dasar Storefront untuk 1C.
    Baca hasil SF-SPEC di @docs/specs/storefront-management.md, bagian identitas publik di @docs/specs/store-settings.md,
    dan bagian URL publik tenant nonaktif di @docs/specs/tenant-management.md.
    Gunakan rute 0B. Rinci navigasi, header dan footer, daftar serta detail produk, dan keadaan toko nonaktif pada layar kecil.
    Tautkan catatan Desain UI dan skenario kondisi → aksi → hasil ke 1C.
    ```

    </details>


  - [ ] `PD-CATEGORIES` · Sepakati sumber pilihan kategori publik

    <details>
    <summary>Prompt PD-CATEGORIES</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $write-module-spec Bahas sumber pilihan kategori publik di /products untuk PD-CATEGORIES.
    Baca @docs/specs/product-discovery.md bagian Tenant, publikasi, dan stok serta Perilaku tahap frontend.
    Sepakati sumber data kategori sesuai tenant, termasuk relasi sekunder dan produk terbit yang habis.
    Buktikan dengan skenario yang disepakati bahwa daftar pilihan tetap stabil saat pencarian atau halaman berubah.
    Tautkan keputusan ke PD-CATEGORIES.
    ```

    </details>
- [ ] Kode selesai — **Menunggu layout dan prasyarat integrasi** · [Perilaku pencarian dan kategori](../specs/product-discovery.md#perilaku-tahap-frontend)

  - [ ] `SF-DATA` · Siapkan data identitas dan ketersediaan untuk Storefront

    <details>
    <summary>Prompt SF-DATA</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec @docs/specs/storefront-management.md
    Fokus pada sumber data backend sesuai SF-DATA dan kontrak yang disepakati di SF-SPEC.
    Baca @docs/specs/store-settings.md untuk identitas publik dan @docs/specs/product-management.md bagian Publikasi dan storefront untuk ketersediaan.
    Verifikasi sumber data yang ada dan terapkan perubahan backend sesuai kontrak bila dibutuhkan.
    Gunakan $bruno-api-testing jika kontrak memakai HTTP. Periksa identitas pada katalog kosong, ketersediaan, dan isolasi tenant. Tautkan hasilnya ke SF-DATA.
    ```

    </details>


  - [ ] `PD-CATEGORIES-DATA` · Siapkan sumber pilihan kategori publik

    <details>
    <summary>Prompt PD-CATEGORIES-DATA</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec @docs/specs/product-discovery.md
    Fokus pada sumber data untuk PD-CATEGORIES-DATA. Baca bagian Tenant, publikasi, dan stok serta Perilaku tahap frontend.
    Ikuti kontrak PD-CATEGORIES yang tertaut di @docs/planning/progress.md. Kerjakan perubahan backend sesuai kebutuhan kontrak.
    Buktikan cakupan kategori tenant, relasi sekunder, produk terbit yang habis, dan kestabilan pilihan antar pencarian atau halaman.
    Gunakan $bruno-api-testing bila kontrak memakai HTTP dan tautkan hasilnya ke PD-CATEGORIES-DATA.
    ```

    </details>


  - [ ] `SF-UI` · Integrasikan kerangka, daftar, dan detail produk publik

    <details>
    <summary>Prompt SF-UI</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec @docs/specs/storefront-management.md
    Fokus pada frontend SF-UI. Baca hasil SF-SPEC dan catatan Desain UI dari 1C.
    Gunakan kontrak SF-DATA serta daftar dan detail publik di @docs/specs/product-management.md bagian Kontrak HTTP.
    Jalankan build Storefront dan uji di browser dengan backend lokal. Periksa identitas pada katalog kosong,
    ketersediaan sesuai kontrak, serta alur dari daftar ke detail dan pemilihan varian.
    Tautkan bukti, URL, dan langkah mencoba aplikasi ke SF-UI.
    ```

    </details>


  - [ ] `PD-UI` · Integrasikan pencarian dan filter kategori pada katalog publik

    <details>
    <summary>Prompt PD-UI</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    ```text
    $implement-from-spec @docs/specs/product-discovery.md
    Fokus pada frontend PD-UI di /products. Baca bagian Perilaku tahap frontend dan skenario PD-AT-07 sampai PD-AT-09.
    Gunakan tampilan katalog SF-UI, API pencarian dari bagian Daftar dan kontrak API, dan sumber pilihan PD-CATEGORIES-DATA.
    Jalankan build Storefront dan verifikasi skenario di browser dengan backend lokal, termasuk hasil kosong,
    pagination, dan pemulihan filter dari URL. Tautkan bukti, URL, dan langkah mencoba aplikasi ke PD-UI.
    ```

    </details>

  - [ ] `UI-CART` · Integrasikan keranjang tamu di Storefront

    <details>
    <summary>Prompt UI-CART</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci keranjang tamu dan ketersediaan item untuk UI-CART di Storefront.
    Baca @docs/specs/cart-management.md bagian Identitas dan penyimpanan keranjang, Item dan ketersediaan, serta skenario CART-AT-01 sampai CART-AT-05.
    Gunakan kontrak HTTP Cart dan detail produk dari SF-UI sebagai titik masuk.
    Rinci tambah, ubah jumlah, hapus, buka kembali keranjang, dan perbaikan item saat stok kurang atau pilihan ditarik.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/cart-management.md
    Fokus pada frontend UI-CART di Storefront untuk keranjang tamu dan ketersediaan item.
    Baca @docs/specs/cart-management.md bagian Identitas dan penyimpanan keranjang, Item dan ketersediaan, serta skenario CART-AT-01 sampai CART-AT-05.
    Gunakan kontrak HTTP Cart dan detail produk dari SF-UI sebagai titik masuk.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Storefront dan skenario browser dengan backend lokal.
    Uji perubahan item, pemulihan keranjang, dan penanganan item yang tidak bisa dipenuhi sesuai kontrak.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-CART.
    ```

    </details>


  - [ ] `UI-CHECKOUT` · Integrasikan checkout tamu sampai konfirmasi pesanan

    <details>
    <summary>Prompt UI-CHECKOUT</summary>

    [Prasyarat](development-dependencies.md#fondasi-dan-integrasi-frontend)

    **Desain UI**

    ```text
    $design-ui Rinci checkout tamu sampai konfirmasi pesanan untuk UI-CHECKOUT di Storefront.
    Baca kontrak yang disepakati di @docs/specs/checkout-management.md dan CM-01 sampai CM-03 di @docs/specs/customer-management.md.
    Gunakan aturan validasi ulang CART-06 di @docs/specs/cart-management.md serta pilihan bayar dan kirim yang dirujuk dari CHK-SPEC.
    Rinci alur dari keranjang, formulir identitas dan alamat, pilihan bayar dan kirim, validasi ulang, serta konfirmasi pesanan.
    Sertakan alur perbaikan pilihan saat pengiriman pesanan ditolak.
    Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
    Tuliskan skenario browser dalam format kondisi → aksi → hasil.
    ```

    **Implementasi frontend**

    ```text
    $implement-from-spec @docs/specs/checkout-management.md
    Fokus pada frontend UI-CHECKOUT di Storefront untuk checkout tamu sampai konfirmasi pesanan.
    Baca kontrak yang disepakati di @docs/specs/checkout-management.md dan CM-01 sampai CM-03 di @docs/specs/customer-management.md.
    Gunakan aturan validasi ulang CART-06 di @docs/specs/cart-management.md serta pilihan bayar dan kirim yang dirujuk dari CHK-SPEC.
    Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
    Jalankan build Storefront dan skenario browser dengan backend lokal.
    Uji checkout berhasil hingga konfirmasi dan alur pembeli memperbaiki item saat checkout ditolak sesuai kontrak.
    Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-CHECKOUT.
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
