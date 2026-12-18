# Checkout Management — Pengiriman Pesanan Tamu v1

> **Status — Disepakati.** Spesifikasi [CHK-SPEC](../planning/progress.md#chk-spec) memakai keputusan [CHK-DATA](../planning/progress.md#checkout-management).

## Problem Statement

Pembeli tamu perlu mengonfirmasi barang, alamat, dan jumlah yang harus dibayar sebelum keranjang menjadi pesanan. Jika stok, pilihan barang, atau biaya berubah, pembeli perlu tahu apa yang harus diperbaiki atau dikonfirmasi kembali.

## Solution

Checkout memvalidasi keranjang dan data pengiriman dalam tenant toko, menampilkan ringkasan, lalu membuat pesanan dan reservasi setelah pembeli mengonfirmasi kondisi terkini. Pembeli menerima tautan privat dan instruksi Transfer Bank Manual.

## User Stories

1. Sebagai pembeli tamu, saya dapat memesan dari keranjang toko tanpa membuat akun dan memberi kontak serta alamat untuk pengiriman.
2. Sebagai pembeli, saya dapat mengonfirmasi barang dan biaya terkini serta memperbaiki pilihan ketika Checkout menemukan masalah.
3. Sebagai pembeli, saya dapat mengulang pengiriman yang responsnya terputus dan memperoleh pesanan semula.
4. Sebagai pembeli, saya dapat menyimpan tautan privat untuk melanjutkan pembayaran dan melihat pengiriman di perangkat lain.

## Implementation Decisions

### Data wajib checkout tamu

**CHK-01 · Identitas dan alamat.** Gunakan keranjang tamu dari tenant toko yang sedang dibuka. Nama dan nomor HP wajib diisi, nomor HP menjadi kontak utama, dan email opsional. Tolak isian wajib kosong atau hanya berisi spasi. Semua pesanan memerlukan alamat tujuan domestik. Detail alamat, provinsi, kabupaten/kota, kecamatan, dan kode pos wajib. Sertakan kelurahan/desa dan patokan bila diisi. Simpan nilai yang diberikan pada pesanan sesuai [CM-01 sampai CM-03](customer-management.md#implementation-decisions) dan [ADR-SPEC](address-location-management.md). Pemakaian ulang nomor HP atau email tidak menggabungkan identitas, mengubah pesanan lama, atau memberi akses ke pesanan lain.

### Keranjang, pilihan, dan ringkasan

- **CHK-02 · Keranjang.** Untuk upaya baru, hanya terima keranjang aktif milik tamu dalam tenant toko yang sama dan berisi item. Saat pengiriman, periksa ulang publikasi produk, kelayakan varian, dan stok tersedia terhadap jumlah setiap item sesuai [CART-06](cart-management.md#item-dan-ketersediaan). Tolak seluruh pengiriman jika ada item bermasalah dan tunjukkan pilihan yang perlu disesuaikan. Pembeli dapat mengubah jumlah, menghapus item, atau mencoba lagi setelah item kembali tersedia. Gunakan pemeriksaan stok yang konsisten dengan penahanan atomik dalam [INV-RES-SPEC](inventory-stock-reservation.md).
- **CHK-03 · Pengiriman dan harga.** Shipping menawarkan **Pengiriman Reguler** saja dengan ongkir tenant sesuai provinsi dan kabupaten/kota tujuan. Asal aktif wajib lengkap dan tarif wajib tersedia. Ringkasan memuat item, varian, kuantitas, harga satuan, subtotal item, metode pengiriman, ongkir, dan total. Hitung setiap subtotal sebagai harga satuan × kuantitas. Total adalah jumlah subtotal ditambah ongkir sekali per pesanan dalam rupiah utuh. Ongkir nol sah. Gunakan harga dan ongkir dari sistem sesuai [TX-CONTRACT](transaction-contract.md) dan [SHP-SPEC](shipping-management.md).
- **CHK-04 · Pembayaran.** Transfer Bank Manual adalah satu-satunya pilihan. Gunakan satu rekening aktif per tenant yang disiapkan melalui konfigurasi operasional. Instruksi lengkap memuat nama bank, nomor rekening, dan nama pemilik rekening. Jika instruksi tidak lengkap, Checkout menolak pengiriman pesanan. Simpan instruksi rekening yang dipakai saat pesanan dibuat agar Payment dan tautan privat menampilkan salinan untuk pesanan tersebut. Perubahan rekening berlaku untuk pesanan baru. Payment memakai total snapshot sebagai tagihan. [PAY-SPEC](payment-management.md)
- **CHK-05 · Konfirmasi ulang.** Pada pengiriman baru, cocokkan varian, kuantitas, harga, ongkir, dan alamat asal terkini dengan ringkasan yang dikonfirmasi. Perubahan salah satu nilai memerlukan ringkasan terbaru dan konfirmasi ulang, termasuk jika total sama. Jika item tidak layak, stok kurang, atau pilihan pengiriman tidak tersedia, tolak pengiriman dengan alasan yang dapat ditindaklanjuti. Konfirmasi ulang atau penolakan tidak membuat pesanan atau reservasi. Aturan ini berlaku setelah pemeriksaan pengulangan permintaan yang sudah berhasil.

### Hasil pengiriman dan pengulangan

- **CHK-06 · Berhasil.** Dalam satu transaksi, buat pesanan **Menunggu Pembayaran**, tahan seluruh stok selama 24 jam dari waktu pembuatan menurut server, dan tandai pengiriman keranjang telah diproses. Simpan snapshot identitas, item, harga, metode dan ongkir, alamat asal dan tujuan yang dipakai, serta metode dan instruksi pembayaran. Kembalikan nomor pesanan, status, tautan privat, tagihan, instruksi transfer, dan tenggat. Order membatasi tautan pada tenant dan pesanan tersebut. Jika penahanan atau pembuatan gagal, keranjang tetap dapat ditindaklanjuti dan tidak ada hasil sebagian. [TX-CONTRACT](transaction-contract.md) · [ORD-SPEC](order-management.md)
- **CHK-07 · Pengulangan.** Gunakan kunci idempotensi dalam cakupan tenant dan keranjang. Kunci dan isi yang sama setelah keberhasilan mengembalikan pesanan semula dengan akses privat, snapshot, dan tenggat awal, termasuk setelah keranjang diproses atau konfigurasi berubah. Kunci sama dengan isi berbeda ditolak. Permintaan bersamaan, dengan kunci sama atau berbeda, membuat paling banyak satu pesanan dan satu reservasi untuk pengiriman keranjang yang sama sesuai TX-02.

## Testing Decisions

Setelah API terintegrasi, jalankan `bru run --env Local` dari `bruno/`. Periksa respons HTTP, pesanan, keranjang, dan stok setelah aksi. Gunakan pengujian transaksi PostgreSQL untuk permintaan bersamaan dan waktu yang dapat dikendalikan untuk memeriksa tenggat sesuai INV-RES-SPEC.

| ID | Kondisi dan aksi | Hasil teramati |
| --- | --- | --- |
| CHK-AT-01 | Kirim keranjang sah tanpa login dengan seluruh data wajib. Ulangi dengan email dan isian alamat opsional. Gunakan beberapa item, lalu uji tarif nol pada pesanan lain. | Pesanan **Menunggu Pembayaran**, keranjang diproses, semua stok ditahan, dan tenggat 24 jam dikembalikan. Nilai opsional tersimpan bila diberikan. Subtotal, ongkir, dan total sesuai rumus. Tautan privat membuka tagihan dan instruksi transfer pesanan yang sama. |
| CHK-AT-02 | Uji keranjang kosong, token keranjang dari toko lain, dan masing-masing kolom wajib kosong atau hanya berisi spasi. | Pengiriman ditolak tanpa membuka data tenant lain atau membuat pesanan dan reservasi. |
| CHK-AT-03 | Kirim tujuan tanpa tarif, gunakan tenant tanpa asal lengkap, lalu uji tenant tanpa instruksi rekening lengkap. | Checkout menyatakan prasyarat yang belum terpenuhi. Tidak ada pesanan maupun reservasi. |
| CHK-AT-04 | Ubah varian atau kuantitas setelah konfirmasi, termasuk perubahan dengan total sama. Uji pula perubahan harga, ongkir, dan asal saat ongkir tetap. | Checkout meminta konfirmasi atas ringkasan terbaru dan belum membuat pesanan atau reservasi. Pengiriman yang valid setelah konfirmasi memakai nilai terbaru. |
| CHK-AT-05 · CART-06 | Setelah ringkasan ditinjau, kurangi stok, ubah produk menjadi Draft, atau tarik varian dalam kasus terpisah. Ulangi setelah menyesuaikan jumlah, menghapus item bermasalah dari keranjang yang masih berisi item, atau memulihkan pilihan. | Pengiriman yang bermasalah ditolak tanpa hasil sebagian. Checkout berhasil setelah semua pilihan dan data valid. Ikuti CART-AT-06. |
| CHK-AT-06 · CM-03 | Buat dua pesanan dengan nomor HP yang sama dan nama berbeda. Coba buka pesanan kedua dengan tautan pertama. | Nama dan kontak tersimpan per pesanan tanpa perubahan pada pesanan pertama. Tautan pertama hanya membuka pesanan pertama. Ikuti CM-AT-01 sampai CM-AT-03. |
| CHK-AT-07 | Setelah sukses, ubah harga, ongkir, asal, dan rekening. Ulangi kunci dan isi awal, lalu uji isi berbeda dengan kunci yang sama. | Ulangan sah mengembalikan pesanan dan tenggat semula. Tautan membuka snapshot dan instruksi rekening awal. Konflik isi ditolak. Checkout baru memakai konfigurasi terkini setelah konfirmasi. |
| CHK-AT-08 | Kirim keranjang yang sama secara bersamaan dengan kunci sama dan berbeda. Untuk keranjang berbeda, perebutkan unit terakhir dan uji keranjang beberapa item ketika satu item gagal ditahan. | Satu pengiriman keranjang menghasilkan paling banyak satu pesanan dan satu reservasi. Hanya satu keranjang memperoleh unit terakhir. Kegagalan tidak meninggalkan pesanan, penahanan sebagian, atau keranjang yang ditandai telah diproses. |

## Desain UI

**UI-CHECKOUT** membuka formulir Checkout langsung dari aksi utama **Checkout sebagai tamu** di awal keranjang valid pada HP dan di panel tindakan pada desktop. Pembeli mengisi kontak dan tujuan, meninjau item, harga, ongkir, dan total dari server, lalu memilih **Kirim pesanan**. Perubahan ringkasan memerlukan konfirmasi ulang meski total sama. Penolakan item mengarahkan pembeli ke keranjang toko yang sama. Pengiriman dengan hasil tak pasti dapat diulang dengan kunci dan payload awal selama upaya masih tersedia di memori halaman. [Rancangan dan skenario CHK-AT-01–08 serta CART-AT-06](../design-notes/storefront-checkout-ui.md)

Konfirmasi menampilkan hasil pesanan, tagihan, instruksi transfer, tenggat reservasi dari server, dan tautan privat yang dapat disalin. Saat UI-CHECKOUT tersedia, tautan sudah membuka ringkasan privat minimal dari API Order pada perangkat lain. UI-ORDER melengkapi halaman pesanan pada rute tersebut. [Akses privat dan batas tahap](../design-notes/storefront-checkout-ui.md#konfirmasi-dan-akses-privat) · [Prompt UI-CHECKOUT](../planning/progress-prompts.md#ui-checkout-dokumen)

## Out of Scope

- Implementasi API dan UI, termasuk pengelolaan rekening melalui UI admin.
- Akun pembeli, ambil sendiri, metode pengiriman atau pembayaran tambahan, diskon, dan pajak terpisah.
- Verifikasi pembayaran, pemenuhan, serta penanganan dana sesudah kedaluwarsa mengikuti cakupan modul masing-masing.

## Further Notes

Implementasi dilacak di [CHK-API](../planning/progress-prompts.md#chk-api). Penerimaan lintas modul dilacak di [TX-AT](../planning/progress-prompts.md#tx-at) dan [CUS-AT](../planning/progress-prompts.md#cus-at).
