# UI-ORDER · Bukti penerimaan Tenant Admin

Cakupan `ORD-AT-06` pada branch `jonathan/order-staff-walrus`, berbasis `0d32c6b` dari `origin/dev_orca`. Staf dengan `orders.read` dapat membaca daftar, detail, dan riwayat pada konteks toko yang aktif. Bagian Pembayaran dan Pengiriman menampilkan ringkasan dari `OrderView`. [Desain UI-ORDER](../design-notes/order-ui.md#tenant-admin) · [ORD-01–04](../specs/order-management.md#implementation-decisions) · [Bukti UI-TA-ACCESS](progress-prompts.md#bukti-ui-ta-access)

## Lingkungan

- Browser Orca memakai profil terisolasi **Dagantara Order Staff**. Setiap perintah untuk satu tab memakai `--page` dengan `browserPageId` profil tersebut. Uji pada 320, 390, dan 1280 CSS px.
- Tenant Admin menyajikan hasil build produksi pada port `4345`. Backend Spring Boot port `18145` memakai Java 25 dan database `dagantara` dalam instance PostgreSQL 16 `Dagantara-Order-Staff` di port `15445`. Health mengembalikan HTTP 200 dan `UP`.
- `npm run build:tenant-admin` lulus pada 22 Desember 2026. Artefak awal sebesar 477,97 kB raw dan 112,72 kB estimasi transfer.
- Bruno memakai backend port `18146` dengan database disposable terpisah `dagantara_order_staff_bru` pada instance yang sama. Database tersebut berisi skema dari migrasi 01–18. Akun, data, dan konfigurasi pengujian browser disiapkan di database browser.
- Halaman lokal untuk mencoba dengan fixture aktif. [Daftar Tenant A berprefiks](http://localhost:4345/tenant-a/admin/pesanan) · [Halaman kedua](http://localhost:4345/tenant-a/admin/pesanan?page=1) · [Daftar Tenant B](http://localhost:4345/tenant-b/admin/pesanan) · [Tenant kosong](http://localhost:4345/tenant-empty/admin/pesanan) · [Tenant A melalui host langsung](http://127.0.0.1:4345/admin/pesanan)

## Hasil browser

| Rujukan | Kondisi → aksi → hasil |
| --- | --- |
| ORD-AT-06 · Navigasi dan pagination | Akun pembaca Tenant A menemukan **Pesanan** di menu dan pencarian. Daftar berisi 23 pesanan A, 20 di halaman pertama dan 3 di halaman kedua. Enter membuka halaman kedua. Reload, Back, dan **Kembali ke pesanan** mempertahankan `?page=1`. Fokus kembali ke nomor pesanan asal. `?page=42` diganti dengan halaman terakhir. |
| ORD-AT-06 · Isolasi | Akun staf tanpa `orders.read` pada daftar dan detail langsung, akun platform pada host bersama, serta sesi A pada URL B ditolak sebelum UI meminta Order. UUID B yang dibuka pada URL A dan UUID yang tidak dikenal menampilkan pesan **Pesanan tidak tersedia** dan tidak membuka detail atau riwayat. Pembacaan di host langsung menggunakan `/api/v1/orders` pada origin yang sama. |
| ORD-AT-06 · Pemeriksaan HTTP tambahan | Sebagai staf dengan `orders.read`, GET riwayat sendiri mengembalikan 200, sedangkan riwayat UUID asing dan tidak dikenal sama-sama 404. GET daftar dengan prefiks tenant lain mengembalikan 403. Ringkasan verifikasi Payment, gambar bukti, dan proyeksi pemenuhan Shipping masing-masing mengembalikan 403. Semua pemeriksaan memakai GET. |
| ORD-AT-06 / AA-AT-06–08 · Perubahan akses | Cabut `orders.read` dari role pembaca ketika respons riwayat asli ditahan di browser. Saat dokumen kembali aktif, pembacaan izin menutup data, menu, dan hasil pencarian. Fokus berpindah ke penolakan. Pelepasan respons tertunda tidak mengembalikan data. Pemulihan izin membuka UUID yang sama. Respons detail asli yang ditahan saat navigasi ke daftar juga diabaikan. Kenaikan `session_version` menghasilkan login pada URL tenant dan UUID semula. |
| ORD-AT-06 · Penolakan Order | Simulasi satu HTTP 403 pada detail ketika API izin tetap memberi `orders.read`. UI menutup detail, memeriksa izin sekali lagi, lalu menunggu **Coba lagi**. Percobaan ulang eksplisit memuat data. |
| ORD-AT-03–06 · Status dan proyeksi | Backend memfinalisasi reservasi fixture yang sudah lewat ketika detail dibaca. Detail tetap **Menunggu Pembayaran** dan **Sedang diperiksa** serta menampilkan **Reservasi kedaluwarsa**. Riwayat menunjukkan pembuatan, penerimaan bukti, lalu kedaluwarsa dengan pelaku dari API. Fixture juga mencakup **Dibayar** dan **Siap Dikirim**, **Dikirim** tanpa resi, **Diterima** dengan resi, **Dibatalkan**, serta **Perlu perbaikan**. Akun pembaca melihat ringkasan pembayaran dan pengiriman. |
| ORD-AT-01 / TX-03 · Snapshot dan presisi | Pesanan baru dari cart, quote, dan submit Checkout aktual menyimpan Rp235.000 dengan ongkir Rp0. Setelah nama produk, tarif, dan rekening tenant diubah, detail staf tetap menampilkan produk dan alamat tersimpan serta tagihan asli. Nominal fixture Rp9.007.199.254.740.993 tampil utuh di daftar, item, dan tagihan detail. |
| ORD-AT-06 · Kosong, gagal, pulih | Tenant kosong menampilkan **Belum ada pesanan** dan detail tanpa event menampilkan **Belum ada riwayat** di ketiga lebar. Gangguan jaringan yang disuntikkan terpisah pada GET daftar, detail, dan riwayat pulih di ketiga lebar. Riwayat gagal mempertahankan detail. Pemulihan izin diuji di desktop. Retry melalui Enter atau Spasi memulihkan target dan fokus. |
| ORD-AT-06 · Tata letak dan keyboard | Tabel tampil di desktop. Pada 320 dan 390 CSS px, daftar tampil sebagai kartu berlabel dan detail satu kolom. Tautan nomor setinggi setidaknya 44 px. Tab, Shift+Tab, dan Enter menavigasikan tautan nomor dan memindahkan fokus ke judul detail. Nama produk, SKU, alamat, dan resi panjang tidak menambah gulir mendatar pada ketiga lebar. |

Gangguan koneksi dan satu HTTP 403 disuntikkan pada Fetch di profil uji. Pembacaan yang sukses, perbandingan akses, dan respons tertunda berasal dari backend Spring Boot. State pemenuhan dan perbaikan bukti disiapkan melalui fixture. Tahap sambungan aksi `UI-PAYMENT` dan `UI-SHIPPING` dikerjakan pada todo masing-masing. [Skenario desain](../design-notes/order-ui.md#skenario-browser-kondisi--aksi--hasil)

Backup browser dipulihkan setelah uji. Pengecekan SQL memastikan jumlah 24 pesanan fixture kembali, izin pembaca tersedia, dan perubahan katalog serta nominal besar sudah dibersihkan. Sesi profil dan tab uji telah ditutup.

## Bruno

Dari `bruno/`, gunakan Bruno CLI 4.4.0 dengan opsi berikut. Run terukur menjalankan `node <bru.js> run` dari instalasi CLI pada cache npm terpisah setelah instalasi dengan `npm exec --yes --package=@usebruno/cli@4.4.0 -- bru --version`.

```powershell
$options = @('--env', 'Local', '--env-var', 'baseUrl=http://localhost:18146',
    '--noproxy', '--sandbox', 'developer', '--reporter-skip-all-headers', '--reporter-skip-body')
bru run smoke @options --reporter-html <direktori-laporan>/smoke.html
bru run order-management -r @options --reporter-html <direktori-laporan>/order-management.html
bru run @options --reporter-html <direktori-laporan>/collection.html
```

| Perintah | Hasil |
| --- | --- |
| `bru run smoke --env Local` | Lulus. Exit 0, 1 request, 2/2 tes. [Laporan HTML](http://127.0.0.1:9345/smoke.html) |
| `bru run order-management -r --env Local` | Lulus. Exit 0, 1 request, 1/1 tes. Folder Order menguji penolakan daftar tanpa autentikasi. [Laporan HTML](http://127.0.0.1:9345/order-management.html) |
| `bru run --env Local` | Gagal. Exit 1, 29/559 request lulus, 530 gagal dan 30/451 tes lulus. Koleksi lintas modul memerlukan fixture, akun, dan variabel skenario yang tidak dimuat pada database disposable ini. [Laporan HTML](http://127.0.0.1:9345/collection.html) |

Laporan menghilangkan header dan body. Ketiga URL laporan lokal mengembalikan HTTP 200. Laporan tersedia pada mesin pengujian selama server loopback berjalan.

## Jalankan ulang

1. Dari root, buat instance uji dengan `& ./.agents/skills/create-postgres-database/scripts/create-database.ps1 -StateName Dagantara-Order-Staff -Port 15445`. Terapkan migrasi bernomor 01–18 ke database browser dengan `psql -X -w -v ON_ERROR_STOP=1 -f <migrasi>`. Gunakan kredensial dari berkas terenkripsi yang dikembalikan skrip.
2. Muat [fixture dasar akses](../../bruno/admin-effective-access/fixture.sql) dengan `UM_TEST_PASSWORD` yang dibuat acak. Tambahkan `orders.read` ke role pembaca A dan pemilik B. Kaitkan akun tanpa izin ke role yang tidak memiliki `orders.read`. Siapkan 23 pesanan A dan satu pesanan B, snapshot tujuan dan item, catatan riwayat, reservasi lewat tenggat, serta satu toko kosong dengan role pembaca. Gunakan tabel dari [migrasi Order](../../backend/src/main/resources/db/16-order-management.sql) dan [migrasi reservasi](../../backend/src/main/resources/db/15-inventory-stock-reservation.sql).
3. Atur `DB_URL=jdbc:postgresql://127.0.0.1:15445/dagantara`, kredensial proses PostgreSQL, signing key acak, dan `APP_PLATFORM_HOST=localhost`. Jalankan `& ./.agents/skills/spring-boot-run/scripts/run-backend.ps1 -Foreground -Port 18145`. Ulangi penerapan migrasi pada database Bruno dan jalankan salinan JAR Spring pada `18146` dengan JDBC ke database Bruno.
4. Dari `frontend/`, jalankan `npm ci --no-audit --no-fund` lalu `npm run build:tenant-admin`. Untuk preview hasil build, atur `$env:PORT='4345'` dan `$env:BACKEND_URL='http://127.0.0.1:18145'`, lalu jalankan `node railway-web.mjs tenant-admin`.
5. Buat profil dengan `orca tab profile create --label "Dagantara Order Staff" --scope isolated --json`. Buka URL daftar dengan `orca tab create --url <URL daftar> --profile <profileId> --json`. Gunakan `--page <browserPageId>` untuk `goto`, `viewport`, `wait`, `snapshot`, `keypress`, dan perintah halaman lain. Isi sandi fixture dengan `fill --value-stdin`. Ulangi skenario tabel di atas dengan lebar 320 dan 390 memakai `--mobile`, lalu 1280 tanpa mode mobile.
6. Untuk mengulangi uji snapshot, adaptasikan [fixture Cart](../../bruno/cart-management/fixture.sql) dan [fixture Checkout](../../bruno/checkout-management/fixture.sql) ke tenant uji. Ikuti urutan tambah dua varian, quote, dan submit pada [CHK-AT-01](../../bruno/checkout-management/CHK-AT-01-submit-and-replay/). Setelah submit, ubah katalog, tarif, dan rekening hanya di database uji lalu buka pesanan melalui Tenant Admin.
7. Untuk mengulang run yang sama di mesin pengujian, skrip sementara dan backup fixture browser tersedia di `%TEMP%/Dagantara-Order-Staff`. Skrip memakai kredensial terenkripsi dan tidak menyimpan bukti akses pembeli. Cadangkan database browser sebelum mengubahnya dengan `pg_dump -Fc`. Pulihkan database browser dengan `pg_restore --clean --if-exists --single-transaction --exit-on-error` dan tutup tab uji ketika selesai.
