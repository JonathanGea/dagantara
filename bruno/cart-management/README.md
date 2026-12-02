# CART-API — Penerimaan Cart

Bruno memverifikasi [CART-AT-01 sampai CART-AT-05](../../docs/specs/cart-management.md#testing-decisions) tanpa autentikasi pembeli. Login pemilik toko hanya dipakai oleh fixture untuk mengubah stok lewat Inventory dan status publikasi lewat Catalog. CART-AT-06 tetap dijalankan pada TX-AT sesuai spesifikasi.

## Menyiapkan database uji

Gunakan database PostgreSQL fixture yang terisolasi, bukan database development bersama. Terapkan migrasi 01–13, lalu muat fixture dari root repository. Contoh ini memakai `psql` lokal di port 15433; sesuaikan koneksi dan proses login akun database dengan lingkungan uji.

```powershell
$env:PGCLIENTENCODING = 'UTF8'
foreach ($migration in (Get-ChildItem backend/src/main/resources/db/[0-9]*.sql | Sort-Object Name)) {
    psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 15433 -d dagantara -f $migration.FullName
    if ($LASTEXITCODE -ne 0) { throw "Migrasi gagal pada $($migration.Name)" }
}
psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 15433 -d dagantara -f bruno/cart-management/fixture.sql
if ($LASTEXITCODE -ne 0) { throw 'Fixture Cart gagal' }
```

Fixture berisi Toko Kopi Gayo pada `/cart-a`, Toko B pada `/cart-b`, produk/varian, saldo 10 dan 2, serta satu keranjang berumur delapan hari. Fixture login tidak berisi kredensial. Setel rahasia lokal `CART_FIXTURE_PASSWORD`, lalu jalankan `configure-test-password.ps1` dengan `DB_URL`, `DB_USERNAME`, dan `DB_PASSWORD` yang menunjuk database uji tersebut. Script meng-hash password dan tidak mencetaknya atau hash-nya. Pakai `cart-owner-a` sebagai `CART_FIXTURE_OWNER_A` saat skenario membutuhkan mutasi admin.

Jalankan backend dari worktree ini dengan database fixture sebagai target, lalu pastikan `/actuator/health` berstatus `UP`. `Local.bru` memakai `http://localhost:8080`; arahkan ke backend fixture jika port atau host berbeda.

## Menjalankan skenario

Jalankan dari folder `bruno/`. Gunakan Bruno CLI melalui `npx` bila `bru` belum tersedia. `--disable-cookies` membuat setiap langkah memakai cookie eksplisit dari assertion; laporan menghilangkan seluruh header dan body.

```powershell
$reportDir = Join-Path $env:TEMP ('Dagantara/Bruno-Reports/cart-api-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
New-Item -ItemType Directory -Path $reportDir -Force | Out-Null
$options = @('--env', 'Local', '--bail', '--disable-cookies',
    '--reporter-skip-all-headers', '--reporter-skip-body')
npx --yes @usebruno/cli run smoke @options --reporter-html (Join-Path $reportDir 'smoke.html')
foreach ($scenario in @('CART-AT-01-retensi', 'CART-AT-02-pemisahan-toko', 'CART-AT-03-validasi-stok')) {
    npx --yes @usebruno/cli run "cart-management/$scenario" @options `
        --reporter-html (Join-Path $reportDir "$scenario.html")
    if ($LASTEXITCODE -ne 0) { throw "Skenario gagal: $scenario" }
}
$env:CART_FIXTURE_OWNER_A = 'cart-owner-a'
npx --yes @usebruno/cli run cart-management/CART-AT-04-stok-terkini @options `
    --reporter-html (Join-Path $reportDir 'CART-AT-04.html')
if ($LASTEXITCODE -ne 0) { throw 'CART-AT-04 gagal' }
npx --yes @usebruno/cli run cart-management/CART-AT-05-produk-tidak-tersedia @options `
    --reporter-html (Join-Path $reportDir 'CART-AT-05.html')
if ($LASTEXITCODE -ne 0) { throw 'CART-AT-05 produk gagal' }

# Simulasikan penghapusan varian dengan SQL fixture, lalu pulihkan sesudah penerimaan.
psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 15433 -d dagantara -f cart-management/withdraw-cart-variant.sql
npx --yes @usebruno/cli run cart-management/CART-AT-05-varian-dihapus @options `
    --reporter-html (Join-Path $reportDir 'CART-AT-05-variant-withdrawn.html')
if ($LASTEXITCODE -ne 0) { throw 'CART-AT-05 varian ditarik gagal' }
psql -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 15433 -d dagantara -f cart-management/restore-cart-variant.sql
npx --yes @usebruno/cli run cart-management/CART-AT-05-varian-dipulihkan @options `
    --reporter-html (Join-Path $reportDir 'CART-AT-05-variant-restored.html')
if ($LASTEXITCODE -ne 0) { throw 'CART-AT-05 varian pulih gagal' }
```

AT-04 menggunakan koreksi Inventory dan menambah kembali saldo fixture ke 10 pada langkah terakhir. Untuk mengulangi AT-04 pada database yang sama, jalankan `reset-stock-fixture.sql` dahulu. Skenario penarikan varian memakai `reset-variant-cart.sql`, `withdraw-cart-variant.sql`, dan `restore-cart-variant.sql` hanya pada database fixture terisolasi. Database fixture baru memberi titik awal paling bersih untuk satu putaran penerimaan.

## Hasil verifikasi

Jalankan smoke dan skenario dari worktree CART pada 2 Desember 2026, backend lokal di `localhost:8080` dengan PostgreSQL 16.3 terisolasi di port 15433, dan Bruno CLI 4.4.0. Build paket Spring Boot berhasil. Penerimaan CART-AT-01 sampai CART-AT-05 lulus; 34 tes PostgreSQL yang sudah ada dilewati karena `TEST_DB_URL` tidak disetel pada build ini. Tidak ada klaim untuk CART-AT-06.

| Kriteria | Hasil | Bukti |
| --- | --- | --- |
| Smoke health | Lulus · 1 request | [Laporan smoke](http://127.0.0.1:9323/smoke.html) |
| CART-AT-01 | Lulus · 4 request | [Laporan CART-AT-01](http://127.0.0.1:9323/CART-AT-01-retensi.html) · cookie HttpOnly/path toko, baca ulang, tanpa cookie, dan item delapan hari |
| CART-AT-02 | Lulus · 9 request | [Laporan CART-AT-02](http://127.0.0.1:9323/CART-AT-02-pemisahan-toko.html) · baca, tambah dan hapus lintas toko, keranjang mandiri Toko B, penolakan Origin asing dan verifikasi state |
| CART-AT-03 | Lulus · 6 request | [Laporan CART-AT-03](http://127.0.0.1:9323/CART-AT-03-validasi-stok.html) · konflik stok dengan `availableQuantity`, jumlah tetap setelah penolakan, dan validasi `400` |
| CART-AT-04 | Lulus · 9 request | [Laporan CART-AT-04](http://127.0.0.1:9323/CART-AT-04.html) · saldo 10→6→1, status terkini, jumlah tersimpan, pengurangan, dan pemulihan saldo fixture |
| CART-AT-05 — produk Draft | Lulus · 11 request | [Laporan CART-AT-05 produk](http://127.0.0.1:9323/CART-AT-05.html) · label/jumlah dipertahankan, penambahan ditolak, satu item bermasalah dihapus, lalu status dievaluasi lagi setelah publikasi |
| CART-AT-05 — varian ditarik/pulih | Lulus · 5 request | [Varian ditarik](http://127.0.0.1:9323/CART-AT-05-variant-withdrawn.html) · [varian pulih](http://127.0.0.1:9323/CART-AT-05-variant-restored.html) · snapshot tetap ada saat row varian dihapus, penambahan ditolak, lalu item tersedia lagi setelah row dipulihkan |

Laporan berada di luar repository pada direktori temp komputer pengujian dan disajikan lokal di port 9323. Hasil tersebut bukan artifact yang dipublikasikan; tautannya hanya tersedia selama server laporan lokal berjalan.
