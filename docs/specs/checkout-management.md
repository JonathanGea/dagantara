# Checkout Management

> **Status — Draf awal.** Data wajib checkout tamu telah disepakati di [CHK-DATA](../planning/progress.md#checkout-management). Finalisasi spesifikasi Checkout dilacak di [CHK-SPEC](../planning/progress-prompts.md#chk-spec).

## Problem Statement

Pembeli perlu memastikan detail pembelian sebelum pilihan di keranjang menjadi pesanan.

## Solution

Rumuskan informasi dan validasi yang diperlukan agar pembeli dapat mengirim pesanan dari keranjangnya.

## User Stories

Isi daftar cerita pengguna setelah pelaku, kebutuhan, dan batas versi pertama disepakati.

## Implementation Decisions

**Kontrak bersama.** Ikuti [Kontrak Transaksi](transaction-contract.md) untuk pembuatan pesanan dan reservasi, idempotensi, serta snapshot harga.

**Aturan identitas.** Checkout menerima keranjang tamu dari toko yang sama dan meneruskan identitas serta kontak tamu untuk disimpan pada pesanan. Ikuti [CM-01 sampai CM-03](customer-management.md#implementation-decisions).

**Validasi keranjang.** Periksa kembali kelayakan produk dan varian serta kecukupan stok saat pembeli mengirim pesanan. Tolak pengiriman bila ada item yang tidak bisa dipenuhi. Ikuti [CART-06](cart-management.md#item-dan-ketersediaan) dan verifikasi melalui [CART-AT-06](cart-management.md#testing-decisions).

**Rujukan pembahasan.** [DEP-05 dan DEP-07](../planning/development-dependencies.md#open-decisions--blockers)

### Data wajib checkout tamu

**Identitas dan kontak pembeli.** Nama pembeli dan nomor HP wajib diisi sebelum pesanan dapat dibuat. Nomor HP menjadi kontak utama. Pembeli boleh memberikan email sebagai kontak tambahan. Setiap pesanan menyimpan nama, nomor HP, dan email jika diisi, sesuai [CM-03](customer-management.md#implementation-decisions).

**Alamat tujuan.** Semua pesanan tamu v1 memakai pengiriman dan memerlukan alamat tujuan sebelum pesanan dapat dibuat. Kolom minimum alamat serta nilai yang diteruskan ke Order mengikuti [Address & Location Management](address-location-management.md#implementation-decisions).

## Testing Decisions

Verifikasi keputusan CHK-DATA setelah API Checkout dan Order terintegrasi. Jalankan `bru run --env Local` dari `bruno/` dan periksa respons serta keadaan pesanan yang tersimpan.

- Dengan keranjang dari toko yang sama, semua item tersedia, dan syarat checkout lain terpenuhi, kirim nama, nomor HP, dan alamat tujuan tanpa email. Checkout berhasil dan pesanan menyimpan identitas serta kontak yang diberikan. Ulangi dengan email untuk memastikan pesanan juga menyimpan email jika diisi. Gunakan [CM-AT-01 sampai CM-AT-03](customer-management.md#testing-decisions) untuk penerimaan integrasi identitas tamu.
- Ulangi pengiriman dengan masing-masing isian wajib dikosongkan secara terpisah. Checkout menolak setiap permintaan dan tidak membuat pesanan.
- Isi semua data wajib, lalu kurangi stok atau tarik produk atau varian sebelum pembeli mengirim pesanan. Checkout menolak permintaan dan tidak membuat pesanan, sesuai [CART-AT-06](cart-management.md#testing-decisions).

## Out of Scope

Ambil sendiri di luar cakupan Checkout v1.
