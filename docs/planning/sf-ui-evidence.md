# SF-UI — Bukti penerimaan Storefront

SF-UI mencakup **SF-01–SF-05**, **PM-08**, dan skenario dari desain **1C**. Data berasal dari backend SF-DATA pada basis `ed98fe8`. [Spesifikasi](../specs/storefront-management.md) · [Kontrak PM-08](../specs/product-management.md#kontrak-http) · [Desain 1C](../design-notes/storefront-layout.md)

## Menjalankan lokal dan melanjutkan UI-CART

Gunakan instance fixture SF-DATA di PostgreSQL `127.0.0.1:15442` dan backend di `http://127.0.0.1:18142`. Bila perlu menyalakannya lagi, pakai state yang sama dan langkah di README SF-DATA. Migrasi dan pemuatan fixture sekali diperlukan saat database masih kosong. [Penyiapan SF-DATA](../../bruno/storefront-management/README.md#siapkan-backend-dan-fixture)

Dari `frontend/`, jalankan di PowerShell.

```powershell
npm ci
npm run build:storefront
$env:STOREFRONT_BACKEND_URL = 'http://127.0.0.1:18142'
npm run dev:storefront -- --host 127.0.0.1 --port 14202
```

- **Toko A, prefiks `products`** — [akar toko](http://localhost:14202/products) · [katalog](http://localhost:14202/products/products) · [Kaos Pilihan](http://localhost:14202/products/products/f4000000-0000-4000-8000-000000000001) · [Tas Satuan](http://localhost:14202/products/products/f4000000-0000-4000-8000-000000000005).
- **Toko B, hostname langsung** — [akar toko](http://127.0.0.1:14202/) · [katalog](http://127.0.0.1:14202/products) · [Kaos Toko B](http://127.0.0.1:14202/products/f4000000-0000-4000-8000-000000000004).
- **Titik masuk UI-CART** — mulai dari detail Kaos Pilihan dan pilih Hitam/M, atau pakai Tas Satuan yang memiliki varian bawaan. `ProductDetailView` sudah menentukan varian terdaftar melalui `selectedVariant`. Pakai origin dan prefiks yang sama untuk rute Cart dan permintaan relatif `/api/v1/storefront/cart`. [Kontrak Cart](../specs/cart-management.md#kontrak-http-cart) · [Detail Storefront](../../frontend/apps/storefront/src/product-detail.ts)

Preview hasil build juga bisa dijalankan dari `frontend/`.

```powershell
$env:BACKEND_URL = 'http://127.0.0.1:18142'
$env:PORT = '14203'
node railway-web.mjs storefront
```

Pengujian gangguan memakai relay lokal 18242 antara server preview 14203 dan backend 18142. Relay mempertahankan metode, path, query dan header asli. Aturan pengujian menunda respons tertentu, atau memberi `503` untuk GET tertentu dan `404` untuk satu logo. Untuk mengulang, arahkan `BACKEND_URL` ke relay dengan aturan tersebut dan gunakan URL contoh di atas dengan port 14203. Keadaan nominal memakai respons Spring yang sebenarnya.

Di mesin pengujian, jalankan `node (Join-Path $env:TEMP 'dagantara-sf-ui-qa/relay.cjs')` dan set `BACKEND_URL=http://127.0.0.1:18242` pada proses preview. Relay membaca `faults.json` di direktori yang sama. Contoh aturan untuk 1C-08 adalah `[{"prefix":"/products/api/v1/storefront/products","status":503,"delay":4500}]`. Hilangkan `status` untuk menahan respons Spring tanpa mengubahnya, dan isi `[]` untuk memulihkan respons nominal.

## Keputusan implementasi

- Rute yang ambigu membaca identitas pada alamat langsung terlebih dahulu. Setelah `404`, pembacaan dengan prefiks `products` menentukan konteks. Redirect dari akar mempertahankan query. Tautan daftar awal dan merek memakai path katalog tanpa query, sedangkan pagination menyalin query URL sebelumnya. [Rute](../../frontend/apps/storefront/src/storefront-route.ts) · [Halaman](../../frontend/apps/storefront/src/storefront-page.ts)
- Pergantian navigasi membatalkan pembacaan lama. Identitas menentukan kapan katalog atau detail boleh tampil. `404` identitas/daftar menyembunyikan semua data toko. `404` detail tetap memakai identitas toko aktif. Input ID yang bentuknya bukan UUID memakai pesan produk yang sama. Galeri dan status varian mengikuti urutan opsi serta identitas nilai dari API. [API](../../frontend/apps/storefront/src/storefront-api.ts) · [Detail](../../frontend/apps/storefront/src/product-detail.ts)
- Proxy storefront mempertahankan `Host` dan jalur asli serta meneruskan skema koneksi. Server Node di Railway memakai skema dari ingress. Konfigurasi proxy storefront membatasi rute API ke `/api/v1` agar prefiks toko seperti `api` tetap dapat membuka halaman katalog. [Proxy pengembangan](../../frontend/proxy.storefront.cjs) · [Server hasil build](../../frontend/railway-web.mjs)

## Ulangi skenario browser Orca

Gunakan `orca tab create --url <URL> --json`, pin `browserPageId`, lalu jalankan `orca goto`, `snapshot`, `click`, `select`, `focus`, `keypress`, `back`, `reload`, `viewport`, dan `eval` dengan `--page <browserPageId>`. Jalankan fixture tambahan hanya di database SF-DATA dan pulihkan setelah skenario.

Build Storefront lulus dengan total bundle awal 252,87 kB. `npm run build:tenant-admin`, `npm run build:platform-admin`, `node --check railway-web.mjs`, dan `node --check proxy.storefront.cjs` juga lulus. Dari dev server 14202, health memberi `UP`, daftar A mengembalikan Kaos Pilihan dan daftar B mengembalikan Kaos Toko B dengan `size=1`.

**Lulus di Orca pada preview build 14203** untuk 1C-01, 1C-02, 1C-03, 1C-04, 1C-05, 1C-06, 1C-08, dan 1C-10, termasuk jalur browser SF-AT-01–03, SF-AT-06, dan SF-AT-07 tahap SF-UI. Lebar 320, 390, dan 1280 px diperiksa untuk galeri, fokus, dan gulir horizontal. Fixture browser dipulihkan setelah run. [Log per kasus](http://127.0.0.1:9323/sf-ui-20261218/browser.txt) · [Daftar desktop (1280 px)](http://127.0.0.1:9323/sf-ui-20261218/storefront-daftar-desktop.png) · [Detail HP (320 px)](http://127.0.0.1:9323/sf-ui-20261218/storefront-detail-320.png)

Probe Node dengan upstream lokal mengonfirmasi bahwa path, query dan `Host` diteruskan, serta `X-Forwarded-Proto` dan `X-Forwarded-Port` sesuai untuk HTTP lokal maupun simulasi header ingress HTTPS. Header `Forwarded` dan `X-Forwarded-Host` dari request uji dibuang.

| Kasus | Langkah ulang dan hasil yang diperiksa |
| --- | --- |
| 1C-01 · SF-AT-01 | Tambah produk terbit kedua pada B dengan varian bawaan. Buka masing-masing akar toko dengan `?size=1`, pilih **Berikutnya**, buka kartu dengan Enter, muat ulang detail, lalu gunakan **Kembali**. Periksa URL `page=1` dan fokus kartu asal. Buka detail langsung, gunakan merek dan **Semua produk**, dan periksa tautan daftar awal serta kebersihan query. Pada A pakai ketiga alamat dengan prefiks `products`. |
| 1C-02 · SF-AT-02 | Simpan baris pengaturan A dan status produk terbit fixture. Hapus baris pengaturan dan jadikan tiga produk terbit A Draft. Daftar menampilkan **Toko Katalog A**, **Belum ada produk**, dan tanpa kontak. Pulihkan baris dengan nama yang diperpanjang, logo yang sudah disimpan, dan satu kanal publik. Muat ulang, terbitkan kembali produk, lalu buat GET logo memberi `404`. Nama dan satu tautan kontak tetap terlihat di daftar serta detail. Ulangi simpan melalui Store Settings dengan Bruno SF-AT-02. |
| 1C-03 · SF-AT-03 | Buka masing-masing katalog dan produk sendiri. Di B buka ID Kaos Pilihan dan minta logo A melalui path logo B. Di A buka Draft Kaos Simpan (ID berakhiran `003`), UUID yang hilang, dan `bukan.id`. Periksa pesan **Produk tidak tersedia** dengan identitas toko aktif dan `404` logo asing. Tambah alias sementara B di `localhost/sf-b`, tahan respons identitas A pada relay, pindah ke `/sf-b/products` lewat riwayat Angular, lalu lepaskan respons A. Periksa bahwa hanya B yang tampil. Nonaktifkan A dan buka daftar/detail A serta `/sf-unmapped/products`. Periksa **Toko tidak tersedia** tanpa identitas, kontak atau produk, lalu cek HTML Spring pada port 18142 dengan `Accept: text/html` untuk status `404`. Buka B, aktifkan kembali A dan buka URL asli. |
| 1C-04 · SF-AT-06 | Tautkan foto kedua Kaos Pilihan ke M pada fixture. Buka detail dan pilih Hitam, lalu M, L dan XL. Periksa **Lengkapi pilihan produk**, **Tersedia**, **Habis**, dan **Kombinasi tidak disediakan** sesuai pilihan. Hitam tetap menentukan foto saat M terpilih. Kembalikan Ukuran ke M, lalu ganti Warna ke Putih. Foto M muncul dan pilihan M bertahan. Ganti ke L untuk mengembalikan galeri awal. Periksa harga **Rp85.000** tetap sama. Pada uji terpisah, tautkan foto kedua sekaligus ke Hitam dan M. Foto itu dapat dibuka pada galeri Hitam dan pada galeri M ketika Warna Putih dipilih. |
| 1C-05 · SF-AT-04–06 | Bandingkan tiga kartu A dan detail Kaos Polos serta Tas Satuan. Kaos Polos langsung **Habis** dan Tas Satuan **Tersedia**. Buat Checkout untuk satu unit terakhir Tas Satuan memakai alur di Bruno SF-AT-05. Baca ulang daftar dan detail melalui browser, lalu periksa B. Di A status menjadi **Habis** tanpa produk hilang. Atur jam khusus fixture ke tenggat reservasi dan baca ulang, sehingga status A kembali **Tersedia** dengan saldo fisik tetap satu unit. Uji pelepasan sah dan batas satu mikrodetik sebelum tenggat lewat Bruno. |
| 1C-06 · SF-AT-07 tahap SF-UI | Buka `/products/products?size=1&page=99`. Periksa **Halaman ini tidak berisi produk**. Pilih **Ke halaman pertama** dan periksa kartu kembali di URL `?size=1&page=0`. |
| 1C-08 · SF-05 | Tunda GET daftar, detail, lalu identitas secara bergantian dan kembalikan `503`. Periksa teks memuat sebelum pesan gagal. Kegagalan katalog mempertahankan identitas dan kontak. Kegagalan identitas menampilkan **Toko gagal dimuat**. Pulihkan relay, tekan **Coba lagi**, dan periksa URL serta fokus utama. |
| 1C-10 · SF-01/02/04 | Dengan nama toko yang diperpanjang, tambahkan foto ketiga yang mengembalikan `404`. Uji desktop dan viewport HP dengan `orca viewport --page <id> --width 320 --height 850 --mobile --json`, ulangi pada 390 px. Periksa lebar dokumen, foto dan isi detail, fokus keyboard, galeri yang tetap dapat berpindah setelah gambar gagal, tombol panah pada select native, area status, dan skip link. |

## Bruno dan batas penerimaan

Jalankan dari `bruno/` dengan environment `Local`, konfigurasi fixture dari README, dan `baseUrl=http://localhost:18142`. CLI yang dipakai versi `4.3.0`. Gunakan `--noproxy --sandbox developer --reporter-skip-all-headers --reporter-skip-body --reporter-html <file>` dan jalankan folder skenario satu per satu. [README Bruno](../../bruno/storefront-management/README.md#jalankan-ulang)

| Perintah | Hasil |
| --- | --- |
| `bru run smoke --env Local` | Lulus, 1 request dan 2 tes. [HTML](http://127.0.0.1:9323/sf-ui-20261218/smoke.html) |
| `bru run storefront-management/SF-AT-02-identitas-katalog-kosong --env Local` | Lulus, 1 request pemicu dan 1 tes skenario. [HTML](http://127.0.0.1:9323/sf-ui-20261218/SF-AT-02-identitas-katalog-kosong.html) |
| `bru run storefront-management/SF-AT-03-isolasi-dan-status-tenant --env Local` | Lulus, 1 request pemicu dan 1 tes skenario. [HTML](http://127.0.0.1:9323/sf-ui-20261218/SF-AT-03-isolasi-dan-status-tenant.html) |
| `bru run storefront-management/SF-AT-04-ketersediaan-katalog --env Local` | Lulus, 1 request pemicu dan 1 tes skenario. [HTML](http://127.0.0.1:9323/sf-ui-20261218/SF-AT-04-ketersediaan-katalog.html) |
| `bru run storefront-management/SF-AT-05-reservasi-dan-tenggat --env Local` | Lulus, 1 request pemicu dan 1 tes skenario. [HTML](http://127.0.0.1:9323/sf-ui-20261218/SF-AT-05-reservasi-dan-tenggat.html) |

**Tahap berikutnya.** 1C-07, 1C-09 dan bagian SF-AT-07 dengan kontrol pencarian/filter dijadwalkan pada PD-UI. Interaksi keranjang dijadwalkan pada UI-CART. Skema HTTP dan host asli diuji melalui backend lokal. Ingress HTTPS Railway berada di luar verifikasi lokal.
