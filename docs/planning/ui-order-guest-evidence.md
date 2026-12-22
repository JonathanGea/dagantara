# UI-ORDER · Bukti penerimaan Storefront tamu

Implementasi Storefront mencakup ORD-01–04 dan pembacaan tamu pada ORD-AT-07. Konfirmasi Checkout membuka pesanan pada host dan prefiks aktif. Halaman privat menyajikan snapshot pesanan, status transaksi dan pemenuhan, tenggat dari server, status bukti, serta kurir dan resi. Bagian tautan privat tetap menjadi tindakan terakhir. [Spesifikasi Order](../specs/order-management.md#implementation-decisions) · [Desain pembacaan tamu](../design-notes/order-ui.md#storefront-privat) · [Bukti UI-CHECKOUT](ui-checkout-evidence.md)

## Lingkungan dan perintah

Branch child `jonathan/order-guest-walrus` memakai basis `0d32c6b` (`origin/dev_orca`). Penerimaan menjalankan hasil build Angular melalui server Storefront di port `4339`. Spring Boot SF-DATA pada `127.0.0.1:18142` merespons `UP` dan memakai PostgreSQL `Dagantara-SF-Data` pada `127.0.0.1:15442`. [Penyiapan SF-DATA](../../bruno/storefront-management/README.md#siapkan-backend-dan-fixture)

```powershell
# Dari frontend/
npm ci --no-audit --no-fund
npm run build:storefront
$env:PORT = '4339'
$env:BACKEND_URL = 'http://127.0.0.1:18142'
node railway-web.mjs storefront
```

`npm ci` memasang 257 paket. `npm run build:storefront` lulus dengan bundle awal 320,29 kB (85,64 kB estimasi transfer).

Selama uji gangguan, ganti `BACKEND_URL` dengan relay loopback pada `127.0.0.1:18262` yang meneruskan host, prefiks dan header ke port `18142`. Relay mengembalikan `503` satu kali atau menahan satu respons GET privat yang sudah diterima dari Spring. Relay hanya mencatat metode, status dan penanda keberadaan header. Tautan fixture berpindah antartab melalui relay di memori dan alamat yang tercatat di sini hanya rute publik. Gunakan profil Orca terisolasi yang berbeda untuk asal Checkout dan pembaca baru.

```powershell
orca tab profile create --label 'Dagantara Order Guest QA' --scope isolated --json
orca tab profile create --label 'Dagantara Order Guest Fresh' --scope isolated --json
orca tab create --profile <profil> --url http://localhost:4339/ui-order-guest/cart --json
orca goto --page <browserPageId> --url http://localhost:4339/orders/products --json
orca reload --page <browserPageId> --json
orca viewport --page <browserPageId> --width 320 --height 850 --mobile --json
orca viewport --page <browserPageId> --width 390 --height 850 --mobile --json
orca viewport --page <browserPageId> --width 1280 --height 850 --json
orca keypress --page <browserPageId> --key Tab --json
orca keypress --page <browserPageId> --key Shift+Tab --json
orca keypress --page <browserPageId> --key Enter --json
orca keypress --page <browserPageId> --key Space --json
orca eval --page <browserPageId> --expression <pemeriksaan-DOM-yang-mengembalikan-boolean> --json
```

## Ulangi skenario

1. Salin fixture SF-DATA sebelum bagian jam uji dengan UUID baru untuk dua tenant dan seluruh baris turunannya. Gunakan `psql.exe -X -q -w -h 127.0.0.1 -p 15442 -d dagantara -v ON_ERROR_STOP=1` dengan akun aplikasi dari berkas kredensial terenkripsi state `Dagantara-SF-Data`. Di tenant A, pasang stok 50 untuk varian uji, instruksi rekening dan tarif Rp0 untuk Aceh Tengah. Di B, pasang konfigurasi dan tarif Rp7.000. Petakan A ke `localhost/ui-order-guest` dengan alias tambahan `127.0.0.4/products`, serta B ke `localhost/orders` dan `127.0.0.3` tanpa prefiks. Periksa alias bentrok sebelum memasang fixture. [SQL fixture](../../bruno/storefront-management/fixture.sql)
2. Di profil pertama, tambah barang dari katalog atau lewat `PUT {prefix}/api/v1/storefront/cart/items/{variantId}` pada tab toko untuk menyiapkan Cart. Buka Checkout, isi data fiktif, tinjau dan kirim, lalu gunakan **Buka pesanan**. Untuk pesanan pertama A, gunakan dua item, alamat panjang, kelurahan dan patokan. Buat juga satu pesanan pada host langsung B. Buka tautannya dari profil kedua, termasuk melalui slug `orders` milik B. Ulangi di alamat bersih setelah reload dan periksa saat fragmen dimasukkan kembali.
3. Ubah harga dan nama produk, ongkir, alamat asal serta bank milik A setelah pesanan pertama dibuat. Buat pesanan A berikutnya dengan nomor HP sama dan nama serta tujuan berbeda. Bandingkan tampilan lama dan baru. Uji tautan lengkap, bukti A untuk UUID pesanan kedua, prefiks B, toko nonaktif, serta alamat bersih yang hanya membawa nomor/kontak fiktif. Coba penggantian bukti pada rute yang sama saat relay menahan pembacaan yang sah.
4. Melalui SQL yang dibatasi ke tenant dan pesanan fixture, isi `payment_proof_status` dengan `PENDING` dan `CHANGES_REQUESTED` beserta `payment_review_reason`. Atur tenggat pesanan dan reservasi ke masa lalu untuk kasus pemeriksaan bukti saat kedaluwarsa. Siapkan `CANCELLED` pada satu pesanan dan `PAID` dengan `READY_TO_SHIP`, `SHIPPED` serta `RECEIVED` pada pesanan lain. Gunakan resi panjang dan uji juga `tracking_number` kosong. Buka ulang dari tautan sah setiap kali keadaan berubah.
5. Simulasikan Clipboard API yang menolak penyalinan dan gateway yang gagal sementara. Periksa pemulihan lewat keyboard, fokus, pengumuman status, batas lebar serta target sentuh. Hapus baris yang dibuat untuk kedua UUID tenant fixture beserta turunannya setelah sesi, lalu verifikasi tenant reguler dan health tetap tersedia.

URL publik selama fixture sementara tersedia mencakup [Cart A](http://localhost:4339/ui-order-guest/cart), [katalog slug orders](http://localhost:4339/orders/products) dan [katalog host langsung](http://127.0.0.3:4339/products). Untuk mencoba kembali dengan fixture SF-DATA reguler, buka [katalog di slug products](http://localhost:4339/products/products), pilih barang tersedia, isi alamat fiktif di Aceh Tengah dan lanjutkan dari Checkout ke **Buka pesanan**.

## Hasil per skenario

| Skenario | Hasil di browser Orca dan backend SF-DATA |
| --- | --- |
| ORD-AT-07 / CHK-AT-06 · Akses dari konfirmasi | **Lulus.** Checkout A berprefiks dan Checkout B pada host langsung membuka detail melalui **Buka pesanan**. Konfirmasi dan detail dapat menyalin tautan pada asal yang benar. Profil baru membuka pesanan tanpa Cart. Pada tenant B, akses yang sama sah pada slug `orders` dan host langsung. Reload alamat bersih memerlukan tautan lengkap dan menempel ulang tautan memulihkan pembacaan. GET privat membawa header akses tanpa cookie, query, atau referrer, dengan `Cache-Control: no-store` dan `Referrer-Policy: no-referrer` pada respons sukses yang diperiksa. |
| ORD-AT-01/07 · Snapshot dan nomor HP sama | **Lulus.** Nama dan harga produk, tarif, alamat asal, serta bank fixture diubah setelah Checkout. Pesanan lama tetap bertagihan Rp134.000 dengan ongkir Rp0 serta tampilan barang, rekening dan alamat snapshot. Pesanan kedua bertagihan Rp102.000 dengan konfigurasi terbaru. SQL membuktikan ada dua nomor pesanan dan dua nama berbeda dengan satu nilai nomor HP pada tenant A. Pembacaan pertama tidak menampilkan email pesanan kedua, alamat asal, riwayat, gambar bukti atau tombol pembatalan. |
| ORD-AT-07 · Penolakan dan penggantian akses | **Lulus.** Alamat bersih, rute privat berformat salah, bukti salah, bukti pesanan pertama untuk UUID pesanan kedua yang memakai nomor HP sama, URL tenant lain, dan toko nonaktif semua memberi pesan umum tanpa detail. Selama respons sukses pada rute yang sama ditahan, layar memuat tanpa data sebelumnya. Penggantian dengan bukti salah langsung menutup akses dan respons `200` terlambat tidak mengembalikan detail. Bukti sah dapat membuka kembali layar. Jumlah pesanan, riwayat, reservasi dan saldo fisik fixture sama sebelum dan setelah rangkaian penolakan. |
| ORD-AT-03–05/07 · Pembayaran dan pemenuhan | **Lulus.** Bukti **Sedang diperiksa** sebelum tenggat dan **Perlu perbaikan** meniadakan ajakan transfer, serta alasan perbaikan tampil jika tersedia. Setelah backend membaca tenggat yang lewat, **Menunggu Pembayaran**, **Sedang diperiksa** dan **Reservasi kedaluwarsa** tampil bersamaan. Tautan yang sama tetap berlaku setelah **Dibatalkan**. Pada pesanan lain, **Dibayar** tampil terpisah dari **Siap Dikirim**, **Dikirim** dan **Diterima**. Kurir tampil dan resi yang kosong terbaca sebagai **Resi belum dicatat**. Resi yang kemudian terisi tampil pada status kirim dan terima. |
| ORD-AT-07 · Rute tenant dan pemulihan navigasi | **Lulus.** Slug `orders` tetap dapat membuka katalog, Cart dan detail privat pada tujuan masing-masing. Alias `products` membuka katalog dari akar slug, tetap berprefiks saat menavigasi ke detail produk, dan juga membuka pesanan dari rute privat di alias tersebut. Nomor pesanan dan nomor HP yang benar tanpa bukti menghasilkan penolakan yang sama. Simulasi `pagehide`/`pageshow` dengan `persisted: true` menghapus detail dan meminta tautan lengkap, lalu akses sah dapat dibuka kembali. |
| Kondisi baca dan aksesibilitas | **Lulus.** Gateway `503` menampilkan kegagalan sementara dan **Coba buka lagi**. Fokus menuju pesan setelah gagal. Tab mencapai retry, Enter memicu percobaan gagal kedua dengan fokus tetap pada tombol, dan Spasi mengulang pembacaan dengan sukses serta memulihkan fokus ke judul. Enter pada **Salin tautan privat** dengan Clipboard API gagal membuka kolom hanya-baca dengan teks terpilih dan pesan status. Shift+Tab kembali ke tombol. Pada 320, 390, dan 1280 CSS px, label, alamat dan resi panjang membungkus tanpa gulir mendatar. Kontrol salin setinggi 44 px. Detail tersusun satu kolom di HP dan dua kolom di desktop. |

## Batas verifikasi

Penerimaan memakai HTTP lokal, emulasi viewport Orca dan pemeriksaan fokus DOM dengan keyboard. Aturan outline solid 3 px pada kontrol diverifikasi melalui stylesheet karena tab otomatisasi di latar tidak mengaktifkan pseudo-class fokus visual. Pemulihan cache navigasi diuji melalui event `PageTransitionEvent`, dan Clipboard API diuji dengan hasil sukses dan gagal yang dikendalikan. Status Payment dan Shipping berasal dari data fixture yang disiapkan lewat SQL dan dibaca dari API Order aktual. Tahap ini mencakup pembacaan Storefront. Pemeriksaan perangkat fisik, pembaca layar, HTTPS deployment, serta transisi melalui UI Payment dan Shipping berada di luar run ini. Penerimaan Tenant Admin dan Bruno memakai lingkungan worker terpisah.

Dua tab dan profil Orca uji sudah ditutup dan dihapus. SQL sesudah pembersihan memberikan `0|0|0|0|0|2` untuk jumlah tenant sementara, alias, Cart, pesanan, reservasi, dan total tenant yang tersisa. Preview kembali meneruskan langsung ke port `18142`. Pemeriksaan `curl.exe` mengembalikan `200` untuk health preview, katalog publik, kedua identitas toko reguler dan health Spring. Kedua alias sementara yang diperiksa mengembalikan `404`.
