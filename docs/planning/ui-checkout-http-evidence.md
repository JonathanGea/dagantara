# UI-CHECKOUT · Bukti HTTP pendukung

Checkout tamu, konfirmasi, dan pemulihan keranjang diverifikasi pada branch child `jonathan/checkout-http-walrus` dengan basis `b99d3e4` (`origin/dev_orca`). Verifikasi ulang setelah review `2eb604c` memakai Java 25, backend child di `http://localhost:18143`, serta PostgreSQL 16 di `127.0.0.1:15443` dengan akun `dagantara_app`. Database baru `dagantara_cart_fixture_checkout_recur` dipakai untuk smoke dan suite Checkout, sedangkan `dagantara_cart_fixture_checkout_verify` dipakai untuk baseline SQL. `/actuator/health` dan `/actuator/health/db` mengembalikan `UP`. Fixture memuat dua tenant dengan asal, tarif, dan rekening masing-masing. Bukti ini melengkapi pemeriksaan backend pada [desain Checkout](../design-notes/storefront-checkout-ui.md#skenario-penerimaan-implementasi) dan [spesifikasi Checkout](../specs/checkout-management.md#testing-decisions).

## Hasil verifikasi ulang

| Kriteria | Hasil HTTP dan keadaan akhir |
| --- | --- |
| Smoke | Lulus, 1 request dan 2 tes. API health mengembalikan 200 dan `UP`. |
| CHK-AT-01 | Lulus, 9 request dan 9 tes. Checkout dua varian, tarif nol, kontak dan alamat opsional, pesanan menunggu pembayaran, tenggat 24 jam, akses Order, tagihan Payment, replay, serta penolakan beda payload dan lintas tenant. `verify.sql` lulus dan mengonfirmasi satu Order, Payment, attempt, Cart diproses, dan reservasi aktif berisi dua baris dengan total tiga unit. |
| CHK-AT-02 | Lulus, 10 tes. Submit tanpa cookie mendapat 404; Cart kosong yang benar-benar tersimpan mendapat 409 `CART_EMPTY`. Tujuh isian wajib diuji masing-masing dengan string kosong dan spasi. Semua mendapat 400 dan menamai field terkait. Tujuan null dan email invalid ditolak. Order menerima Checkout dengan email opsional yang kosong. Snapshot hitungan transaksi dan status Cart tetap sama pada penolakan. |
| CHK-AT-03 | Lulus, 4 tes. Setelah quote sah, tujuan tanpa tarif, asal dengan detail tidak lengkap, dan rekening dengan nama bank tidak lengkap diuji bergantian. Quote dan submit mendapat 409 `SHIPPING_UNAVAILABLE` untuk dua kasus Shipping dan 409 `TRANSFER_INSTRUCTIONS_MISSING` untuk kasus Payment. Order, Payment, attempt, reservasi, dan status Cart tetap sama. Quote kembali tersedia setelah konfigurasi dipulihkan. |
| CHK-AT-04 | Lulus, 3 tes. Penggantian varian dengan harga sama dan perubahan asal dengan ongkir sama diuji berurutan. Keduanya mengembalikan 409 `CONFIRMATION_STALE` dan fingerprint baru dengan total yang sama. Belum ada hasil transaksi sebelum submit eksplisit. Order hasil konfirmasi menyimpan varian baru; PostgreSQL mengonfirmasi snapshot asal baru. |
| CHK-AT-05 / CART-AT-06 | Lulus, 3 tes tambahan. Produk menjadi Draft dan varian fixture 750 g ditarik pada dua Cart yang masing-masing memiliki dua item. Submit lama mendapat 409 `CART_ITEMS_UNAVAILABLE` dengan identitas satu item dan alasan `UNAVAILABLE`. Kedua penolakan mempertahankan dua item, Cart aktif, dan hitungan transaksi. Checkout berhasil setelah item Draft dihapus atau varian dipulihkan. |
| CHK-AT-06 | Penolakan akses lintas tenant terverifikasi kembali pada CHK-AT-01. GET privat dengan token dan tanpa cookie Cart berhasil pada CHK-AT-07, sedangkan GET tanpa token mendapat 404 `ORDER_NOT_FOUND`. Bukti identitas dua Order dengan nomor HP sama berasal dari CM-AT-03 di bawah. |
| CHK-AT-07 | Lulus, 3 tes. Setelah commit, fixture mengubah harga, tarif, asal, dan tiga nilai instruksi bank. Replay mengirim payload dan kunci semula langsung ke submit, mengembalikan hasil lengkap yang sama, termasuk akses, snapshot, dan tenggat. GET Order dan Payment mempertahankan tagihan lama; PostgreSQL mengonfirmasi asal lama. Isi berbeda pada kunci yang sama mendapat 409 `IDEMPOTENCY_CONFLICT` tanpa attempt tambahan. Cart baru membuat Order dengan konfigurasi terbaru. |
| CHK-AT-08 | Lulus, 3 tes tambahan. Trigger fixture menurunkan saldo item kedua setelah INSERT Order agar validasi keranjang sudah lewat ketika penahanan gagal. Submit mendapat 409 `INSUFFICIENT_STOCK`; saldo, Order, alamat, baris item, Payment, attempt, reservasi, dan Cart kembali ke keadaan sebelum submit. Setelah trigger dilepas, dua submit serentak dengan kunci berbeda mendapat 200 dan 409 `CART_ALREADY_PROCESSED`, dengan satu Order, Payment, attempt, Cart diproses, dan satu reservasi berisi dua baris. |

Smoke lulus dengan 1 request dan 2 tes. Suite rekursif lulus dengan 15 request dan 35 tes dalam urutan folder standar, termasuk CHK-AT-04 sebelum CHK-AT-05. Baseline terpisah lulus dengan 9 request, 9 tes, dan `verify.sql`. Ketiga run Bruno dan SQL selesai dengan exit code `0`. Setelah suite rekursif, query PostgreSQL pada `inventory_stock_reservation_lines` mengonfirmasi masing-masing satu baris reservasi dan satu unit untuk varian 500 g dan 750 g. [Smoke](http://127.0.0.1:9323/ui-checkout-http-20261221/smoke.html) · [Suite Checkout rekursif](http://127.0.0.1:9323/ui-checkout-http-20261221/checkout-suite.html) · [Baseline CHK-AT-01](http://127.0.0.1:9323/ui-checkout-http-20261221/baseline.html)

Untuk enam skenario tambahan, satu request Bruno menjalankan alur HTTP dalam script fixture dan melaporkan hasil per pemeriksaan. Ringkasan Bruno menghitung request penutup ke health. Script memeriksa status, kode error, dan nilai bisnis untuk panggilan HTTP saat setup, aksi, dan pemulihan.

Run pertama CHK-AT-07 memakai ekspektasi `NOT_FOUND` untuk Order tanpa token dan berhenti pada langkah tersebut. Kontrak Order menggunakan `ORDER_NOT_FOUND`; ekspektasi diperbaiki dan run berikutnya lulus. Run pertama sudah membuat pesanan awal sebelum assertion berhenti. Pemeriksaan rerun menghitung perubahan dari keadaan awal setiap kasus. [Laporan percobaan pertama](http://127.0.0.1:9323/ui-checkout-http-20261219/chk-at-07.html)

### Run koleksi Bruno penuh sebelumnya

`bru run --env Local` pada 19 Desember 2026 selesai dengan exit code `1`. Dari 559 request, 57 lulus, 407 gagal, dan 95 mengalami error, dengan 64/472 tes lulus. Error mencakup CHK-AT-02, CHK-AT-05, CHK-AT-07, dan CHK-AT-08. Run ini memakai kembali Cart dan stok yang telah dimutasi oleh skenario terarah. Suite modul lain juga memerlukan akun platform dan staf, token Order, serta fixture masing-masing. Koleksi penuh dicatat di sini sebagai hasil historis. Verifikasi ulang memakai basis data Checkout baru dan hanya menjalankan koleksi Checkout serta smoke. [Laporan koleksi penuh](http://127.0.0.1:9323/ui-checkout-http-20261219/full.html)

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
3. Jalankan dari `bruno/` dengan Bruno CLI 4.4.0. CLI global belum tersedia pada host ini, sehingga perintah memakai `npm exec --yes --package=@usebruno/cli -- bru`. [Perintah dan penyiapan suite](../../bruno/checkout-management/README.md)

```powershell
$reportDir = Join-Path $env:TEMP 'Dagantara/Bruno-Reports/ui-checkout-http-20261221'
New-Item -ItemType Directory -Force -Path $reportDir | Out-Null
$common = @('--env', 'Local', '--env-var', 'baseUrl=http://localhost:18143',
  '--sandbox', 'developer', '--reporter-skip-all-headers', '--reporter-skip-body')

npm exec --yes --package=@usebruno/cli -- bru run smoke @common --reporter-html (Join-Path $reportDir 'smoke.html')
npm exec --yes --package=@usebruno/cli -- bru run checkout-management -r @common --reporter-html (Join-Path $reportDir 'checkout-suite.html')
```

4. Arahkan backend dan `PGDATABASE` ke basis data baseline baru, lalu jalankan CHK-AT-01 dan SQL segera setelahnya.

```powershell
npm exec --yes --package=@usebruno/cli -- bru run checkout-management/CHK-AT-01-submit-and-replay @common --bail --reporter-html (Join-Path $reportDir 'baseline.html')
if ($LASTEXITCODE) { throw 'CHK-AT-01 failed' }
& $env:CART_PSQL -X -q -w -v ON_ERROR_STOP=1 -f checkout-management/verify.sql
```

`verify.sql` memakai hitungan absolut dan dijalankan segera setelah CHK-AT-01 pada basis data baseline. Pada suite rekursif, CHK-AT-04 menyimpan riwayat reservasi varian 500 g dan CHK-AT-05 menarik varian fixture 750 g sendiri. Konfigurasi, publikasi, varian, dan trigger dipulihkan pada akhir kasus. Run sukses menahan stok fixture. Siapkan basis data fixture baru untuk setiap run. Pengujian CHK-AT-03 memakai tab untuk memodelkan data konfigurasi tidak lengkap yang dapat lolos dari pemeriksaan spasi PostgreSQL. Pengujian CHK-AT-08 menyuntikkan perubahan saldo selama transaksi hanya pada database fixture. Bukti interaksi browser, cookie di dua bentuk URL toko, dan pemulihan respons pada UI mengikuti penerimaan Storefront.

Laporan HTML disimpan tanpa header serta body request dan response di luar repository. Seluruh tautan laporan run ini mengembalikan HTTP 200 melalui server laporan lokal `127.0.0.1:9323`. Pemeriksaan isi tidak menemukan nilai kontak, cookie Cart, atau bearer token fixture.
