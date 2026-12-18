# Penerimaan data Storefront

Skenario [SF-AT-02 sampai SF-AT-05](../../docs/specs/storefront-management.md#testing-decisions) memeriksa API publik tanpa sesi. Login fixture dipakai untuk menyimpan identitas melalui Store Settings dan membatalkan pesanan melalui Order. Penyiapan kondisi katalog kosong, perubahan status tenant, dan waktu pembacaan dilakukan melalui fixture PostgreSQL.

Frontend dapat membaca `GET /api/v1/storefront/identity` relatif terhadap URL toko, paralel dengan daftar atau detail. `data` berisi `name`, `logoUrl`, `publicWhatsapp`, dan `publicEmail`. Untuk kartu, backend mengambil ID varian seluruh produk pada halaman dalam satu query lalu membaca ketersediaan Inventory seluruh varian dalam satu query. Daftar dan detail memakai perhitungan stok neto reservasi yang sama.

## Siapkan backend dan fixture

Jalankan dari root worktree backend yang diuji. Gunakan JDK 25 dan PostgreSQL dengan kolasi `und-x-icu`. Contoh PowerShell ini memakai instance PostgreSQL khusus SF-DATA pada port 15442, backend pada port 18142, dan direktori logo di luar repository.

```powershell
$result = & ./.agents/skills/create-postgres-database/scripts/create-database.ps1 -StateName Dagantara-SF-Data -Port 15442
$state = Split-Path $result.CredentialPath
$db = Import-Clixml $result.CredentialPath
$env:PGHOST = '127.0.0.1'
$env:PGPORT = '15442'
$env:PGDATABASE = 'dagantara'
$env:PGUSER = $db.UserName
$env:PGPASSWORD = $db.GetNetworkCredential().Password
$env:PGCLIENTENCODING = 'UTF8'
$env:SF_PSQL = 'C:/Program Files/PostgreSQL/16/bin/psql.exe'

$fixtureCredential = Join-Path $state 'fixture.credential.xml'
if (-not (Test-Path $fixtureCredential)) {
    $fixtureSecret = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
    [pscredential]::new('sf-fixture-owner', (ConvertTo-SecureString $fixtureSecret -AsPlainText -Force)) |
        Export-Clixml $fixtureCredential
    Remove-Variable fixtureSecret
}
$env:SF_FIXTURE_PASSWORD = (Import-Clixml $fixtureCredential).GetNetworkCredential().Password

# Terapkan migrasi dan fixture sekali pada database kosong.
$migrations = Get-ChildItem backend/src/main/resources/db -Filter '*.sql' |
    Where-Object Name -match '^\d{2}-' | Sort-Object Name
foreach ($migration in $migrations) {
    & $env:SF_PSQL -X -q -w -v ON_ERROR_STOP=1 -f $migration.FullName
    if ($LASTEXITCODE -ne 0) { throw "Migrasi gagal pada $($migration.Name)" }
}
& $env:SF_PSQL -X -q -w -v ON_ERROR_STOP=1 -f bruno/storefront-management/fixture.sql
if ($LASTEXITCODE -ne 0) { throw 'Fixture Storefront gagal dimuat' }

$env:SPRING_DATASOURCE_URL = $result.JdbcUrl + '?currentSchema=sf_clock,pg_catalog,public'
$env:SPRING_DATASOURCE_USERNAME = $env:PGUSER
$env:SPRING_DATASOURCE_PASSWORD = $env:PGPASSWORD
$env:APP_JWT_SECRET_BASE64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(
    [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')))
$env:APP_PLATFORM_HOST = 'localhost'
$env:SERVER_ADDRESS = '127.0.0.1'
$env:APP_STORE_SETTINGS_LOGO_DIRECTORY = Join-Path $state 'store-logos'
$env:APP_PAYMENT_PROOF_DIRECTORY = Join-Path $state 'payment-proofs'
& ./.agents/skills/spring-boot-run/scripts/run-backend.ps1 -Foreground -Port 18142
```

Urutan `currentSchema` memberi koneksi backend uji akses ke jam PostgreSQL khusus fixture. Saat kosong, jam itu mengikuti `pg_catalog.statement_timestamp()`. SF-AT-05 memasang waktu dari tenggat reservasi yang dibuat Checkout, membandingkan satu mikrodetik sebelum tenggat dan tepat pada tenggat, lalu mengembalikan jam fixture ke mode normal. Gunakan JDBC biasa bagi backend di luar pengujian ini.

## Jalankan ulang

Pakai Bruno CLI dari `PATH`, instalasi lokal, atau `npm exec --yes --package=@usebruno/cli@4.4.0 -- bru`. Dari `bruno/`, muat `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `SF_PSQL` dan `SF_FIXTURE_PASSWORD` seperti pada setup. Jalankan skenario secara berurutan karena memakai tenant fixture yang sama.

```powershell
$reportDir = Join-Path $env:TEMP ('Dagantara/Bruno-Reports/sf-data-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $reportDir -Force | Out-Null
$options = @('--env', 'Local', '--env-var', 'baseUrl=http://localhost:18142', '--noproxy',
    '--sandbox', 'developer', '--reporter-skip-all-headers', '--reporter-skip-body')

bru run smoke @options --reporter-html (Join-Path $reportDir 'smoke.html')
if ($LASTEXITCODE -ne 0) { throw 'Smoke gagal' }
foreach ($case in (Get-ChildItem storefront-management -Directory | Sort-Object Name)) {
    bru run "storefront-management/$($case.Name)" @options --bail --reporter-html (Join-Path $reportDir "$($case.Name).html")
    if ($LASTEXITCODE -ne 0) { throw "Skenario gagal pada $($case.Name)" }
}
bru run @options --reporter-html (Join-Path $reportDir 'collection.html')
```

Folder SF-AT dapat dijalankan satu per satu setelah fixture tersedia. Setiap Checkout memakai cart baru dan kunci idempotensi unik. Skenario memulihkan publikasi, aktivasi, jam fixture, dan reservasi yang masih aktif di blok pembersihan. Jika proses dihentikan sebelum pembersihan, jalankan ulang pada database kosong dan direktori logo uji yang baru. Regresi Discovery dan publikasi Product Management memakai fixture masing-masing pada database atau schema terpisah, karena ketiga fixture mendaftarkan hostname langsung `127.0.0.1` dengan tenant berbeda.

## Fixture untuk SF-UI

Petakan A ke `http://localhost:18142/products` dan B ke `http://127.0.0.1:18142` saat mengakses backend secara langsung. Saat memakai server Angular, pertahankan hostname asal dan prefiks saat meneruskan API ke backend agar keduanya memetakan tenant yang sama. A sengaja memakai slug `products` untuk menguji akar `/products`, daftar `/products/products`, dan tautan detail `/products/products/{productId}`.

- A menampilkan **Kaos Pilihan** (Rp85.000), **Kaos Polos** (Rp62.000), dan **Tas Satuan** (Rp49.000). Kaos Pilihan punya Hitam/M tersedia, Hitam/L habis, dan Hitam/XL tidak terdaftar. Foto pertama dikaitkan dengan Hitam. Kaos Polos habis dan memakai varian bawaan. Kaos Simpan tetap Draft meski memiliki 5 unit.
- B menampilkan **Kaos Toko B** (Rp96.000) dengan stok 2. ID produk A pada URL B memberi `404` dengan identitas B tetap dapat dibaca.
- Untuk nama provisioning dengan semua kolom opsional `null`, mulai dari fixture baru. Untuk nama tampilan, dua logo, serta kontak publik, jalankan SF-AT-03. Skenario meninggalkan kedua toko aktif dengan identitas yang disimpan. SF-AT-02 mendemonstrasikan fase katalog kosong di tengah pengujian.

## Hasil verifikasi

Verifikasi lokal 18 Desember 2026 memakai PostgreSQL 16.3, JDK 25, Bruno CLI 4.4.0, dan backend child pada `http://localhost:18142/actuator/health`. Laporan HTML menghilangkan header dan body dan disajikan dari direktori laporan lokal.

| Pemeriksaan | Hasil | Bukti |
| --- | --- | --- |
| Smoke | Lulus, 1 request dan 2 tes. | [HTML](http://127.0.0.1:9323/sf-data-20261218/smoke.html) |
| SF-AT-02 | Lulus. Identitas awal berisi nama provisioning dan tiga nilai `null`. Identitas baru dan byte logo tersedia setelah simpan, dengan daftar kosong dan total 0 pada kedua pembacaan. Identitas yang sama tetap tersedia setelah produk terbit kembali. | [HTML](http://127.0.0.1:9323/sf-data-20261218/SF-AT-02-identitas-katalog-kosong-verified.html) |
| SF-AT-03 | Lulus. Nama, kontak, logo, katalog, dan harga sesuai host atau prefiks. Lookup silang, Draft bersaldo positif, ID asing atau rusak, alamat tak terpetakan, dan A nonaktif memberi `404 NOT_FOUND`. Halaman Spring tetap memberi HTML 404 untuk toko nonaktif. A pulih setelah aktivasi dan B dapat dibaca sepanjang skenario. | [HTML](http://127.0.0.1:9323/sf-data-20261218/SF-AT-03-isolasi-dan-status-tenant-verified.html) |
| SF-AT-04 | Lulus. Daftar memuat kartu campuran `IN_STOCK` dan kartu habis `OUT_OF_STOCK`. Pencarian serta filter mengembalikan dua kartu dalam urutan yang benar pada dua halaman. Halaman di luar hasil tetap memberi total 2. Bentuk respons, harga, foto, metadata, status per varian, serta ketiadaan kuantitas publik diperiksa. | [HTML](http://127.0.0.1:9323/sf-data-20261218/SF-AT-04-ketersediaan-katalog-verified.html) |
| SF-AT-05 | Lulus. Checkout menahan satu unit dan kartu serta detail berubah ke `OUT_OF_STOCK`. Pembatalan yang sah mengubah reservasi ke `RELEASED` dan kedua respons kembali `IN_STOCK`. Untuk pesanan lain, kedua respons masih `OUT_OF_STOCK` pada tenggat minus 1 μs dan kembali `IN_STOCK` tepat pada tenggat. Baris reservasi masih `ACTIVE` setelah pembacaan itu. Saldo fisik A tetap 1 dan kartu serta detail B tetap tersedia sepanjang pemeriksaan. | [HTML](http://127.0.0.1:9323/sf-data-20261218/SF-AT-05-reservasi-dan-tenggat-verified.html) |
| Regresi Product Discovery | Lulus, 26 request dan 26 tes. `bru run product-discovery -r --env Local` memakai port 18143. | [HTML](http://127.0.0.1:9323/sf-data-20261218/product-discovery.html) |
| Regresi PM publikasi | Lulus, 1 request dan 1 tes. `bru run product-management/03-publikasi-dan-storefront --env Local` memakai port 18144. | [HTML](http://127.0.0.1:9323/sf-data-20261218/pm03.html) |
| Koleksi lengkap | `bru run --env Local` keluar dengan kode 1 pada database SF-DATA. Dari 553 request, 33 lulus dan 520 gagal. Keempat skenario SF lulus dalam run ini. Koleksi lain bergantung pada fixture, akun, variabel, dan nama database khusus, misalnya User Management dan Cart/Checkout. Fixture Discovery dan PM berbagi hostname langsung dengan SF dan diuji terpisah. | [HTML](http://127.0.0.1:9323/sf-data-20261218/collection.html) |

Dari `backend/`, `./mvnw.cmd -B -ntp test` lulus dengan 58 tes, 0 kegagalan, 0 galat, dan 0 dilewati. Variabel dengan suffix `_TEST_DB_URL`, `_TEST_DB_USERNAME`, dan `_TEST_DB_PASSWORD` untuk prefix `PRODUCT01`, `PRODUCT03`, `INVENTORY01`, `ORD`, `PAY`, `SHP`, dan `STORE_SETTINGS01` diarahkan ke instance uji yang sama. Tes membuat schema sendiri. Untuk skenario Bruno tersemat dalam suite Maven, `PAY_BRUNO_NODE` dan `SHP_BRUNO_NODE` menunjuk ke executable Node, sedangkan `PAY_BRUNO_CLI` dan `SHP_BRUNO_CLI` menunjuk ke `@usebruno/cli/bin/bru.js`. [PAY-AT-02](http://127.0.0.1:9323/payment-PAY-AT-02-proof-submit.html) · [PAY-AT-03](http://127.0.0.1:9323/payment-PAY-AT-03-review-and-resubmit.html) · [PAY-AT-04](http://127.0.0.1:9323/payment-PAY-AT-04-approve.html) · [PAY-AT-05](http://127.0.0.1:9323/payment-PAY-AT-05-expired-inventory-reservation.html) · [PAY-AT-07](http://127.0.0.1:9323/payment-PAY-AT-07-access-denials.html) · [SHP-AT-01](http://127.0.0.1:9323/shipping-SHP-AT-01.html)
