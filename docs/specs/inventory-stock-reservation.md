# Inventory — Reservasi Stok Pesanan Checkout

## Problem Statement

Pembeli perlu kepastian bahwa stok yang berhasil dipesan tetap tersedia selama waktu pembayaran. Toko perlu menawarkan kembali stok setelah tenggat dan memastikan dua pesanan tidak memakai unit yang sama.

## Solution

Checkout yang berhasil menahan semua unit pesanan selama 24 jam. Toko melepas stok saat pembatalan yang sah atau kedaluwarsa, dan mengomit stok ketika staf menyetujui pembayaran sebelum tenggat.

## User Stories

1. Sebagai pembeli tamu, saya bisa melihat tenggat reservasi pesanan agar tahu sampai kapan stok ditahan.
2. Sebagai pembeli yang berebut unit terakhir, saya menerima pesanan dengan stok yang ditahan atau diberi tahu bahwa stok tidak cukup agar bisa menyesuaikan keranjang.
3. Sebagai staf toko, saya bisa melihat reservasi yang kedaluwarsa saat memeriksa bukti transfer agar tahu bahwa pembayaran pesanan tersebut tidak bisa disetujui.
4. Sebagai petugas Inventory, saya mendapat penolakan jika koreksi akan membuat saldo lebih kecil daripada stok yang masih ditahan agar reservasi aktif tetap terpenuhi.

## Implementation Decisions

- **INV-RES-01 — Pembentukan dan tenggat.** Checkout membuat pesanan **Menunggu Pembayaran** dan menahan seluruh kuantitas dalam satu transaksi sesuai TX-01. Gunakan identitas tenant, gudang, dan UUID varian Inventory. Simpan tenggat sebagai waktu pembuatan pesanan menurut server ditambah 24 jam. Reservasi hanya dapat dikomit sebelum tenggat. Pada saat waktu server sama dengan atau melewati tenggat, unit kembali tersedia. Retry mengikuti TX-02 dan mempertahankan tenggat awal.
- **INV-RES-02 — Bukti dan kedaluwarsa.** Unggah, permintaan perbaikan, dan kirim ulang bukti tidak memengaruhi tenggat. Kedaluwarsa berlaku juga saat bukti diperiksa. Pesanan tetap **Menunggu Pembayaran** dan pembeli serta staf yang memiliki akses pesanan dapat melihat keterangan **Reservasi kedaluwarsa**. Staf dapat menyelesaikan peninjauan, tetapi persetujuan gagal setelah reservasi kedaluwarsa. Ketersediaan dan persetujuan harus memperhitungkan tenggat meskipun pencatatan kedaluwarsa belum selesai.
- **INV-RES-03 — Komit dan pembatalan.** Persetujuan oleh staf berwenang mengubah pesanan **Menunggu Pembayaran** menjadi **Dibayar** dan mengurangi saldo serta kuantitas yang ditahan dalam satu transaksi jika reservasi masih aktif. Pembatalan mengikuti TX-05, termasuk syarat menyelesaikan pemeriksaan bukti lebih dahulu. Pembatalan mengubah pesanan menjadi **Dibatalkan** dan melepas reservasi yang masih aktif dalam satu transaksi. Komit dan pelepasan berlaku paling banyak sekali. Kegagalan menyisakan keadaan yang konsisten.
- **INV-RES-04 — Saldo dan ketersediaan.** Stok tersedia per varian adalah saldo gudang tenant dikurangi kuantitas yang masih ditahan. Storefront, Cart, dan Checkout memakai stok tersedia dengan aturan publikasi dan tenant yang berlaku. Pelepasan menambah stok tersedia tanpa mengubah saldo. Komit mengurangi saldo dan kuantitas yang ditahan dengan jumlah yang sama. Koreksi yang membuat saldo lebih rendah dari kuantitas yang masih ditahan ditolak seluruhnya dengan `409`.
- **INV-RES-05 — Persaingan transaksi.** Terapkan keputusan stok dan status secara atomik terhadap keadaan terkini. Jika dua pengiriman keranjang berbeda memperebutkan unit terakhir, satu berhasil dan satu menerima respons stok tidak cukup. Tidak ada prioritas berdasarkan waktu kedatangan. Pengiriman keranjang yang sama mengikuti TX-02. Persetujuan, pembatalan, dan kedaluwarsa tidak dapat menghasilkan lebih dari satu hasil akhir reservasi. Jika persetujuan kalah dari kedaluwarsa, saldo tidak berkurang dan pesanan tidak menjadi **Dibayar**. Pembatalan sah sesudah kedaluwarsa tetap dapat mengubah status pesanan tanpa pelepasan kedua.

## Testing Decisions

Gunakan `bru run --env Local` dari `bruno/` untuk memeriksa respons HTTP serta status pesanan dan ketersediaan setelah aksi. Gunakan pengujian transaksi PostgreSQL untuk aksi bersamaan dan waktu yang dapat dikendalikan untuk memeriksa batas tenggat.

| ID | Kondisi dan aksi | Hasil teramati |
| --- | --- | --- |
| INV-RES-AT-01 | Kirim Checkout beberapa varian dengan stok cukup, lalu ulangi dengan kunci dan isi yang sama. Kirim keranjang lain dengan satu varian kekurangan stok. | Checkout pertama memiliki satu pesanan dan satu reservasi dengan tenggat 24 jam. Retry mengembalikan pesanan dan tenggat semula. Checkout yang gagal tidak meninggalkan pesanan, reservasi, atau perubahan saldo. |
| INV-RES-AT-02 | Unggah bukti, minta perbaikan, dan kirim ulang. Saat bukti masih diperiksa, baca ketersediaan sebelum dan tepat pada tenggat serta coba menyetujui pembayaran pada tenggat. | Tenggat tetap. Tepat pada tenggat, unit tersedia kembali dan persetujuan gagal. Pembeli dan staf berhak akses melihat **Menunggu Pembayaran** dan **Reservasi kedaluwarsa**. |
| INV-RES-AT-03 | Setujui pesanan aktif sebelum tenggat dan ulangi. Untuk pesanan lain, coba batalkan selama pemeriksaan, lalu batalkan setelah pemeriksaan selesai. Ulangi pembatalan dan periksa pula pembatalan setelah kedaluwarsa. | Persetujuan menghasilkan **Dibayar** dan mengurangi saldo sekali. Pembatalan selama pemeriksaan gagal. Pembatalan yang sah menghasilkan **Dibatalkan** dan hanya melepas stok jika masih aktif. |
| INV-RES-AT-04 | Jalankan dua Checkout yang masing-masing meminta unit terakhir. Ulangi dengan satu keranjang dan kunci yang sama maupun berbeda sesuai TX-02. | Untuk dua keranjang, satu pesanan berhasil dan satu mendapat respons stok tidak cukup. Untuk satu keranjang, paling banyak satu pesanan dan satu reservasi terbentuk. Stok tersedia tidak negatif. |
| INV-RES-AT-05 | Jalankan persetujuan dan pembatalan yang memenuhi syarat secara bersamaan. Jalankan persetujuan bersamaan dengan kedaluwarsa dan uji kedua urutan keputusan. | Hanya satu hasil akhir reservasi. Komit sebelum tenggat menghasilkan **Dibayar** dan saldo berkurang sekali. Jika kedaluwarsa berlaku lebih dahulu, persetujuan gagal, saldo tetap, dan stok tersedia kembali. |
| INV-RES-AT-06 | Dengan saldo 5 dan 4 unit ditahan, coba koreksi saldo menjadi 3. Baca kembali saldo dan ketersediaan. Coba akses pesanan dan stok tenant lain. | Koreksi gagal dengan `409`, saldo tetap 5, dan stok tersedia tetap 1. Akses lintas tenant ditolak tanpa membuka data atau mengubah status dan saldo. |

## Out of Scope

- Penanganan dana yang sudah ditransfer ketika reservasi kedaluwarsa.
- Pengiriman, pengembalian barang, dan perubahan aturan pembayaran di luar Transfer Bank Manual v1.

## Further Notes

Keputusan ini menyelesaikan [INV-RES-SPEC](../planning/progress.md#reservasi-stok) dan merinci [DEP-03](../planning/development-dependencies.md#open-decisions--blockers) berdasarkan [TX-CONTRACT](transaction-contract.md) dan [PAY-SPEC](payment-management.md). Gunakan aturan saldo dan identitas varian dari [Inventory Management](inventory-management.md) serta pemeriksaan item dari [Cart Management](cart-management.md).
