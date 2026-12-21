# Penerimaan API Checkout

Gunakan database PostgreSQL uji kosong bernama `dagantara_cart_fixture_checkout` atau `dagantara_cart_fixture_checkout_<suffix>`. Terapkan migrasi bernomor dari `backend/src/main/resources/db/` sesuai urutan, lalu jalankan `cart-management/fixture.sql` dan `checkout-management/fixture.sql` dari koleksi ini. Jalankan backend dari branch yang sama dengan database fixture dan `APP_PLATFORM_HOST=localhost`.

Dari folder `bruno/`, arahkan `PGHOST`, `PGPORT`, `PGDATABASE`, dan `PGUSER` ke database fixture yang sama dengan backend. Pasok `PGPASSWORD` lewat environment proses dan set `CART_PSQL` ke path `psql` jika belum ada di PATH. Jalankan skrip fixture dengan `--sandbox developer`. Simpan laporan HTML di luar repository tanpa header dan body. Contoh berikut memakai backend lokal pada port 18143.

```powershell
$reportDir = Join-Path $env:TEMP 'Dagantara/Bruno-Reports'
New-Item -ItemType Directory -Force -Path $reportDir | Out-Null
$common = @('--env', 'Local', '--env-var', 'baseUrl=http://localhost:18143',
  '--sandbox', 'developer', '--reporter-skip-all-headers', '--reporter-skip-body')
bru run smoke @common --reporter-html (Join-Path $reportDir 'checkout-smoke.html')
bru run checkout-management -r @common --reporter-html (Join-Path $reportDir 'checkout-suite.html')
```

Varian 500 g dipakai CHK-AT-04 untuk konfirmasi ulang, sedangkan CHK-AT-05 menarik dan memulihkan varian 750 g khusus fixture. Folder bisa dijalankan dalam urutan standar. Gunakan database fixture baru untuk setiap run karena keberhasilan Checkout menahan stok.

Untuk pemeriksaan SQL baseline, gunakan **database fixture baru yang terpisah**. Arahkan ulang backend dan environment PostgreSQL ke database baseline, lalu jalankan hanya CHK-AT-01 sebelum `verify.sql`. SQL mengharapkan tepat satu Order dan reservasi dari skenario tersebut. Jika `CART_PSQL` belum disetel, gunakan `psql` dari PATH.

```powershell
bru run checkout-management/CHK-AT-01-submit-and-replay @common --bail --reporter-html (Join-Path $reportDir 'checkout-baseline.html')
if ($LASTEXITCODE) { throw 'CHK-AT-01 failed' }
$psql = if ($env:CART_PSQL) { $env:CART_PSQL } else { 'psql' }
& $psql -X -w -v ON_ERROR_STOP=1 -f checkout-management/verify.sql
```

Jika CLI global belum tersedia, ganti `bru` dengan `npm exec --yes --package=@usebruno/cli -- bru`. [Kriteria CHK-AT](../../docs/specs/checkout-management.md#testing-decisions)
