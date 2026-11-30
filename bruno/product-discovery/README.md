# Penerimaan API Product Discovery

Koleksi ini menjalankan [PD-AT-01 sampai PD-AT-06](../../docs/specs/product-discovery.md#testing-decisions) tanpa login.

## Menyiapkan fixture

1. Arahkan `psql` ke database PostgreSQL uji yang kosong dan memiliki kolasi `und-x-icu`. Jalankan migrasi 01–12 dan muat fixture dari root repository.

   ```powershell
   $env:PGCLIENTENCODING = 'UTF8'
   foreach ($migration in (Get-ChildItem backend/src/main/resources/db/[0-9]*.sql | Sort-Object Name)) {
       psql -X -v ON_ERROR_STOP=1 -f $migration.FullName
       if ($LASTEXITCODE -ne 0) { throw "Migrasi gagal pada $($migration.Name)" }
   }
   psql -X -v ON_ERROR_STOP=1 -f bruno/product-discovery/fixture.sql
   ```

2. Jalankan backend dari worktree yang diuji pada database tersebut dengan `APP_PLATFORM_HOST=localhost`. Fixture memetakan Toko A ke `localhost/pd-v1`, Toko B ke alamat langsung `127.0.0.1`, dan kasus nama yang sama ke `localhost/pd-ties`.
3. Dari `bruno/`, jalankan smoke test, lalu keenam folder skenario dengan environment `Local`. Jika port backend berbeda, tambahkan `--env-var baseUrl=http://localhost:<port>` pada setiap perintah.

   ```powershell
   $reportDir = Join-Path $env:TEMP ('Dagantara/Bruno-Reports/pd-api-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
   New-Item -ItemType Directory -Path $reportDir -Force | Out-Null
   $brunoOptions = @('--env', 'Local', '--bail', '--noproxy', '--sandbox', 'developer',
       '--reporter-skip-all-headers', '--reporter-skip-body')

   bru run smoke @brunoOptions --reporter-html (Join-Path $reportDir 'smoke.html')
   if ($LASTEXITCODE -ne 0) { throw 'Smoke test gagal' }

   foreach ($scenario in (Get-ChildItem product-discovery/PD-AT-* -Directory | Sort-Object Name)) {
       bru run "product-discovery/$($scenario.Name)" @brunoOptions --reporter-html (Join-Path $reportDir "$($scenario.Name).html")
       if ($LASTEXITCODE -ne 0) { throw "Skenario gagal pada $($scenario.Name)" }
   }
   ```

   Setiap folder dapat dijalankan sendiri setelah fixture tersedia. Semua request hanya membaca data, sehingga keenam folder dapat dijalankan ulang pada database fixture yang sama. Buang database uji saat selesai menggunakannya.

## Hasil verifikasi

Verifikasi lokal pada 1 Desember 2026 menggunakan PostgreSQL 16.3, Java 25, Bruno CLI 4.3.0, dan backend di port 8080. Smoke test lulus (2 tes), lalu keenam skenario lulus (26 request).

| Skenario | Hasil | Bukti |
| --- | --- | --- |
| [PD-AT-01](PD-AT-01-pencarian-nama/) | Lulus · 7 request | Tiga bentuk pencarian mengembalikan dua kartu dalam urutan yang sama. Kueri berisi spasi mempertahankan data dan metadata daftar dasar. Karakter `%` dan `_` diperlakukan sebagai teks literal. |
| [PD-AT-02](PD-AT-02-filter-kategori/) | Lulus · 3 request | Kategori sekunder menghasilkan satu kartu dengan maupun tanpa pencarian. Filter Kopi mencakup tiga produk terbit, termasuk Teh Gayo. |
| [PD-AT-03](PD-AT-03-pagination/) | Lulus · 5 request | Kedua halaman berukuran satu melaporkan total dua produk. Mengganti kategori mengembalikan satu produk. Pencarian beraksen mengabaikan kapitalisasi dan produk bernama sama diurutkan berdasarkan ID. |
| [PD-AT-04](PD-AT-04-isolasi-toko/) | Lulus · 6 request | Alamat dan kategori masing-masing toko menghasilkan ID dan harga sesuai fixture. Kategori asing dan tak dikenal memberi `200` dengan daftar kosong. Toko tak terpetakan memberi `404` dan kategori yang bukan UUID memberi `400`. |
| [PD-AT-05](PD-AT-05-publikasi-dan-stok/) | Lulus · 3 request | Draft dengan stok tersembunyi dari daftar dan detailnya memberi `404`. Produk terbit yang habis tetap ada di daftar dan kedua variannya berstatus `OUT_OF_STOCK`. |
| [PD-AT-06](PD-AT-06-hasil-kosong/) | Lulus · 2 request | Nama yang tidak cocok dan gabungan kriteria yang tidak beririsan memberi `200`, daftar kosong, dan total `0`. |

Dari `backend/`, `.\mvnw.cmd -B -ntp package` lulus dengan 34 tes Spring Boot pada PostgreSQL, tanpa kegagalan atau tes yang dilewati.
