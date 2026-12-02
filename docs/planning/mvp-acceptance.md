# Penerimaan MVP di development

Dokumen ini memuat uji lintas aplikasi untuk cakupan P0 yang disepakati. Gunakan Platform Admin, Tenant Admin, dan Storefront yang terhubung ke Spring Boot dan PostgreSQL di lingkungan dev dengan data uji. Status pengerjaan fitur tercatat di [Progres Modul](progress.md). Lihat [cakupan P0](module-roadmap.md#module-matrix) dan [skenario integrasi](development-dependencies.md#integration-gates--acceptance-scenarios).

## Alur pembelian dan pemenuhan

- [ ] `MVP-AT` · Verifikasi alur pembelian dan pemenuhan

  <details>
  <summary>Prompt MVP-AT</summary>

  [Prasyarat](development-dependencies.md#penerimaan-mvp-di-development)

  ```text
  Jalankan IG-08 dari docs/planning/development-dependencies.md pada aplikasi yang terintegrasi. Buktikan katalog toko, keranjang tamu, Checkout, akses kembali pesanan, pembayaran manual dan verifikasi admin, hingga pemenuhan. Gunakan skenario penerimaan dan data tenant uji terpisah sesuai spec. Tautkan hasil browser dan Bruno yang relevan ke MVP-AT.
  ```

  </details>

## Penerimaan seluruh fitur P0

- [ ] `MVP-DEV-AT` · Verifikasi fitur P0 pada ketiga aplikasi yang terintegrasi

  <details>
  <summary>Prompt MVP-DEV-AT</summary>

  [Prasyarat](development-dependencies.md#penerimaan-mvp-di-development)

  ```text
  Jalankan IG-09 pada Spring Boot, PostgreSQL, dan tiga aplikasi Angular di lingkungan dev. Cocokkan pekerjaan dan bukti penerimaan backend serta frontend dengan cakupan P0 yang disetujui. Siapkan dua tenant uji dengan katalog, akun, dan data transaksi yang berbeda. Pakai fixture untuk rekening dan data pengiriman sesuai spec.

  Di browser, uji formulir pengajuan publik dan provisioning melalui Platform Admin, login pemilik dan penggantian password sementara, lalu perubahan identitas, penerimaan stok, dan publikasi produk melalui Tenant Admin. Di Storefront, periksa identitas yang baru disimpan dan jalankan pembelian sampai pemenuhan dengan produk yang baru disiapkan. Gunakan bukti dari MVP-AT untuk variasi transaksi yang sudah diuji.

  Periksa bukti penerimaan akun, role, pemulihan Help Center, dan status tenant. Verifikasi bahwa navigasi dan tindakan mengikuti izin, bahwa sesi, katalog, keranjang, dan pesanan tetap terisolasi pada URL tenant lain, serta bahwa penonaktifan dan aktivasi kembali bekerja sesuai TM-AT. Jalankan bru run --env Local dari bruno/ untuk penerimaan HTTP. Catat hasil per skenario dan tautkan bukti ke MVP-DEV-AT. Tutup penerimaan setelah seluruh pekerjaan P0 yang disetujui selesai dan bukti relevan tersedia.
  ```

  </details>
