# Prompt dan Bukti Pengerjaan Dagantara

Buka prompt dari baris yang dipilih di [Progres Modul](progress.md). Salin blok teksnya ke Codex atau cukup bilang **lanjutkan** dari chat proyek. [Panduan skill](../guides/skill-guide.md#mulai-dari-checklist) · [Prasyarat](development-dependencies.md#prasyarat-untuk-todo)

## Selesai

### DEV-TENANT-DATA

Seed lokal dua tenant development untuk pekerjaan berikutnya.

```text
Siapkan tenant development di PostgreSQL lokal memakai alur provisioning API.
Buat akun pemilik dan staf, role staf terbatas, satu produk terbit, dan stok awal
per tenant. Simpan kredensial dev secara lokal untuk penggunaan berikutnya.
```

**Hasil 2026-12-03.** Database `dagantara` pada `127.0.0.1:5433` berisi tenant Kopi Pagi Demo dan Roti Rumah Demo. Masing-masing memiliki akun pemilik, akun staf, satu kategori, satu produk terbit, dan stok awal (24 dan 18 unit). Login akun pemilik dan staf terverifikasi melalui API; halaman Staf kedua pemilik terverifikasi di browser. Kredensial ada di [dokumen akun tenant development](../development/local-tenant-demo-credentials.md). Backend lokal berjalan di port `8082`, Tenant Admin di `4303`.

### USER-SPEC

Dokumen akun, role, dan akses platform serta tenant

```text
$write-module-spec Tinjau keputusan yang sudah disepakati pada @docs/specs/user-management.md.
Jika ada usulan perubahan, rumuskan perilaku, izin, cakupan tenant, dan kriteria
penerimaan yang terdampak sesuai panduan skill.
```

### USER-API

Implementasi akun, role, onboarding, dan Help Center

```text
$bruno-api-testing Verifikasi ulang User Management dalam cakupan tiket 01–05.
Gunakan @docs/specs/user-management.md dan perintah regresi di @backend/README.md.
Laporkan hasil per skenario dan tautkan bukti ke checklist bila diperbarui.
```

### PRODUCT-SPEC

Dokumen katalog tenant, varian, media, dan publikasi

```text
$write-module-spec Tinjau keputusan yang sudah disepakati pada @docs/specs/product-management.md.
Jika ada usulan perubahan, rumuskan perilaku, izin, cakupan tenant, dan kriteria
penerimaan yang terdampak sesuai panduan skill.
```

### PRODUCT-API

Implementasi katalog, varian, media, dan publikasi

```text
$bruno-api-testing Verifikasi ulang katalog dalam cakupan tiket Product 01–03.
Gunakan @docs/specs/product-management.md dan verifikasi gabungan pada tiket 03.
```

### TENANT-SPEC

Dokumen penonaktifan dan aktivasi kembali toko

```text
$write-module-spec Tinjau keputusan yang sudah disepakati pada @docs/specs/tenant-management.md.
Jika ada usulan perubahan, rumuskan perilaku, izin, cakupan tenant, dan kriteria
penerimaan yang terdampak sesuai panduan skill.
```

### TENANT-API

Implementasi penonaktifan dan aktivasi kembali toko

```text
$bruno-api-testing Verifikasi ulang TM-AT-01 sampai TM-AT-05.
Gunakan @docs/specs/tenant-management.md dan @bruno/tenant-management/README.md.
```

### STORE-SETTINGS-SPEC

Dokumen nama, kontak, dan logo toko

```text
$write-module-spec Tinjau keputusan yang sudah disepakati pada @docs/specs/store-settings.md.
Jika ada usulan perubahan, rumuskan perilaku, izin, cakupan tenant, dan kriteria
penerimaan yang terdampak sesuai panduan skill.
```

### STORE-SETTINGS-API

Implementasi nama, kontak, dan logo toko

```text
$bruno-api-testing Verifikasi ulang SS-AT-01 sampai SS-AT-06.
Gunakan @docs/specs/store-settings.md dan verifikasi gabungan pada tiket logo toko.
Ulangi skenario browser identitas publik yang tercatat pada tiket.
```

### INVENTORY-SPEC

Dokumen penerimaan, koreksi, dan saldo stok v1

```text
$write-module-spec Tinjau keputusan yang sudah disepakati pada @docs/specs/inventory-management.md.
Jika ada usulan perubahan, rumuskan perilaku, izin, cakupan tenant, dan kriteria
penerimaan yang terdampak sesuai panduan skill.
```

### INVENTORY-API

Implementasi penerimaan, koreksi, dan saldo stok v1

```text
$bruno-api-testing Verifikasi ulang penerimaan, koreksi, dan saldo stok v1.
Gunakan @docs/specs/inventory-management.md dan langkah verifikasi tiket 01–02.
```

### PD-SPEC

Dokumen pencarian produk dan filter kategori

```text
$write-module-spec Tinjau keputusan yang sudah disepakati pada @docs/specs/product-discovery.md.
Jika ada usulan perubahan, rumuskan perilaku, izin, cakupan tenant, dan kriteria
penerimaan yang terdampak sesuai panduan skill.
```

### PD-API

Implementasi API pencarian produk dan filter kategori

```text
$implement-from-spec product-discovery

Verifikasi ulang API pencarian nama dan filter kategori sesuai bruno/product-discovery/README.md. Jalankan PD-AT-01 sampai PD-AT-06. Kontrol halaman dan PD-AT-07 sampai PD-AT-09 dilacak di PD-UI.
```

### CUS-SPEC

Dokumen identitas pembeli tamu

```text
$write-module-spec Tinjau keputusan yang sudah disepakati pada @docs/specs/customer-management.md.
Jika ada usulan perubahan, rumuskan perilaku, izin, cakupan tenant, dan kriteria
penerimaan yang terdampak sesuai panduan skill.
```

### CART-SPEC

Dokumen keranjang tamu dan ketersediaan stok

```text
$write-module-spec Tinjau keputusan yang sudah disepakati pada @docs/specs/cart-management.md.
Jika ada usulan perubahan, rumuskan perilaku, izin, cakupan tenant, dan kriteria
penerimaan yang terdampak sesuai panduan skill.
```

### CART-API

Implementasi API keranjang tamu

```text
$bruno-api-testing Verifikasi ulang CART-API dengan environment Local.
Gunakan @bruno/cart-management/README.md dan @docs/specs/cart-management.md.
Jalankan CART-AT-01 sampai CART-AT-05. CART-AT-06 dilacak oleh TX-AT.
```

### 0A

Implementasi workspace Angular untuk tiga aplikasi

```text
$implement-from-spec Tinjau ulang fondasi Angular dalam cakupan 0A.
Gunakan @frontend/README.md. Periksa target dev dan build tiga aplikasi,
konfigurasi proxy, serta langkah verifikasi bootstrap yang tercatat.
```

### FE-SMOKE

Verifikasi koneksi tiga aplikasi Angular ke Spring Boot

```text
$spring-boot-run Siapkan backend Dagantara lokal untuk FE-SMOKE.
Baca @backend/README.md bagian Development dan @frontend/README.md bagian Koneksi API lokal.
Siapkan PostgreSQL lokal bila diperlukan, lalu periksa /actuator/health melalui ketiga dev server Angular.
Gunakan $bruno-api-testing untuk menjalankan bru run smoke --env Local dari bruno/.
Catat hasil health per aplikasi dan hasil smoke test di FE-SMOKE.
```

### 0B

Implementasi rute tiga aplikasi

```text
$implement-from-spec @docs/specs/user-management.md
Fokus pada routing frontend dalam cakupan 0B. Baca bagian Login dan konteks tenant
serta bagian Publikasi dan storefront di @docs/specs/product-management.md dan Status tenant dan pemetaan URL di @docs/specs/tenant-management.md.
Baca @frontend/README.md bagian Koneksi API lokal. Selesaikan titik masuk Platform Admin dan rute aplikasi pada URL toko.
Build ketiga aplikasi dan uji host langsung, prefiks toko, tautan langsung, dan muat ulang di browser.
Tautkan perintah, hasil, dan cara mencoba rute ke 0B.
```

### 0C

Dokumen pola login dan tabel admin

```text
$design-ui Rinci pola bersama form login dan tabel akun untuk 0C.
Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta Role, permission, dan akun yang dilindungi.
Gunakan prototipe di @frontend/apps/tenant-admin sebagai rujukan layout.
Rinci satu form login dan satu tabel akun dengan filter, kondisi memuat, kosong, gagal, dan fokus keyboard.
Tautkan catatan Desain UI dan skenario kondisi → aksi → hasil ke 0C.
```

### ADMIN-ACCESS-SPEC

Dokumen izin efektif dari sesi aktif

```text
$write-module-spec Bahas sumber izin efektif bagi kedua aplikasi admin untuk ADMIN-ACCESS-SPEC.
Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta Role, permission, dan akun yang dilindungi.
Tinjau respons login dan pemeriksaan izin yang tersedia di backend.
Sepakati sumber izin efektif untuk menu dan tombol, termasuk muat ulang dan perubahan izin.
Pertahankan pemeriksaan izin dan tenant di server. Tautkan keputusan dan kriteria penerimaan yang disepakati ke ADMIN-ACCESS-SPEC.
```

### ADMIN-ACCESS-DATA

Implementasi sumber izin efektif

```text
$implement-from-spec @docs/specs/admin-effective-access.md
Fokus pada endpoint akses dan penerimaan Bruno dalam cakupan ADMIN-ACCESS-DATA.
Baca kontrak endpoint dan skenario AA-AT-01 sampai AA-AT-04
dan aturan role, permission, dan konteks tenant di @docs/specs/user-management.md.
Verifikasi sumber izin yang tersedia dan kerjakan perubahan backend hanya jika dibutuhkan oleh kontrak.
Jika memakai HTTP, gunakan $bruno-api-testing untuk menguji operator platform, staf tenant, perubahan izin, dan penolakan konteks tenant yang salah.
Tautkan bukti ke ADMIN-ACCESS-DATA.
```

### 1B

Dokumen layout Tenant Admin

```text
$design-ui Review prototipe layout Tenant Admin untuk 1B.
Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta Role, permission, dan akun yang dilindungi.
Tinjau @frontend/apps/tenant-admin dengan rute 0B dan pola 0C di @docs/planning/progress.md.
Gunakan daftar staf untuk memeriksa identitas toko, izin navigasi, dan perilaku desktop serta seluler.
Tautkan catatan Desain UI dan skenario browser kondisi → aksi → hasil ke 1B.
```

### UI-SKU-PATTERN

Dokumen pola pemilihan produk, varian, dan SKU

```text
$design-ui Rinci pola pemilihan produk, varian, dan SKU di Tenant Admin untuk UI-SKU-PATTERN.
Baca @docs/specs/product-management.md bagian Opsi, varian, dan SKU dan @docs/specs/inventory-management.md bagian Penerimaan barang.
Tinjau prototipe Produk di @frontend/apps/tenant-admin.
Buat contoh pemilihan untuk katalog dan penerimaan stok, lalu catat skenario kondisi → aksi → hasil.
Tautkan catatan Desain UI ke UI-SKU-PATTERN agar dapat dipakai oleh UI-CATALOG dan UI-INVENTORY.
```

### TA-THEME-DOC

Dokumen tema Tenant Admin

```text
$design-ui Tinjau kembali spesifikasi palet dan mode tema Tenant Admin.
Gunakan @docs/specs/tenant-admin-color-theme.md dan
@docs/specs/tenant-admin-light-dark-theme.md. Cocokkan perilaku dengan token,
pilihan tema sistem, dan skenario browser yang sudah disepakati.
```

### TA-THEME-UI

Implementasi tema Tenant Admin

```text
$implement-from-spec @docs/specs/tenant-admin-light-dark-theme.md
Fokus pada verifikasi tema Tenant Admin dan token @frontend/apps/tenant-admin/src/theme.css.
Ulangi TA-MODE-AT-01 sampai TA-MODE-AT-04 pada desktop dan seluler.
```

### UI-TA-ACCESS-DOKUMEN

Dokumen login dan akses daftar staf

```text
$design-ui Rinci login pemilik dan staf serta akses daftar staf untuk UI-TA-ACCESS di Tenant Admin.
Baca @docs/specs/user-management.md bagian Login dan konteks tenant, Siklus akun dan pemulihan password, serta UM-AT-09.
Gunakan kontrak akun dari @docs/tickets/user-management/04-akun-dan-role-tenant.md, layout 1B, dan ADMIN-ACCESS-DATA untuk izin.
Rinci alur dari /admin pada URL toko, login sementara, penggantian password, dan daftar staf.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
```

### UI-TA-ACCOUNTS-DOKUMEN

Dokumen pengelolaan staf dan role Tenant Admin

```text
$design-ui Rinci pengelolaan akun dan role staf untuk UI-TA-ACCOUNTS di Tenant Admin.
Baca @docs/specs/user-management.md bagian Role, permission, dan akun yang dilindungi serta Siklus akun dan pemulihan password.
Gunakan cakupan dan skenario dari @docs/tickets/user-management/04-akun-dan-role-tenant.md.
Rinci daftar dan detail, pembuatan staf dengan role dan password sementara, serta aksi lain dalam kontrak tiket 04.
Jelaskan kondisi memuat, simpan berhasil, validasi gagal, dan izin ditolak.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
```


## Pekerjaan berikutnya

### UI-TA-ACCESS-IMPLEMENTASI

Implementasi · Tuntaskan halaman Staf dan verifikasi dengan dua tenant

```text
$implement-from-spec @docs/specs/user-management.md
Lanjutkan frontend UI-TA-ACCESS dari kode yang sudah ada. Gunakan
@docs/design-notes/tenant-admin-access-ui.md, AA-AT-05 dan AA-AT-06 dari
@docs/specs/admin-effective-access.md, serta tiket akun dan role tenant 04.
Render daftar di komponen rute Staf dan periksa akses dari tautan langsung.
Jalankan build Tenant Admin dan uji dengan dua tenant di browser memakai backend
lokal. Buktikan login pemilik dan staf, ganti password sementara, daftar
berpaginasi, muat ulang, perubahan izin saat navigasi atau kembali ke tab, dan
penolakan sesi pada URL toko lain. Catat perintah, hasil, dan cara mencoba.
Tautkan bukti ke baris Implementasi UI-TA-ACCESS di @docs/planning/progress.md.
Centang baris itu setelah skenario wajib lulus.
Tautkan hasil ke baris Implementasi UI-TA-ACCESS di @docs/planning/progress.md.
```


## Backend transaksi

### CHK-DATA

Dokumen · Data wajib checkout tamu

```text
$write-module-spec

Bahas data yang wajib diisi pembeli sebelum membuat pesanan. Mulai dari keputusan pembuka di docs/specs/checkout-management.md, dengan CM-03 dan CART-06 sebagai aturan yang berlaku. Ajukan satu keputusan per putaran, sertakan opsi dan rekomendasi, lalu catat jawaban di draf setelah saya setuju. Tentukan kebutuhan datanya agar pembahasan alamat dan kontrak pesanan bisa dimulai. Finalisasi spec Checkout dilacak di CHK-SPEC.
Tautkan hasil ke baris Dokumen CHK-DATA di @docs/planning/progress.md.
```

### TX-CONTRACT

Dokumen · Kontrak transaksi lintas modul

```text
$write-module-spec

Baca draf Checkout dan Order, hasil CHK-DATA, dan DEP-03, DEP-06, serta DEP-07 di docs/planning/development-dependencies.md. Mulai dari status awal pesanan saat Checkout berhasil. Bahas identitas pesanan, transisi dan pembatalan, idempotensi, serta snapshot harga. Sepakati tanggung jawab pemeriksaan akses pesanan yang digunakan Payment dan Shipping. Sepakati kapan reservasi dibuat dan hasil verifikasi pembayaran mana yang mengubah status pesanan serta memicu perubahan reservasi. Catat kontrak bersama yang saya setujui agar PAY-SPEC bisa berjalan dan INV-RES-SPEC bisa merinci durasi, kedaluwarsa, pelepasan, serta komit stok. Tautkan hasilnya ke TX-CONTRACT.
Tautkan hasil ke baris Dokumen TX-CONTRACT di @docs/planning/progress.md.
```

### ADR-SPEC

Dokumen · Alamat tujuan dan asal pengiriman

```text
$write-module-spec

Mulai dari data alamat tujuan minimum pada draf Address & Location, hasil CHK-DATA, dan DEP-05. Bahas kepemilikan alamat, nilai yang disalin ke pesanan, serta data asal yang dibutuhkan Shipping. Konfirmasikan spec dan tentukan tanggung jawab Checkout, Order, serta Shipping atas alamat.
Tautkan hasil ke baris Dokumen ADR-SPEC di @docs/planning/progress.md.
```

### PAY-SPEC

Dokumen · Transfer manual dan verifikasi admin

```text
$write-module-spec

Lengkapi docs/specs/payment-management.md memakai TX-CONTRACT. Mulai dari bukti transfer yang perlu disampaikan pembeli. Sepakati pilihan bayar yang dipakai Checkout, aksi verifikasi, dan pengaruh hasil verifikasi pada pesanan. Gunakan pemicu perubahan pesanan dan reservasi yang sudah disepakati di TX-CONTRACT. Catat hasil verifikasi yang perlu diteruskan ke INV-RES-SPEC dan tautkan hasil pembahasan ke PAY-SPEC.
Tautkan hasil ke baris Dokumen PAY-SPEC di @docs/planning/progress.md.
```

### SHP-SPEC

Dokumen · Ongkir dan pemenuhan

```text
$write-module-spec

Lengkapi docs/specs/shipping-management.md memakai TX-CONTRACT dan ADR-SPEC. Mulai dari cara menghitung ongkir sebelum pesanan dibuat. Sepakati pilihan pengiriman untuk Checkout serta aksi pemenuhan dan status yang tercatat pada pesanan.
Tautkan hasil ke baris Dokumen SHP-SPEC di @docs/planning/progress.md.
```

### INV-RES-SPEC

Dokumen · Siklus reservasi stok

```text
$write-module-spec

Bahas perubahan Inventory untuk reservasi stok dengan TX-CONTRACT, PAY-SPEC, dan DEP-03. Mulai dari kapan stok ditahan dan sampai kapan. Sepakati kapan stok dilepas atau dikomit, serta hasil yang harus terlihat saat ada permintaan bersamaan. Tautkan spec lanjutan yang disetujui ke INV-RES-SPEC.
Tautkan hasil ke baris Dokumen INV-RES-SPEC di @docs/planning/progress.md.
```

### ORD-SPEC

Dokumen · Siklus dan pembacaan pesanan

```text
$write-module-spec

Finalisasi docs/specs/order-management.md memakai TX-CONTRACT dan keputusan Address, Inventory, Payment, dan Shipping. Petakan transisi, aktor, snapshot, dan idempotensi. Sepakati izin staf untuk membaca daftar, detail, dan riwayat pesanan, serta cara pembeli tamu membuka kembali pesanannya untuk melanjutkan pembayaran dan melihat pengiriman. Ikuti CM-03 untuk identitas pembeli per pesanan. Tetapkan data yang boleh terlihat untuk setiap aktor serta skenario akses sah dan penolakan untuk pesanan lain atau URL tenant lain. Konfirmasikan cakupan serta kriteria penerimaan dan tautkan hasilnya ke ORD-SPEC.
Tautkan hasil ke baris Dokumen ORD-SPEC di @docs/planning/progress.md.
```

### CHK-SPEC

Dokumen · Validasi checkout hingga pengiriman pesanan

```text
$write-module-spec

Finalisasi docs/specs/checkout-management.md dengan hasil CHK-DATA dan kontrak yang ditautkan dari TX-CONTRACT, ORD-SPEC, PAY-SPEC, dan SHP-SPEC. Sepakati validasi, perhitungan total, dan hasil pengiriman pesanan. Masukkan CM-03 dan CART-06 beserta skenario penerimaannya. Konfirmasikan spec dan tautkan hasilnya ke CHK-SPEC.
Tautkan hasil ke baris Dokumen CHK-SPEC di @docs/planning/progress.md.
```

### INV-RES

Implementasi · Reservasi stok

```text
$implement-from-spec @docs/specs/inventory-management.md

Implementasikan spec reservasi yang ditautkan pada INV-RES-SPEC. Verifikasi tahan, lepas, komit, kedaluwarsa, dan permintaan bersamaan sesuai kriteria yang disetujui. Tautkan hasilnya ke INV-RES. Verifikasi lintas modul dijalankan di TX-AT.
Tautkan hasil ke baris Implementasi INV-RES di @docs/planning/progress.md.
```

### PAY-API

Implementasi · Transfer manual dan verifikasi admin

```text
$implement-from-spec payment-management

Implementasikan cakupan yang disetujui pada PAY-SPEC terhadap kontrak Order. Verifikasi alur transfer manual, izin admin, dan isolasi tenant dengan Bruno sesuai kriteria penerimaan. Tautkan hasilnya ke PAY-API.
Tautkan hasil ke baris Implementasi PAY-API di @docs/planning/progress.md.
```

### SHP-API

Implementasi · Pilihan kirim dan pemenuhan

```text
$implement-from-spec shipping-management

Implementasikan cakupan yang disetujui pada SHP-SPEC, termasuk bagian alamat kirim yang menjadi tanggung jawab Shipping. Verifikasi ongkir, pemenuhan dan isolasi tenant dengan Bruno sesuai kriteria penerimaan. Tautkan hasilnya ke SHP-API.
Tautkan hasil ke baris Implementasi SHP-API di @docs/planning/progress.md.
```

### ORD-API

Implementasi · Pembuatan, pembacaan, dan siklus pesanan

```text
$implement-from-spec order-management

Implementasikan cakupan yang disetujui pada ORD-SPEC, termasuk pembacaan daftar, detail, dan riwayat oleh staf serta akses kembali pembeli tamu. Simpan snapshot pesanan sesuai kontrak, termasuk identitas tamu dan alamat. Verifikasi dengan Bruno bahwa aktor yang berwenang memperoleh data sesuai cakupan dan percobaan akses yang tidak sah ditolak. Buktikan idempotensi, transisi status, dan isolasi tenant sesuai kriteria penerimaan. Tautkan hasilnya ke ORD-API.
Tautkan hasil ke baris Implementasi ORD-API di @docs/planning/progress.md.
```

### CHK-API

Implementasi · Validasi checkout dan pengiriman pesanan

```text
$implement-from-spec checkout-management

Implementasikan cakupan yang disetujui pada CHK-SPEC. Pakai keranjang dan konteks tenant yang sama saat memvalidasi item dan mengirim pesanan. Jalankan penerimaan API sesuai spec. Tautkan hasilnya ke CHK-API dan lanjutkan penerimaan lintas modul lewat TX-AT setelah semua prasyaratnya selesai.
Tautkan hasil ke baris Implementasi CHK-API di @docs/planning/progress.md.
```

### TX-AT

Verifikasi transaksi lintas modul

```text
$bruno-api-testing

Jalankan penerimaan transaksi pada backend lokal melalui Bruno. Pakai kontrak Cart, Checkout, Order, Inventory, Payment, dan Shipping yang disetujui. Buktikan CART-AT-06 dan gate IG-03 sampai IG-07 yang berlaku, termasuk pesanan ganda, reservasi, pembayaran manual, dan pemenuhan terisolasi per tenant. Catat hasil per skenario pada TX-AT.
Tautkan hasil ke baris TX-AT di @docs/planning/progress.md.
```

### CUS-AT

Verifikasi identitas tamu pada Cart, Checkout, dan Order

```text
$bruno-api-testing

Verifikasi CM-AT-01 sampai CM-AT-03 sesuai docs/specs/customer-management.md. Pakai alur Cart, Checkout, dan Order yang sudah terintegrasi dan buktikan aturan identitas tamu serta isolasi tenant. Tautkan hasil penerimaan ke CUS-AT.
Tautkan hasil ke baris CUS-AT di @docs/planning/progress.md.
```


## Tenant Admin

### UI-TA-ACCOUNTS-IMPLEMENTASI

Implementasi · Pengelolaan staf dan role

```text
$implement-from-spec @docs/specs/user-management.md
Fokus pada frontend UI-TA-ACCOUNTS di Tenant Admin untuk pengelolaan akun dan role staf.
Baca @docs/specs/user-management.md bagian Role, permission, dan akun yang dilindungi serta Siklus akun dan pemulihan password.
Gunakan cakupan dan skenario dari @docs/tickets/user-management/04-akun-dan-role-tenant.md.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build Tenant Admin dan skenario browser dengan backend lokal.
Uji daftar, detail, tindakan yang boleh dilakukan, penolakan, dan pemisahan antar toko.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-TA-ACCOUNTS.
Tautkan hasil ke baris Implementasi UI-TA-ACCOUNTS di @docs/planning/progress.md.
```

### Bukti UI-TA-ACCOUNTS

Build Tenant Admin berhasil dengan `npm run build:tenant-admin` dari `frontend/`.

Backend lokal sehat di `http://localhost:8080`; Tenant Admin berjalan di `http://localhost:4303`. Skenario browser menggunakan data dua tenant lokal. Hasil:

- Pemilik Kopi Pagi membuka daftar, detail, membuat akun staf beserta kredensial sementara, lalu membuka detail akun yang dibuat.
- Reset password menampilkan kredensial sementara; nonaktifkan dan aktifkan kembali memperbarui status; arsip menghapus akun dari daftar.
- Pemilik membuat role tanpa izin awal, menambahkan `catalog.read`, dan melihat izin tersimpan di detail role.
- Staf `kopi-operator` ditolak pada rute Tambah staf tanpa izin pengelolaan akun.
- Pemilik Roti Rumah hanya melihat `roti-owner` dan `roti-operator`. Sesi Kopi Pagi yang dibuka pada URL Roti Rumah ditolak sebelum konten toko dirender.

URL dan langkah mencoba: buka [daftar staf lokal](http://localhost:4303/kopi-pagi-demo/admin/tim-akses/staf) dan masuk sebagai pemilik tenant sesuai [kredensial development lokal](../development/local-tenant-demo-credentials.md). Pilih **Tambah staf** untuk alur pembuatan; buka **Role** untuk membuat dan menyunting izin; buka detail akun staf untuk mencoba reset, nonaktif, aktifkan kembali, dan arsip. Gunakan profil browser terpisah untuk masuk dengan `kopi-operator` dan untuk tenant `roti-rumah-demo`.

Data uji siklus akun sudah diarsipkan. Role lokal `UI_CHECK_ROLE_2026` dibuat untuk memverifikasi penyuntingan izin dan tetap ada sebagai fixture pada database development.

### UI-CATALOG-DOKUMEN

Dokumen · Desain pengelolaan produk

```text
$design-ui Rinci pengelolaan katalog produk untuk UI-CATALOG di Tenant Admin.
Baca @docs/specs/product-management.md bagian Functional Specification, Kontrak HTTP, dan Acceptance Scenarios.
Gunakan tautan tiket 01–03 pada bagian Implementation Tickets untuk kontrak draft, media, dan publikasi.
Tinjau prototipe Produk di @frontend/apps/tenant-admin dan catatan pemilihan dari UI-SKU-PATTERN.
Rinci alur draft, kategori, varian, SKU, media, serta penerbitan dan penarikan produk.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-CATALOG di @docs/planning/progress.md.
```

Hasil: [Desain UI Katalog Produk Tenant Admin](../design-notes/tenant-admin-product-catalog-ui.md), dengan rincian per tiket pada [Product 01](../tickets/product-management/01-katalog-draft-dan-sku.md#desain-ui), [Product 02](../tickets/product-management/02-media-dan-tautan-opsi.md#desain-ui), dan [Product 03](../tickets/product-management/03-publikasi-dan-storefront.md#desain-ui).

### UI-CATALOG-IMPLEMENTASI

Implementasi · Pengelolaan produk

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
Tautkan hasil ke baris Implementasi UI-CATALOG di @docs/planning/progress.md.
```

### UI-INVENTORY-DOKUMEN

Dokumen · Desain penerimaan, koreksi, dan saldo stok

```text
$design-ui Rinci penerimaan, koreksi, dan saldo stok untuk UI-INVENTORY di Tenant Admin.
Baca @docs/specs/inventory-management.md bagian Penerimaan barang, Koreksi penerimaan, Saldo dan total per opsi, dan Acceptance Scenarios.
Gunakan tiket 01–02 dari bagian Implementation Tickets dan catatan pemilihan dari UI-SKU-PATTERN.
Rinci pemilihan SKU, penerimaan dan koreksi barang, serta cara staf membaca saldo dan riwayatnya.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-INVENTORY di @docs/planning/progress.md.
```

### UI-INVENTORY-IMPLEMENTASI

Implementasi · Penerimaan, koreksi, dan saldo stok

```text
$implement-from-spec @docs/specs/inventory-management.md
Fokus pada frontend UI-INVENTORY di Tenant Admin untuk penerimaan, koreksi, dan saldo stok.
Baca @docs/specs/inventory-management.md bagian Penerimaan barang, Koreksi penerimaan, Saldo dan total per opsi, dan Acceptance Scenarios.
Gunakan tiket 01–02 dari bagian Implementation Tickets dan catatan pemilihan dari UI-SKU-PATTERN.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build Tenant Admin dan skenario browser dengan backend lokal.
Periksa alur dari pemilihan SKU hingga perubahan saldo dan riwayat, termasuk koreksi yang ditolak sesuai spec.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-INVENTORY.
Tautkan hasil ke baris Implementasi UI-INVENTORY di @docs/planning/progress.md.
```

### Bukti UI-INVENTORY

**Hasil:** build Tenant Admin berhasil. Skenario browser dijalankan pada tenant demo `kopi-pagi-demo` dengan backend lokal yang sudah aktif pada port `8080`. Port tersebut dipakai oleh proses backend di worktree saudara `medusa`; source `inventory` dan `catalog` pada worktree itu cocok dengan `origin/dev` yang telah di-merge ke branch ini. Frontend memakai proxy lokal `/api`.

**Build:** dari `frontend`, jalankan `npm run build:tenant-admin` — berhasil; artefak berada di `frontend/dist/tenant-admin`.

**Skenario yang diperiksa:**

- SKU aktif `KPG250` dicari dari katalog tenant, dipilih melalui keyboard, lalu menerima 3 unit. API mengembalikan `201`; detail penerimaan mencatat kuantitas awal dan efektif 3.
- Penerimaan dikoreksi dengan alasan `Salah hitung saat penerimaan` dan kuantitas baru 1. Pratinjau menampilkan delta −2; riwayat koreksi mencatat 3 → 1.
- Saldo opsi `KPG250` berubah dari 24 menjadi 25 (penerimaan +3, koreksi −2); riwayat menampilkan koreksi terbaru, penerimaan baru, lalu penerimaan sebelumnya.
- Koreksi dengan kuantitas −1 ditolak oleh validasi form browser (`min=0`); tidak ada request koreksi yang dikirim. Saldo tetap 25 dan kuantitas efektif tetap 1. Respons HTTP 409 untuk saldo negatif ditangani UI, tetapi tidak dipicu pada sesi browser ini.
- Picker diuji dengan ArrowDown/Enter dan Escape. Tampilan lebar 393 px tidak memiliki overflow horizontal.

**Cara mencoba:** buka [penerimaan barang](http://localhost:4201/kopi-pagi-demo/admin/inventaris/terima-barang), lalu login memakai akun tenant demo pada [catatan kredensial lokal](../development/local-tenant-demo-credentials.md). Cari `KPG250`, pilih produk dan masukkan jumlah 3, lalu simpan. Dari detail, buka koreksi, isi alasan dan kuantitas baru 1. Periksa [saldo stok](http://localhost:4201/kopi-pagi-demo/admin/inventaris/saldo-stok) dan [riwayat stok](http://localhost:4201/kopi-pagi-demo/admin/inventaris/riwayat-stok). Untuk mencoba penolakan validasi, isi jumlah koreksi `-1`; browser akan menolak submit tanpa mengubah saldo.

**Dependency akses:** pemuatan SKU dan nama produk menggunakan katalog tenant, sehingga pengguna perlu izin `catalog.read` selain izin inventory yang relevan. Endpoint katalog yang ada sudah dipakai; tidak ada endpoint backend baru ditambahkan.

### UI-IDENTITY-DOKUMEN

Dokumen · Desain formulir identitas toko

```text
$design-ui Rinci formulir identitas toko untuk UI-IDENTITY di Tenant Admin.
Baca @docs/specs/store-settings.md bagian Akses dan kepemilikan, Isian, penyimpanan, dan tampilan, serta skenario SS-AT.
Gunakan tiket 01–02 dari bagian Implementation Tickets untuk kontrak form, kontak, dan logo.
Rinci pengisian nama dan kontak publik, pilihan mempertahankan, mengganti, atau menghapus logo, dan hasil simpan.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-IDENTITY di @docs/planning/progress.md.
```

### UI-IDENTITY-IMPLEMENTASI

Implementasi · Formulir identitas toko

```text
$implement-from-spec @docs/specs/store-settings.md
Fokus pada frontend UI-IDENTITY di Tenant Admin untuk formulir identitas toko.
Baca @docs/specs/store-settings.md bagian Akses dan kepemilikan, Isian, penyimpanan, dan tampilan, serta skenario SS-AT.
Gunakan tiket 01–02 dari bagian Implementation Tickets untuk kontrak form, kontak, dan logo.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build Tenant Admin dan skenario browser dengan backend lokal.
Periksa bahwa perubahan yang sah tampil pada toko yang sesuai serta data sebelumnya bertahan saat validasi gagal.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-IDENTITY.
Tautkan hasil ke baris Implementasi UI-IDENTITY di @docs/planning/progress.md.
```

#### Bukti UI-IDENTITY

- **Build:** dari `frontend/`, `npm run build:tenant-admin` berhasil. Dependensi dipasang dengan `npm ci --no-audit --no-fund` sesuai lockfile.
- **Layanan lokal:** backend pada `http://localhost:8080/actuator/health` mengembalikan `UP`. Skrip tidak memulai instance kedua karena port 8080 sudah dipakai backend sehat; proses itu dibiarkan berjalan. Tenant Admin dari worktree ini dijalankan dengan `npm run dev:tenant-admin -- --port 4211`.
- **SS-AT-01/02:** login sebagai `kopi-owner` pada URL A. Form awal menampilkan nama provisioning Kopi Pagi Demo, input kosong, dan placeholder logo. Menyimpan `Kopi Pagi UI`, `+6281234567890`, dan `kopi-ui@example.test` memperbarui daftar serta detail produk A. Nama, logo, dan kontak Roti Rumah B tetap miliknya.
- **SS-AT-03:** PNG tampil di pratinjau dan detail publik dengan lebar alami 128 px. Penggantian JPEG menonaktifkan URL PNG lama (`404`). Perubahan nama dengan `KEEP` mempertahankan URL JPEG. `REMOVE` menghapus pratinjau publik dan URL logo aktif menghasilkan `404`.
- **SS-AT-04/05:** file 2 MiB + 1 byte ditolak UI dengan pesan batas 2 MiB. Form menampilkan error kontak untuk email tidak valid; permintaan multipart invalid ke API menghasilkan `400`. Baca ulang mengembalikan nama, kontak, dan logo yang terakhir tersimpan. Sesi A yang mencoba `GET /roti-rumah-demo/api/v1/store-settings` menerima `403`.
- **Pembersihan data demo:** setelah penerimaan selesai, nilai nama, kontak, dan logo Kopi Pagi dikembalikan ke kosong. Storefront kembali menampilkan Kopi Pagi Demo tanpa kontak/logo. Data produk dan identitas Roti Rumah tidak berubah.
- **Batas verifikasi:** backend tidak direstart, sehingga persistensi logo melewati restart belum diuji ulang pada sesi ini. SS-AT-03 lainnya di atas telah dicoba di browser.

**URL dan cara mencoba:**

1. Pastikan backend lokal sehat pada `http://localhost:8080`; jalankan Tenant Admin dari `frontend/` dengan `npm run dev:tenant-admin -- --port 4211`.
2. Buka [form Identitas toko Kopi Pagi](http://localhost:4211/kopi-pagi-demo/admin/store-settings), lalu login sebagai `kopi-owner` dengan kredensial dari [catatan demo lokal](../development/local-tenant-demo-credentials.md).
3. Isi Nama tampilan dan kontak publik, pilih PNG/JPEG/WebP hingga 2 MiB, lalu pilih **Simpan perubahan**. Gunakan **Hapus logo saat ini** lalu **Ya, hapus logo** untuk mencoba penghapusan.
4. Periksa [daftar produk A](http://localhost:8080/kopi-pagi-demo/products), buka produk untuk memeriksa detail, lalu bandingkan dengan [daftar produk B](http://localhost:8080/roti-rumah-demo/products).
5. Untuk mencoba validasi, isi email bukan alamat email atau pilih file di atas 2 MiB. Perbaiki input sebelum menyimpan lagi; nilai yang terakhir tersimpan tetap menjadi nilai publik.


## Platform Admin

### 1A

Dokumen · Desain layout Platform Admin

```text
$design-ui Review layout Platform Admin untuk 1A.
Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta UM-04, UM-05, dan UM-10.
Gunakan titik masuk dari 0B dan pola form serta tabel 0C di @docs/planning/progress.md.
Rinci navigasi, area kerja, serta aksi sesuai izin dengan daftar operator sebagai contoh.
Tautkan catatan Desain UI dan skenario browser kondisi → aksi → hasil ke 1A.
Tautkan hasil ke baris Dokumen 1A di @docs/planning/progress.md.
```

### UI-PA-ACCESS-DOKUMEN

Dokumen · Desain login dan daftar operator

```text
$design-ui Rinci login serta daftar dan detail operator untuk UI-PA-ACCESS di Platform Admin.
Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta UM-05 dan UM-10.
Gunakan kontrak operator di @docs/tickets/user-management/03-operator-platform.md, layout 1A, dan sumber izin ADMIN-ACCESS-DATA.
Rinci titik masuk, form login, daftar dan detail, serta keadaan saat sesi atau izin ditolak.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-PA-ACCESS di @docs/planning/progress.md.
```

### UI-PA-ACCESS-IMPLEMENTASI

Implementasi · Login dan daftar operator

```text
$implement-from-spec @docs/specs/user-management.md
Fokus pada frontend UI-PA-ACCESS di Platform Admin untuk login serta daftar dan detail operator.
Baca @docs/specs/user-management.md bagian Login dan konteks tenant serta UM-05 dan UM-10.
Gunakan kontrak operator di @docs/tickets/user-management/03-operator-platform.md, layout 1A, dan sumber izin ADMIN-ACCESS-DATA.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build Platform Admin dan skenario browser dengan backend lokal.
Periksa login, daftar dan detail, muat ulang, serta perubahan izin dan penolakan akses.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-PA-ACCESS.
Tautkan hasil ke baris Implementasi UI-PA-ACCESS di @docs/planning/progress.md.
```

### Bukti UI-PA-ACCESS

Status: selesai. UI memakai sesi platform dan memuat permission terkini dari `GET /api/v1/auth/access`. Route daftar dan detail hanya berjalan bila `users.read` tersedia. Baca saja: pembuatan operator dan tindakan siklus akun tetap dilacak pada UI-PA-ACCOUNTS.

**Verifikasi**

- `npm ci --no-audit --no-fund` memasang dependency frontend; `npm run build:platform-admin` berhasil dan menghasilkan `frontend/dist/platform-admin/`.
- Backend lokal berjalan pada `http://localhost:8080`; `GET /actuator/health` mengembalikan `UP`. Package backend berhasil dibuat oleh skrip startup; 34 tes PostgreSQL yang memerlukan setup khusus dilewati.
- Browser di `http://localhost:4200/login`: field kosong divalidasi tanpa request; kredensial salah menampilkan pesan generik. Login platform berhasil, izin dimuat sebelum daftar dibuka, dan alur password sementara berhasil melewati respons `204` lalu masuk dengan sesi baru.
- Daftar menampilkan akun platform saja dengan pagination. Detail Admin Platform pertama menampilkan label perlindungan; reload daftar dan detail langsung berhasil.
- Untuk memeriksa perubahan izin, role operator smoke diberi `users.read`, lalu permission dicabut saat sesi tetap terbuka. `GET /api/v1/users` ditolak `403`; saat tab kembali aktif, shell menahan data saat izin dimuat, lalu UI membersihkan daftar dan menampilkan penolakan. Reload rute Operator tanpa `users.read` hanya meminta `auth/access`, tidak meminta daftar akun. Setelah permission dipulihkan, reload kembali membuka daftar. Akun smoke diarsipkan setelah verifikasi.
- Viewport 390 × 844: drawer dapat dibuka dengan keyboard, Escape mengembalikan fokus ke tombol pemicu, dan memilih Operator memfokuskan konten. Tabel tetap berada dalam region bernama yang bisa digulir horizontal.

**Cara mencoba**

1. Jalankan backend lokal mengikuti [panduan development](../../backend/README.md#development) dan gunakan database lokal serta akun platform dari [kredensial demo](../development/local-tenant-demo-credentials.md#akun-platform). Pastikan `http://localhost:8080/actuator/health` berstatus `UP`.
2. Dari `frontend/`, jalankan `npm ci --no-audit --no-fund`, lalu `npm run dev:platform-admin`.
3. Buka [http://localhost:4200/login](http://localhost:4200/login), login memakai akun `dev-platform` pada file kredensial lokal, pilih **Operator**, pilih **Detail**, lalu muat ulang URL detail untuk mencoba pemulihan rute.
4. Untuk mencoba penolakan, gunakan akun platform ber-role terbatas yang memiliki `users.read`, lalu cabut permission itu dari sesi Admin Platform lain. Kembali ke tab Operator atau muat ulang rute; daftar akan disembunyikan dan UI menampilkan akses ditolak. Backend tetap memberi `403` pada pembacaan tanpa izin.

### UI-PA-ACCOUNTS-DOKUMEN

Dokumen · Desain pengelolaan operator, role, dan Help Center

```text
$design-ui Rinci pengelolaan operator, role platform, dan pemulihan lewat Help Center untuk UI-PA-ACCOUNTS di Platform Admin.
Baca @docs/specs/user-management.md bagian Role, permission, dan akun yang dilindungi serta Siklus akun dan pemulihan password.
Gunakan @docs/tickets/user-management/03-operator-platform.md
dan @docs/tickets/user-management/05-pemulihan-help-center.md untuk kontrak aksi.
Rinci tindakan operator, pengelolaan role, dan alur reset Help Center sesuai izin dan aturan akun yang dilindungi.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-PA-ACCOUNTS di @docs/planning/progress.md.
```

### UI-PA-ACCOUNTS-IMPLEMENTASI

Implementasi · Pengelolaan operator, role, dan Help Center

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
Tautkan hasil ke baris Implementasi UI-PA-ACCOUNTS di @docs/planning/progress.md.
```

### Bukti UI-PA-ACCOUNTS

**Implementasi dan basis kode**

- `dev` tersinkron dengan `origin/dev` pada `c0968fb`; implementasi berada pada branch `jonathan/feat-ui-pa-accounts-platform`.
- `npm ci --no-audit --no-fund` dari `frontend/` berhasil.
- `npm run build:platform-admin` dari `frontend/` berhasil. Build menghasilkan bundle Platform Admin di `frontend/dist/platform-admin/`.
- Backend development merespons `http://localhost:8080/actuator/health` dengan status `UP`. Port UI `4200` sedang dipakai aplikasi dari worktree lain, sehingga UI tugas berjalan di `http://localhost:4201`.

**Skenario browser yang dijalankan**

- `UM-AT-01/02`: Admin Platform pertama membuat operator dengan role `users.read`. Hasil password sementara hanya ditampilkan pada dialog; login operator meminta penggantian password sebelum area kerja terbuka. Operator tanpa izin baca ditolak saat membuka `/help-center`.
- `UM-AT-03/08`: UI menolak kode role `SUPERADMIN`; pembuatan role menghasilkan role kosong. Editor memisahkan permission provisioning, Help Center, dan akun/role; perubahan izin Help Center berhasil disimpan dan pencabutan seluruh izin memerlukan konfirmasi.
- `UM-AT-06/12`: `SUPERADMIN` tampil sebagai role sistem dalam mode baca. Detail Admin Platform pertama menampilkan perlindungan dan tidak menyediakan tindakan akun.
- `UM-AT-08/11`: operator dengan `users.read` ditolak `403` pada lookup Help Center dan penonaktifan akun; status target tetap `ACTIVE`. Dua operator uji kemudian diarsipkan dan tidak lagi muncul di daftar.
- `UM-AT-10`: Help Center menandai URL tidak valid, memberi pesan generik untuk akun yang tidak ditemukan, mewajibkan pilihan metode verifikasi, lalu mereset akun admin tenant setelah metode `KNOWN_REQUESTER` dipilih. Password sementara berhasil membuka alur ganti password pada URL tenant. Password fixture demo dipulihkan ke nilai development semula sesudah verifikasi.
- Audit PostgreSQL untuk tindakan tersebut menunjukkan satu baris terbaru dengan metode `KNOWN_REQUESTER`. Kolom tabel audit hanya berisi `id`, operator, tenant, target, metode, dan waktu; tidak ada kolom kredensial.
- Viewport desktop `1440 × 900` dan mobile `390 × 844` diperiksa dalam tema terang dan gelap. Drawer dapat dibuka/ditutup dengan Escape; form tetap satu kolom pada layar sempit.

**Cara mencoba UI-PA-ACCOUNTS**

1. Pastikan backend lokal menjawab `UP` di `http://localhost:8080/actuator/health`.
2. Dari `frontend/`, jalankan `npm run dev:platform-admin -- --port 4201`, lalu buka [http://localhost:4201/login](http://localhost:4201/login). Port `4200` pada mesin uji sudah digunakan worktree lain.
3. Login dengan akun `dev-platform` pada [kredensial lokal](../development/local-tenant-demo-credentials.md#akun-platform). Gunakan navigasi **Operator**, **Role**, atau **Help Center**. Akun operator uji sudah diarsipkan; role `UI_PA_ACCOUNTS_20261205` tersisa tanpa permission sebagai fixture editor role.
4. Untuk meninjau tampilan tanpa permission admin, login dengan akun operator ber-role terbatas yang memiliki `users.read`; `/help-center` harus ditolak. Untuk menguji pemulihan penuh, gunakan operator berizin `tenants.admins.password.reset`, cari pasangan URL login toko dan username admin yang valid, periksa pemohon, pilih metode yang benar, lalu konfirmasi reset.

Backend `8080` pada penerimaan ini sudah berjalan dari worktree lokal lain. Tenant Admin uji dijalankan dari branch implementasi di `http://localhost:4202` agar proxy mengarah ke backend yang sama saat memverifikasi password sementara; kedua dev server dapat dihentikan dengan `Ctrl+C` pada terminal masing-masing.

### UI-ONBOARD-DOKUMEN

Dokumen · Desain pengajuan dan provisioning toko

```text
$design-ui Rinci pengajuan publik dan provisioning toko untuk UI-ONBOARD di Platform Admin.
Baca UM-08 dan bagian Pengajuan dan provisioning tenant di @docs/specs/user-management.md.
Gunakan kontrak kedua jalur di @docs/tickets/user-management/02-onboarding-tenant.md.
Rinci formulir pengajuan pada situs Dagantara, peninjauan pengajuan, dan onboarding langsung.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-ONBOARD di @docs/planning/progress.md.
```

### UI-ONBOARD-IMPLEMENTASI

Implementasi · Pengajuan dan provisioning toko

```text
$implement-from-spec @docs/specs/user-management.md
Fokus pada frontend UI-ONBOARD di Platform Admin untuk pengajuan publik dan provisioning toko.
Baca UM-08 dan bagian Pengajuan dan provisioning tenant di @docs/specs/user-management.md.
Gunakan kontrak kedua jalur di @docs/tickets/user-management/02-onboarding-tenant.md.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build Platform Admin dan skenario browser dengan backend lokal.
Buktikan kedua jalur menghasilkan tenant, alamat final, dan akses pemilik sesuai izin.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-ONBOARD.
Tautkan hasil ke baris Implementasi UI-ONBOARD di @docs/planning/progress.md.
```

### Bukti UI-ONBOARD

**Implementasi dan basis kode**

- Branch kerja `jonathan/feat-ui-onboard-store` direbase ke `origin/dev` pada `4fb01fd`; implementasi tersedia di [PR #60](https://github.com/JonathanGea/dagantara/pull/60).
- `npm run build:platform-admin` dari `frontend/` berhasil. Bundle berada di `frontend/dist/platform-admin/`.
- Dev server Platform Admin berjalan di `http://localhost:58690`; Tenant Admin berjalan di `http://localhost:4301`. Port `4200` telah dipakai aplikasi dari worktree lain.
- Backend lokal `http://localhost:8080` merespons health `UP` dan memakai database lokal `dagantara` di port `5433`. Backend sudah berjalan dari worktree `medusa`; file backend untuk modul tenants, security, dan migrasi onboarding tidak berbeda dari branch kerja, sehingga kontrak yang diuji sama.

**Skenario browser dan data yang diverifikasi**

- `UM-08` publik: halaman menerima data toko dan nomor HP, menolak submit kosong dengan error per field, lalu `POST /api/v1/tenant-applications` memberi `201`. Daftar operator berizin menampilkan pengajuan dalam status **Dalam peninjauan**.
- `UM-AT-07` onboarding langsung: UI meminta konfirmasi URL, membuat tenant `ACTIVE` dan pemilik `TENANT_ADMIN`, lalu menampilkan URL, username, dan password sementara. Database menunjukkan `http://localhost/ui-onboard-direct` dipetakan ke tenant tersebut.
- `UM-AT-07` dari pengajuan: detail pengajuan mengirim provisioning, menampilkan hasil kredensial, lalu kembali ke detail status **Selesai** tanpa kredensial. Database menunjukkan pengajuan berstatus `PROVISIONED`, tenant `ACTIVE`, role pemilik `TENANT_ADMIN`, dan URL `http://localhost/ui-onboard-public`.
- `UM-02/UM-06`: kedua pemilik login di Tenant Admin menggunakan password sementara, mengganti password, lalu membuka **Tim & Akses → Staf**. Daftar menampilkan satu akun aktif dengan penanda **Pemilik Tenant** dan role **Admin Tenant**.
- Izin: operator dengan `users.read` tanpa `tenants.provision` ditolak saat membuka `/pengajuan-toko`; rute diarahkan ke **Akses ditolak**.
- Responsif: halaman pengajuan publik diperiksa pada viewport `390 × 844`.
- Data uji yang tersimpan di database lokal: toko **Demo Onboarding Langsung**, toko **Demo Onboarding Publik**, satu pengajuan publik selesai, dan operator `onboard-no-provision` ber-role `UI_PA_READ_120916`.

**Cara mencoba UI-ONBOARD**

1. Pastikan backend lokal menjawab `UP` di [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health).
2. Buka [formulir publik](http://localhost:58690/ajukan-toko), lalu isi nama toko, nomor HP, dan hostname usulan.
3. Buka [Admin Platform](http://localhost:58690/login), masuk dengan akun `dev-platform` dari [kredensial demo lokal](../development/local-tenant-demo-credentials.md#akun-platform), lalu pilih **Pengajuan toko**.
4. Untuk jalur pengajuan, pilih pengajuan **Demo Onboarding Publik** dan **Siapkan toko**. Untuk jalur langsung, pilih **Onboarding langsung**. Masukkan URL final yang siap digunakan dan tandai konfirmasi kesiapan.
5. Untuk mencoba akses pemilik, buka [Tenant Admin](http://localhost:4301/ui-onboard-public/admin) atau `http://localhost:4301/ui-onboard-direct/admin`, gunakan kredensial hasil provisioning yang sedang tampil di Admin Platform, lalu ganti password sementara. Buka **Tim & Akses → Staf** untuk melihat akun Pemilik Tenant.
6. Untuk memeriksa izin, masuk sebagai `onboard-no-provision` lalu buka `http://localhost:58690/pengajuan-toko`; akses provisioning harus ditolak.

Port `4200` dan `8080` telah digunakan proses lokal dari worktree lain. Dev server UI memakai port `58690` dan `4301`; backend yang sudah berjalan tidak dihentikan.

### UI-TENANTS-DOKUMEN

Dokumen · Desain daftar dan perubahan status tenant

```text
$design-ui Rinci daftar dan pengelolaan status tenant untuk UI-TENANTS di Platform Admin.
Baca TM-01 sampai TM-04 serta skenario TM-AT-05 di @docs/specs/tenant-management.md.
Gunakan pola daftar dan akses operator dari UI-PA-ACCESS.
Rinci daftar, aksi nonaktifkan dan aktifkan kembali, serta kondisi saat operator tidak berizin.
Ikuti keputusan UI dan skenario browser format kondisi → aksi → hasil pada bagian Desain UI di @docs/specs/tenant-management.md.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-TENANTS di @docs/planning/progress.md.
```

### UI-TENANTS-IMPLEMENTASI

Implementasi · Daftar dan perubahan status tenant

```text
$implement-from-spec @docs/specs/tenant-management.md
Fokus pada frontend UI-TENANTS di Platform Admin untuk daftar dan pengelolaan status tenant.
Baca TM-01 sampai TM-04 serta skenario TM-AT-05 di @docs/specs/tenant-management.md.
Gunakan pola daftar dan akses operator dari UI-PA-ACCESS.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build Platform Admin dan skenario browser dengan backend lokal.
Uji kontrol izin dan cek akses publik pada URL toko yang sama sesuai TM-AT-05.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-TENANTS.
Tautkan hasil ke baris Implementasi UI-TENANTS di @docs/planning/progress.md.
```

### Bukti UI-TENANTS

**Implementasi dan build**

- UI daftar tenant berada di `/tenants`, menggunakan permission efektif `tenants.read`, `tenants.deactivate`, dan `tenants.activate`. Aksi status memakai konfirmasi dampak, status respons API, dan pagination kontrak tenant.
- `npm ci` lalu `npm run build:platform-admin` dari `frontend/` berhasil pada 2026-12-05. Output build berada di `frontend/dist/platform-admin/`.
- Backend branch ini berhasil dibangun dan dijalankan pada `http://localhost:8082` dengan health `UP`. UI preview berjalan di `http://localhost:58691` dan memakai proxy API ke backend port 8082.

**Hasil skenario browser**

- `TM-01/TM-02`: masuk sebagai operator platform dengan izin tenant; daftar menampilkan 4 tenant, ID, nama, alamat, status, aksi yang sesuai izin, dan pagination. Dialog nonaktifkan maupun aktifkan kembali menampilkan identitas tenant serta dampak yang sesuai. Tenant Kopi Pagi dikembalikan ke `ACTIVE` setelah uji.
- Kontrol akses: sesi anonim yang membuka `/tenants` diarahkan ke `/login`. Sesi operator Admin Platform dengan izin efektif `tenants.read`, `tenants.deactivate`, dan `tenants.activate` melihat menu, daftar, dan kedua jenis aksi. Untuk keadaan tanpa izin, respons `GET /api/v1/auth/access` pada tab browser disimulasikan tanpa kode `tenants.*`; UI menampilkan **Anda tidak memiliki akses untuk melihat tenant**, menyembunyikan daftar, dan tidak mengirim request `GET /api/v1/tenants` (0 request).
- `TM-AT-05`: sebelum perubahan, daftar dan detail Kopi Pagi menampilkan produk Kopi Arabika 250 g. Setelah dinonaktifkan, URL daftar `http://localhost:8082/kopi-pagi-demo/products` dan detail `http://localhost:8082/kopi-pagi-demo/products/c189766f-9861-4e45-a9ea-98e83b218b99` menampilkan **Toko tidak tersedia** tanpa katalog. Setelah diaktifkan kembali, URL daftar yang sama menampilkan katalog lagi; detail tetap menggunakan alamat yang sama.

**Cara mencoba UI-TENANTS**

1. Jalankan backend lokal dengan konfigurasi development Dagantara dan pastikan health merespons `UP` di `http://localhost:8082/actuator/health`.
2. Jalankan UI dari `frontend/` dengan `npm run dev:platform-admin -- --port=58691 --proxy-config proxy.local-test.json` (proxy lokal diarahkan ke backend port 8082), lalu buka [Admin Platform](http://localhost:58691/login).
3. Masuk memakai akun `dev-platform` dari [kredensial demo lokal](../development/local-tenant-demo-credentials.md#akun-platform), lalu pilih **Tenant**.
4. Untuk mencoba TM-AT-05, buka URL daftar dan detail Kopi Pagi yang tertulis di atas tanpa login, lakukan **Nonaktifkan** di UI Admin Platform, muat ulang kedua URL publik, lalu lakukan **Aktifkan kembali** dan muat ulang tautan yang sama.


## Storefront dan transaksi di browser

### SF-SPEC

Dokumen · Navigasi dan sumber data Storefront

```text
$write-module-spec Bahas navigasi dasar dan sumber data Storefront untuk SF-SPEC.
Mulai dari keputusan pembuka di @docs/specs/storefront-management.md dan tinjau daftar serta detail publik yang tersedia.
Baca @docs/specs/store-settings.md bagian Isian, penyimpanan, dan tampilan
serta PM-08 dan bagian Publikasi dan storefront di @docs/specs/product-management.md.
Sepakati navigasi, sumber identitas pada katalog kosong, serta data ketersediaan pada daftar dan detail.
Tautkan keputusan serta skenario penerimaan yang disepakati ke SF-SPEC. Pilihan kategori dibahas di PD-CATEGORIES.
Tautkan hasil ke baris Dokumen SF-SPEC di @docs/planning/progress.md.
```

### 1C

Dokumen · Desain layout, daftar, dan detail produk publik

```text
$design-ui Rinci layout dasar Storefront untuk 1C.
Baca hasil SF-SPEC di @docs/specs/storefront-management.md, bagian identitas publik di @docs/specs/store-settings.md,
dan bagian URL publik tenant nonaktif di @docs/specs/tenant-management.md.
Gunakan rute 0B. Rinci navigasi, header dan footer, daftar serta detail produk, dan keadaan toko nonaktif pada layar kecil.
Tautkan catatan Desain UI dan skenario kondisi → aksi → hasil ke 1C.
Tautkan hasil ke baris Dokumen 1C di @docs/planning/progress.md.
```

### PD-CATEGORIES

Dokumen · Sumber pilihan kategori publik

```text
$write-module-spec Bahas sumber pilihan kategori publik di /products untuk PD-CATEGORIES.
Baca @docs/specs/product-discovery.md bagian Tenant, publikasi, dan stok serta Perilaku tahap frontend.
Sepakati sumber data kategori sesuai tenant, termasuk relasi sekunder dan produk terbit yang habis.
Buktikan dengan skenario yang disepakati bahwa daftar pilihan tetap stabil saat pencarian atau halaman berubah.
Tautkan keputusan ke PD-CATEGORIES.
Tautkan hasil ke baris Dokumen PD-CATEGORIES di @docs/planning/progress.md.
```

### SF-DATA

Implementasi · Data identitas dan ketersediaan Storefront

```text
$implement-from-spec @docs/specs/storefront-management.md
Fokus pada sumber data backend sesuai SF-DATA dan kontrak yang disepakati di SF-SPEC.
Baca @docs/specs/store-settings.md untuk identitas publik dan @docs/specs/product-management.md bagian Publikasi dan storefront untuk ketersediaan.
Verifikasi sumber data yang ada dan terapkan perubahan backend sesuai kontrak bila dibutuhkan.
Gunakan $bruno-api-testing jika kontrak memakai HTTP. Periksa identitas pada katalog kosong, ketersediaan, dan isolasi tenant. Tautkan hasilnya ke SF-DATA.
Tautkan hasil ke baris Implementasi SF-DATA di @docs/planning/progress.md.
```

### PD-CATEGORIES-DATA

Implementasi · Sumber pilihan kategori publik

```text
$implement-from-spec @docs/specs/product-discovery.md
Fokus pada sumber data untuk PD-CATEGORIES-DATA. Baca bagian Tenant, publikasi, dan stok serta Perilaku tahap frontend.
Ikuti kontrak PD-CATEGORIES yang tertaut di @docs/planning/progress.md. Kerjakan perubahan backend sesuai kebutuhan kontrak.
Buktikan cakupan kategori tenant, relasi sekunder, produk terbit yang habis, dan kestabilan pilihan antar pencarian atau halaman.
Gunakan $bruno-api-testing bila kontrak memakai HTTP dan tautkan hasilnya ke PD-CATEGORIES-DATA.
Tautkan hasil ke baris Implementasi PD-CATEGORIES-DATA di @docs/planning/progress.md.
```

### SF-UI

Implementasi · Layout, daftar, dan detail produk publik

```text
$implement-from-spec @docs/specs/storefront-management.md
Fokus pada frontend SF-UI. Baca hasil SF-SPEC dan catatan Desain UI dari 1C.
Gunakan kontrak SF-DATA serta daftar dan detail publik di @docs/specs/product-management.md bagian Kontrak HTTP.
Jalankan build Storefront dan uji di browser dengan backend lokal. Periksa identitas pada katalog kosong,
ketersediaan sesuai kontrak, serta alur dari daftar ke detail dan pemilihan varian.
Tautkan bukti, URL, dan langkah mencoba aplikasi ke SF-UI.
Tautkan hasil ke baris Implementasi SF-UI di @docs/planning/progress.md.
```

### PD-UI

Implementasi · Pencarian dan filter kategori publik

```text
$implement-from-spec @docs/specs/product-discovery.md
Fokus pada frontend PD-UI di /products. Baca bagian Perilaku tahap frontend dan skenario PD-AT-07 sampai PD-AT-09.
Gunakan tampilan katalog SF-UI, API pencarian dari bagian Daftar dan kontrak API, dan sumber pilihan PD-CATEGORIES-DATA.
Jalankan build Storefront dan verifikasi skenario di browser dengan backend lokal, termasuk hasil kosong,
pagination, dan pemulihan filter dari URL. Tautkan bukti, URL, dan langkah mencoba aplikasi ke PD-UI.
Tautkan hasil ke baris Implementasi PD-UI di @docs/planning/progress.md.
```

### UI-CART-DOKUMEN

Dokumen · Desain keranjang tamu

```text
$design-ui Rinci keranjang tamu dan ketersediaan item untuk UI-CART di Storefront.
Baca @docs/specs/cart-management.md bagian Identitas dan penyimpanan keranjang, Item dan ketersediaan, serta skenario CART-AT-01 sampai CART-AT-05.
Gunakan kontrak HTTP Cart dan detail produk dari SF-UI sebagai titik masuk.
Rinci tambah, ubah jumlah, hapus, buka kembali keranjang, dan perbaikan item saat stok kurang atau pilihan ditarik.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-CART di @docs/planning/progress.md.
```

### UI-CART-IMPLEMENTASI

Implementasi · Keranjang tamu

```text
$implement-from-spec @docs/specs/cart-management.md
Fokus pada frontend UI-CART di Storefront untuk keranjang tamu dan ketersediaan item.
Baca @docs/specs/cart-management.md bagian Identitas dan penyimpanan keranjang, Item dan ketersediaan, serta skenario CART-AT-01 sampai CART-AT-05.
Gunakan kontrak HTTP Cart dan detail produk dari SF-UI sebagai titik masuk.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build Storefront dan skenario browser dengan backend lokal.
Uji perubahan item, pemulihan keranjang, dan penanganan item yang tidak bisa dipenuhi sesuai kontrak.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-CART.
Tautkan hasil ke baris Implementasi UI-CART di @docs/planning/progress.md.
```

### UI-CHECKOUT-DOKUMEN

Dokumen · Desain checkout tamu

```text
$design-ui Rinci checkout tamu sampai konfirmasi pesanan untuk UI-CHECKOUT di Storefront.
Baca kontrak yang disepakati di @docs/specs/checkout-management.md dan CM-01 sampai CM-03 di @docs/specs/customer-management.md.
Gunakan aturan validasi ulang CART-06 di @docs/specs/cart-management.md serta pilihan bayar dan kirim yang dirujuk dari CHK-SPEC.
Rinci alur dari keranjang, formulir identitas dan alamat, pilihan bayar dan kirim, validasi ulang, serta konfirmasi pesanan.
Sertakan alur perbaikan pilihan saat pengiriman pesanan ditolak.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-CHECKOUT di @docs/planning/progress.md.
```

### UI-CHECKOUT-IMPLEMENTASI

Implementasi · Checkout tamu hingga konfirmasi

```text
$implement-from-spec @docs/specs/checkout-management.md
Fokus pada frontend UI-CHECKOUT di Storefront untuk checkout tamu sampai konfirmasi pesanan.
Baca kontrak yang disepakati di @docs/specs/checkout-management.md dan CM-01 sampai CM-03 di @docs/specs/customer-management.md.
Gunakan aturan validasi ulang CART-06 di @docs/specs/cart-management.md serta pilihan bayar dan kirim yang dirujuk dari CHK-SPEC.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build Storefront dan skenario browser dengan backend lokal.
Uji checkout berhasil hingga konfirmasi dan alur pembeli memperbaiki item saat checkout ditolak sesuai kontrak.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-CHECKOUT.
Tautkan hasil ke baris Implementasi UI-CHECKOUT di @docs/planning/progress.md.
```

### UI-ORDER-DOKUMEN

Dokumen · Desain pembacaan pesanan staf dan tamu

```text
$design-ui Rinci daftar dan riwayat pesanan staf serta akses kembali pesanan tamu untuk UI-ORDER di Tenant Admin dan Storefront.
Baca kontrak akses dan pembacaan yang disepakati pada ORD-SPEC di @docs/specs/order-management.md.
Gunakan ORD-API dan titik masuk dari konfirmasi pesanan pada UI-CHECKOUT.
Rinci daftar, detail, dan riwayat bagi staf, serta pembukaan kembali pesanan bagi tamu.
Tunjukkan titik masuk di halaman pesanan untuk UI-PAYMENT dan UI-SHIPPING.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-ORDER di @docs/planning/progress.md.
```

### UI-ORDER-IMPLEMENTASI

Implementasi · Pembacaan pesanan staf dan tamu

```text
$implement-from-spec @docs/specs/order-management.md
Fokus pada frontend UI-ORDER di Tenant Admin dan Storefront untuk daftar dan riwayat pesanan staf serta akses kembali pesanan tamu.
Baca kontrak akses dan pembacaan yang disepakati pada ORD-SPEC di @docs/specs/order-management.md.
Gunakan ORD-API dan titik masuk dari konfirmasi pesanan pada UI-CHECKOUT.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build kedua aplikasi dan skenario browser dengan backend lokal.
Uji pembacaan yang sah serta penolakan akses pesanan lain atau URL tenant lain sesuai kontrak.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-ORDER.
Tautkan hasil ke baris Implementasi UI-ORDER di @docs/planning/progress.md.
```

### UI-PAYMENT-DOKUMEN

Dokumen · Desain bukti transfer dan verifikasi admin

```text
$design-ui Rinci penyerahan bukti transfer dan verifikasi staf untuk UI-PAYMENT di Tenant Admin dan Storefront.
Baca @docs/specs/payment-management.md untuk bukti transfer, izin verifikasi, serta dampak hasil verifikasi pada pesanan.
Gunakan aturan akses dan status pada @docs/specs/order-management.md, halaman UI-ORDER, dan kontrak PAY-API.
Rinci penyerahan bukti, tindakan staf, dan hasil verifikasi yang dilihat pembeli.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-PAYMENT di @docs/planning/progress.md.
```

### UI-PAYMENT-IMPLEMENTASI

Implementasi · Bukti transfer dan verifikasi admin

```text
$implement-from-spec @docs/specs/payment-management.md
Fokus pada frontend UI-PAYMENT di Tenant Admin dan Storefront untuk penyerahan bukti transfer dan verifikasi staf.
Baca @docs/specs/payment-management.md untuk bukti transfer, izin verifikasi, serta dampak hasil verifikasi pada pesanan.
Gunakan aturan akses dan status pada @docs/specs/order-management.md, halaman UI-ORDER, dan kontrak PAY-API.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build kedua aplikasi dan skenario browser dengan backend lokal.
Uji pengiriman bukti dari halaman pesanan, verifikasi oleh staf berizin, penolakan sesuai izin, serta hasil yang terlihat bagi pembeli.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-PAYMENT.
Tautkan hasil ke baris Implementasi UI-PAYMENT di @docs/planning/progress.md.
```

### UI-SHIPPING-DOKUMEN

Dokumen · Desain pemenuhan dan pelacakan

```text
$design-ui Rinci pemenuhan dan pelacakan pesanan untuk UI-SHIPPING di Tenant Admin dan Storefront.
Baca @docs/specs/shipping-management.md untuk tindakan pemenuhan, status, dan informasi pengiriman yang disepakati.
Gunakan aturan akses dan transisi dari @docs/specs/order-management.md, halaman UI-ORDER, dan kontrak SHP-API.
Rinci tindakan pemenuhan untuk staf dan informasi pengiriman yang dapat dibuka pembeli.
Catat hasil pada bagian Desain UI di spec atau tiket terkait dan tautkan ke todo.
Tuliskan skenario browser dalam format kondisi → aksi → hasil.
Tautkan hasil ke baris Dokumen UI-SHIPPING di @docs/planning/progress.md.
```

### UI-SHIPPING-IMPLEMENTASI

Implementasi · Pemenuhan dan pelacakan

```text
$implement-from-spec @docs/specs/shipping-management.md
Fokus pada frontend UI-SHIPPING di Tenant Admin dan Storefront untuk pemenuhan dan pelacakan pesanan.
Baca @docs/specs/shipping-management.md untuk tindakan pemenuhan, status, dan informasi pengiriman yang disepakati.
Gunakan aturan akses dan transisi dari @docs/specs/order-management.md, halaman UI-ORDER, dan kontrak SHP-API.
Gunakan catatan Desain UI yang ditautkan dari todo beserta pola komponen dan token tema aplikasi.
Jalankan build kedua aplikasi dan skenario browser dengan backend lokal.
Uji perubahan status sesuai izin, akses informasi pengiriman, dan pembatasan antar tenant.
Catat hasil verifikasi serta URL dan langkah untuk mencoba aplikasi di UI-SHIPPING.
Tautkan hasil ke baris Implementasi UI-SHIPPING di @docs/planning/progress.md.
```


## Penerimaan MVP

### MVP-AT

Verifikasi pembelian sampai pemenuhan

```text
Jalankan IG-08 dari docs/planning/development-dependencies.md pada aplikasi yang terintegrasi. Buktikan katalog toko, keranjang tamu, Checkout, akses kembali pesanan, pembayaran manual dan verifikasi admin, hingga pemenuhan. Gunakan skenario penerimaan dan data tenant uji terpisah sesuai spec. Tautkan hasil browser dan Bruno yang relevan ke MVP-AT.
Perbarui bukti di @docs/planning/mvp-acceptance.md dan centang baris MVP-AT di @docs/planning/progress.md setelah penerimaan lulus.
```

### MVP-DEV-AT

Verifikasi seluruh fitur MVP dengan dua tenant

```text
Jalankan IG-09 pada Spring Boot, PostgreSQL, dan tiga aplikasi Angular di lingkungan dev. Cocokkan pekerjaan dan bukti penerimaan backend serta frontend dengan cakupan P0 yang disetujui. Siapkan dua tenant uji dengan katalog, akun, dan data transaksi yang berbeda. Pakai fixture untuk rekening dan data pengiriman sesuai spec.

Di browser, uji formulir pengajuan publik dan provisioning melalui Platform Admin, login pemilik dan penggantian password sementara, lalu perubahan identitas, penerimaan stok, dan publikasi produk melalui Tenant Admin. Di Storefront, periksa identitas yang baru disimpan dan jalankan pembelian sampai pemenuhan dengan produk yang baru disiapkan. Gunakan bukti dari MVP-AT untuk variasi transaksi yang sudah diuji.

Periksa bukti penerimaan akun, role, pemulihan Help Center, dan status tenant. Verifikasi bahwa navigasi dan tindakan mengikuti izin, bahwa sesi, katalog, keranjang, dan pesanan tetap terisolasi pada URL tenant lain, serta bahwa penonaktifan dan aktivasi kembali bekerja sesuai TM-AT. Jalankan bru run --env Local dari bruno/ untuk penerimaan HTTP. Catat hasil per skenario dan tautkan bukti ke MVP-DEV-AT. Tutup penerimaan setelah seluruh pekerjaan P0 yang disetujui selesai dan bukti relevan tersedia.
Perbarui bukti di @docs/planning/mvp-acceptance.md dan centang baris MVP-DEV-AT di @docs/planning/progress.md setelah penerimaan lulus.
```


## Backlog pasca-MVP

### PRICING-SPEC

Promosi dan diskon

```text
$write-module-spec

Gunakan docs/specs/pricing-promotion.md sebagai draf. Bahas jenis promosi yang paling dibutuhkan toko dan dampaknya pada harga saat Checkout. Gunakan keputusan snapshot harga DEP-07 sebagai acuan. Catat cakupan dan kriteria yang saya setujui.
```

### NOTIF-SPEC

Notifikasi

```text
$write-module-spec

Gunakan docs/specs/notification-management.md sebagai draf. Mulai dari pemberitahuan yang paling perlu diterima pembeli setelah pesanan dibuat. Bahas peristiwa pemicu dan data yang boleh dikirim. Catat cakupan dan kriteria yang saya setujui.
```

### REPORT-SPEC

Pelaporan dan analitik

```text
$write-module-spec

Gunakan docs/specs/reporting-analytics.md sebagai draf. Mulai dari keputusan operasional yang perlu dibantu laporan. Bahas metrik dan cakupan data tenant serta platform. Catat cakupan dan kriteria yang saya setujui.
```

### TAX-SPEC

Pajak

```text
$write-module-spec

Gunakan docs/specs/tax-management.md sebagai draf. Mulai dari tahap Checkout saat pembeli perlu melihat rincian pajak. Rujuk keputusan DEP-07 dan snapshot total pada Order. Catat cakupan dan kriteria yang saya setujui.
```

### PLATFORM-CONFIG-SPEC

Pengaturan platform

```text
$write-module-spec

Gunakan docs/specs/platform-configuration.md sebagai draf. Mulai dari pengaturan global pertama yang perlu diubah operator. Bahas izin, nilai bawaan, dan dampak perubahan terhadap tenant. Catat cakupan dan kriteria yang saya setujui.
```

### RETURN-SPEC

Pengembalian dan pengembalian dana

```text
$write-module-spec

Gunakan docs/specs/return-refund.md sebagai draf. Mulai dari kondisi pengajuan pengembalian. Rujuk status Order, hasil verifikasi Payment, dan dampak pengembalian pada Inventory. Catat cakupan dan kriteria yang saya setujui.
```

### POS-SPEC

Kasir POS

```text
$write-module-spec

Gunakan docs/specs/pos-management.md sebagai draf. Mulai dari kemampuan kasir saat koneksi terputus. Bahas dampaknya pada identitas varian, saldo stok, dan pencatatan transaksi. Catat cakupan dan kriteria yang saya setujui.
```

### REVIEW-SPEC

Ulasan dan rating

```text
$write-module-spec

Gunakan docs/specs/review-rating.md sebagai draf. Mulai dari siapa yang berhak memberi ulasan. Bahas bagaimana transaksi tamu dapat membuktikan kelayakan secara tenant-scoped. Catat cakupan dan kriteria yang saya setujui.
```

### AUDIT-SPEC

Audit dan log aktivitas

```text
$write-module-spec

Gunakan docs/specs/audit-activity-log.md sebagai draf. Mulai dari peristiwa yang perlu dicatat pada versi pertama. Bahas aktor, data yang aman disimpan, dan izin melihat riwayat. Catat cakupan dan kriteria yang saya setujui.
```

### BILLING-SPEC

Keputusan langganan dan penagihan

```text
$write-module-spec

Gunakan docs/specs/subscription-billing.md sebagai draf. Mulai dari keputusan apakah Dagantara akan memakai model langganan SaaS. Bahas cakupan billing setelah model bisnis dipilih. Catat cakupan dan kriteria yang saya setujui.
```

## Bukti yang sudah tercatat

### Bukti FE-SMOKE

Hasil 2026-12-03: PostgreSQL 16 lokal aktif di `127.0.0.1:5433`; migrasi 01–12 diterapkan; Spring Boot berjalan dengan PID 19076 di `http://localhost:8080`.
- Platform Admin — `http://localhost:4200/actuator/health`: HTTP 200, `UP`.
- Tenant Admin — `http://localhost:4201/actuator/health`: HTTP 200, `UP`.
- Storefront — `http://localhost:4202/actuator/health`: HTTP 200, `UP`.
- Bruno — `npm exec --yes --package=@usebruno/cli -- bru run smoke --env Local --reporter-html $reportPath --reporter-json $jsonPath --reporter-skip-all-headers --reporter-skip-body`: PASS, 1 request dan 2 tes lulus. HTML bawaan Bruno CLI 4.4.0 hanya berisi template tanpa data run; [ringkasan HTML hasil smoke](http://127.0.0.1:9323/smoke-20261203-final.html) dibuat dari JSON reporter yang sama.

### Bukti 0B

Hasil 2026-12-03 · UM-06, PM-08, TM-03: Platform Admin membuka `/login`; Tenant Admin mendukung `/admin` dan `/{shopSlug}/admin`; Storefront mendukung `/products`, `/products/{productId}`, `/{shopSlug}/products`, dan detail berprefiks. Tautan detail dan navigasi kembali Tenant Admin mempertahankan prefiks toko.

Build lulus di `frontend/`: `npm run build:platform-admin`, `npm run build:tenant-admin`, dan `npm run build:storefront`. Dev server uji: `npm run dev:platform-admin -- --port=4300`, `npm run dev:tenant-admin -- --port=4301`, `npm run dev:storefront -- --port=4302`.

Browser Orca lulus untuk host langsung, prefiks toko, tautan langsung, dan reload. Cara mencoba:
- Platform Admin: [`http://localhost:4300/`](http://localhost:4300/) → `/login`.
- Tenant Admin langsung: [`/admin`](http://localhost:4301/admin) → `/admin/katalog/produk`; buka tautan produk lalu muat ulang detail.
- Tenant Admin berprefiks: [`/kopi-gayo/admin/katalog/produk`](http://localhost:4301/kopi-gayo/admin/katalog/produk); tautan detail dan `Daftar Produk` tetap berada di bawah `/kopi-gayo/admin/` setelah diklik dan dimuat ulang.
- Storefront langsung: [`http://localhost:4302/`](http://localhost:4302/) → `/products`; tautan langsung [`/products/kopi-gayo-250g`](http://localhost:4302/products/kopi-gayo-250g) tetap tampil setelah reload.
- Storefront berprefiks: [`/kopi-gayo`](http://localhost:4302/kopi-gayo) → `/kopi-gayo/products`; detail langsung [`/kopi-gayo/products/kopi-gayo-250g`](http://localhost:4302/kopi-gayo/products/kopi-gayo-250g) tetap tampil setelah reload.

Isi login dan data katalog belum diintegrasikan dalam cakupan routing ini; lihat UI-PA-ACCESS, UI-TA-ACCESS, dan SF-DATA.

### Bukti ADMIN-ACCESS-DATA

[Kontrak endpoint akses](../specs/admin-effective-access.md#kontrak-akses-akun-sendiri)

Hasil 2026-12-03 · `GET /api/v1/auth/access` membaca permission terkini melalui role aktif, mengembalikan kode unik, dan memakai `Cache-Control: no-store`. Sesi operator platform, staf tenant, URL domain langsung/berprefiks, akun tanpa izin, perubahan permission dan role, sesi tidak valid/dicabut, password sementara, konteks tenant yang salah, serta penolakan perubahan akun pemilik tanpa efek samping lulus.

Smoke dan AA-AT-01–04 lulus di backend worktree pada `http://localhost:18082` memakai database fixture terisolasi. Perintah Bruno: `npm exec --yes --package=@usebruno/cli -- bru run <folder> --env Local --env-var baseUrl=http://localhost:18082 --reporter-html <laporan> --reporter-skip-all-headers --reporter-skip-body` dari `bruno/`.

Laporan HTML: [smoke](http://127.0.0.1:9323/smoke-final-20261203-111742-580.html) · [AA-AT-01](http://127.0.0.1:9323/AA-AT-01-platform-operator-20261203-112306-467.html) · [AA-AT-02](http://127.0.0.1:9323/AA-AT-02-verified-20261203-111832-654.html) · [AA-AT-03](http://127.0.0.1:9323/AA-AT-03-checked-20261203-112051-976.html) · [AA-AT-04](http://127.0.0.1:9323/AA-AT-04-final-20261203-112547-628.html).

### Bukti UI-TA-ACCESS

[Desain UI — Akses Tenant Admin](../design-notes/tenant-admin-access-ui.md) · [Skenario browser](../design-notes/tenant-admin-access-ui.md#skenario-browser-kondisi--aksi--hasil)

- **Tanggal dan branch.** 2026-12-03; `jonathan/feat-ui-ta-access` fast-forward ke `origin/dev` pada `0803764` setelah `git fetch origin dev`.
- **Install dan build.** `npm ci` selesai (257 paket; 0 kerentanan dilaporkan). Pada 2026-12-03, `npm run build:tenant-admin` selesai sukses; bundle Tenant Admin berukuran 295.68 kB raw / 78.60 kB estimasi transfer.
- **Backend dan fixture terisolasi.** Backend worktree ini berjalan di `http://localhost:8081` dengan PostgreSQL khusus `Dagantara-UITAAccess` pada port `15433`; health `UP`. Migrasi 01–13 dan `bruno/admin-effective-access/fixture.sql` diterapkan pada database tersebut. Fixture menyediakan pemilik dan staf tenant A/B, satu akun password sementara, serta 25 staf tambahan tenant A (total 30 akun); tidak memakai DB persisten pada port `5433` atau backend worktree lain. Password uji dibuat acak lokal dan tidak dicatat di dokumen.
- **Browser pemilik dan daftar.** Orca Browser membuka langsung `http://localhost:4303/tenant-a/admin/tim-akses/staf`; `aa-owner-a` berhasil masuk dan melihat 30 akun pada dua halaman. Tombol Berikutnya menampilkan 10 akun terakhir (halaman 2 dari 2), lalu reload mempertahankan sesi dan daftar kembali termuat. `aa-owner-b` berhasil masuk lewat URL Tenant B dan hanya melihat dua akun milik tenant B.
- **Browser staf dan password sementara.** `aa-member` berhasil login tetapi rute Staf menampilkan penolakan `users.read`; network hanya menunjukkan login dan `/auth/access`, tanpa permintaan `/tenant/users`. `aa-temporary` login ke layar perubahan password, mengganti password, lalu masuk dengan password baru; password sementara lama ditolak pada login baru. Sesi biasa tetap menampilkan penolakan daftar karena role akun tersebut tidak memiliki `users.read`.
- **Perubahan izin dan konteks tenant.** `aa-manager` mula-mula melihat daftar Tenant A. Setelah pemilik mencabut `users.read` dari role `AA_MANAGER`, navigasi ke Produk memperbarui izin dan menghilangkan tautan Staf; membuka URL Staf langsung menampilkan penolakan. Membuka kembali URL Staf setelah izin dipulihkan lalu memicu pemeriksaan akses pada sesi yang sama memuat ulang daftar. Listener `visibilitychange` juga dipicu di browser untuk memastikan akses dibaca ulang saat dokumen aktif. Memakai sesi pemilik Tenant A pada URL `/tenant-b/admin/tim-akses/staf` menghasilkan `GET /tenant-b/api/v1/auth/access` dengan HTTP 403 dan layar “Akses ditolak”.
- **Perintah yang dijalankan.** Dari root repo: `.agents/skills/create-postgres-database/scripts/create-database.ps1 -StateName Dagantara-UITAAccess -Port 15433`; file migrasi `backend/src/main/resources/db/01-platform-accounts.sql` sampai `13-cart-management.sql` diterapkan berurutan dengan `psql.exe -v ON_ERROR_STOP=1 -f <file>`; fixture `bruno/admin-effective-access/fixture.sql` dimuat dengan password test acak. Backend: `.agents/skills/spring-boot-run/scripts/run-backend.ps1 -Port 8081` dengan `DB_URL=jdbc:postgresql://127.0.0.1:15433/dagantara`, signing key acak test, dan host `localhost`. Dari `frontend/`: `npm run build:tenant-admin`; server browser `npm run dev:tenant-admin -- --port=4303 --proxy-config <proxy sementara menuju localhost:8081>`. Proxy uji memakai pola regex yang sama dengan `frontend/proxy.conf.json` dan berhasil melewatkan login serta API tenant berprefiks.
- **Cara mencoba ulang.** Siapkan database disposable mengikuti perintah di atas, apply seluruh migrasi, muat fixture, lalu tambahkan 25 akun staf tenant A. Jalankan backend pada `8081` dan Tenant Admin pada `4303`; buka `http://localhost:4303/tenant-a/admin/tim-akses/staf` dan `http://localhost:4303/tenant-b/admin/tim-akses/staf`. Gunakan password acak fixture untuk pemilik/staf; ganti password akun `aa-temporary` ketika diminta. Untuk AA-AT-06, login sebagai pemilik dan cabut/pulihkan `users.read` pada role `AA_MANAGER` melalui layar Role/API, kemudian navigasi dari Produk kembali ke Staf atau pindah kembali ke tab sesi manager. Jangan gunakan database lokal persisten untuk fixture uji.
- **Hasil.** Build dan skenario UI wajib lulus. Bukti ini memenuhi login pemilik dan staf, ganti password sementara, pagination, reload, perubahan izin saat navigasi dan refresh akses ketika dokumen aktif, serta penolakan sesi pada URL toko lain. Tidak ada kegagalan skenario yang tersisa.
- **Catatan kontrak.** `POST /api/v1/auth/password` menerima `newPassword`; sesi sementara harus masuk ulang dengan password baru untuk memperoleh sesi biasa. Respons akun tiket 04 hanya menyediakan `username`, bukan nama tampilan.

### Bukti UI-CATALOG

[Spec Product Management](../specs/product-management.md) · [Desain UI katalog](../design-notes/tenant-admin-product-catalog-ui.md) · [Pola UI-SKU-PATTERN](../design-notes/tenant-admin-sku-selection.md)

- **Tanggal dan branch.** 2026-12-04; `jonathan/feat-tenant-catalog-ui`, fast-forward dari `origin/dev` ke `dd8e1b2` sebelum implementasi.
- **Build.** Dari `frontend/`, `npm ci --no-audit --no-fund` memasang 257 paket dan `npm run build:tenant-admin` selesai sukses. `git diff --check` bersih.
- **Backend dan database.** Backend lokal sehat pada `http://localhost:8081`; PostgreSQL 16 fixture terisolasi `Dagantara-UICatalog` pada port `15433`, migrasi 01-13 diterapkan, fixture Product 03 dimuat. Tenant Admin berjalan pada `http://localhost:4303` melalui proxy sementara ke backend.
- **PM-01/PM-02/PM-05/PM-06.** Browser membuat kategori `Kaos` dan produk Draft tanpa harga. Produk beropsi Warna menyimpan varian AUTO; produk kedua menyimpan dua dimensi sesuai urutan Warna lalu Ukuran. Pratinjau `KMS-HTM-M` dan SKU final server tampil pada daftar. Pencarian `kms-htm-m` menemukan satu hasil tanpa membedakan kapitalisasi.
- **PM-03/PM-04.** Browser menyimpan URL HTTPS sebagai media produk, menautkannya ke nilai `Hitam`, lalu membaca kembali tautan pada kartu media. Media dan relasi tetap terlihat setelah navigasi detail.
- **PM-07/PM-AT-07.** Percobaan terbit tanpa harga ditolak HTTP 409 dan status tetap Draft. Setelah harga Rp85.000 disimpan, produk terbit dan muncul pada `GET /pm03/api/v1/storefront/products`. Penarikan mengubah status admin ke Draft dan detail publik mengembalikan HTTP 404; data admin, kategori, varian, dan media tetap ada. Produk diterbitkan kembali dan kembali terlihat pada daftar publik.
- **PM-AT-09.** `pm03-reader` dapat membaca detail. Pembuatan kategori ditolak HTTP 403, request katalog tanpa login ditolak HTTP 401, dan pembacaan ulang menunjukkan status, kategori, serta varian tidak berubah.
- **Tampilan responsif.** Daftar dicoba pada viewport 390 x 844 px. Console browser tidak menunjukkan error runtime aplikasi.
- **Cara mencoba.** Buka [Tenant Admin UI-CATALOG](http://localhost:4303/pm03/admin/katalog/produk). Masuk dengan akun fixture `pm03-manager` yang dibuat pada database uji lokal. Pilih `Tambah produk`, pilih kategori, isi nama dan opsi, lalu `Simpan Draft`. Pada detail, daftarkan varian, simpan media dan tautan nilainya, isi harga pada `Edit detail`, lalu pilih `Terbitkan`. Storefront API fixture berada pada `http://localhost:8081/pm03/api/v1/storefront/products`. Password uji tidak disimpan di repository.
- **Batas bukti.** Penerimaan UI di atas membuktikan alur inti dan penolakan permission; seluruh kasus lintas tenant, konflik SKU bersamaan, kunci SKU setelah penerimaan, dan galeri storefront mengikuti pilihan telah diverifikasi pada tiket API/backend terkait, bukan diulang dalam sesi UI ini.
