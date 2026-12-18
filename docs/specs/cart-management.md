# Cart Management — Keranjang Tamu dan Ketersediaan Stok v1

> **Status — Disetujui.** Spesifikasi ini menetapkan aturan keranjang tamu dan menyelesaikan [DEP-02](../planning/development-dependencies.md#dep-02-cart-item-availability).

## Problem Statement

Pembeli ingin melanjutkan pilihannya saat kembali ke toko. Selama ia pergi, stok bisa berubah atau toko bisa menarik produk dan varian dari penjualan. Pembeli perlu melihat pilihan sebelumnya dan memahami perubahan yang harus ia tanggapi sebelum memesan.

## Solution

Simpan keranjang tamu per toko dan kenali keranjang saat pembeli kembali lewat browser yang sama. Tampilkan stok terkini pada pilihan yang masih dijual. Jika suatu pilihan tidak bisa dipenuhi, pertahankan item dan jumlahnya, lalu tunjukkan pilihannya di keranjang agar pembeli bisa menyesuaikan sebelum mengirim pesanan.

## User Stories

1. Sebagai pembeli tamu, saya bisa melanjutkan keranjang saat membuka kembali toko di browser yang sama agar saya tidak perlu memilih ulang.
2. Sebagai pembeli tamu, saya bisa menambah varian, mengubah jumlah, dan menghapus item agar keranjang mencerminkan pilihan saya.
3. Sebagai pembeli yang kembali, saya bisa melihat jumlah stok terbaru dan peringatan saat pilihan saya tidak bisa dipenuhi agar saya tahu apa yang perlu disesuaikan.
4. Sebagai pembeli yang melihat produk atau varian ditarik, saya bisa mengenali dan menghapus pilihan tersebut agar dapat memesan item lain di keranjang.

## Implementation Decisions

### Identitas dan penyimpanan keranjang

- **CART-01 — Keranjang tamu per toko.** Simpan item di server dan kenali keranjang dengan penanda acak yang diterbitkan server dalam cookie persisten browser. Ikat penanda pada tenant yang dipetakan dari URL toko. Cakupan cookie mengikuti alamat toko, termasuk prefiks bila ada, dan harus tersedia bagi Cart dan Checkout. Toko berbeda pada hostname yang sama punya penanda terpisah. Semua baca dan tulis keranjang memerlukan kecocokan tenant dan penanda. Browser tanpa penanda yang valid untuk toko itu melihat keranjang kosong dan dapat memulai keranjang melalui penambahan yang valid. Terapkan [CM-01 dan CM-02](customer-management.md#implementation-decisions).
- **CART-02 — Melanjutkan keranjang.** Selama penanda tersedia di browser yang sama, kembalikan keranjang beserta pilihan tersimpannya tanpa pengosongan karena lama tidak aktif. Pembukaan kembali mengevaluasi ketersediaan terbaru tanpa mengubah pilihan tersimpan.

Sajikan penanda melalui cookie `HttpOnly` dengan cakupan hostname toko dan atribut `Secure` pada HTTPS. Lindungi mutasi berbasis cookie dari permintaan lintas origin dan tetapkan `Cache-Control: no-store` pada respons Cart.

### Item dan ketersediaan

- **CART-03 — Tambah, ubah, dan hapus.** Simpan paling banyak satu item per UUID varian dalam satu keranjang, dengan jumlah bilangan bulat positif. Cek bahwa produk masih terbit, varian masih dijual di toko tersebut, dan jumlah akhir dapat dipenuhi saat item baru ditambah atau jumlah dinaikkan. Tolak perubahan yang gagal validasi tanpa mengubah keranjang. Pembeli dapat mengurangi jumlah yang sudah tersimpan atau menghapus item, termasuk ketika item masih bermasalah. Setelah pengurangan, evaluasi kembali apakah jumlah baru bisa dipenuhi.
- **CART-04 — Stok terkini.** Gunakan saldo terkini per varian dari [Inventory](inventory-management.md#ketersediaan-untuk-storefront). Cart boleh menampilkan angka stok untuk varian yang dijual di toko tersebut dan sudah ada di keranjang atau sedang ditambahkan. Jika stok cukup, tampilkan jumlah stok terkini. Jika stok kurang, termasuk saat nol, pertahankan jumlah pilihan dan tampilkan peringatan. Aturan publikasi produk dan varian mengikuti [Product Management](product-management.md#publikasi-dan-storefront).
- **CART-05 — Produk atau varian ditarik.** Jika produk kembali ke Draft atau varian sudah tidak disediakan, tampilkan item tersimpan sebagai **Tidak tersedia** dengan nama produk dan pilihan varian yang sudah diketahui pembeli. Simpan label pilihan saat item ditambahkan agar tetap bisa ditampilkan jika varian sudah tidak dapat dibaca. Tahan penambahan jumlah pada pilihan tersebut. Saat produk atau varian yang sama kembali tersedia, evaluasi lagi terhadap stok saat itu.
- **CART-06 — Syarat saat mengirim pesanan.** Checkout membaca keranjang dalam konteks toko yang sama dan memeriksa ulang publikasi, ketersediaan varian, serta kecukupan stok untuk semua item saat pembeli mengirim pesanan. Jika masih ada item yang gagal pemeriksaan, tolak pengiriman tanpa membuat pesanan. Pembeli bisa menyesuaikan atau menghapus pilihan bermasalah dan mencoba lagi.

### Kontrak HTTP Cart

Gunakan jalur Storefront relatif terhadap URL toko, yaitu `/api/v1/storefront/cart` dengan prefiks toko bila berlaku. Gunakan pola `ApiResponse` untuk sukses dan `ProblemDetail` untuk penolakan sesuai kontrak backend Dagantara.

| Operasi | Hasil |
| --- | --- |
| `GET /api/v1/storefront/cart` | `200` dengan item keranjang atau daftar kosong. |
| `PUT /api/v1/storefront/cart/items/{variantId}` dengan `quantity` | Tetapkan jumlah akhir item. `200` dengan keadaan keranjang setelah perubahan. |
| `DELETE /api/v1/storefront/cart/items/{variantId}` | Hapus item dari keranjang. `200` dengan keadaan keranjang setelah perubahan. |

Setiap item memuat identitas produk dan varian, label pilihan, jumlah pilihan, dan status Cart `AVAILABLE`, `INSUFFICIENT_STOCK`, atau `UNAVAILABLE`. Varian yang masih dijual memuat `availableQuantity`. Untuk `UNAVAILABLE`, gunakan identitas dan label yang sudah tersimpan di keranjang.

Tolak jumlah yang tidak valid dengan `400`. Gunakan `404` untuk toko yang tidak tersedia dan untuk penambahan varian baru yang tidak bisa diakses dalam konteks toko. Gunakan `409` jika jumlah yang diminta melebihi stok atau jika pembeli menaikkan jumlah item tersimpan yang tidak lagi dijual. Pada penolakan karena stok, sertakan `availableQuantity` untuk varian tersebut. Hasil baca dan penolakan hanya mencakup data dari toko yang dipetakan server.

## Testing Decisions

Jalankan `bru run --env Local` dari `bruno/`. Gunakan Toko Kopi Gayo dengan produk terbit **Kopi Arabika Gayo**, varian **250 g**, dan Toko B dengan identitas katalog berbeda. Uji Cart melalui API tanpa autentikasi pembeli. Jalankan skenario pengiriman pesanan setelah integrasi Checkout tersedia.

| ID | Kondisi dan tindakan | Hasil yang harus teramati |
| --- | --- | --- |
| **CART-AT-01** (CART-01, CART-02) | Tambahkan dua bungkus 250 g, lalu baca lagi keranjang dengan penanda yang sama saat perubahan terakhir sudah berumur lebih dari tujuh hari. Baca lagi dari klien tanpa penanda. | Keranjang pertama tetap berisi dua bungkus. Klien tanpa penanda melihat keranjang kosong. |
| **CART-AT-02** (CART-01, CART-03) | Buat keranjang di Toko Kopi Gayo. Coba baca, ubah, dan hapus item dari URL Toko B dengan penanda dan varian toko asal. | Toko B tidak menampilkan isi keranjang asal atau stok varian tersebut. Keranjang di Toko Kopi Gayo tetap sama. Keranjang yang dibuat secara sah di Toko B bisa dibuka kembali secara independen. |
| **CART-AT-03** (CART-03, CART-04) | Simpan satu bungkus saat stok dua, lalu minta jumlah akhir tiga. Baca ulang keranjang, ubah jumlah menjadi dua, dan coba penulisan jumlah yang tidak valid. | Permintaan tiga ditolak dengan `409` dan `availableQuantity` bernilai dua. Jumlah tersimpan tetap satu sampai permintaan jumlah dua berhasil. Input jumlah yang tidak valid ditolak dengan `400` dan jumlah tetap dua. |
| **CART-AT-04** (CART-04) | Simpan dua bungkus saat stok 10. Turunkan stok menjadi enam, lalu satu, dan baca keranjang setiap kali. | Pada stok enam, status `AVAILABLE` dan angka enam terlihat. Pada stok satu, status `INSUFFICIENT_STOCK` dan angka satu terlihat, sedangkan jumlah pilihan tetap dua. Setelah jumlah dikurangi menjadi satu, status kembali `AVAILABLE`. |
| **CART-AT-05** (CART-03, CART-05) | Uji produk yang kembali ke Draft dan varian yang tidak lagi dijual dengan dua data uji. Pada setiap kasus, baca item tersimpan, coba menambah jumlah dan menambah varian tersebut ke keranjang baru. Hapus satu item yang bermasalah. Pada kasus lain, buat pilihan yang sama tersedia kembali dan baca keranjang. | Item tersimpan mempertahankan label dan jumlah dengan status `UNAVAILABLE`. Kedua bentuk penambahan ditolak. Item yang dipilih untuk dihapus hilang. Item yang dipulihkan kembali `AVAILABLE` jika stok cukup. |
| **CART-AT-06** (CART-06, integrasi Checkout) | Siapkan keranjang valid. Setelah pembeli meninjau keranjang, turunkan stok di bawah jumlah pilihan atau tarik produk/varian sebelum permintaan pengiriman pesanan. Ulangi pengiriman setelah jumlah disesuaikan, item bermasalah dihapus, atau produk/varian kembali tersedia. | Setiap pengiriman yang masih bermasalah ditolak tanpa membuat pesanan. Checkout dapat membuat pesanan setelah semua pilihan bisa dipenuhi dan data checkout lainnya valid. |

## Desain UI

**UI-CART** memakai detail produk SF-UI untuk menambah varian dan tautan **Keranjang** di header untuk membuka halaman penuh di toko yang sama. Pembeli tamu bisa meninjau pilihan tersimpan, mengubah jumlah, menghapus, dan memperbaiki item bermasalah berdasarkan status Cart. Rancangan memetakan CART-01–05 ke alur dan skenario browser untuk tahap Implementasi. [Desain keranjang Storefront](../design-notes/storefront-cart-ui.md)

**Checkout sebagai tamu** menjadi aksi utama yang terlihat sejak awal halaman pada HP ketika UI-CHECKOUT siap dan semua item dapat dilanjutkan. Sampai navigasinya tersedia, halaman menyediakan **Lanjut belanja**. CART-06 tetap berlaku saat pengiriman pesanan dan penerimaan browser alur itu mengikuti UI-CHECKOUT. [Prompt UI-CART](../planning/progress-prompts.md#ui-cart-dokumen) · [Prompt UI-CHECKOUT](../planning/progress-prompts.md#ui-checkout-dokumen)

## Out of Scope

- Pemulihan keranjang lintas browser atau perangkat dan akun pembeli.
- Reservasi stok ([DEP-03](../planning/development-dependencies.md#open-decisions--blockers)), penguncian harga, dan snapshot harga pesanan ([DEP-07](../planning/development-dependencies.md#open-decisions--blockers)).
- Isian checkout, siklus pesanan, dan perlakuan keranjang setelah pesanan berhasil dibuat. Tahap frontend memakai hasil API untuk menampilkan stok dan peringatan di keranjang.

## Further Notes

API Cart dan CART-AT-01 sampai CART-AT-05 bisa dikerjakan dengan kontrak tenant, katalog, dan inventaris yang tersedia. Terapkan CART-06 dan jalankan CART-AT-06 bersama [Checkout Management](checkout-management.md). Uji checkout tamu lintas modul mengikuti [CM-AT-01 sampai CM-AT-03](customer-management.md#testing-decisions).
