# Desain UI — Akses Tenant Admin (UI-TA-ACCESS)

Status: rancangan untuk integrasi UI-TA-ACCESS. Rancangan ini menghubungkan login Tenant Admin dengan konteks URL toko, penggantian password sementara, dan pembacaan daftar staf. Rancangan tidak menambah izin, endpoint, atau aturan akun.

## Rujukan dan batas

- [User Management — Login dan konteks tenant](../specs/user-management.md#login-dan-konteks-tenant), [Siklus akun dan pemulihan password](../specs/user-management.md#siklus-akun-dan-pemulihan-password), UM-AT-01, UM-AT-04, UM-AT-09.
- [Tiket 04 — Akun dan role tenant](../tickets/user-management/04-akun-dan-role-tenant.md): satu role aktif per akun, akun dan role tenant harus dalam tenant yang sama, baca daftar/detail dibatasi tenant, serta pemilik dan Admin Tenant dilindungi.
- [Pola UI 0C](user-management-ui-patterns.md): form login, tabel akun, kondisi gagal/kosong, aksesibilitas, dan perilaku perlindungan.
- [Izin efektif](../specs/admin-effective-access.md): aplikasi membaca `permissionCodes` dari sesi aktif; izin yang belum diketahui tidak membuka kontrol; server tetap menjadi otoritas. Integrasi endpoint dilacak pada `ADMIN-ACCESS-DATA`.
- [Layout Tenant Admin 1B](../../frontend/apps/tenant-admin/src/app/layout/app-layout.html): sidebar identitas toko dan navigasi, header breadcrumb/tema, konten utama; pada layar kecil navigasi berpindah ke drawer.
- Titik pelacakan: [UI-TA-ACCESS](../planning/progress.md#tenant-admin).

## Alur dan keputusan

### Masuk melalui `/admin`

1. Pengguna membuka `/admin` pada URL toko yang telah dipetakan, baik domain toko maupun host Dagantara dengan prefiks toko. Rute admin memeriksa sesi yang tersimpan untuk konteks URL ini.
2. Jika belum ada sesi, tampilkan halaman login mandiri dari pola 0C, tanpa sidebar operasional. Identitas toko diambil dari konfigurasi tenant yang disajikan aplikasi untuk URL tersebut; bila nama toko belum tersedia, gunakan judul netral **Masuk ke Admin Toko**. Jangan membuat pemilih toko atau menerima `tenant_id` dari form.
3. Form hanya berisi `Username`, `Password`, tombol tampil/sembunyikan, **Masuk**, dan tautan **Butuh bantuan? Hubungi Help Center**. Login mengirim pasangan username/password ke kontrak autentikasi; URL browser yang aktif menentukan konteks tenant. Username sama di tenant lain tidak memberi akses lintas URL.
4. Kredensial salah atau tidak cocok dengan URL menggunakan pesan generik dari pola 0C. Tenant tidak aktif memakai penolakan aman tanpa rincian yang membocorkan status. Gangguan jaringan mempertahankan nilai form dan menyediakan coba lagi.

### Password sementara dan ganti password

- Jika respons login menetapkan `passwordChangeRequired`, arahkan langsung ke halaman penuh **Buat password baru**. Jangan tampilkan shell, navigasi, daftar staf, atau isi halaman yang sebelumnya diminta.
- Form menampilkan `Password sementara`, `Password baru`, dan `Ulangi password baru`, tombol tampil/sembunyikan per field, serta tombol **Simpan password baru**. Validasi aturan password mengikuti kontrak server; UI hanya menampilkan aturan yang benar-benar dikembalikan/didokumentasikan backend, tanpa mengarang panjang atau kompleksitas.
- Sediakan tautan keluar menuju login untuk membatalkan sesi password sementara. Jangan sediakan reset mandiri di halaman ini; pemilik/admin yang lupa password diarahkan ke Help Center.
- Saat simpan berjalan, cegah submit ganda dan umumkan status. Jika berhasil, ganti keadaan sesi menjadi sesi biasa lalu ambil izin efektif untuk URL toko yang sama. Buka halaman awal admin bila izin berhasil dimuat. Kredensial sementara yang lama harus ditolak pada login berikutnya.
- Jika password sementara salah/kedaluwarsa, server menolak; tampilkan pesan yang aman dan tautan kembali ke login/Help Center. Jika sesi dicabut atau konteks URL berubah, bersihkan sesi dan arahkan ke login.

### Area Tenant Admin dan daftar staf

- Setelah login biasa, baca izin melalui `GET /api/v1/auth/access` dalam konteks URL toko yang sama. Selama pemuatan atau kegagalan, tahan navigasi dan tombol yang membutuhkan izin. Jangan menggunakan hasil izin dari tenant/sesi sebelumnya.
- Setelah izin diterima, render shell 1B dengan nama toko aktif di sidebar, identitas pengguna/role pada menu akun, breadcrumb, tema, dan navigasi sesuai permission yang tersedia. Menu **Akun** hanya ditampilkan ketika `users.read` ada; navigasi lainnya mengikuti izin fitur terkait.
- Rute daftar staf berjudul **Akun** dengan deskripsi **Akun di [nama toko]**. Hanya panggil daftar jika `users.read` tersedia. Daftar, pencarian, jumlah, dan pagination harus berasal dari API dengan scope tenant aktif; klien tidak mengirim tenant sebagai penentu otorisasi.
- Gunakan pola tabel 0C: kolom **Nama**, **Username**, **Role aktif**, **Status**, **Perlindungan**, dan **Aksi**. Tampilkan label **Pemilik Tenant** / **Admin Tenant** pada akun terkait. `Buat akun` maupun aksi perubahan akun berada di luar UI-TA-ACCESS kecuali kontrol yang telah ditetapkan pola dapat ditampilkan oleh izin terkait; pembuatan/pengelolaan staf menjadi cakupan UI-TA-ACCOUNTS.
- Tanpa `users.read`, rute langsung menampilkan keadaan akses ditolak dan tidak meminta daftar. Setelah `403` dari operasi, tampilkan penolakan, muat ulang izin satu kali tanpa mengulang operasi, lalu sembunyikan konten/kontrol yang tidak lagi diizinkan. `401` membersihkan izin dan sesi lalu kembali ke login. Perubahan role/permission baru terlihat pada navigasi ulang, kembali ke tab, pemuatan ulang, atau penolakan sesuai kontrak ADMIN-ACCESS-DATA.
- Keadaan daftar: skeleton berlabel saat memuat; kosong awal **Belum ada akun di toko ini**; kosong pencarian **Tidak ada akun yang cocok**; gagal dengan **Coba lagi**. Saat konteks sesi/toko berubah, hilangkan data lama segera.

## Susunan layar

```text
URL toko /admin
┌─────────────────────────────────────────────┐
│ Dagantara · [Nama Toko]                     │
│ Masuk ke Admin Toko                         │
│ Username                                    │
│ Password                         [Tampilkan]│
│ [Masuk]                                     │
│ Butuh bantuan? Hubungi Help Center          │
└─────────────────────────────────────────────┘

Login sementara → halaman penuh ganti password

Sesi biasa + permissionCodes
┌ Sidebar 1B: [Toko] [menu berizin] ┐ Header: breadcrumb, tema
│                                   │ Akun
│                                   │ Akun di [Nama Toko]
│                                   │ Nama | Username | Role | Status | ...
└───────────────────────────────────┴────────────────────────────
```

Desktop memakai shell sidebar 1B. Pada viewport sempit, gunakan tombol menu dan drawer yang sudah ada; form login/ganti password memakai gutter 16 px dan kartu satu kolom. Tabel mempertahankan semantik tabel dan boleh overflow horizontal dalam region bernama yang dapat difokuskan. Urutan Tab mengikuti urutan visual, semua fokus memakai `--color-focus`, pesan submit memakai live region, dan kegagalan validasi mengarahkan fokus ke field pertama/ringkasan.

## Skenario browser: kondisi → aksi → hasil

| Kondisi | Aksi | Hasil |
| --- | --- | --- |
| URL domain toko terpetakan dibuka pada `/admin`, tanpa sesi | Buka halaman | Form login menampilkan konteks toko dan field username/password; tidak ada pemilih tenant atau sidebar operasional. |
| URL Dagantara dengan prefiks toko terpetakan dibuka pada `/admin`, tanpa sesi | Masukkan kredensial akun tenant tersebut dan pilih **Masuk** | Login memakai konteks hostname dan prefiks; sesi membuka Tenant Admin toko itu. |
| Username yang sama ada di dua tenant | Masuk ke URL toko A dengan password akun toko B | Login gagal dengan pesan generik; tidak terbentuk sesi toko A atau B. Login ke URL toko B hanya berhasil untuk kredensial B. |
| Satu field wajib kosong | Submit login | Field invalid diberi penjelasan, fokus ke field pertama, dan request tidak dikirim. |
| Kredensial tidak valid atau tidak cocok dengan URL | Submit login | Pesan generik tampil tanpa membocorkan keberadaan username atau tenant pemiliknya; form tetap bisa dikoreksi. |
| Permintaan login berjalan | Tekan Enter/klik berulang | Tombol menunjukkan status memeriksa, request tidak dikirim ganda, dan status diumumkan. |
| Koneksi gagal saat login | Kirim kredensial | Pesan koneksi gagal tampil, nilai tetap ada, dan pengguna dapat mencoba lagi. |
| Tenant nonaktif | Coba login dari URL toko | Akses ditolak secara aman; tidak ada shell atau sesi operasional. |
| Login berhasil dengan password sementara | Selesaikan login | Pengguna hanya melihat halaman ganti password; menu dan konten operasional tidak tersedia. |
| Sesi password sementara aktif | Buka URL admin lain atau muat ulang | Tetap di alur ganti password; endpoint/halaman operasional tidak dapat diakses. |
| Password baru dan ulangi tidak cocok atau server menolak aturan password | Submit perubahan | Pesan validasi dekat field; password tidak berubah dan fokus ke kesalahan. |
| Password sementara benar dan password baru valid | Simpan password baru | Sesi password sementara ditukar menjadi akses biasa; izin diambil untuk URL toko yang sama dan shell hanya terbuka setelah izin berhasil. Password sementara lama gagal untuk login berikutnya. |
| Pengguna keluar dari halaman ganti password | Pilih kembali ke login | Sesi password sementara dibersihkan dan form login toko aktif tampil. |
| Sesi biasa aktif; `users.read` tersedia | Buka **Akun** | Daftar hanya memuat akun toko aktif; identitas toko, role, status, dan penanda akun terlindungi terlihat. |
| Sesi biasa tidak memiliki `users.read` | Buka URL daftar akun langsung | UI menampilkan akses ditolak tanpa request daftar atau data lama; server tetap menegakkan larangan. |
| Izin sedang dimuat setelah login atau reload | Muat halaman admin | Menu/tombol berizin belum tersedia; setelah respons akses diterima, navigasi mengikuti `permissionCodes`. |
| `users.read` dicabut pada sesi pengelola lain | Pindah halaman admin, kembali dari tab, atau reload | Izin dibaca ulang; menu Akun dan konten daftar hilang bila dicabut. |
| Izin dicabut setelah daftar tampil, kontrol lama masih terlihat | Buka/refresh daftar dan server mengembalikan `403` | Pesan akses ditolak tampil, izin diambil ulang sekali tanpa mengulang request, lalu daftar dan navigasi yang dilindungi disembunyikan. |
| Sesi kedaluwarsa/dicabut | Buka halaman atau terima `401` | Izin dan data sesi dibersihkan, lalu pengguna diarahkan ke `/admin` untuk masuk kembali. |
| Sesi toko A dibuka pada URL tenant B | Muat halaman atau gunakan sesi yang sama di URL B | Akses ditolak sesuai kontrak konteks; data A tidak muncul di B dan sesi diarahkan untuk login pada konteks yang sesuai. |
| Daftar sedang dimuat | Buka halaman Akun | Skeleton aksesibel tampil tanpa menampilkan count/data lama. |
| Daftar toko kosong | Muat daftar tanpa filter | Pesan kosong awal tampil; kontrol pembuatan akun tidak menjadi bagian alur UI-TA-ACCESS. |
| API daftar gagal | Pilih **Coba lagi** | Pesan gagal dan retry tampil; setelah berhasil, daftar dan pagination scope yang sama ditampilkan. |
| Keyboard-only, desktop atau seluler | Tab melalui login, ganti password, navigasi drawer, lalu tabel | Fokus terlihat dan berurutan; submit Enter bekerja; drawer dapat dibuka/ditutup; tabel bisa digulir dan tetap semantik. |

## Dependensi dan batas yang belum diputuskan

- `ADMIN-ACCESS-DATA` harus menyediakan `GET /api/v1/auth/access` dengan `data.permissionCodes`; integrasi memakai hasil terkini dan perilaku AA-AT-05 sampai AA-AT-08.
- Implementasi sesi, token, endpoint ganti password, aturan validasi password, serta label status berasal dari kontrak backend. Jangan menambah kebijakan UI yang tidak didukung kontrak.
- UI-TA-ACCESS hanya mencakup login, sesi password sementara, shell berdasarkan izin, dan pembacaan daftar staf. Membuat akun, detail, perubahan role, reset, aktivasi, dan arsip mengikuti UI-TA-ACCOUNTS serta izin tindakan masing-masing.
- Nama toko untuk login harus tersedia dari konfigurasi yang terkait URL tenant; jika belum disediakan, judul netral dapat dipakai sampai kontrak identitas toko siap.

## Cara meninjau

Setelah rute/API tersedia, uji semua skenario di desktop dan viewport sempit, light dan dark, memakai dua tenant dengan username sama serta role yang berbeda. Titik masuk: `https://<url-toko>/admin` (atau URL Dagantara dengan prefiks toko). Catat hasil integrasi dan URL lokal saat UI-TA-ACCESS dijalankan.
