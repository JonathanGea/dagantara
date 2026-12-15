# Platform Admin dan Tenant Admin — Izin Efektif dari Sesi Aktif

## Problem Statement

Operator platform dan staf tenant perlu melihat menu dan tombol sesuai izin yang berlaku setelah masuk, memuat ulang halaman, atau menerima perubahan role. Respons login saat ini mengembalikan `accessToken`, `tokenType`, `expiresAt`, dan `passwordChangeRequired`. JWT juga tidak membawa daftar izin. Kedua aplikasi membutuhkan cara membaca izin terkini dari server.

## Solution

Kedua aplikasi admin mengambil kode izin akun yang sedang masuk dari satu endpoint. Aplikasi memperbarui menu dan tombol saat pengguna kembali berinteraksi. Server memeriksa sesi, tenant, dan izin yang berlaku setiap kali memproses operasi yang dilindungi.

## User Stories

1. **AA-01** — Sebagai operator platform atau staf tenant, saya ingin melihat menu dan tombol sesuai izin saya setelah masuk dan memuat ulang halaman.
2. **AA-02** — Sebagai pengguna dengan sesi aktif, saya ingin melihat perubahan akses saat pindah halaman, kembali ke tab, atau menerima penolakan, agar saya bisa melanjutkan pekerjaan sesuai kewenangan terbaru.
3. **AA-03** — Sebagai pemilik tenant atau pengelola akses, saya ingin pencabutan izin berlaku pada operasi berikutnya walaupun tampilan pengguna belum diperbarui.

## Implementation Decisions

### Kontrak akses akun sendiri

- `GET /api/v1/auth/access` memakai token Bearer sesi saat ini. Gunakan akses platform untuk akun platform, domain toko untuk tenant dengan domain sendiri, atau `/{shopSlug}/api/v1/auth/access` pada host yang dipetakan bersama prefiks toko. Server mencocokkan konteks URL dengan sesi. Endpoint membaca izin akun yang terautentikasi tanpa parameter akun, tenant, atau role dari klien.
- Untuk sesi aktif dalam konteks yang cocok, kembalikan `200` dengan `data.permissionCodes` berisi array kode izin unik. Urutan tidak mengandung makna. Akun tanpa izin menerima `[]`. Membaca izin sendiri tidak memerlukan permission pengelolaan akun atau role.
- Server membaca kode izin terkini melalui `users.role_id → roles → role_permissions → permissions`. Role dan akun harus berada dalam cakupan yang sama. Akun platform dengan `tenant_id = NULL` tetap bergantung pada izin eksplisit. Respons izin berlaku untuk sesi dan konteks tersebut dan tidak boleh disajikan dari cache HTTP.
- Pertahankan respons dan alur login. Sesi tidak valid, kedaluwarsa, atau dicabut menerima `401 UNAUTHORIZED`. Sesi valid pada konteks URL yang salah menerima `403 FORBIDDEN`. Sesi yang wajib mengganti password menerima `403 PASSWORD_CHANGE_REQUIRED` di endpoint akses dan hanya dapat memakai alur ganti password. Respons penolakan tidak membawa daftar izin.

### Pemakaian di aplikasi admin

- Ambil izin setelah login biasa dan saat halaman dimuat ulang dengan sesi yang masih valid. Ambil ulang ketika pengguna berpindah halaman admin, saat tab kembali terlihat, dan setelah operasi admin menerima `403` biasa. Jadikan hasil terbaru sebagai sumber menu dan tombol. Tidak ada pemeriksaan berkala.
- Pada login awal, muat ulang, atau perubahan sesi maupun konteks toko, tunggu izin terverifikasi sebelum menampilkan menu berizin. Simpan daftar menu terverifikasi hanya di memori untuk sesi dan konteks URL aktif. Abaikan respons lama setelah sesi atau konteks berganti.
- Saat berpindah halaman dalam sesi dan konteks yang sama, pertahankan sidebar, grup terbuka, dan posisi gulir. Tunjukkan halaman yang dipilih dan status pemeriksaan di area konten. Buka data dan aksi tujuan setelah izin terverifikasi.
- Jika pemeriksaan ulang gagal karena jaringan atau layanan, pertahankan label menu terakhir dalam keadaan nonaktif. Ganti konten terlindungi dengan pesan dan tombol **Coba lagi**. Tombol itu memeriksa kembali akses ke tujuan semula, termasuk parameter URL, lalu menerapkan izin terbaru. Percobaan ulang hanya mengulangi pemeriksaan dan pembacaan halaman.
- Jika hasil baru mencabut izin, sembunyikan kontrol terkait. Tampilkan penolakan dan hilangkan konten yang dilindungi jika halaman terbuka tidak lagi boleh diakses. Pada `403` operasi, tampilkan hasil penolakan dan ambil ulang izin satu kali tanpa mengirim ulang operasi. `403` dari endpoint akses sendiri tidak memicu pengambilan ulang otomatis. `PASSWORD_CHANGE_REQUIRED` mengarahkan pengguna ke alur ganti password. `401` menghapus keadaan izin sesi dan mengarahkan pengguna untuk masuk kembali.
- Daftar izin dipakai untuk menyesuaikan UI. Contohnya, `users.read` mengatur akses ke daftar dan detail akun. Tindakan yang memiliki prasyarat tambahan tetap mengikuti izin dan aturan dari operasi terkait. Server tetap menegakkan izin, cakupan tenant, batas delegasi, dan perlindungan akun. Lookup objek di luar cakupan tenant tetap memberikan `404` sesuai kontrak User Management. [Aturan User Management](user-management.md#role-permission-dan-akun-yang-dilindungi)

## Testing Decisions

Jalankan penerimaan API dengan Bruno melalui `bru run --env Local` dari `bruno/`. Gunakan akun platform dan tenant dengan role terkontrol, konteks URL yang sesuai, dan fixture antartenant yang terisolasi. Catat hasil API di `ADMIN-ACCESS-DATA`. Jalankan skenario browser pada kedua aplikasi setelah integrasi dan catat hasil di `UI-PA-ACCESS` serta `UI-TA-ACCESS`.

| ID | Cerita | Kondisi, aksi, dan hasil yang teramati |
| --- | --- | --- |
| AA-AT-01 | AA-01 | **Bruno.** Dengan akun platform dan akun tenant berizin, login lalu baca akses pada URL masing-masing. Respons login tetap sesuai kontrak yang ada. Endpoint mengembalikan `200` dan hanya kode dari role aktif. Uji URL tenant domain langsung dan dengan prefiks. Akun aktif tanpa izin menerima `200` dengan array kosong. |
| AA-AT-02 | AA-02, AA-03 | **Bruno.** Dengan token yang sudah terbit, ubah izin role dan penetapan role akun melalui pengelola berizin. Baca akses kembali dengan token yang sama dan buktikan pemberian serta pencabutan izin terlihat. Panggil operasi yang memakai izin tersebut dan periksa hasilnya mengikuti perubahan. |
| AA-AT-03 | AA-01, AA-03 | **Bruno.** Panggil endpoint tanpa token, dengan token kedaluwarsa, dan dengan sesi dicabut. Masing-masing ditolak dengan `401`. Panggil dengan token valid pada URL tenant lain atau pada konteks platform/tenant yang tertukar. Hasilnya `403`. Panggil dengan sesi password sementara pada URL yang benar. Hasilnya `403 PASSWORD_CHANGE_REQUIRED` dan alur ganti password tetap tersedia. Tidak satu pun respons penolakan membawa daftar izin. |
| AA-AT-04 | AA-03 | **Bruno.** Dengan sesi yang valid, panggil operasi yang izinnya sudah dicabut, lookup objek tenant lain, dan coba ubah akun yang dilindungi dengan izin tindakan umum. Operasi tetap ditolak sesuai kontraknya. Periksa bahwa data target tidak bocor dan tindakan yang ditolak tidak mengubah data. |
| AA-AT-05 | AA-01 | **Browser.** Login biasa pada kedua aplikasi lalu muat ulang halaman dengan sesi valid. Saat pengambilan izin berjalan, kontrol yang bergantung pada izin belum tersedia. Setelah berhasil, menu dan tombol mengikuti izin dalam sesi tersebut. Sesi password sementara membuka ganti password saja. |
| AA-AT-06 | AA-02 | **Browser.** Perlambat pemeriksaan izin saat berpindah halaman dan saat kembali ke tab. Sidebar tetap terpasang dengan label, grup, dan posisi gulir yang sama. Setelah izin berubah, perbarui item terdampak. Jika izin baca tujuan dicabut, tampilkan penolakan tanpa data terlindungi. |
| AA-AT-07 | AA-02, AA-03 | **Browser.** Cabut izin saat kontrol lama masih terlihat dan jalankan operasi. Server mengembalikan `403`, UI menampilkan penolakan dan mengambil ulang izin tanpa mengulang operasi. Kontrol terkait kemudian disembunyikan. |
| AA-AT-08 | AA-01, AA-02 | **Browser.** Setelah sesi terverifikasi, gagalkan pemeriksaan izin saat memilih halaman. Sidebar tetap terlihat dengan menu terlindungi nonaktif, sementara area konten menampilkan **Coba lagi**. Pulihkan jaringan lalu ulangi. Tujuan semula terbuka jika masih diizinkan. Ulangi pada muat awal tanpa hasil terverifikasi, dengan sesi kedaluwarsa, serta pada konteks toko lain. Menu lama tidak muncul. |

## Out of Scope

- Perubahan role, katalog permission, aturan delegasi, perlindungan akun, dan pemetaan tenant.
- Perubahan format JWT, mekanisme penyimpanan atau perpanjangan sesi, dan proses ganti password.
- Sinkronisasi izin seketika tanpa interaksi, serta desain atau implementasi halaman admin di luar integrasi yang dilacak pada todo masing-masing.

## Further Notes

- Konteks dan aturan domain mengikuti [Login dan konteks tenant](user-management.md#login-dan-konteks-tenant), serta [pengujian User Management](user-management.md#testing-decisions) khususnya UM-AT-03, UM-AT-04, UM-AT-09, dan UM-AT-12.
- [Progres fondasi frontend](../planning/progress.md#fondasi-angular-dan-tailwind) mencatat persetujuan `ADMIN-ACCESS-SPEC` dan implementasi `ADMIN-ACCESS-DATA`. Lihat juga [pola form dan tabel 0C](../design-notes/user-management-ui-patterns.md).
