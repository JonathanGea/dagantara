# Desain UI — Layout Tenant Admin (1B)

Review untuk pemilik dan staf tenant yang membuka daftar **Tim & Akses → Staf**. Pengguna perlu mengenali toko yang sedang dikelola, menemukan halaman sesuai izin, dan membaca daftar dari desktop maupun seluler.

Review ini mengikuti [rute 0B dan pola 0C](../planning/progress.md#fondasi-angular-dan-tailwind), [login dan konteks tenant](../specs/user-management.md#login-dan-konteks-tenant), [role, permission, dan akun yang dilindungi](../specs/user-management.md#role-permission-dan-akun-yang-dilindungi), [izin efektif](../specs/admin-effective-access.md#implementation-decisions), dan [kontrak akun tenant](../tickets/user-management/04-akun-dan-role-tenant.md).

## Hasil review prototipe

| Area | Yang terlihat di browser Orca | Keputusan untuk integrasi |
| --- | --- | --- |
| Rute dan area kerja | `/admin/tim-akses/staf` dan `/{shopSlug}/admin/tim-akses/staf` membuka judul **Staf**. Muat ulang mempertahankan tautan langsung berprefiks. Memilih **Role** dari drawer mempertahankan prefiks dan menutup drawer. Isi Staf hanya menampilkan “Belum ada data contoh di halaman ini.” | Pertahankan jalur 0B, penanda halaman aktif, breadcrumb **Tim & Akses → Staf**, dan satu `h1`. Isi area kerja dengan pola tabel 0C. |
| Identitas toko | Kopi Gayo dan akun contoh Rani muncul juga pada prefiks uji `toko-contoh`. Mode ringkas dan header seluler menyembunyikan nama toko saat pengguna membaca halaman. | Tampilkan identitas toko yang telah dikonfirmasi server selama pengguna berada di area kerja, termasuk saat navigasi tertutup. |
| Izin navigasi | Menu berasal dari daftar statis. Mencari **Role** menampilkan tautannya dan halaman placeholder bisa dibuka tanpa login di prototipe. | Gunakan snapshot izin efektif yang sama untuk sidebar, drawer, flyout, pencarian, dan pemeriksaan rute. |
| Desktop dan seluler | Sidebar lebar menyorot Staf. Sidebar ringkas membuka flyout **Tim & Akses** yang dapat ditutup dengan Escape. Pada 390 × 844, drawer memfokuskan **Tutup menu** saat dibuka. Escape mengembalikan fokus ke **Buka menu**. Memilih Role juga meninggalkan fokus di tombol menu. | Pertahankan kedua pola. Saat navigasi berhasil, arahkan fokus ke konten tujuan. Saat drawer atau flyout dibatalkan, kembalikan fokus ke pemicunya. |
| Keyboard | Fokuskan **Ke konten utama**, lalu tekan Enter dari Staf. Browser berpindah ke `/admin/katalog/produk#app-main`. Tautan fragmen saat ini mengarah dari root. | Pindahkan fokus ke `main` pada halaman saat ini dan pertahankan path toko serta halaman. |

Lihat [prototipe Angular](../../frontend/apps/tenant-admin), [rute](../../frontend/apps/tenant-admin/src/app/app.routes.ts), [layout](../../frontend/apps/tenant-admin/src/app/layout/app-layout.html), dan [navigasi](../../frontend/apps/tenant-admin/src/app/layout/navigation.ts).

## Keputusan desain

### Identitas toko dan rute (UM-06, UM-AT-09)

- Titik masuk 0B tetap `/admin` pada domain toko dan `/{shopSlug}/admin` pada host bersama. Tautan Staf memakai `tim-akses/staf` setelah segmen `/admin`. Pertahankan path toko pada navigasi internal, muat ulang, dan tujuan sesudah login. Saat tujuan tidak diizinkan, tampilkan penolakan. Untuk titik masuk tanpa tujuan khusus, pilih halaman yang memang bisa dibuka oleh sesi tersebut. Jika tidak ada, tampilkan keadaan tanpa akses.
- Gunakan pasangan hostname dan prefiks untuk meminta konteks toko ke server. Setelah login, URL harus cocok dengan tenant sesi. Tampilkan nama toko di kepala sidebar lebar dan di header area kerja saat sidebar ringkas atau drawer tertutup. Jika ruang sempit, singkat tampilan nama secara visual dan pertahankan nama lengkap bagi pembaca layar. Gunakan label netral **Tenant Admin** saat identitas dari server belum tersedia. Identitas toko dan akun mengikuti sesi dan konteks aktif. Bersihkan konteks sebelumnya saat sesi atau URL toko berubah.
- Gunakan pola login mandiri dari 0C ketika sesi belum aktif. Form memakai username dan password pada URL toko, tanpa pemilih toko. Login dengan password sementara hanya membuka alur wajib ganti password. Tenant nonaktif atau sesi yang gagal divalidasi tidak membuka area kerja yang dilindungi.

### Navigasi dan daftar staf (UM-03, UM-04, UM-06, UM-10, UM-11, AA-01–AA-03)

| Tujuan | Syarat tampilan dan rute |
| --- | --- |
| **Staf** | `users.read` untuk daftar dan detail dari `GET /api/v1/tenant/users` dan `GET /api/v1/tenant/users/{id}` dalam konteks toko. |
| **Role** | Salah satu dari `users.role.assign`, `roles.create`, atau `roles.permissions.update`, sesuai pemeriksaan baca role tenant. Izin mutasi tetap diperiksa per aksi. |
| **Tim & Akses** dan **Cari menu** | Tampilkan grup jika minimal satu tujuan di dalamnya tersedia. Hasil pencarian hanya memakai tujuan yang sudah lolos pemeriksaan izin, seperti sidebar dan drawer. |

- Ambil `data.permissionCodes` dari `GET /api/v1/auth/access` pada domain toko atau `/{shopSlug}/api/v1/auth/access` pada host bersama. Ambil ulang saat pindah halaman admin, tab kembali terlihat, atau operasi menerima `403` biasa. Saat izin belum diketahui atau gagal dimuat, tahan menu, tombol, dan konten terkait. Tampilkan status dan **Coba lagi** untuk gangguan yang bisa dipulihkan. `401` membersihkan keadaan sesi dan mengarahkan ke login. `403` karena konteks URL tidak cocok menampilkan penolakan tanpa memakai data sesi sebelumnya. Setelah `403` biasa dari operasi, ambil ulang izin sekali tanpa mengulang operasi. Server tetap memeriksa izin dan cakupan setiap request.
- Gunakan area kerja 0C dengan toolbar di atas tabel semantik. Kolom inti berisi nama, username, role aktif, status, penanda akun terlindungi, dan tindakan yang tersedia. Bedakan **Pemilik Tenant** dari **Admin Tenant** tambahan berdasarkan informasi target. `users.create` mengatur **Buat staf** ketika fitur pengelolaan tersedia. Aksi baris mengikuti izin per tindakan, batas delegasi, dan perlindungan target. Hanya pemilik yang dapat memberi atau mencabut `TENANT_ADMIN` pada akun lain, dengan nomor HP saat menunjuk admin tambahan. Pengelolaan staf biasa tidak mengubah, mereset, menonaktifkan, atau mengarsipkan Admin Tenant. Role, status aktif, dan arsip pemilik dilindungi. Reset admin mengikuti Help Center.
- Bedakan memuat izin, memuat daftar, kosong, hasil filter kosong, gagal, dan ditolak. Saat daftar dalam scope yang sama dimuat, gunakan skeleton awal atau indikator pembaruan pada daftar yang sudah terlihat. Kegagalan daftar menampilkan **Coba lagi** dan menjaga filter aktif. Saat `users.read` dicabut atau tidak tersedia, sembunyikan data dan tampilkan **Anda tidak memiliki akses untuk melihat daftar staf**. Jangan meminta daftar saat izin belum diketahui. Kontrol filter nama atau username, role, dan status mengikuti kontrak API untuk seluruh daftar. Filter satu halaman tidak mewakili hasil seluruh tenant.

### Desktop, seluler, dan fokus

- Desktop di atas 760 px memakai sidebar lebar atau ringkas sesuai preferensi perangkat. Lebarkan grup halaman aktif saat sidebar terbuka. Gunakan flyout berlabel di mode ringkas. Pertahankan breadcrumb dan nama toko ketika pengguna membuka panel akun atau menu lain.
- Pada 760 px ke bawah, pertahankan nama toko, tombol **Buka menu**, dan kontrol tema di header. Drawer menampilkan menu dengan urutan yang sama seperti desktop. Fokus awal menuju **Tutup menu**, Tab tetap di drawer selama terbuka, dan Escape, tombol tutup, atau backdrop mengembalikan fokus ke **Buka menu** jika pengguna batal berpindah. Memilih tautan menutup drawer dan memindahkan fokus ke area kerja tujuan.
- Gunakan gutter seluler 16 px dan toolbar yang dapat membungkus. Jika tabel lebih lebar dari layar, gulir di region bernama **Daftar staf** yang dapat difokuskan dengan keyboard. Gunakan token `--color-focus`, `--color-nav-active`, `--color-surface`, dan `--color-border` dari [tema Tenant Admin](../../frontend/apps/tenant-admin/src/theme.css). Tunjukkan status dan perlindungan lewat label teks. Umumkan pemuatan dan jumlah hasil melalui status aksesibel. Gunakan `aria-current` untuk tautan aktif dan pertahankan fokus di filter saat daftar diperbarui.

## Skenario browser kondisi → aksi → hasil

### Ulangi pada prototipe

Jalankan `npm ci`, lalu `npm run dev:tenant-admin` dari `frontend/`. Buka [rute langsung](http://localhost:4201/admin/tim-akses/staf) atau [rute dengan prefiks](http://localhost:4201/kopi-gayo/admin/tim-akses/staf). Untuk seluler, atur browser ke 390 × 844. Ulangi pengaturan viewport bila alat browser meresetnya setelah navigasi.

| Kondisi | Aksi | Hasil yang teramati |
| --- | --- | --- |
| Desktop, rute Staf langsung atau berprefiks | Buka dari address bar. Pada rute berprefiks, muat ulang. | Judul **Staf** dan placeholder tampil. URL Staf berprefiks bertahan setelah muat ulang. |
| Desktop, sidebar lebar pada Staf | Cari `Role`, ringkas sidebar, buka **Tim & Akses**, lalu tekan Escape. | Pencarian menampilkan Role. Flyout ringkas berisi Staf dan Role dan tertutup setelah Escape. |
| Seluler, Staf berprefiks | Buka drawer, pilih Role. Buka drawer dan tekan Escape untuk menguji pembatalan. | Pemilihan menutup drawer, membuka Role, dan mempertahankan prefiks. Escape menutup drawer tanpa perpindahan halaman. |
| Prefiks berubah dari `kopi-gayo` ke `toko-contoh` | Buka tautan Staf untuk `toko-contoh` dan lebarkan sidebar. | Sidebar tetap memakai Kopi Gayo dan Rani dari fixture prototipe. |
| Staf dibuka langsung dan skip link mendapat fokus | Tekan Enter pada **Ke konten utama**. | Browser berpindah ke Produk. Ini temuan yang perlu diperbaiki agar fokus tetap di Staf. |

Pemeriksaan dilakukan di Orca melalui dev server 0B pada `localhost:4301`, dengan pohon `frontend/` yang identik dengan worktree review. Data, izin sesi, dan tabel Staf belum terhubung dalam prototipe.

### Penerimaan setelah integrasi

Siapkan dua tenant uji dengan nama yang berbeda, URL yang telah dipetakan, dan akun dengan kombinasi izin berikut. Ulangi jalur utama pada desktop dan seluler serta periksa fokus pada tema terang dan gelap.

| Kondisi | Aksi | Hasil yang diharapkan |
| --- | --- | --- |
| Sesi biasa dengan `users.read` saja pada toko A | Buka Staf melalui menu, muat ulang tautan langsung, dan cari `Role` di **Cari menu**. Ulangi pada domain toko dan host berprefiks yang dipetakan. | Identitas A terlihat saat menu tertutup. **Staf** aktif, daftar dan total hanya berisi A. **Role** tidak muncul di grup, pencarian, atau drawer. |
| Sesi hanya punya `users.role.assign`, tanpa `users.read` | Buka **Tim & Akses**, cari `Staf`, lalu buka URL Staf langsung. | Grup menampilkan Role. Pencarian tidak menemukan Staf. URL Staf menampilkan penolakan dan tidak meminta data daftar. |
| Sesi punya `[]` atau permintaan izin tertunda atau gagal | Muat ulang Staf. Untuk gangguan jaringan, pulihkan koneksi dan tekan **Coba lagi**. | Menu berizin dan daftar ditahan. Respons izin kosong menampilkan keadaan tanpa akses. Percobaan ulang yang berhasil mengikuti izin dari respons baru. |
| Staf sedang terbuka saat `users.read` dicabut dari sesi pengelola lain | Pindah tab lalu kembali, atau pindah halaman admin. Ulangi dengan melakukan aksi yang mendapat `403` saat tampilan lama masih terlihat. | Tautan Staf hilang dari semua bentuk navigasi. Jika Staf masih terbuka, data dan total dihapus serta penolakan tampil. Setelah `403` dari aksi, izin dimuat ulang sekali dan aksi tidak dikirim ulang. |
| Sesi toko A dibawa ke URL toko B, sesi kedaluwarsa, atau password masih sementara | Buka tautan langsung Staf. Ulangi untuk setiap jenis sesi. | Konteks B yang tidak cocok ditolak tanpa menampilkan data A atau B. Sesi kedaluwarsa kembali ke login. Sesi sementara hanya membuka ganti password. |
| Daftar berisi pemilik, admin tambahan, dan staf biasa | Buka daftar dan menu baris sebagai pengelola staf. Ulangi sebagai pemilik saat pengelolaan akun tersedia. | Penanda pemilik dan admin tetap terbaca. Aksi terlarang tidak muncul. Hanya pemilik melihat opsi memberi atau mencabut role admin pada akun lain sesuai kontrak. |
| Tabel sedang memuat, kosong, tidak cocok dengan filter, atau gagal | Buka daftar, terapkan filter yang sudah didukung, lalu uji pemulihan jaringan. | Status sesuai kondisi. **Reset filter** memulihkan hasil tanpa filter. **Coba lagi** memakai filter yang sama. Fokus tetap pada konteks aksi. |
| Viewport 390 × 844 dengan tabel lebar dan pengguna memakai keyboard | Tab ke **Ke konten utama**, tekan Enter, lalu gulir region daftar. Buka drawer, batalkan dengan Escape, lalu buka lagi dan pilih halaman lain. | URL toko tetap saat melompati menu. Halaman tidak ikut bergulir horizontal. Escape mengembalikan fokus ke tombol menu, sedangkan perpindahan halaman memfokuskan area kerja tujuan dan mempertahankan prefiks. |

## Dependensi implementasi

- `UI-TA-ACCESS` menangani sesi dan daftar staf. `UI-TA-ACCOUNTS` menangani tindakan perubahan akun dan role. Skenario penerimaan di atas menunggu irisan terkait. `ADMIN-ACCESS-DATA` menyediakan kode izin dan respons login tidak membawa nama toko atau nama akun.
- Pastikan sumber identitas yang terverifikasi dapat diakses staf dengan izin baca yang sempit. `GET /api/v1/store-settings` membutuhkan `store_settings.manage`, sedangkan endpoint izin hanya mengembalikan `permissionCodes`. Gunakan label netral sampai sumber nama toko untuk area admin dipastikan. Label akun contoh juga menunggu sumber identitas akun aktif. [Kontrak Store Settings](../specs/store-settings.md#kontrak-http)
- Daftar akun tenant saat ini menerima `Pageable`. Parameter pencarian dan filter daftar perlu kontrak sebelum kontrol terkait ditawarkan. Membaca katalog role untuk filter tunduk pada izin baca Role. `users.read` saja tetap memberi akses daftar staf.
