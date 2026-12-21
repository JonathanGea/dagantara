# Order Management — Siklus dan Akses Pesanan Tamu v1

> **Status — Disepakati.** Spesifikasi [ORD-SPEC](../planning/progress.md#order-management).

## Problem Statement

Pembeli tamu perlu membuka kembali pesanan setelah checkout untuk melanjutkan pembayaran dan mengikuti pengiriman. Staf toko perlu membaca pesanan dan riwayatnya untuk menangani pembayaran dan pemenuhan dalam batas kewenangan tenant.

## Solution

Checkout membuat pesanan dengan snapshot transaksi, reservasi stok, dan tautan privat untuk pembeli. Order menyajikan status transaksi, pemenuhan, dan riwayat sesuai akses masing-masing aktor. Payment dan Shipping memakai pemeriksaan akses Order dan menjalankan aturan proses masing-masing.

## User Stories

1. Sebagai pembeli tamu, saya dapat menyimpan tautan pesanan dan membukanya di perangkat lain untuk melihat tagihan, tenggat, dan tindak lanjut pembayaran.
2. Sebagai pembeli tamu, saya dapat melihat status pengiriman, kurir, dan resi pesanan saya setelah toko mencatatnya.
3. Sebagai staf dengan izin baca, saya dapat melihat daftar, detail, dan riwayat pesanan toko saya untuk menindaklanjuti pesanan.
4. Sebagai staf yang berwenang menjalankan tindakan, saya dapat menyelesaikan pembayaran, pembatalan, atau pemenuhan sesuai status pesanan, termasuk ketika permintaan dikirim ulang.

## Implementation Decisions

### ORD-01 · Identitas dan snapshot

- Gunakan ID internal tetap dan nomor pesanan unik dalam toko sesuai [TX-CONTRACT](transaction-contract.md). Referensi Payment dan Shipping memakai ID internal. Pencarian nomor pesanan selalu dibatasi tenant.
- Simpan nama dan nomor HP yang wajib diisi serta email bila diberikan. Sesuai [CM-03](customer-management.md#implementation-decisions), setiap pesanan memiliki salinan identitasnya sendiri. Pemakaian ulang nomor HP atau email tidak menautkan pesanan ke profil atau memberi akses ke pesanan lain.
- Simpan referensi varian, nama produk dan varian sebagaimana ditampilkan saat checkout, SKU, kuantitas, mata uang, harga satuan, subtotal item, metode pengiriman, ongkir, dan total. Simpan metode Transfer Bank Manual. Total v1 memakai rupiah utuh sesuai TX-03 dan dipakai Payment sebagai tagihan.
- Simpan seluruh nilai alamat tujuan yang divalidasi dan alamat asal yang dipakai untuk menentukan ongkir, termasuk isian opsional yang tersedia. Pemenuhan menggunakan kedua salinan ini. Perubahan katalog, tarif, alamat asal, atau data pembeli pada pesanan berikutnya tidak mengubah snapshot lama. Untuk upaya baru, perubahan harga, ongkir, atau asal setelah konfirmasi memerlukan konfirmasi ulang sesuai TX-03 dan SHP-02. [Address](address-location-management.md) · [Shipping](shipping-management.md) · [Payment](payment-management.md)

### ORD-02 · Transisi dan pelaku

| Pemicu dan pelaku | Status transaksi dan pemenuhan | Dampak reservasi |
| --- | --- | --- |
| Tamu menyelesaikan Checkout setelah validasi dan konfirmasi berhasil | **Menunggu Pembayaran**, pemenuhan kosong | Seluruh stok ditahan atomik bersama pembuatan pesanan. Tenggat adalah waktu pembuatan menurut server ditambah 24 jam. |
| Tamu berhak mengunggah atau mengirim ulang bukti sesuai Payment, atau staf verifikasi meminta perbaikan dengan alasan | Tetap **Menunggu Pembayaran**, pemenuhan kosong | Tenggat tetap. Unggah dan perbaikan tidak memicu komit atau pelepasan. |
| Waktu server mencapai tenggat ketika reservasi masih aktif, termasuk saat bukti sedang diperiksa | Tetap **Menunggu Pembayaran** dengan keterangan **Reservasi kedaluwarsa**, pemenuhan kosong | Unit kembali tersedia. Staf dapat menyelesaikan peninjauan tetapi persetujuan gagal, termasuk bila pencatatan kedaluwarsa belum selesai. |
| Staf berizin menyetujui transfer sesuai tagihan ketika pesanan masih **Menunggu Pembayaran** dan reservasi dapat dikomit sebelum tenggat | **Dibayar** dan **Siap Dikirim** | Komit stok dan perubahan pesanan berhasil dalam satu transaksi. Jika komit gagal, pesanan tidak menjadi **Dibayar**. |
| Staf berizin membatalkan pesanan **Menunggu Pembayaran** setelah pemeriksaan bukti yang tertunda selesai | **Dibatalkan** sebagai status akhir, pemenuhan kosong | Lepaskan reservasi aktif dalam transaksi pembatalan. Jika telah kedaluwarsa, tidak ada pelepasan kedua. |
| Staf pemenuhan berizin mencatat penyerahan ke kurir dari **Siap Dikirim**, dengan nama kurir dan resi opsional | Tetap **Dibayar**, menjadi **Dikirim** | Stok tidak berubah. |
| Staf pemenuhan berizin mencatat konfirmasi penerimaan dari **Dikirim** | Tetap **Dibayar**, menjadi **Diterima** | Stok tidak berubah. |

Gunakan aturan [TX-CONTRACT](transaction-contract.md), [Reservasi Stok](inventory-stock-reservation.md), [Payment](payment-management.md), dan [Shipping](shipping-management.md). Pesanan yang belum dibayar tidak dapat dikirim. Aksi yang melompati urutan atau memundurkan status ditolak. Riwayat operasional mencatat pembuatan, aktivitas bukti dan hasil verifikasi, kedaluwarsa, pembatalan, serta tindakan pemenuhan. Catat jenis peristiwa, waktu, pelaku (tamu, staf tenant, atau sistem), dan hasil yang relevan. Simpan catatan tindakan yang berhasil bersama perubahan yang dicatatnya.

### ORD-03 · Pengulangan dan persaingan

- Checkout memakai kunci idempotensi dalam cakupan tenant dan keranjang. Kunci dan isi yang sama setelah keberhasilan mengembalikan pesanan semula dengan snapshot dan tenggat asli, termasuk setelah keranjang diproses. Kunci sama dengan isi berbeda ditolak. Permintaan bersamaan dengan kunci sama atau berbeda menghasilkan paling banyak satu pesanan dan reservasi untuk pengiriman keranjang yang sama.
- Persetujuan, pembatalan, dan kedaluwarsa memakai keadaan terkini dan menghasilkan paling banyak satu hasil akhir reservasi. Ulangan keputusan yang sudah berhasil tidak menambah riwayat atau mengomit dan melepas stok lagi. Pembatalan sah setelah kedaluwarsa tetap dapat mengubah status pesanan.
- Pengulangan aksi pemenuhan yang sama dengan isi yang sama, termasuk permintaan bersamaan, menghasilkan paling banyak satu perubahan dan satu catatan per aksi. Isi berbeda untuk aksi yang sudah tercatat ditolak.

### ORD-04 · Akses staf dan tamu

- `orders.read` memberi staf akses daftar, detail, dan riwayat dalam tenant akun aktif. Periksa permission dari role efektif dan batasi pencarian ke tenant akun sebelum pagination dan penghitungan total. Jika URL menyertakan tenant, tenant URL harus cocok dengan tenant akun dan pemilik pesanan. Akun platform tanpa kewenangan tenant tidak mendapat akses.
- Checkout memberikan tautan privat yang dapat disimpan pembeli. Gunakan bukti akses acak yang sulit ditebak dan terikat pada satu pasangan tenant dan pesanan. Saat dibuka, Order memvalidasi bukti tersebut terhadap tenant URL dan pesanan yang diminta. Tautan dapat dipakai di perangkat lain selama pesanan tersedia, termasuk setelah pembayaran, pengiriman, atau pembatalan. ID, nomor pesanan, nomor HP, dan email saja tidak memberi akses. Jangan tampilkan bukti akses dalam daftar, detail staf, riwayat, atau log.
- Payment dan Shipping memakai pemeriksaan Order untuk tenant, pesanan, aktor, dan tindakan sebelum membaca atau mengubah data. Izin verifikasi, pembatalan, dan pemenuhan terpisah dari `orders.read`. Izin tindakan membatasi data modul sesuai tabel berikut. Tamu hanya dapat menjalankan tindakan pembayaran yang diizinkan Payment untuk pesanan itu.

| Aktor | Data yang dapat dibaca |
| --- | --- |
| Staf dengan `orders.read` | Daftar berisi nomor, waktu pembuatan, total, status transaksi dan pemenuhan. Detail memuat item dan harga snapshot, kontak pembeli, alamat tujuan, tenggat dan keterangan kedaluwarsa, serta ringkasan pembayaran dan pengiriman. Riwayat operasional memuat tindakan, waktu, hasil, dan pelaku. |
| Staf verifikasi pembayaran | Melalui Payment, tagihan dan status pesanan, tenggat atau keterangan kedaluwarsa, bukti transfer, serta hasil peninjauan yang diperlukan untuk verifikasi. |
| Staf pemenuhan | Melalui Shipping, item dan kuantitas yang harus dikirim, kontak pengiriman, kedua snapshot alamat, status pemenuhan, kurir, serta resi jika tersedia. |
| Tamu dengan tautan yang sah | Nomor serta status pesanannya, item dan tagihan, kontak dan alamat tujuan yang ia berikan, tenggat dan keterangan kedaluwarsa, instruksi transfer yang berlaku, status bukti dan alasan perbaikan, serta status pemenuhan, kurir, dan resi jika tersedia. Alamat asal, identitas staf, dan riwayat internal hanya tersedia sesuai cakupan staf di atas. |

Permintaan dengan bukti hilang, salah, untuk pesanan lain, atau dipakai pada URL tenant lain ditolak tanpa mengungkap apakah pesanan target ada. Pemeriksaan tenant juga berlaku untuk staf berizin yang memakai referensi atau URL tenant lain. Penolakan tidak mengubah pesanan, riwayat, bukti, atau stok.

## Desain UI

Rancangan untuk tahap `UI-ORDER` mengikuti [ORD-01–04](#implementation-decisions). Di Tenant Admin, **Pesanan** membuka daftar berhalaman dan detail dengan riwayat bagi staf `orders.read` pada tenant aktif. Di Storefront, **Buka pesanan** dan tautan privat dari konfirmasi Checkout membuka satu pesanan dengan snapshot, tagihan, status bukti, dan perkembangan pengiriman.

[Rancangan layar, batas akses, dan skenario browser](../design-notes/order-ui.md) merinci pemulihan saat pembacaan gagal serta titik masuk untuk `UI-PAYMENT` dan `UI-SHIPPING`. Pembatalan, verifikasi atau unggah bukti, serta pencatatan pengiriman dan penerimaan berada di luar `UI-ORDER`.

## Testing Decisions

Setelah API terkait terintegrasi, jalankan `bru run --env Local` dari `bruno/`. Periksa respons serta keadaan pesanan, riwayat, dan stok setelah aksi. Gunakan pengujian transaksi PostgreSQL dan waktu yang dapat dikendalikan sesuai INV-RES-SPEC untuk persaingan transaksi dan batas tenggat.

| ID | Kondisi dan aksi | Hasil yang teramati |
| --- | --- | --- |
| ORD-AT-01 | Buat pesanan dengan Checkout sah. Ubah data katalog, ongkir, dan alamat asal, lalu buat pesanan lain dengan nomor HP yang sama dan nama berbeda. | Order dan Payment memakai tagihan awal. Shipping membaca snapshot asal dan tujuan yang dipakai saat Checkout. Identitas masing-masing pesanan tetap tersimpan terpisah. |
| ORD-AT-02 | Ulangi Checkout sukses dengan kunci dan isi sama setelah keranjang diproses. Ubah isi untuk kunci itu. Uji pengiriman bersamaan dengan kunci sama dan berbeda serta Checkout yang gagal menahan salah satu item. | Ulangan sah mengembalikan pesanan, snapshot, dan tenggat semula. Isi yang berkonflik ditolak. Satu pengiriman keranjang menghasilkan paling banyak satu pesanan dan reservasi. Kegagalan tidak meninggalkan pesanan atau reservasi sebagian. |
| ORD-AT-03 | Unggah bukti, minta perbaikan, kirim ulang, lalu setujui sebelum tenggat selagi reservasi aktif. Ulangi keputusan. Pada pesanan lain coba setujui tepat pada tenggat saat bukti sedang diperiksa. | Aktivitas bukti menjaga tenggat dan status awal. Persetujuan yang sah menghasilkan **Dibayar** dan **Siap Dikirim**, dengan satu komit dan satu catatan persetujuan. Tepat pada tenggat stok kembali tersedia, persetujuan gagal, dan pembaca sah melihat **Menunggu Pembayaran** serta **Reservasi kedaluwarsa**. |
| ORD-AT-04 | Coba batalkan saat bukti masih diperiksa, lalu selesaikan pemeriksaan dan batalkan bila masih memenuhi syarat. Uji ulangan, pembatalan sesudah kedaluwarsa, dan persaingan dengan persetujuan. | Pembatalan saat pemeriksaan ditolak. Pembatalan sah menghasilkan **Dibatalkan** dan melepas stok hanya jika aktif. Persetujuan dan pembatalan yang bersaing tidak menghasilkan dua transisi atau dua dampak stok. |
| ORD-AT-05 | Coba kirim sebelum dibayar dan catat penerimaan sebelum dikirim. Jalankan alur sah dengan dan tanpa resi. Ulangi aksi dengan isi sama dan berbeda, termasuk secara bersamaan. | Aksi di luar urutan ditolak. Alur sah mencatat **Dikirim** dan **Diterima**, pelaku dan waktu, serta mempertahankan **Dibayar** dan stok. Ulangan identik tidak menambah riwayat. Isi yang berbeda ditolak. |
| ORD-AT-06 | Baca daftar, detail, dan riwayat sebagai staf berizin, dengan data di dua tenant. Coba baca dengan akun tanpa izin atau akun platform tanpa kewenangan tenant. Uji referensi pesanan dan URL tenant lain, serta akses bukti dan tindakan dengan izin baca saja. | Daftar, total, detail, dan riwayat mengikuti tenant dan proyeksi data staf. Akses di luar tenant atau izin ditolak dan tidak membuka data maupun mengubah keadaan. |
| ORD-AT-07 | Buka tautan di perangkat lain. Lanjutkan pembayaran saat memenuhi syarat dan baca pengiriman setelah staf mencatatnya. Uji dengan bukti hilang atau salah, nomor pesanan atau kontak saja, tautan pesanan A pada pesanan B dengan nomor HP sama, dan URL tenant lain. | Tamu sah melihat data sesuai cakupan dan hanya dapat menjalankan aksi Payment yang sah. Percobaan lain ditolak tanpa membocorkan keberadaan atau data target dan tanpa perubahan keadaan. |

## Out of Scope

- Implementasi API dan UI, tata letak layar, dan desain rinci rute.
- Akun pembeli, daftar lintas pesanan untuk tamu, serta pemulihan tautan yang hilang.
- Pembatalan setelah **Dibayar**, retur, pengembalian dana, dan penanganan dana yang ditransfer setelah reservasi kedaluwarsa.

## Further Notes

Spesifikasi ini menyelesaikan [ORD-SPEC](../planning/progress.md#order-management) dan menjadi masukan bagi [CHK-SPEC](../planning/progress-prompts.md#chk-spec). Implementasi Order dilacak di [ORD-API](../planning/progress-prompts.md#ord-api).
