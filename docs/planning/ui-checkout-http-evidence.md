# UI-CHECKOUT · Bukti HTTP pendukung

Checkout tamu, konfirmasi, dan pemulihan keranjang diverifikasi pada branch child `jonathan/checkout-http-walrus` dengan basis `b99d3e4` (`origin/dev_orca`). Lingkungan uji menggunakan Java 25, backend child di `http://localhost:18143` (PID 17708), dan PostgreSQL 16 di `127.0.0.1:15443` dengan basis data `dagantara_cart_fixture_checkout_ui` dan akun `dagantara_app`. `/actuator/health` dan `/actuator/health/db` mengembalikan `UP`. Fixture memuat dua tenant dengan asal, tarif, dan rekening masing-masing. Bukti ini melengkapi pemeriksaan backend pada [desain Checkout](../design-notes/storefront-checkout-ui.md#skenario-penerimaan-implementasi) dan [spesifikasi Checkout](../specs/checkout-management.md#testing-decisions).

## Hasil run ini

| Kriteria | Hasil HTTP dan keadaan akhir | Laporan HTML |
| --- | --- | --- |
| Smoke | Lulus, 1 request dan 2 tes. API health mengembalikan 200 dan `UP`. | [Smoke](http://127.0.0.1:9323/ui-checkout-http-20261219/smoke.html) |
| CHK-AT-01 | Lulus, 9 request dan 9 tes. Checkout dua varian, tarif nol, kontak dan alamat opsional, pesanan menunggu pembayaran, tenggat 24 jam, akses Order, tagihan Payment, replay, serta penolakan beda payload dan lintas tenant. `verify.sql` lulus dan mengonfirmasi satu Order, Payment, attempt, Cart diproses, dan reservasi aktif berisi dua baris dengan total tiga unit. | [Checkout dan verifikasi SQL](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-01.html) |
| CHK-AT-02 | Lulus, 10 tes. Submit tanpa cookie mendapat 404; Cart kosong yang benar-benar tersimpan mendapat 409 `CART_EMPTY`. Tujuh isian wajib diuji masing-masing dengan string kosong dan spasi. Semua mendapat 400 dan menamai field terkait. Tujuan null dan email invalid ditolak. Email kosong diterima dan tersimpan sebagai nilai kosong di Order. Snapshot hitungan transaksi dan status Cart tetap sama pada penolakan. | [Validasi submit](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-02.html) |
| CHK-AT-03 | Lulus, 4 tes. Setelah quote sah, tujuan tanpa tarif, asal dengan detail tidak lengkap, dan rekening dengan nama bank tidak lengkap diuji bergantian. Quote dan submit mendapat 409 `SHIPPING_UNAVAILABLE` untuk dua kasus Shipping dan 409 `TRANSFER_INSTRUCTIONS_MISSING` untuk kasus Payment. Order, Payment, attempt, reservasi, dan status Cart tetap sama. Quote kembali tersedia setelah konfigurasi dipulihkan. | [Prasyarat Shipping dan Payment](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-03.html) |
| CHK-AT-04 | Lulus, 3 tes. Penggantian varian dengan harga sama dan perubahan asal dengan ongkir sama diuji berurutan. Keduanya mengembalikan 409 `CONFIRMATION_STALE` dan fingerprint baru dengan total yang sama. Belum ada hasil transaksi sebelum submit eksplisit. Order hasil konfirmasi menyimpan varian baru; PostgreSQL mengonfirmasi snapshot asal baru. | [Konfirmasi ulang dengan total tetap](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-04.html) |
| CHK-AT-05 / CART-AT-06 | Lulus, 3 tes tambahan. Produk menjadi Draft dan varian 500 g ditarik pada dua Cart yang masing-masing memiliki dua item. Submit lama mendapat 409 `CART_ITEMS_UNAVAILABLE` dengan identitas satu item dan alasan `UNAVAILABLE`. Kedua penolakan mempertahankan dua item, Cart aktif, dan hitungan transaksi. Checkout berhasil setelah item Draft dihapus atau varian dipulihkan. | [Perubahan publikasi dan varian](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-05.html) |
| CHK-AT-06 | Penolakan akses lintas tenant terverifikasi kembali pada CHK-AT-01. GET privat dengan token dan tanpa cookie Cart berhasil pada CHK-AT-07, sedangkan GET tanpa token mendapat 404 `ORDER_NOT_FOUND`. Bukti identitas dua Order dengan nomor HP sama berasal dari CM-AT-03 di bawah. | [Akses privat dalam replay](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-07-final.html) |
| CHK-AT-07 | Lulus, 3 tes. Setelah commit, fixture mengubah harga, tarif, asal, dan tiga nilai instruksi bank. Replay mengirim payload dan kunci semula langsung ke submit, mengembalikan hasil lengkap yang sama, termasuk akses, snapshot, dan tenggat. GET Order dan Payment mempertahankan tagihan lama; PostgreSQL mengonfirmasi asal lama. Isi berbeda pada kunci yang sama mendapat 409 `IDEMPOTENCY_CONFLICT` tanpa attempt tambahan. Cart baru membuat Order dengan konfigurasi terbaru. | [Replay setelah perubahan konfigurasi](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-07-final.html) |
| CHK-AT-08 | Lulus, 3 tes tambahan. Trigger fixture menurunkan saldo item kedua setelah INSERT Order agar validasi keranjang sudah lewat ketika penahanan gagal. Submit mendapat 409 `INSUFFICIENT_STOCK`; saldo, Order, alamat, baris item, Payment, attempt, reservasi, dan Cart kembali ke keadaan sebelum submit. Setelah trigger dilepas, dua submit serentak dengan kunci berbeda mendapat 200 dan 409 `CART_ALREADY_PROCESSED`, dengan satu Order, Payment, attempt, Cart diproses, dan satu reservasi berisi dua baris. | [Rollback dan kunci serentak](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-08.html) |

Exit code setiap run terarah yang lulus adalah `0`. Untuk enam skenario tambahan, satu request Bruno menjalankan alur HTTP dalam script fixture dan melaporkan hasil per pemeriksaan. Jumlah request pada ringkasan Bruno menghitung request penutup ke health; panggilan HTTP dari script diperiksa pada tahap setup, aksi, dan pemulihan. Status, kode error, dan nilai bisnis diperiksa sebelum script melaporkan pemeriksaan selesai.

Run pertama CHK-AT-07 memakai ekspektasi `NOT_FOUND` untuk Order tanpa token dan berhenti pada langkah tersebut. Kontrak Order menggunakan `ORDER_NOT_FOUND`; ekspektasi diperbaiki dan run berikutnya lulus. Run pertama sudah membuat pesanan awal sebelum assertion berhenti. Pemeriksaan rerun menghitung perubahan dari keadaan awal setiap kasus. [Laporan percobaan pertama](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-07.html)

### Koleksi Bruno penuh

`bru run --env Local` dengan override backend child selesai dengan exit code `1`. Dari 559 request, 57 lulus dan 502 gagal, dengan 64/472 tes lulus. Perintah ini dijalankan setelah skenario terarah pada basis data yang sama. Koleksi mencakup suite yang memerlukan akun platform dan staf, token Order, dan fixture modul masing-masing. Kredensial dan fixture tersebut tidak dimuat pada run Checkout. CLI mencatat 95 error pre-request, termasuk kredensial admin dan referensi pesanan Shipping yang belum disiapkan. Run gabungan juga memakai kembali Cart dan stok yang telah dimutasi. Hasil per skenario Checkout menggunakan run terarah dan SQL di atas. [Laporan koleksi penuh](http://127.0.0.1:9323/ui-checkout-http-20261219/full.html)

## Bukti penerimaan terdahulu

| Kriteria desain | Bukti TX-AT / CUS-AT yang dipakai |
| --- | --- |
| CHK-AT-01 | CM-AT-01 membuktikan pesanan tanpa akun dengan kontak tamu. IG-03 `OrderMigrationPostgresTest` mencakup reservasi, kedaluwarsa, komit, dan lepas. Pengujian tenggat dengan waktu terkendali diambil dari bukti PostgreSQL tersebut. |
| CHK-AT-02 dan CHK-AT-06 | CM-AT-02 memakai tenant B yang sudah punya konfigurasi dan membuktikan Cart A ditolak tanpa Order maupun attempt lintas tenant. CM-AT-03 membuktikan dua snapshot nama pada nomor HP yang sama serta penolakan penggunaan token Order pertama pada Order kedua. |
| CHK-AT-04 | IG-04 membuktikan perubahan harga dan tarif setelah quote, penolakan fingerprint lama, konfirmasi baru, dan tagihan snapshot setelah konfigurasi berubah lagi. |
| CHK-AT-05 / CART-AT-06 | TX-AT CART-AT-06 membuktikan stok turun setelah quote, status Cart dan attempt tetap, kuantitas disesuaikan, dan submit berhasil. |
| CHK-AT-08 | IG-03 membuktikan dua Cart bersaing untuk unit terakhir dan tepat satu reservasi tercatat. IG-05 membuktikan dua submit serentak dengan kunci sama mengembalikan Order yang sama, dengan satu attempt dan satu reservasi. Bukti satu Cart multi-item pada tahap penahanan berasal dari run CHK-AT-08 di atas. |

Bukti historis ini dicatat terpisah dari run lokal kali ini. [Rincian bukti TX-AT dan CUS-AT](tx-cus-acceptance-evidence.md#per-scenario-results)

## Langkah ulang dan batas fixture

1. Jalankan `create-database.ps1 -StateName Dagantara-UI-Checkout -Port 15443` sesuai [skill PostgreSQL](../../.agents/skills/create-postgres-database/SKILL.md). Buat basis data Checkout baru dengan owner `dagantara_app`, memakai kredensial admin lokal dari instance tersebut. Gunakan nama `dagantara_cart_fixture_checkout_<suffix>` dengan suffix alfanumerik huruf kecil. Terapkan migrasi 01–18, `cart-management/fixture.sql`, lalu `checkout-management/fixture.sql`. [Penyiapan Checkout](../../bruno/checkout-management/README.md)
2. Muat `db-app.credential.xml` di `%LOCALAPPDATA%/Dagantara-UI-Checkout` melalui `Import-Clixml`. Gunakan hasilnya untuk `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `PGUSER`, dan `PGPASSWORD` di proses yang sesuai. Arahkan `SPRING_DATASOURCE_URL` dan `PGDATABASE` ke fixture, dan set `PGHOST=127.0.0.1`, `PGPORT=15443`, `CART_PSQL` ke path `psql.exe`. Buat secret JWT lokal di proses backend, tetapkan `APP_PLATFORM_HOST=localhost`, `SERVER_ADDRESS=127.0.0.1` dan `MANAGEMENT_ENDPOINT_HEALTH_SHOW_COMPONENTS=always`. Jalankan `& ./.agents/skills/spring-boot-run/scripts/run-backend.ps1 -Foreground -Port 18143` dan cek kedua endpoint health.
3. Jalankan dari `bruno/` dengan Bruno CLI 4.4.0. CLI global belum tersedia pada host ini, sehingga perintah menggunakan `npm exec --yes --package=@usebruno/cli -- bru`. Siapkan direktori laporan di luar repo.

```powershell
$reportDir = Join-Path $env:TEMP 'Dagantara/Bruno-Reports/ui-checkout-http-20261219'
New-Item -ItemType Directory -Force -Path $reportDir | Out-Null
$common = @('--env', 'Local', '--env-var', 'baseUrl=http://localhost:18143',
  '--sandbox', 'developer', '--reporter-skip-all-headers', '--reporter-skip-body')

npm exec --yes --package=@usebruno/cli -- bru run smoke @common --bail --reporter-html (Join-Path $reportDir 'smoke.html')
npm exec --yes --package=@usebruno/cli -- bru run checkout-management/CHK-AT-01-submit-and-replay @common --bail --reporter-html (Join-Path $reportDir 'chk-at-01.html')
& $env:CART_PSQL -X -q -w -v ON_ERROR_STOP=1 -f checkout-management/verify.sql

$scenarios = [ordered]@{
  'chk-at-02' = 'CHK-AT-02-required-fields'
  'chk-at-03' = 'CHK-AT-03-missing-configuration'
  'chk-at-05' = 'CHK-AT-05-publication'
  'chk-at-04' = 'CHK-AT-04-same-total'
  'chk-at-07-final' = 'CHK-AT-07-configuration-replay'
  'chk-at-08' = 'CHK-AT-08-atomicity'
}
foreach ($name in $scenarios.Keys) {
  npm exec --yes --package=@usebruno/cli -- bru run "checkout-management/$($scenarios[$name])" @common --bail --reporter-html (Join-Path $reportDir "$name.html")
}

npm exec --yes --package=@usebruno/cli -- bru run @common --reporter-html (Join-Path $reportDir 'full.html')
```

Baseline dan `verify.sql` memakai hitungan absolut pada basis data baru. Jalankan CHK-AT-05 sebelum CHK-AT-04 karena uji tarik varian memerlukan varian 500 g tanpa riwayat reservasi. Konfigurasi, publikasi, varian, dan trigger dipulihkan pada akhir kasus. Run sukses menahan stok fixture. Siapkan ulang fixture jika proses terputus atau stok uji sudah terpakai. Pengujian CHK-AT-03 memakai tab untuk memodelkan data konfigurasi tidak lengkap yang dapat lolos dari pemeriksaan spasi PostgreSQL. Pengujian CHK-AT-08 menyuntikkan perubahan saldo selama transaksi hanya pada database fixture. Bukti interaksi browser, cookie di dua bentuk URL toko, dan pemulihan respons pada UI mengikuti penerimaan Storefront.

Laporan HTML disimpan tanpa header serta body request dan response di luar repository. Seluruh tautan laporan run ini mengembalikan HTTP 200 melalui server laporan lokal `127.0.0.1:9323`. Pemeriksaan isi tidak menemukan nilai kontak, cookie Cart, atau bearer token fixture.
