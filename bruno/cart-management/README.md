# Penerimaan API Cart Management

Koleksi ini memverifikasi [CART-AT-01 sampai CART-AT-05](../../docs/specs/cart-management.md#testing-decisions) melalui API Storefront tanpa login. CART-AT-06 dicatat pada [TX-AT](../../docs/planning/progress.md#checkout-management).

## Menyiapkan fixture

1. Siapkan database PostgreSQL uji kosong bernama `dagantara_cart_fixture` atau `dagantara_cart_fixture_<suffix>`. Setel `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, dan kredensial lokal bila diperlukan. Pastikan `psql` tersedia di PATH atau setel `CART_PSQL` ke path executable.
2. Dari root repository, terapkan migrasi dan muat data uji.

   ```powershell
   $env:PGCLIENTENCODING = 'UTF8'
   $psql = if ($env:CART_PSQL) { $env:CART_PSQL } else { 'psql' }

   foreach ($migration in (Get-ChildItem backend/src/main/resources/db/[0-9]*.sql | Sort-Object Name)) {
       & $psql -X -v ON_ERROR_STOP=1 -f $migration.FullName
       if ($LASTEXITCODE -ne 0) { throw "Migrasi gagal pada $($migration.Name)" }
   }
   & $psql -X -v ON_ERROR_STOP=1 -f bruno/cart-management/fixture.sql
   if ($LASTEXITCODE -ne 0) { throw 'Fixture Cart gagal dimuat' }
   ```

3. Jalankan backend dari branch yang diuji dengan database fixture yang sama dan `APP_PLATFORM_HOST=localhost`. Fixture memetakan Toko Kopi Gayo ke `localhost/cart-gayo` dan Toko B ke `localhost/cart-toko-b` serta `127.0.0.1` tanpa prefiks. Gunakan `localhost` pada `baseUrl`.
4. Dari `bruno/`, jalankan smoke dan tiap folder skenario secara berurutan. Pertahankan cookie jar Bruno agar penanda toko dikirim mengikuti path. Skrip pre-request menggunakan `psql` untuk menyiapkan umur keranjang, saldo, publikasi, dan varian fixture saat diperlukan.

   ```powershell
   $reportDir = Join-Path $env:TEMP ('Dagantara/Bruno-Reports/cart-api-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
   New-Item -ItemType Directory -Path $reportDir -Force | Out-Null
   $options = @('--env', 'Local', '--bail', '--noproxy', '--sandbox', 'developer',
       '--reporter-skip-all-headers', '--reporter-skip-body')
   # Jika memakai port lain, tambahkan --env-var baseUrl=http://localhost:<port> pada $options.

   bru run smoke @options --reporter-html (Join-Path $reportDir 'smoke.html')
   if ($LASTEXITCODE -ne 0) { throw 'Smoke test gagal' }

   foreach ($scenario in (Get-ChildItem cart-management/CART-AT-* -Directory | Sort-Object Name)) {
       bru run "cart-management/$($scenario.Name)" @options --reporter-html (Join-Path $reportDir "$($scenario.Name).html")
       if ($LASTEXITCODE -ne 0) { throw "Skenario gagal pada $($scenario.Name)" }
   }
   ```

Setiap folder dapat dijalankan sendiri setelah fixture dimuat. Untuk memeriksa atribut `Secure`, gunakan backend HTTPS dengan sertifikat lokal untuk `localhost` dan `127.0.0.1`, lalu jalankan CART-AT-01 dan CART-AT-02 dengan `--env-var baseUrl=https://localhost:<port> --cacert <sertifikat-pem>`. Hapus database fixture setelah selesai menggunakannya.

## Hasil verifikasi

CART-API diverifikasi secara lokal dengan Java 25, PostgreSQL 16.3 dan Bruno CLI 4.3.0. Smoke lulus dengan dua tes. Kelima skenario lulus dengan total 47 request pada HTTP. CART-AT-01 dan CART-AT-02 juga lulus pada HTTPS dengan 18 request.

| Skenario | Hasil | Bukti |
| --- | --- | --- |
| [CART-AT-01](CART-AT-01-lanjutkan-keranjang/) | Lulus · 4 request | Cookie persisten mengikuti prefiks toko. Penanda yang sama membuka kembali dua bungkus setelah waktu perubahan dimundurkan delapan hari. Klien baru melihat keranjang kosong. Alamat tak terpetakan memberi `404`. |
| [CART-AT-02](CART-AT-02-isolasi-toko/) | Lulus · 14 request | Dua prefiks pada hostname yang sama memiliki keranjang mandiri. Replay penanda asal pada Toko B gagal membaca, mengubah, atau menghapus item asal dan tidak mengungkap stok. Mutasi lintas origin ditolak. Alamat domain langsung memakai cookie pada path root. |
| [CART-AT-03](CART-AT-03-validasi-jumlah/) | Lulus · 11 request | Stok dua menghasilkan `409` dengan `availableQuantity: 2` saat diminta tiga. Jumlah awal tetap satu hingga perubahan ke dua berhasil. Enam input tidak valid memberi `400` dan jumlah tetap dua. |
| [CART-AT-04](CART-AT-04-stok-terkini/) | Lulus · 6 request | Perubahan stok dari 10 ke enam, satu, dan nol terbaca sambil mempertahankan jumlah dua. Setelah stok menjadi satu dan pilihan dikurangi menjadi satu, status kembali `AVAILABLE`. |
| [CART-AT-05](CART-AT-05-pilihan-ditarik/) | Lulus · 12 request | Produk Draft dan varian yang hilang mempertahankan ID, label, dan jumlah dengan status `UNAVAILABLE`. Penambahan ditolak, item Draft dapat dikurangi serta dihapus, dan UUID varian yang dipulihkan kembali `AVAILABLE`. |

Dari `backend/`, `.\mvnw.cmd -B -ntp package` lulus dengan 34 tes Spring Boot pada PostgreSQL. Migrasi 01–13 berhasil pada database fixture yang baru.
