# UI-CHECKOUT · Bukti penerimaan Storefront

Cakupan meliputi CHK-01–07, CM-01–03 dan CART-06, dari aksi **Checkout sebagai tamu** sampai konfirmasi serta pembacaan pesanan privat. [Desain Storefront](../design-notes/storefront-checkout-ui.md) · [Spesifikasi Checkout](../specs/checkout-management.md) · [Bukti TX-AT dan CUS-AT](tx-cus-acceptance-evidence.md)

## Lingkungan dan cara mencoba

Basis child adalah `b99d3e4` (`origin/dev_orca`). Penerimaan memakai hasil build Storefront, Spring Boot SF-DATA di `127.0.0.1:18142`, serta PostgreSQL khusus `Dagantara-SF-Data` di `127.0.0.1:15442`. Setelah jeda sesi, instance yang sama dinyalakan kembali tanpa menerapkan ulang migrasi. Health Spring mengembalikan HTTP 200 dan `UP`. [Penyiapan SF-DATA](../../bruno/storefront-management/README.md#siapkan-backend-dan-fixture)

```powershell
# Dari frontend/
npm ci --no-audit --no-fund
npm run build:storefront
$env:STOREFRONT_BACKEND_URL = 'http://127.0.0.1:18142'
npm run dev:storefront -- --host 127.0.0.1 --port 4329

# Untuk menjalankan hasil build, gunakan terminal lain di frontend/.
$env:PORT = '4319'
$env:BACKEND_URL = 'http://127.0.0.1:18142'
node railway-web.mjs storefront
```

Build produksi lulus dengan Node 24.15.0. Ukuran bundle awal 314,40 kB. Server build meneruskan API ke origin yang sama. Selama penerimaan, `BACKEND_URL` menunjuk relay loopback `http://127.0.0.1:18252` yang mempertahankan host, skema, prefiks, dan cookie saat meneruskan permintaan ke Spring. Relay hanya mengubah pengiriman pada langkah gangguan yang tercatat. Pembandingan payload ulangan berlangsung di memori relay dan hanya menghasilkan keputusan sama atau berbeda.

URL storefront publik lokal untuk penerimaan dengan fixture sementara:

- Toko A berprefiks. [Katalog A](http://localhost:4319/ui-checkout/products) · [Cart A](http://localhost:4319/ui-checkout/cart) · [Checkout A](http://localhost:4319/ui-checkout/checkout)
- Toko B di origin yang sama. [Katalog B](http://localhost:4319/orders/products) · [Cart B](http://localhost:4319/orders/cart) · [Checkout B](http://localhost:4319/orders/checkout)
- Toko B pada host langsung. [Katalog langsung](http://127.0.0.2:4319/products) · [Cart langsung](http://127.0.0.2:4319/cart) · [Checkout langsung](http://127.0.0.2:4319/checkout)
- Akar slug yang bertabrakan dengan nama halaman. [Slug checkout](http://localhost:4319/checkout)

Untuk peninjauan dengan data SF-DATA reguler setelah pembersihan, buka [katalog produk fixture](http://localhost:4329/products/products), pilih Hitam/M pada Kaos Pilihan atau produk lain yang tersedia, tambah ke Cart, lalu buka [Cart toko](http://localhost:4329/products/cart). Isi provinsi **Aceh** dan kabupaten/kota **Aceh Tengah** agar tarif fixture berlaku. Isi kontak dan field alamat lain dengan data fiktif. Aktifkan **Tinjau pesanan**, lalu **Kirim pesanan**. **Buka pesanan** membaca ringkasan melalui endpoint privat. Untuk uji lintas perangkat, salin tautan privat ke profil uji kedua. [Tarif fixture SF-DATA](../../bruno/storefront-management/fixture.sql) · [Katalog fixture](../../bruno/storefront-management/README.md#fixture-untuk-sf-ui)

## Fixture dan perintah browser

Buat dua tenant sementara dari struktur `bruno/storefront-management/fixture.sql` dengan UUID baru untuk tenant dan baris turunannya. Salin konfigurasi A, siapkan stok 50 untuk pilihan yang akan diuji, beri A tarif nol, dan beri B tarif Rp7.000. Hubungkan A ke `localhost/ui-checkout` dan `localhost/checkout`, lalu B ke `localhost/orders` dan host `127.0.0.2`. Perpanjang nama A dan salah satu produk A. Seluruh perubahan skenario dibatasi ke dua tenant sementara. Pembuatan atau penghapusan fixture tidak menggunakan koneksi milik worker Bruno.

```powershell
orca tab profile create --label 'Dagantara Checkout QA' --scope isolated --json
orca tab profile create --label 'Dagantara Checkout QA Fresh' --scope isolated --json
orca tab create --profile <profil> --url http://localhost:4319/ui-checkout/cart --json
orca goto --page <id> --url http://localhost:4319/ui-checkout/checkout --json
orca viewport --page <id> --width 320 --height 850 --mobile --json
orca viewport --page <id> --width 390 --height 850 --mobile --json
orca viewport --page <id> --width 1280 --height 850 --json
orca keypress --page <id> --key Tab --json
orca keypress --page <id> --key Shift+Tab --json
orca keypress --page <id> --key Enter --json
orca keypress --page <id> --key Space --json
orca eval --page <id> --expression <pemeriksaan-DOM-tanpa-data-sensitif> --json
```

Siapkan Cart lewat API Cart dari tab uji agar browser memakai cookie aktual. Pengujian UI berjalan melalui DOM, klik tombol atau tautan, keyboard, dan navigasi Orca. Pemeriksaan SQL memakai akun aplikasi dari berkas kredensial SF-DATA dan mengeluarkan jumlah baris atau keadaan uji. Tautan privat uji diteruskan antartab lewat relay sementara dalam memori. Laporan menyimpan label UI, status HTTP dan hasil pemeriksaan. Uji tidak memakai akun pembeli.

## Hasil per skenario

| Skenario | Kondisi, tindakan, dan pemeriksaan browser |
| --- | --- |
| CHK-AT-01 | **Lulus.** Kirim eksplisit dari toko A dengan dua item dan email kosong. Quote sukses menampilkan ongkir Rp0 dan total Rp134.000. PostgreSQL mencatat satu upaya, satu Cart terproses, dan satu reservasi berisi dua baris. Konfirmasi menunjukkan **Menunggu Pembayaran**, tagihan, rekening dan tenggat WIB. Profil kedua membuka tagihan yang sama dengan GET 200, header akses, tanpa cookie atau referrer. Reload alamat bersih meminta tautan lengkap. Setelah tenggat pesanan serta reservasi fixture dimundurkan ke masa lalu, tautan tetap membuka tagihan dan menampilkan **Reservasi kedaluwarsa** tanpa ajakan transfer. Ulang di host langsung dengan email, kelurahan dan patokan opsional serta ongkir Rp7.000. Nilai opsional tersimpan dan tombol **Buka pesanan** membuka tagihan Rp103.000 pada host yang sama. |
| CHK-AT-02 | **Lulus.** Checkout yang dibuka langsung dari Cart kosong menampilkan **Keranjang kosong** dan tidak memuat formulir. Kosongkan atau isi spasi pada ketujuh field wajib satu per satu, lalu uji email tak valid. Setiap kasus menandai field dan memindahkan fokus tanpa POST. Email kosong dapat ditinjau. Tahan GET Cart A, pastikan CTA belum tersedia, lalu pindah ke prefiks B. Checkout B tetap kosong tanpa draf atau isi Cart A. Jumlah pesanan A tetap sama. |
| CHK-AT-03 | **Lulus.** Tinjau tujuan tanpa tarif, lalu gunakan **Periksa alamat** dan perbaiki tujuan. Sesudah quote valid, hapus asal aktif dan kirim. Ulang dengan instruksi rekening dihapus. Spring mengembalikan 409 pada kedua penolakan konfigurasi. UI menyampaikan alasan yang sesuai, menjaga draf dan menahan aksi kirim. Setelah konfigurasi dipulihkan, **Coba tinjau lagi** membuka quote baru. Jumlah pesanan tetap sama selama penolakan. |
| CHK-AT-04 | **Lulus.** Ganti varian melalui tab dengan Cart yang sama dan harga setara. Pengiriman menampilkan perubahan item dan **Total tetap sama**, lalu memfokuskan pesan. Relay mencatat satu percobaan sebelum persetujuan berikutnya. Ulang dengan perubahan harga, tarif, dan asal pada langkah terpisah. Masing-masing penolakan meminta persetujuan eksplisit tanpa menambah pesanan. Konfirmasi berikutnya membuat pesanan dengan total snapshot Rp143.000. Quote menampilkan rupiah utuh secara tepat pada pengujian nominal di atas batas integer aman JavaScript. |
| CHK-AT-05 / CART-AT-06 | **Lulus.** Setelah quote, turunkan stok, ubah produk ke Draft, dan tarik varian pada tiga kasus terpisah. Pengiriman ditolak sebelum pesanan dibuat. UI menampilkan label barang dengan stok tersisa atau **Tidak tersedia**. **Perbaiki keranjang** membaca Cart kembali dan memfokuskan barang bermasalah. Kurangi jumlah dengan editor, hapus produk Draft sambil menyisakan item lain, atau pulihkan varian lalu reload. Setiap Cart yang diperbaiki dapat ditinjau ulang dan dikirim. Basis data memeriksa satu upaya, satu Cart terproses, dan satu reservasi dengan baris sesuai item pada keberhasilan. |
| CHK-AT-06 | **Lulus.** Buat dua pesanan dengan nomor HP yang sama dan nama berbeda. SQL memeriksa satu nilai nomor HP dan dua nama pada dua pesanan terbaru. Setiap akses sah menampilkan nomor dan tagihan masing-masing. Coba akses pesanan lain yang benar-benar ada, URL dengan UUID lain, prefiks tenant B, dan URL tanpa fragment. Pesan penolakan tetap umum dan detail disembunyikan. Pada alamat pesanan yang sudah bersih, tempel ulang fragment yang sah setelah reload dan ulangi sekali lagi. Detail terbuka dengan fragment selalu dibersihkan. Fragment salah pada alamat yang sama menghapus detail sebelumnya. Fragment sah membuka kembali detail. GET privat yang sementara mengembalikan 503 dapat diulang melalui **Coba buka lagi**. Saat Clipboard API gagal, kolom tautan baca-saja tampil dan mendapat fokus. |
| CHK-AT-07 | **Lulus.** Relay menutup respons setelah upstream mengembalikan 200. Sesudah harga, tarif, asal dan rekening berubah, UI menunggu **Coba kirim lagi**. Relay mencatat hanya dua POST pengiriman berisi payload identik dan tanpa GET Cart atau POST quote di antaranya. Order, tagihan, rekening, dan tenggat lama tetap berlaku, dengan satu upaya dan satu reservasi. Pada keranjang baru, quote memakai konfigurasi terbaru. Untuk putus sebelum upstream, relay mengembalikan 503 tanpa membuat pesanan, lalu pengulangan eksplisit dengan payload identik berhasil. Pada hasil tak pasti, pemberitahuan lintas tab untuk prefiks lain membiarkan replay tersedia. Tambahkan produk melalui tab kedua dengan profil dan toko sama sesudah commit yang responsnya hilang. Cart baru terbentuk dan tab lama menutup aksi replay. |
| CHK-AT-08 | **Lulus.** Klik berulang dan Enter saat respons ditahan menghasilkan satu POST aktif. Dua tab dengan cookie Cart yang sama mengirim bersamaan dan mendapat 200 serta 409, dengan satu pesanan dan satu reservasi. Dua profil dengan Cart terpisah memperebutkan satu unit tersisa. Satu Cart turut membawa item tambahan. Relay mencatat 200 dan 409, PostgreSQL hanya menambah satu upaya, satu Cart terproses, dan satu reservasi dengan baris sesuai Cart pemenang. Tab yang kalah kembali ke Cart dengan fokus di item berstatus stok 0. |
| Akses dan fokus | **Lulus.** Pada 320×850 dan 390×850 CSS px dengan dua item dan label panjang, label visual sekaligus nama aksesibel **Checkout sebagai tamu** tampil utuh. Aksi primer setinggi minimal 44 px berada setelah judul dan di atas daftar. Formulir terbuka langsung dan dapat ditinjau dengan email kosong. Isi membungkus tanpa gulir mendatar. Desktop 1280 px menempatkan aksi Cart di kanan. **Lewati ke konten** memfokuskan main. Tab dan Shift+Tab berpindah antara aksi primer dan sekunder, dengan outline 3 px pada CTA yang terfokus pada kedua lebar. Klik Orca dan Enter membuka Checkout. Enter meninjau dan Spasi pada **Periksa alamat** memfokuskan detail alamat. **Ubah data checkout** memulihkan draf dan fokus judul. Tautan atau Back mengembalikan fokus ke CTA setelah GET. Reload Checkout membuka formulir baru dan `/checkout` pada origin berprefiks membuka katalog slug yang sama. |

## Batas verifikasi

Penerimaan menjalankan browser Orca dengan emulasi ukuran HP dan viewport desktop melalui HTTP lokal. Simulasi kedaluwarsa memakai tenggat pesanan dan reservasi fixture yang sudah lewat menurut backend. Pemeriksaan fokus memakai keyboard, DOM dan status hidup. Pembaca layar, perangkat fisik, dan HTTPS deployment berada di luar run ini. Penerimaan Bruno UI-CHECKOUT ditangani pada lingkungan terpisah.

Setelah run, penghapusan terbatas pada dua tenant sementara beserta baris turunannya. SQL memverifikasi jumlah tenant, alias, Cart, pesanan dan reservasi sementara kembali nol. Dua tenant SF-DATA reguler masih tersedia. Identitas toko reguler mengembalikan 200, alias Checkout sementara mengembalikan 404, dan health Spring mengembalikan 200. Tab dan profil Orca khusus uji juga sudah ditutup dan dihapus.

## Sambungan UI-ORDER

Lanjutkan [guest-order-page.ts](../../frontend/apps/storefront/src/guest-order-page.ts) pada rute tenant yang sama, `{prefix}/orders/{orderId}`. Pertahankan pembersihan fragment dan serah terima akses satu kali di [guest-order-access.ts](../../frontend/apps/storefront/src/guest-order-access.ts). Lapisan baca di [checkout-api.ts](../../frontend/apps/storefront/src/checkout-api.ts) mengirim `X-Order-Access` ke GET privat dengan `credentials: 'omit'` dan `cache: 'no-store'`. Perluas tipe respons yang dipakai serta komposisi layar untuk item dan snapshot, kontak dan alamat, pembayaran serta perkembangan pengiriman sesuai ORD-04. Komponen [order-confirmation.ts](../../frontend/apps/storefront/src/order-confirmation.ts) sudah menampilkan status, tagihan, instruksi, tenggat, dan aksi tautan yang dipakai ulang oleh hasil Checkout dan halaman privat. [Prompt UI-ORDER](progress-prompts.md#ui-order-dokumen)
