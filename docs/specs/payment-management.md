# Payment Management — Transfer Bank Manual dan Verifikasi

> **Status — Disepakati.** Cakupan PAY-SPEC mengikuti [TX-CONTRACT](transaction-contract.md) dan ditautkan dari [Progres Modul](../planning/progress.md#payment-management).

## Problem Statement

Pembeli tamu perlu membayar pesanan melalui transfer bank manual dan menyampaikan bukti yang dapat diperiksa. Staf toko perlu memverifikasi pembayaran tanpa melanggar status pesanan atau mengubah reservasi secara tidak konsisten.

## Solution

Checkout v1 menawarkan Transfer Bank Manual. Pembeli mengunggah gambar bukti transfer. Staf tenant yang berwenang dapat meminta perbaikan bukti atau menyetujui pembayaran. Hasil verifikasi mengikuti status pesanan dan pemicu reservasi yang ditetapkan TX-CONTRACT.

## User Stories

1. Sebagai pembeli tamu, saya dapat mengirim gambar bukti transfer untuk pesanan saya agar staf toko dapat memeriksa pembayaran.
2. Sebagai pembeli tamu, saya dapat memperbaiki dan mengirim ulang bukti yang diminta untuk diperbaiki agar pembayaran dapat diverifikasi.
3. Sebagai staf tenant yang berwenang, saya dapat memeriksa bukti transfer dan menyetujui pembayaran yang cocok dengan tagihan pesanan.
4. Sebagai staf tenant yang berwenang, saya dapat meminta perbaikan bukti dengan alasan agar pembeli tahu tindak lanjut yang diperlukan.

## Implementation Decisions

### PAY-01 · Pilihan bayar Checkout

- Checkout v1 menawarkan tepat satu pilihan pembayaran: **Transfer Bank Manual**. Tidak ada pilihan metode pembayaran lain dalam cakupan ini.
- Pembeli membayar total pesanan yang dikonfirmasi saat Checkout. Payment memakai total snapshot pesanan sesuai [TX-03](transaction-contract.md#tx-03--snapshot-harga); perubahan harga setelah Checkout tidak mengubah tagihan.

### PAY-02 · Bukti transfer

- Pembeli menyampaikan bukti dengan mengunggah gambar. Tidak ada rincian transfer terstruktur yang wajib diisi bersama gambar.
- Bukti dikaitkan dengan pesanan melalui Order. Payment harus memakai pemeriksaan akses Order sebelum membaca atau mengubah bukti, sesuai [TX-04](transaction-contract.md#tx-04--pemeriksaan-akses-pesanan). Referensi pesanan saja tidak memberi hak akses.
- Pengiriman bukti menandai bukti sebagai diterima sistem untuk diperiksa; hal itu bukan persetujuan pembayaran dan tidak mengubah status pesanan atau reservasi.

### PAY-03 · Verifikasi dan hasil pada pesanan

- Staf tenant yang memiliki izin untuk tindakan verifikasi dalam tenant terkait dapat memeriksa gambar melalui akses Order. Staf memverifikasi bahwa transfer benar-benar diterima dan jumlahnya sesuai total snapshot sebelum menyetujui pembayaran.
- Untuk bukti yang belum cukup atau transfer yang belum dapat dicocokkan, staf meminta perbaikan dan memberikan alasan yang dapat dilihat pembeli. Pembeli dapat mengirim bukti yang diperbaiki. Bukti yang diminta untuk diperbaiki tidak mengubah pesanan dari **Menunggu Pembayaran** dan tidak mengomit atau melepas reservasi akibat tindakan tersebut.
- Persetujuan hanya dapat berhasil saat pesanan masih **Menunggu Pembayaran** dan reservasi dapat dikomit. Perubahan status menjadi **Dibayar** dan komit reservasi harus berhasil bersama sesuai [TX-05](transaction-contract.md#tx-05--transisi-pesanan-dan-reservasi). Jika reservasi tidak dapat dikomit, pesanan tetap **Menunggu Pembayaran**.
- Persetujuan dan pembatalan yang bersamaan hanya boleh menghasilkan satu transisi. Pembatalan pesanan **Menunggu Pembayaran** menunggu pemeriksaan bukti selesai; jika pembatalan berhasil, status menjadi **Dibatalkan** dan reservasi aktif dilepas sesuai TX-05. Payment tidak membatalkan pesanan secara mandiri.
- Pengulangan keputusan yang sama tidak boleh mengomit atau melepas reservasi lebih dari sekali. Akses dan izin staf, serta bukti akses pembeli tamu, tetap mengikuti pemeriksaan Order dan aturan tenant pada TX-04.

## Desain UI

Tahap `UI-PAYMENT` memperluas **Tagihan dan pembayaran** pada halaman privat pesanan tamu untuk unggah dan kirim ulang gambar serta melihat hasil pemeriksaan. Di Tenant Admin, **Tinjau pembayaran** membuka halaman verifikasi dalam tenant aktif. Staf `payments.verify` dapat membuka halaman itu melalui tautan internal dengan UUID pesanan. Akses daftar, detail, dan riwayat Order tetap mengikuti `orders.read`. [PAY-01–03](#implementation-decisions) · [ORD-04](order-management.md#ord-04--akses-staf-dan-tamu)

Prasyarat implementasi untuk ORD-04 adalah menambahkan `transactionStatus` dari konteks Order ke `PaymentDtos.ReviewSummary` yang dibaca melalui endpoint Payment. Status transaksi dan status bukti ditampilkan terpisah. Kelayakan di layar menggunakan hasil baca server, sedangkan API memutuskan setiap tindakan berdasarkan keadaan terkini.

[Rancangan layar, syarat UI dan API, pemulihan kegagalan, serta skenario browser](../design-notes/payment-ui.md)

## Testing Decisions

Untuk penerimaan kontrak HTTP, jalankan `bru run --env Local` dari `bruno/`. Periksa respons serta status pesanan dan reservasi sesudah aksi.

| ID | Kondisi dan aksi | Hasil yang teramati |
| --- | --- | --- |
| **PAY-AT-01** | Checkout menawarkan pilihan pembayaran untuk pesanan tamu yang memenuhi syarat. Buat pesanan lalu ubah harga katalog. | Pilihannya hanya Transfer Bank Manual. Pesanan dibuat **Menunggu Pembayaran** dan tagihan tetap memakai total snapshot Checkout. |
| **PAY-AT-02** | Pembeli dengan akses sah mengirim gambar bukti tanpa mengisi rincian transfer terstruktur. | Bukti terhubung ke pesanan. Status tetap **Menunggu Pembayaran** dan reservasi tidak berubah. |
| **PAY-AT-03** | Staf meminta perbaikan bukti dengan alasan, lalu pembeli mengirim bukti yang diperbaiki. | Pembeli dapat melihat alasan dan mengirim ulang bukti. Pesanan tetap **Menunggu Pembayaran**; tidak ada komit atau pelepasan reservasi akibat permintaan perbaikan atau pengiriman ulang. |
| **PAY-AT-04** | Staf tenant yang berwenang memverifikasi transfer sesuai total snapshot ketika pesanan masih menunggu pembayaran dan reservasi dapat dikomit. Ulangi keputusan yang sama. | Pesanan menjadi **Dibayar** dan reservasi dikomit tepat sekali. |
| **PAY-AT-05** | Verifikasi pembayaran ketika reservasi tidak dapat dikomit. | Persetujuan gagal; pesanan tidak menjadi **Dibayar** dan reservasi tidak dikomit. |
| **PAY-AT-06** | Coba membatalkan pesanan saat bukti masih diperiksa, lalu selesaikan pemeriksaan dan batalkan pesanan yang masih memenuhi syarat. | Pembatalan pertama tidak mengubah pesanan. Pembatalan setelah pemeriksaan selesai menghasilkan **Dibatalkan** dan melepas reservasi aktif tepat sekali. Jalankan persetujuan dan pembatalan bersamaan; hanya satu transisi yang berhasil. |
| **PAY-AT-07** | Staf tanpa izin, staf tenant lain, atau pembeli dengan bukti akses untuk pesanan lain mencoba membaca bukti atau menjalankan verifikasi. | Akses ditolak tanpa membuka bukti atau mengubah pesanan maupun reservasi. |

## Out of Scope

- Payment gateway, dompet digital, tunai, pengembalian dana, dan metode selain Transfer Bank Manual.
- Pengelolaan rekening tujuan toko dan antarmuka Checkout/admin terperinci. Sumber instruksi transfer dan salinannya per pesanan mengikuti [CHK-SPEC](checkout-management.md#keranjang-pilihan-dan-ringkasan).
- Status pesanan untuk pembayaran parsial atau lebih bayar.
- Durasi, kedaluwarsa, dan mekanisme tahan, lepas, serta komit reservasi dirinci di [Reservasi Stok Pesanan Checkout](inventory-stock-reservation.md).

## Further Notes

Hasil verifikasi yang menjadi masukan untuk [INV-RES-SPEC](../planning/progress.md#reservasi-stok) adalah: penerimaan atau perbaikan bukti tidak mengubah reservasi; persetujuan pembayaran memicu komit hanya jika pesanan masih **Menunggu Pembayaran** dan reservasi dapat dikomit; pembatalan setelah pemeriksaan bukti selesai dapat melepas reservasi aktif. Detail durasi dan perilaku reservasi tetap ditetapkan di INV-RES-SPEC.

Pembahasan PAY-SPEC ditautkan di [Progres Modul](../planning/progress.md#payment-management). Implementasi mengikuti [PAY-API](../planning/progress-prompts.md#pay-api), dengan kontrak bersama pada [TX-CONTRACT](transaction-contract.md).
