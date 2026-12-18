# UI-CART — Bukti penerimaan keranjang tamu

Tahap ini mencakup **CART-01–05** pada Storefront. [Desain UI-CART](../design-notes/storefront-cart-ui.md) · [Spesifikasi Cart](../specs/cart-management.md) · [Penerimaan CART-API](../../bruno/cart-management/README.md#hasil-verifikasi)

## Menjalankan lokal

Gunakan backend SF-DATA di `127.0.0.1:18142` dan PostgreSQL fixture `Dagantara-SF-Data` di `127.0.0.1:15442`. Siapkan ulang sesuai README SF-DATA jika diperlukan. Dari `frontend/`, jalankan PowerShell berikut. [Penyiapan SF-DATA](../../bruno/storefront-management/README.md#siapkan-backend-dan-fixture)

```powershell
npm ci
npm run build:storefront
$env:STOREFRONT_BACKEND_URL = 'http://127.0.0.1:18142'
npm run dev:storefront -- --host 127.0.0.1 --port 4317
```

- Akar dan katalog A memakai slug `products`. [Akar](http://localhost:4317/products?size=1) · [Katalog](http://localhost:4317/products/products) · [Kaos Pilihan](http://localhost:4317/products/products/f4000000-0000-4000-8000-000000000001) · [Tas Satuan](http://localhost:4317/products/products/f4000000-0000-4000-8000-000000000005) · [Keranjang](http://localhost:4317/products/cart)
- Toko B memakai hostname langsung `127.0.0.1`. [Katalog](http://127.0.0.1:4317/products) · [Kaos Toko B](http://127.0.0.1:4317/products/f4000000-0000-4000-8000-000000000004) · [Keranjang](http://127.0.0.1:4317/cart)

Penerimaan browser memakai hasil build pada port `4318`. Jalankan dari `frontend/` dengan `$env:BACKEND_URL='http://127.0.0.1:18142'; $env:PORT='4318'; node railway-web.mjs storefront`. Untuk kasus gangguan, arahkan `BACKEND_URL` ke relay loopback pada `18243` yang meneruskan permintaan ke `18142` sambil mempertahankan `Host`, path, query, dan header origin/skema. Tautan di atas bisa dipakai pada port `4318` dengan konfigurasi itu. Skema yang diuji adalah HTTP lokal.

`npm run build:storefront` lulus dengan Node `24.15.0` dan npm `11.12.1`. Bundle awal berukuran 279,74 kB. Dari `bruno/`, Bruno CLI `4.4.0` menjalankan `bru run smoke --env Local --env-var baseUrl=http://localhost:18142 --noproxy --reporter-skip-all-headers --reporter-skip-body --reporter-html <laporan>`. Health backend lulus dengan HTTP 200, status UP dan 2/2 tes. Kontrak API, termasuk payload HTTP 400, replay lintas tenant, dan atribut cookie HTTPS, tercakup dalam penerimaan CART-API terdahulu. [Laporan smoke](http://127.0.0.1:9323/ui-cart-20261218/smoke.html) · [Bukti CART-API](../../bruno/cart-management/README.md#hasil-verifikasi)

## Siapkan dan ulangi fixture browser

Gunakan koneksi `psql` khusus fixture sesuai README SF-DATA. Catat nilai awal baris yang akan diubah dan UUID Cart uji yang dibuat, lalu pulihkan baris tersebut setelah run. Data uji mencakup Hitam/M, Hitam/L, dan varian bawaan Tas Satuan. Produk tambahan untuk uji penarikan UUID dapat dibuat dengan menyalin struktur Tas Satuan memakai UUID produk dan varian baru serta stok tiga. Untuk dua prefiks pada origin yang sama, buat alias lokal sementara `/ui-cart-b` dan `/cart` untuk tenant fixture B. Hapus hanya alias yang dibuat untuk run. [SQL fixture SF-DATA](../../bruno/storefront-management/fixture.sql)

```sql
INSERT INTO tenant_domains (hostname, shop_path, tenant_id)
SELECT 'localhost', slug.path, source.tenant_id
FROM tenant_domains source
CROSS JOIN (VALUES ('/ui-cart-b'), ('/cart')) slug(path)
WHERE source.hostname = '127.0.0.1' AND source.shop_path = '';
```

Buat dua profil Orca terisolasi melalui `orca tab profile create --label <nama> --scope isolated --json`. Pakai `orca tab create --profile <profil> --url <URL> --json`, kemudian pin `browserPageId` pada `snapshot`, `goto`, `reload`, `back`, `click`, `select`, `fill`, `focus`, `keypress`, `viewport`, dan `eval`. Tutup dan buka tab baru dengan profil yang sama untuk menguji penyimpanan sesi. Gunakan profil kedua untuk pembacaan tanpa riwayat keranjang. Skenario di bawah mengacu pada port `4318`.

## Hasil per skenario

**Lulus di browser Orca pada build port 4318.** Semua skenario pada tabel dijalankan dengan Spring Boot SF-DATA. Relay hanya mengubah pengiriman respons pada langkah gangguan yang disebutkan. Fixture sementara, perubahan stok, penerbitan produk, status toko, nama tampilan, dan jam uji dipulihkan setelah run. [Log hasil browser](http://127.0.0.1:9323/ui-cart-20261218/browser.txt)

| Skenario | Langkah ulang dan hasil yang diperiksa |
| --- | --- |
| CART-AT-01 · Sesi tamu | Dari detail Kaos Pilihan, tambah Hitam/M dua kali lalu buka `/products/cart` lewat **Lihat keranjang**. Satu pilihan menyimpan dua unit. Kembali lewat riwayat dan periksa pilihan Hitam/M serta fokus yang kembali ke tautan asal. Mundurkan `guest_carts.updated_at` delapan hari pada UUID Cart uji. Tutup tab, buka URL keranjang dengan profil yang sama, lalu reload. Profil lama menampilkan dua unit dan profil kedua menampilkan **Keranjang kosong**. |
| CART-AT-02 · Isolasi dan rute | Di `localhost`, gunakan `/products/cart` dan `/ui-cart-b/cart`. Tambah, ubah, dan hapus Kaos Toko B. Isi A tetap dua unit. Detail produk A melalui prefiks B menampilkan **Produk tidak tersedia**. Periksa buka langsung dan reload `127.0.0.1:4318/cart`, `localhost:4318/products/cart`, dan `localhost:4318/cart/cart`. `/cart?size=1` di `localhost` mengarah ke `/cart/products?size=1`. Tahan GET Cart A selama 4,2 detik, lalu pindah ke B dan tunggu respons A. UI B tetap menampilkan keranjangnya sendiri. |
| CART-AT-03 · Jumlah akhir | Buka jumlah satu dan stok tiga, turunkan stok basis data ke dua, lalu simpan tiga. API mengembalikan 409. UI memperlihatkan batas dua dan jumlah tersimpan satu. Simpan dua dan reload. Input kosong, nol, negatif, pecahan, dan `9223372036854775808` ditolak tanpa PUT. Untuk presisi, set stok `9223372036854775807`, lalu simpan `9007199254740993` dan cocokkan UI serta baris `guest_cart_items`. |
| CART-AT-04 · Stok dan reservasi | Simpan dua lalu ubah stok ke 10, 6, 1, dan 0. Reload setiap kali dan periksa jumlah tetap dua. Pulihkan stok satu dan simpan jumlah satu. Pada Tas Satuan, buat pesanan fixture dan sisipkan reservasi aktif satu unit beserta barisnya di `inventory_stock_reservations` dan `inventory_stock_reservation_lines`. Setelah reload, Tas Satuan habis dengan saldo fisik satu. Majukan `sf_clock.override_time.as_of` ke `expires_at` reservasi dan reload. Tas kembali tersedia. Pulihkan jam, lalu hapus reservasi dan pesanan uji. |
| CART-AT-05 · Item ditarik | Simpan Kaos Pilihan dan varian produk uji. Jadikan Kaos Pilihan Draft, lalu hapus saldo serta varian produk uji. Kirim kenaikan Kaos Pilihan dari Cart yang dibaca sebelum perubahan. API menolak dan Cart menampilkan label tersimpan serta **Tidak tersedia** tanpa angka stok. Kurangi jumlah positif item Draft, hapus baris itu, lalu pulihkan varian dengan UUID yang sama. Detail Draft dari profil terpisah menampilkan **Produk tidak tersedia**. Pembacaan ulang memperbarui status varian yang dipulihkan. |
| Detail dan baca sebelum tambah | Uji pilihan belum lengkap, Hitam/XL tanpa kombinasi, dan Hitam/L habis. Tambahkan Hitam/M, sediakan stok Hitam/L dan tambahkan sebagai baris terpisah, lalu tambahkan Tas Satuan tanpa opsi. Tahan GET cepat sebelum PUT dan ganti pilihan selama menunggu. Ubah jumlah melalui tab lain setelah detail menampilkan Cart untuk menguji permintaan peninjauan. |
| Pemulihan | Pada relay, putuskan respons setelah Spring selesai menyimpan PUT dan DELETE untuk Cart yang sudah terbentuk. Cocokkan satu mutasi per klik dan GET yang memperlihatkan keadaan tersimpan. Ulangi dengan 503 sebelum DELETE diteruskan dan 503 pada GET pemulihan. Tombol **Coba baca keranjang lagi** mengirim GET saja. Pada profil baru, putuskan respons pertama sebelum browser menerima penanda. Keranjang yang dapat dibaca tetap kosong dan UI meminta pembeli meninjau sebelum mencoba lagi. |
| Akses dan fokus | Perlakukan satu DELETE sebagai 403 dan periksa pembacaan ulang tanpa login. Nonaktifkan A antara GET Cart dan DELETE untuk memeriksa 404 serta hilangnya identitas dan item, lalu aktifkan kembali. Perpanjang nama toko dan item uji. Periksa lebar 320 px, 390 px, dan desktop 1280 px dengan `orca viewport --page <id> --width <lebar> --height 850 --json` dan `--mobile` untuk dua ukuran HP. Periksa susunan area tindakan, ketiadaan gulir horizontal, skip link, Tab dan Shift+Tab, Enter untuk menyimpan, Batal, pesan input, fokus setelah hapus, serta panah pada pilihan native di detail. **Lanjut belanja** membuka katalog awal toko yang sama. |

Untuk gangguan setelah commit, relay menunggu respons upstream selesai kemudian menutup koneksi tanpa meneruskan header atau body. Untuk gangguan sebelum mutasi, relay memberi `503` tanpa memanggil upstream. Gunakan aturan satu kali berdasarkan metode dan path, lalu pulihkan relay ke mode penerusan sebelum mencoba lagi. Bukti memakai status HTTP, metode, path, dan hasil terlihat di browser.

Pembukaan kembali sesi diuji dengan menutup dan membuka tab Orca dalam profil persisten yang sama. Verifikasi aksesibilitas mencakup keyboard, posisi fokus, susunan layar, dan markup status hidup. Pengujian dengan pembaca layar dan ingress HTTPS berada di luar run ini.

## Sambungan UI-CHECKOUT

Tambahkan aksi **Checkout sebagai tamu** pada area tindakan [cart-page.html](../../frontend/apps/storefront/src/cart-page.html). Area ini muncul sebelum daftar pada HP dan di sebelah kanan pada desktop. Gunakan prefiks yang sudah diresolusikan untuk navigasi dan API same-origin. [cart-session.ts](../../frontend/apps/storefront/src/cart-session.ts) menyediakan daftar hasil server dan keadaan baca/pending lewat `items()`, `ready()`, dan `locked()`. Gunakan pembacaan terbaru yang berisi item dengan seluruh status `AVAILABLE` ketika tindakan tersedia. Untuk kembali dari penolakan Checkout, gunakan `prefix + '/cart'` agar layar membaca ulang Cart milik toko tersebut. Pengiriman pesanan dan penerimaan browser CART-AT-06 mengikuti UI-CHECKOUT. [Prasyarat UI-CHECKOUT](development-dependencies.md#fondasi-dan-integrasi-frontend)
