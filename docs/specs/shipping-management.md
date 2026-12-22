# Shipping Management — Ongkir Checkout dan Pemenuhan Pesanan v1

## Problem Statement

Pembeli tamu perlu mengetahui biaya antar sebelum membuat pesanan. Staf toko perlu membatasi penjualan ke tujuan yang bisa dilayani, mengirim paket memakai alamat yang dikonfirmasi pembeli, dan mencatat kapan paket dikirim serta diterima.

## Solution

Setiap toko menetapkan ongkir Pengiriman Reguler per kabupaten/kota tujuan. Checkout menampilkan metode, ongkir, dan total sebelum pembeli membuat pesanan. Order menyimpan pilihan serta alamat yang dipakai. Setelah pembayaran disetujui, staf mencatat pengiriman dan penerimaan agar pembeli dapat mengikuti status melalui pesanannya.

## User Stories

1. Sebagai staf yang berwenang, saya dapat menetapkan alamat asal dan tarif untuk tujuan yang dilayani toko saya agar Checkout hanya menawarkan pengiriman yang bisa kami penuhi.
2. Sebagai pembeli tamu, saya dapat melihat ongkir dan total sebelum membuat pesanan, serta mengonfirmasi ulang ringkasan bila ongkir atau asal berubah.
3. Sebagai staf pemenuhan yang berwenang, saya dapat melihat alamat yang tersimpan dan mencatat kurir, pengiriman, serta penerimaan paket untuk pesanan yang sudah dibayar.
4. Sebagai pembeli tamu dengan akses sah ke pesanan, saya dapat melihat status pemenuhan, kurir, serta nomor resi bila tersedia.

## Implementation Decisions

### SHP-01 · Tarif dan tujuan yang dilayani

- Shipping mengelola satu alamat asal aktif per tenant sesuai [ADR-SPEC](address-location-management.md#kepemilikan-dan-tanggung-jawab). Konfigurasi asal dan tarif hanya dapat dibaca atau diubah oleh staf dengan izin tindakan dalam tenant pemilik.
- Satu tenant memiliki paling banyak satu tarif per pasangan provinsi dan kabupaten/kota tujuan. Shipping memakai nama dari alamat tujuan yang divalidasi Checkout. Untuk pencocokan dan keunikan tarif, abaikan kapitalisasi serta spasi di awal dan akhir masing-masing nama. Nama kabupaten/kota yang sama di provinsi berbeda dapat memiliki tarif berbeda.
- Tarif berupa rupiah utuh, minimal nol, dan dikenakan sekali per pesanan. Tarif nol adalah ongkir yang sah. Kecamatan, kode pos, jumlah item, dan berat tidak mengubah tarif.
- Shipping memberikan satu pilihan **Pengiriman Reguler** beserta nominal dan alamat asal yang dipakai jika alamat asal aktif dan tujuan lengkap serta tarif tujuan tersedia. Shipping menghitung dalam konteks tenant toko. Jika salah satu syarat tidak terpenuhi, Checkout tidak menawarkan pengiriman dan tidak membuat pesanan.

### SHP-02 · Konfirmasi dan snapshot Checkout

- Checkout menampilkan Pengiriman Reguler, ongkir, dan total sebelum pesanan diajukan. Pembeli mengonfirmasi pilihan tersebut bersama ringkasan. Total mengikuti [TX-03](transaction-contract.md#tx-03--snapshot-harga).
- Untuk upaya pembuatan pesanan baru, Checkout meminta Shipping memeriksa kembali ketersediaan pilihan memakai tujuan yang akan disimpan dan asal aktif saat itu. Jika pilihan tidak tersedia, Checkout menolak pembuatan. Jika ongkir atau alamat asal berubah sejak ringkasan dikonfirmasi, Checkout menampilkan ringkasan terbaru dan meminta konfirmasi ulang, termasuk jika perubahan asal menghasilkan nominal yang sama.
- Saat berhasil, Order menyimpan metode, mata uang, ongkir, dan total serta salinan lengkap alamat tujuan dan asal yang sama dengan yang dipakai untuk menentukan ongkir. Perubahan konfigurasi sesudahnya berlaku untuk Checkout berikutnya. Pemenuhan dan tagihan memakai snapshot pesanan yang sudah dibuat.
- Kegagalan validasi atau kebutuhan konfirmasi ulang tidak menghasilkan pesanan maupun reservasi. Pengulangan permintaan yang sudah berhasil dengan kunci dan isi yang sama mengembalikan pesanan semula sesuai [TX-01 dan TX-02](transaction-contract.md#tx-01--pembuatan-dan-identitas-pesanan).

### SHP-03 · Aksi dan status pemenuhan

Order menampilkan status transaksi dan [status pemenuhan](../../GLOSSARY.md#status-pemenuhan) pada pesanan. Shipping menjalankan aturan aksi pemenuhan. Pesanan **Menunggu Pembayaran** atau **Dibatalkan** belum memiliki status pemenuhan dan tidak dapat dikirim. Pesanan mulai **Siap Dikirim** saat berstatus **Dibayar** sesuai [TX-05](transaction-contract.md#tx-05--transisi-pesanan-dan-reservasi).

| Status pemenuhan awal | Aksi staf berwenang | Hasil pada pesanan |
| --- | --- | --- |
| **Siap Dikirim** | Tandai dikirim saat paket diserahkan ke kurir. Isi nama kurir yang tidak kosong setelah spasi tepi dipangkas. Isi nomor resi bila tersedia. | Menjadi **Dikirim**. Nama kurir dan nomor resi jika diisi tersimpan. |
| **Dikirim** | Tandai diterima setelah ada konfirmasi penerimaan paket. | Menjadi **Diterima**. Informasi pengiriman yang tercatat tetap tersedia. |

- Untuk setiap aksi yang berhasil, catat pelaku dan waktu bersama perubahan status. Ulangan aksi yang sama dengan isi yang sama tidak menambah riwayat. Aksi yang melompati urutan, mencoba mengubah isi aksi yang sudah tercatat, atau mengembalikan status ditolak. Permintaan bersamaan untuk aksi yang sama menghasilkan paling banyak satu perubahan dan satu catatan riwayat.
- Aksi pemenuhan mempertahankan status transaksi **Dibayar** dan tidak mengubah reservasi atau saldo stok.

### SHP-04 · Akses pengiriman pada pesanan

- Shipping memakai pemeriksaan akses Order sebelum membaca alamat atau data pengiriman serta sebelum menjalankan aksi pada pesanan, sesuai [TX-04](transaction-contract.md#tx-04--pemeriksaan-akses-pesanan). Staf pemenuhan menggunakan salinan alamat asal dan tujuan dari Order sesuai ADR-SPEC.
- Pembeli yang membuktikan akses atas pesanannya dapat melihat status pemenuhan, nama kurir setelah dicatat, dan nomor resi bila tersedia. Cara membuktikan akses tamu dan pemetaan izin staf dirinci di [ORD-SPEC](../planning/progress-prompts.md#ord-spec).

## Desain UI

`UI-SHIPPING` melanjutkan halaman pesanan staf dan pembeli dari `UI-ORDER`. Di Tenant Admin, **Buka pemenuhan** dari detail Order menuju halaman **Pemenuhan pesanan** pada URL tenant aktif. Staf dengan `shipping.fulfill` juga dapat membukanya lewat tautan internal berisi UUID pesanan. Halaman ini menggunakan proyeksi Shipping, termasuk item, kontak pengiriman, serta snapshot alamat asal dan tujuan. `orders.read` tetap menjadi syarat untuk daftar, detail, dan riwayat Order. [SHP-02–04](#implementation-decisions) · [ORD-04](order-management.md#ord-04--akses-staf-dan-tamu)

Staf mengonfirmasi penyerahan ke kurir untuk menandai **Dikirim**, dengan nama kurir wajib dan resi opsional. Staf mengonfirmasi penerimaan paket untuk menandai **Diterima**. Layar mengikuti status server dan membaca ulang data saat hasil simpan belum pasti atau terjadi konflik. Di Storefront, bagian **Pengiriman** pada pesanan privat menyajikan status terbaru dari pembacaan pesanan, kurir, serta resi jika tercatat. Bukti akses tetap di memori dan dikirim lewat `X-Order-Access`. Proyeksi pembeli hanya menampilkan alamat tujuan dari pesanan. [SHP-03](#shp-03--aksi-dan-status-pemenuhan) · [TX-04–05](transaction-contract.md#tx-04--pemeriksaan-akses-pesanan)

Lihat [rancangan layar, kontrak, pemulihan, dan target browser UI-SHIPPING](../design-notes/shipping-ui.md). [Prompt tahap Dokumen](../planning/progress-prompts.md#ui-shipping-dokumen)

## Testing Decisions

Setelah API terkait terintegrasi, jalankan `bru run --env Local` dari `bruno/`. Periksa respons HTTP, konfigurasi tarif, snapshot, riwayat, dan keadaan pesanan serta stok sesuai skenario.

| ID | Kondisi dan tindakan | Hasil yang teramati |
| --- | --- | --- |
| **SHP-AT-01** | Konfigurasikan tarif pada dua provinsi dengan nama kabupaten/kota yang sama. Ajukan Checkout dengan variasi kapitalisasi dan spasi tepi pada nama wilayah. Ulangi dengan tarif nol, tarif negatif, tarif pecahan, dan konfigurasi ganda untuk pasangan wilayah yang sama. | Tujuan mendapat satu pilihan Pengiriman Reguler dengan tarif dari pasangan wilayah yang benar. Tarif nol dapat dipilih dan total sama dengan subtotal. Tarif negatif, tarif pecahan, dan duplikasi tarif ditolak. |
| **SHP-AT-02** | Ajukan Checkout dengan tujuan tanpa tarif, asal belum lengkap, atau satu kolom wajib tujuan kosong. | Checkout tidak menawarkan pengiriman dan tidak membuat pesanan atau reservasi. |
| **SHP-AT-03** | Ubah tarif setelah ringkasan dikonfirmasi. Ulangi dengan perubahan asal saat tarif tetap, lalu dengan tarif yang tidak lagi tersedia. | Checkout meminta konfirmasi ulang saat tarif atau asal berubah. Jika tarif tidak tersedia, Checkout menolak pembuatan pesanan. Tidak ada pesanan atau reservasi sampai syarat terpenuhi dan ringkasan terbaru dikonfirmasi. |
| **SHP-AT-04** | Buat pesanan, ubah asal dan tarif, lalu ulangi permintaan Checkout yang berhasil dengan kunci dan isi yang sama. Baca pesanan lama untuk pemenuhan dan ajukan Checkout baru. | Ulangan mengembalikan pesanan semula. Order lama tetap menyimpan metode, ongkir, total, dan kedua alamat awal. Pemenuhan memakai kedua salinan itu. Checkout baru menggunakan asal dan tarif saat ini. |
| **SHP-AT-05** | Coba kirim saat pesanan **Menunggu Pembayaran** atau **Dibatalkan**. Pada pesanan lain yang sudah **Dibayar**, coba tandai diterima sebelum dikirim dan tandai dikirim tanpa nama kurir. Jalankan aksi yang sah hingga **Diterima** dengan resi, lalu ulangi alur pada pesanan lain tanpa resi. | Aksi yang tidak memenuhi syarat ditolak. Alur sah menghasilkan **Siap Dikirim → Dikirim → Diterima** dan mencatat kurir, resi jika diisi, pelaku, serta waktu aksi. Pembeli dengan akses sah melihat status, kurir, dan resi yang tersedia. Status transaksi dan stok tidak berubah akibat aksi pemenuhan. |
| **SHP-AT-06** | Ulangi aksi yang berhasil dengan isi yang sama, termasuk permintaan bersamaan, lalu ulangi pencatatan dikirim dengan kurir atau resi berbeda. | Hanya satu perubahan dan satu catatan per aksi. Perubahan terhadap aksi yang sudah tercatat ditolak. Status tidak mundur. |
| **SHP-AT-07** | Coba mengakses konfigurasi atau data pengiriman dan menjalankan aksi sebagai staf tenant lain atau staf tanpa izin yang sesuai. Coba baca pengiriman dengan bukti akses tamu untuk pesanan lain dan coba ubah status sebagai tamu. | Akses dan tindakan yang tidak sah ditolak tanpa membuka data pengiriman atau mengubah konfigurasi, status, maupun riwayat. |

## Out of Scope

- Integrasi kurir, pelacakan otomatis, dan tarif berdasarkan berat atau dimensi.
- Pilihan layanan tambahan, ambil sendiri, pengiriman terpisah, serta retur.

## Further Notes

Spesifikasi ini menutup pembahasan [SHP-SPEC](../planning/progress.md#shipping-management) untuk ongkir dan metode pada DEP-05 serta pemenuhan pada DEP-06. Implementasi dilacak di [SHP-API](../planning/progress-prompts.md#shp-api). Penerimaan terintegrasi mengikuti [TX-AT](../planning/development-dependencies.md#prasyarat-untuk-todo) dan [IG-07](../planning/development-dependencies.md#integration-gates--acceptance-scenarios). ORD-SPEC dan CHK-SPEC memakai keputusan ini untuk kontrak pesanan dan Checkout.
