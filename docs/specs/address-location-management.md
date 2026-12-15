# Address & Location Management — Alamat Pengiriman Checkout Tamu v1

## Problem Statement

Pembeli tamu perlu memberi alamat yang cukup untuk menghitung ongkir dan mengantar pesanan. Staf toko perlu menetapkan asal pengiriman dan melihat alamat yang dipakai saat pesanan dibuat, termasuk setelah konfigurasi asal berubah.

## Solution

Checkout memakai satu alamat tujuan dari pembeli dan satu alamat asal aktif dari tenant toko. Order menyimpan kedua alamat saat pesanan dibuat. Shipping memakai salinan tersebut untuk memenuhi pesanan.

## User Stories

1. Sebagai pembeli tamu, saya bisa mengisi alamat tujuan domestik agar Checkout dapat menawarkan pengiriman dan menerima pesanan.
2. Sebagai staf tenant yang berwenang, saya bisa menetapkan dan memperbarui alamat asal toko agar Checkout dapat menawarkan pengiriman dari lokasi yang sesuai.
3. Sebagai staf pemenuhan yang berwenang, saya bisa membaca alamat asal dan tujuan yang tercatat saat pesanan dibuat agar dapat mengirim pesanan sesuai pilihan pembeli.

## Implementation Decisions

### Kolom alamat domestik

| Kolom | Tujuan dan asal |
| --- | --- |
| Detail alamat | Wajib. Isi jalan dan nomor rumah atau identitas bangunan. |
| Provinsi, kabupaten/kota, kecamatan | Wajib. Simpan nama setiap wilayah. |
| Kode pos | Wajib. |
| Kelurahan/desa dan patokan | Opsional. Salin masing-masing jika diisi. |

### Kepemilikan dan tanggung jawab

- **Checkout** menerima alamat tujuan untuk transaksi berjalan dan memvalidasi isian wajib. Isian wajib yang kosong atau hanya berisi spasi ditolak. Checkout meminta pilihan pengiriman dari Shipping dalam konteks tenant toko. Jika alamat tujuan atau asal belum lengkap, Checkout tidak menawarkan pengiriman dan tidak membuat pesanan.
- **Shipping** mengelola satu alamat asal per tenant. Staf yang berwenang hanya dapat mengelola asal milik tenant sendiri. Shipping menentukan ongkir dari alamat asal aktif tenant dan tujuan yang divalidasi Checkout. Aturan ongkir, metode pengiriman, serta kebutuhan tambahan penyedia ditetapkan di [SHP-SPEC](../planning/progress-prompts.md#shp-spec).
- **Order** menyimpan salinan seluruh nilai alamat tujuan yang telah divalidasi dan nilai alamat asal yang digunakan untuk menentukan ongkir saat Checkout membuat pesanan. Penyimpanan kedua salinan merupakan bagian dari pembuatan pesanan. Jika asal berubah setelah ongkir ditentukan, pembuatan pesanan harus memakai asal yang sama dengan ongkir yang digunakan untuk pesanan itu. Nama pembeli dan nomor HP serta email jika diisi tersimpan sebagai kontak pesanan sesuai [CHK-DATA](checkout-management.md#data-wajib-checkout-tamu).
- **Shipping saat pemenuhan** membaca salinan alamat dari Order dengan mengikuti aturan akses pesanan dan pemeriksaan tenant dari [TX-CONTRACT](../planning/progress-prompts.md#tx-contract). Perubahan konfigurasi asal berlaku untuk perhitungan pengiriman pada checkout berikutnya. Salinan pada pesanan yang sudah dibuat tetap berlaku.
- [Inventory](inventory-management.md#implementation-decisions) mengelola identitas dan saldo gudang bawaan. Asal Shipping dapat ditetapkan sebelum transaksi stok pertama dan dapat berbeda dari lokasi gudang.

## Testing Decisions

Setelah API Checkout, Order, dan Shipping terintegrasi, jalankan **bru run --env Local** dari **bruno/**. Periksa respons dan data pesanan yang tersimpan.

| Kondisi dan tindakan | Hasil yang teramati |
| --- | --- |
| Asal tenant lengkap dan syarat checkout lain terpenuhi. Kirim tujuan dengan seluruh kolom wajib, lalu ulangi dengan kolom opsional terisi. | Checkout menawarkan pengiriman. Pesanan menyimpan seluruh nilai tujuan yang dikirim dan asal yang dipakai untuk ongkir, beserta kontak sesuai CHK-DATA. |
| Kosongkan masing-masing kolom wajib tujuan secara terpisah, termasuk masukan yang hanya berisi spasi. Ajukan checkout. | Permintaan ditolak. Checkout tidak menawarkan pengiriman dan tidak membuat pesanan. |
| Ajukan checkout pada tenant yang belum memiliki asal lengkap. | Checkout tidak menawarkan pengiriman dan tidak membuat pesanan. |
| Buat pesanan, ubah asal dalam tenant yang sama, lalu proses pemenuhan pesanan lama dan ajukan checkout baru. | Shipping memakai salinan asal lama dan tujuan yang tersimpan saat pemenuhan. Checkout baru memakai asal yang baru untuk menentukan ongkir. |
| Dari tenant lain, coba baca atau ubah konfigurasi asal dan akses alamat pada pesanan. | Akses ditolak. Konfigurasi asal dan data pesanan tetap sama. |

## Out of Scope

- Buku alamat pelanggan dan penyimpanan alamat tamu untuk melanjutkan checkout.
- Pengiriman lintas negara, beberapa asal per tenant, dan pemindahan asal untuk pesanan yang sudah dibuat.
- Referensi kode wilayah, geocoding, kontak pengirim, dan detail penyedia pengiriman.
- Rumus ongkir, pilihan metode, status pemenuhan, serta rincian kontrak API yang ditetapkan pada spesifikasi modul pelaksana.

## Further Notes

Keputusan ini menjawab [ADR-SPEC](../planning/progress.md#address--location-management) untuk bagian alamat pada [DEP-05](../planning/development-dependencies.md#open-decisions--blockers). Implementasi dan penerimaan dilacak pada pekerjaan Checkout, Order, dan Shipping.
