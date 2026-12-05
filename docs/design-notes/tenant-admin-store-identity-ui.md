# Desain UI — Formulir Identitas Toko (UI-IDENTITY)

Rancangan ini melengkapi [Store Settings](../specs/store-settings.md) untuk form Tenant Admin, dengan cakupan [tiket 01 — nama dan kontak publik](../tickets/store-settings/01-nama-dan-kontak-publik.md) dan [tiket 02 — logo toko](../tickets/store-settings/02-logo-toko.md). Requirement yang dirujuk: SS-01–SS-05 dan SS-AT-01–SS-AT-06.

## Pengguna dan batas akses

Admin Tenant yang memiliki `store_settings.manage` mengatur identitas publik tenant aktif. Halaman berada di `/admin/store-settings` relatif terhadap URL toko dan memakai sesi serta pemetaan tenant yang sudah aktif. UI tidak menyediakan pemilih tenant atau mengirim ID tenant sebagai sumber otorisasi. Data baru dimuat setelah akses lolos. Akun platform tidak dapat mengelola halaman ini.

## Struktur halaman

Gunakan halaman penuh di dalam chrome Tenant Admin, dengan breadcrumb **Pengaturan / Identitas toko**, judul **Identitas toko**, dan keterangan bahwa perubahan nama, logo, serta kontak akan terlihat pada toko publik. Satu formulir menyatukan teks dan logo agar satu tindakan **Simpan perubahan** menerapkan semuanya.

Urutan bagian:

1. **Nama toko** — teks opsional, maksimum 255 karakter, dengan petunjuk `Nama toko: {tenantName}` dari provisioning. Label input **Nama tampilan**. Nilai tersimpan kosong berarti storefront menggunakan nama provisioning. Tampilkan hitung karakter dan trim spasi awal/akhir saat menyimpan.
2. **Logo toko** — tampilkan logo aktif beserta aksi yang jelas. Jika belum ada logo, tampilkan placeholder bertuliskan **Belum ada logo**. Pilihan aksi dijelaskan pada bagian [Pengelolaan logo](#pengelolaan-logo).
3. **Kontak publik** — dua input opsional terpisah: **WhatsApp** dengan petunjuk format `+` diikuti kode negara dan nomor, serta **Email** dengan validasi satu alamat email. Tampilkan catatan bahwa kontak hanya muncul di storefront jika diisi di sini; data kontak internal akun tidak disalin.
4. **Aksi formulir** — tombol utama **Simpan perubahan**. Tombol **Batalkan perubahan** memulihkan nilai terakhir yang berhasil dimuat/disimpan dan membatalkan file yang dipilih, tanpa request mutasi.

Form menggunakan kontrol label-terlihat, tidak hanya placeholder. Di layar sempit bagian disusun vertikal dengan tombol lebar penuh; di layar lebar input boleh memakai dua kolom untuk WhatsApp dan email. Jangan membuat tabel atau gulir horizontal.

## Pengelolaan logo

Logo saat ini dipertahankan secara default (`KEEP`). Di bagian logo, tampilkan status **Logo saat ini** dan pratinjau dengan batas visual yang konsisten; jika gambar gagal dimuat, pertahankan nama file/status dan pesan bahwa nama toko tetap ditampilkan pada storefront.

- **Pertahankan** — jangan memilih file atau mengaktifkan **Hapus logo**. Request menyertakan `logoAction: KEEP` tanpa bagian file. Menyimpan perubahan nama/kontak dengan pilihan ini tidak mengubah URL logo aktif.
- **Ganti** — tombol **Pilih logo** membuka pemilih file yang menerima PNG, JPEG, dan WebP. Setelah pilihan valid, tampilkan pratinjau lokal, nama file, dan ukuran; aksi efektif menjadi `REPLACE` dan file tunggal dikirim di bagian `logo`. Batas maksimum 2 MiB (2.097.152 byte). **Ganti pilihan** membuka pemilih lagi; **Batalkan pilihan** kembali ke `KEEP` bila logo lama masih aktif, atau ke keadaan tanpa logo bila belum ada.
- **Hapus** — kontrol eksplisit **Hapus logo saat ini** meminta konfirmasi inline sebelum mengubah aksi menjadi `REMOVE`; pratinjau diganti placeholder. **Urungkan hapus** mengembalikan `KEEP`. Request `REMOVE` tidak menyertakan file.
- Jika admin memilih file baru setelah memilih hapus, aksi beralih ke `REPLACE`, dengan file baru sebagai hasil yang akan disimpan.

Jangan mengirim file bersama `KEEP` atau `REMOVE`. Tampilkan error file dekat kontrol logo untuk format/isi tidak valid (`400`) dan batas ukuran (`413`). Pemeriksaan di browser membantu sebelum submit, tetapi pesan server menjadi otoritatif.

## Penyimpanan dan keadaan layar

- **Memuat** — tampilkan kerangka form atau indikator memuat; jangan tampilkan form kosong seolah data belum diatur.
- **Data pertama kali/kosong** — `tenantName` tampil sebagai petunjuk, sedangkan input opsional kosong; logo menunjukkan placeholder, aksi logo `KEEP`, dan kanal kontak belum tampil di storefront.
- **Berubah** — submit aktif setelah nilai teks atau aksi/file logo berubah. Perubahan pada satu bagian tidak menghapus nilai bagian lain. WhatsApp dan email yang dikosongkan dikirim sebagai `null` atau string kosong sesuai kontrak.
- **Menyimpan** — nonaktifkan tombol simpan dan kontrol yang dapat mengubah payload, tampilkan **Menyimpan…**, dan cegah submit ganda. Semua nilai dan aksi logo dikirim dalam satu `PUT /api/v1/store-settings` multipart: JSON `settings` berisi `displayName`, `publicWhatsapp`, `publicEmail`, `logoAction`; file `logo` hanya untuk `REPLACE`.
- **Berhasil** — gunakan respons server sebagai nilai form baru, bersihkan state file sementara, perbarui pratinjau dari `logoUrl`, lalu tampilkan pesan **Identitas toko berhasil disimpan.** Tetap di halaman. Kunjungan publik berikutnya memakai nama, kanal kontak, dan logo terbaru.
- **Validasi/gagal simpan** — tampilkan pesan umum dekat tombol dan error per field bila server menunjuk input. Pertahankan semua input, pratinjau, dan aksi logo yang belum tersimpan agar dapat diperbaiki/dicoba ulang. Data publik serta pengaturan tersimpan sebelumnya tetap berlaku.
- **401** — arahkan ke alur login yang sudah ada. **403** — tampilkan akses ditolak tanpa membuka data form. Gangguan jaringan atau error tak terduga menampilkan **Perubahan belum tersimpan. Coba lagi.** tanpa membuang input.

Gunakan tombol semantik, urutan fokus dari nama → logo → WhatsApp → email → aksi, indikator fokus yang terlihat, dan umumkan status memuat/berhasil/gagal melalui live region. Pesan validasi dihubungkan ke kontrol terkait. Dialog konfirmasi penghapusan dapat diselesaikan dengan keyboard; fokus kembali ke tombol pemicu setelah konfirmasi atau batal.

## Skenario browser

Skenario berikut dapat diulang pada browser dengan backend dan fixture Store Settings. Gunakan URL tenant A dan tenant B yang dipetakan; jangan menyimpulkan keberhasilan hanya dari state lokal form.

| Kondisi | Aksi | Hasil |
| --- | --- | --- |
| Admin Tenant A dengan `store_settings.manage` belum pernah menyimpan pengaturan (SS-AT-01) | Buka `/admin/store-settings` pada URL A | Form memuat nama provisioning sebagai petunjuk, nama tampilan/kontak kosong, dan placeholder logo. Tidak ada kanal kontak di halaman publik; nama provisioning tampil di daftar kosong, daftar terbit, dan detail. |
| Form A termuat; nama dan kedua kontak belum disimpan (SS-AT-02) | Isi nama `Kopi Pagi`, WhatsApp `+6281234567890`, email `kopi@example.test`, lalu simpan | Tombol menampilkan status menyimpan dan hanya satu submit dilakukan. Setelah sukses, nilai respons tetap terisi. Baca ulang admin serta buka daftar dan detail A: nama `Kopi Pagi` dan tautan WhatsApp/email sesuai nilai tersimpan tampil. |
| Form A memiliki nama, WhatsApp, dan email tersimpan (SS-AT-02) | Kosongkan nama dan email, lalu simpan; sesudah sukses kosongkan WhatsApp dan simpan lagi | Setelah simpan pertama, daftar/detail memakai nama provisioning dan hanya tautan WhatsApp terlihat. Setelah simpan kedua, bagian kontak menghilang dari daftar/detail. |
| Tenant A memiliki logo aktif (SS-AT-03) | Ubah teks saja dan simpan dengan logo **Pertahankan**; baca ulang lalu buka daftar/detail | `KEEP` tidak mengubah URL logo aktif. Gambar yang sama tetap tampil bersama nama toko di form dan storefront. |
| Belum ada logo atau logo lama aktif; fixture memiliki PNG/JPEG/WebP valid hingga 2 MiB (SS-AT-03) | Pilih file melalui **Pilih logo**, periksa pratinjau, simpan; kemudian pilih file valid baru dan simpan penggantian | `REPLACE` mengirim satu file. Respons memperbarui pratinjau/URL; daftar dan detail menampilkan logo baru. URL yang digantikan menghasilkan `404`. |
| Logo sudah disimpan pada direktori lokal yang sama (SS-AT-03) | Restart backend, buka ulang form dan storefront A | Form mengembalikan URL logo tersimpan dan gambar tetap termuat pada daftar serta detail. |
| Logo aktif tersedia (SS-AT-03) | Pilih **Hapus logo saat ini**, konfirmasi, simpan | Sebelum konfirmasi aksi dapat dibatalkan. Setelah sukses, form menunjukkan placeholder, storefront menampilkan nama tanpa gambar, dan URL logo lama menghasilkan `404`. |
| Admin sedang memilih file baru atau menghapus logo, lalu hendak membatalkan | Gunakan **Batalkan pilihan**, **Urungkan hapus**, atau **Batalkan perubahan** | Aksi kembali ke `KEEP` untuk logo tersimpan; seluruh form kembali ke nilai terakhir yang berhasil disimpan dan tidak ada mutasi API. |
| Form memiliki perubahan sah dan file salah format/isi atau di atas 2 MiB (SS-AT-04) | Coba simpan, masing-masing dengan berkas non-gambar dan gambar >2 MiB | UI menandai file; jika request mencapai server, respons `400` atau `413` ditampilkan. Input/nilai sebelumnya tetap ada; baca ulang admin dan storefront membuktikan nama, kontak, serta logo tersimpan lama tidak berubah. |
| Form memiliki perubahan sah tetapi WhatsApp/email tidak valid (SS-AT-04) | Simpan | Error kontak ditampilkan dekat field terkait. Input tidak hilang dan data sebelumnya tetap terlihat setelah dibaca ulang. |
| Penyimpanan file baru atau transaksi database gagal (SS-AT-04) | Simpan perubahan nama/kontak bersama `REPLACE` | Form mempertahankan input dan pilihan file agar dapat dicoba ulang. Nilai dan logo publik lama tetap aktif; tidak ada pesan yang memuat lokasi file. |
| Sesi tidak ada, akun tanpa izin/platform, atau sesi A membuka URL B (SS-AT-05) | Buka halaman dan coba simpan bila form dapat diakses | Tanpa sesi diarahkan ke login/401; akun tanpa izin/platform dan pasangan A→B mendapat akses ditolak/403. Tidak ada data lintas tenant dimuat atau berubah. |
| A dan B memiliki nama, kontak, logo, dan produk berbeda (SS-AT-06) | Ubah identitas A; buka daftar dan detail A serta B; coba akses ID logo A melalui URL B | A menampilkan identitas terbaru; B tetap menampilkan identitas dan produk B. Logo A pada URL B atau URL toko yang tidak terpetakan menghasilkan `404`. |
| Pengunjung membuka daftar/detail dengan logo aktif yang file-nya tidak tersedia (SS-AT-03) | Muat ulang halaman publik | Gambar tidak tampil, tetapi nama toko tetap terlihat. |

## Dependensi dan batas rancangan

- Kontrak API, batas validasi, status HTTP, dan kepemilikan data tetap ditentukan oleh [spec](../specs/store-settings.md#akses-dan-kepemilikan) serta [tiket 01](../tickets/store-settings/01-nama-dan-kontak-publik.md) dan [tiket 02](../tickets/store-settings/02-logo-toko.md); rancangan tidak memperluasnya.
- Gunakan layout, komponen, dan token tema Tenant Admin yang sudah ada. Implementasi dapat mengikuti pola form penuh halaman detail produk.
- Lokasi penyimpanan file produksi dan layanan eksternal tetap di luar cakupan Store Settings.
