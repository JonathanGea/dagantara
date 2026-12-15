# Kontrak Transaksi Checkout, Order, Payment, Shipping, dan Inventory

## Problem Statement

Pembeli tamu perlu tahu pesanan mana yang harus dibayar dan berapa nominalnya. Staf toko perlu memeriksa pembayaran dan meneruskan pesanan ke pengiriman tanpa mengubah stok dua kali atau mengakses pesanan toko lain.

## Solution

Checkout yang berhasil menghasilkan pesanan **Menunggu Pembayaran** dengan nominal tetap dan stok yang sudah ditahan. Order menyediakan pemeriksaan akses bersama. Hasil verifikasi pembayaran dan pembatalan menentukan perubahan pesanan serta reservasi.

## User Stories

1. Sebagai pembeli tamu, saya dapat mengirim ulang Checkout yang responsnya terputus dan memperoleh pesanan yang sama.
2. Sebagai pembeli tamu, saya dapat membayar nominal yang dikonfirmasi saat Checkout dan memperbaiki bukti transfer yang ditolak untuk diperbaiki.
3. Sebagai staf tenant yang berwenang, saya dapat memverifikasi pembayaran atau membatalkan pesanan yang memenuhi syarat, dengan perubahan stok yang konsisten.
4. Sebagai staf pemenuhan, saya dapat melanjutkan pesanan yang sudah dibayar sesuai akses saya terhadap pesanan tersebut.

## Implementation Decisions

### TX-01 · Pembuatan dan identitas pesanan

Checkout menerapkan [CHK-DATA](checkout-management.md#data-wajib-checkout-tamu) dan memvalidasi ulang kelayakan item serta stok sesuai [CART-06](cart-management.md#item-dan-ketersediaan). Checkout membuat pesanan **Menunggu Pembayaran** dan reservasi dalam satu transaksi. Jika salah satu item gagal divalidasi atau stoknya gagal ditahan, transaksi gagal tanpa pesanan atau reservasi sebagian.

Setiap pesanan memiliki ID internal unik dan tetap yang dirujuk oleh Order, Payment, dan Shipping. Pembeli dan staf memakai nomor pesanan yang unik dalam toko. Pencarian dengan nomor pesanan memakai konteks toko. Identitas dan kontak tamu disimpan per pesanan sesuai [CM-03](customer-management.md#implementation-decisions).

### TX-02 · Idempotensi Checkout

Kunci idempotensi mewakili satu upaya Checkout dalam cakupan tenant dan keranjang tamu. Pengulangan permintaan yang sudah berhasil dengan kunci dan isi sama mengembalikan pesanan yang sama, termasuk setelah keranjang diproses. Kunci yang sama dengan isi berbeda ditolak. Permintaan bersamaan menghasilkan paling banyak satu pesanan dan satu reservasi untuk pengiriman keranjang yang sama, termasuk ketika memakai kunci berbeda.

### TX-03 · Snapshot harga

Order menyimpan mata uang, harga satuan, kuantitas, subtotal item, ongkir, dan total saat Checkout berhasil. Total v1 memakai rupiah utuh dan menjumlahkan subtotal item serta ongkir, tanpa perhitungan diskon atau pajak terpisah. Jika harga atau ongkir berubah sejak ringkasan ditampilkan, Checkout meminta konfirmasi nominal terbaru sebelum membuat pesanan. Payment memakai total tersimpan. Perubahan harga katalog atau ongkir setelah Checkout tidak mengubah tagihan pesanan.

### TX-04 · Pemeriksaan akses pesanan

Order menyediakan pemeriksaan bersama atas kecocokan tenant dan hak aktor terhadap pesanan serta tindakan yang diminta. Untuk tamu, Order memeriksa bukti akses terhadap pesanan tersebut. Untuk staf, Order memeriksa izin tindakan dalam konteks tenant. ID internal dan nomor pesanan berfungsi sebagai referensi dan tidak memberi hak akses. Payment dan Shipping wajib memakai pemeriksaan Order sebelum membaca atau mengubah data terkait pesanan dan tetap memeriksa aturan proses masing-masing. ORD-SPEC merinci cara tamu membuktikan akses dan izin staf.

### TX-05 · Transisi pesanan dan reservasi

| Pemicu | Hasil pada pesanan | Hasil pada reservasi |
| --- | --- | --- |
| Checkout berhasil | Pesanan baru berstatus **Menunggu Pembayaran**. | Stok ditahan dalam transaksi pembuatan pesanan. |
| Bukti transfer diterima atau ditolak untuk diperbaiki | Tetap **Menunggu Pembayaran**. | Tidak ada komit atau pelepasan akibat hasil ini. Aturan kedaluwarsa tetap berlaku. |
| Pembayaran disetujui saat pesanan masih **Menunggu Pembayaran** dan reservasi dapat dikomit | Menjadi **Dibayar** dan dapat diteruskan ke pemenuhan. | Reservasi dikomit bersama perubahan status. |
| Staf berwenang membatalkan pesanan **Menunggu Pembayaran** | Menjadi **Dibatalkan**, status akhir. Pemeriksaan bukti yang masih tertunda harus selesai sebelum pembatalan. | Reservasi dilepas jika masih aktif, bersama perubahan status. |

Jika reservasi tidak dapat dikomit, persetujuan tidak mengubah pesanan menjadi **Dibayar**. Jika persetujuan dan pembatalan berjalan bersamaan, hanya satu transisi yang berhasil. Pengulangan keputusan yang sama tidak boleh mengomit atau melepas stok dua kali.

## Testing Decisions

Setelah API terintegrasi, jalankan `bru run --env Local` dari `bruno/`. Periksa respons HTTP dan keadaan Order serta stok sesudah aksi.

- **TX-AT-01** — Checkout dengan data tamu yang sah dan stok cukup membuat pesanan **Menunggu Pembayaran** dan menahan stok. Jika salah satu item tidak dapat dipenuhi, tidak ada pesanan atau reservasi sebagian.
- **TX-AT-02** — Ulangi Checkout berhasil dengan kunci dan isi sama. Respons merujuk pesanan yang sama. Ubah isi dengan kunci yang sama dan pastikan permintaan ditolak. Kirim permintaan bersamaan dengan kunci sama dan berbeda untuk pengiriman keranjang yang sama dan periksa jumlah pesanan serta reservasi.
- **TX-AT-03** — Ubah harga atau ongkir setelah ringkasan tampil. Checkout meminta konfirmasi ulang. Ubah nominal lagi setelah pesanan dibuat dan pastikan Payment memakai total tersimpan.
- **TX-AT-04** — Coba aksi Payment dan Shipping dengan akses yang sesuai, lalu dengan tenant berbeda, bukti akses tamu untuk pesanan lain, atau izin staf yang kurang. Aksi yang ditolak tidak membuka data atau mengubah keadaan pesanan.
- **TX-AT-05** — Terima bukti, tolak untuk diperbaiki, lalu setujui dengan reservasi yang dapat dikomit. Dua tindakan pertama mempertahankan status **Menunggu Pembayaran** tanpa komit atau pelepasan akibat tindakan itu. Persetujuan mengubah status menjadi **Dibayar** dan mengomit stok sekali. Persetujuan tanpa reservasi yang dapat dikomit tidak mengubah status menjadi **Dibayar**.
- **TX-AT-06** — Coba batalkan ketika bukti masih diperiksa dan pastikan pesanan tetap **Menunggu Pembayaran**. Setelah pemeriksaan selesai dan pesanan masih memenuhi syarat, pembatalan mengubah status menjadi **Dibatalkan** serta melepas stok aktif sekali. Uji ulang pembatalan dan jalankan persetujuan serta pembatalan bersamaan untuk memastikan hanya satu hasil akhir yang tercatat.

## Out of Scope

- Pembatalan setelah **Dibayar** dan pengembalian dana.
- Detail bukti, tindakan verifikasi, dan penanganan transfer yang memerlukan tindak lanjut, yang dibahas di PAY-SPEC.
- Durasi reservasi, kedaluwarsa saat bukti sedang diperiksa, serta mekanisme tahan, lepas, dan komit stok dirinci di [Reservasi Stok Pesanan Checkout](inventory-stock-reservation.md).
- Perhitungan ongkir dan status pemenuhan terperinci, yang dibahas di SHP-SPEC, serta snapshot alamat yang dibahas di ADR-SPEC.

## Further Notes

Kontrak ini mencatat keputusan bersama untuk [TX-CONTRACT](../planning/progress-prompts.md#tx-contract) terkait [DEP-03, DEP-06, dan DEP-07](../planning/development-dependencies.md#open-decisions--blockers). Pembagian keputusan lanjutan mengikuti [prasyarat transaksi](../planning/development-dependencies.md#prasyarat-untuk-todo).
