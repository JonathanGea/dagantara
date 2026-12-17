# Product Catalog / Discovery — Pencarian dan Filter Produk Publik

## Problem Statement

Pengunjung yang sudah tahu nama atau kategori produk harus menyusuri daftar produk publik toko halaman demi halaman. Mereka perlu mempersempit daftar sambil tetap melihat produk yang terbit di toko yang sedang dibuka. Pilihan kategori perlu tetap tersedia ketika pencarian, filter, atau halaman menyisakan sedikit atau tanpa hasil.

## Solution

Daftar produk publik menerima pencarian nama dan satu filter kategori. Pengunjung dapat menggunakan salah satu atau keduanya. Halaman `/products` mengambil pilihan kategori dari seluruh katalog publik toko melalui API kategori publik tersendiri. Perilaku halaman dan skenario browser di bawah menjadi acuan untuk tahap frontend.

## User Stories

1. **PD-01** — Sebagai pengunjung, saya bisa mencari potongan nama produk agar mudah menemukan produk meski hanya ingat sebagian namanya.
2. **PD-02** — Sebagai pengunjung, saya bisa memilih satu kategori agar dapat menemukan semua produk terbit yang dikelompokkan ke kategori itu, termasuk produk yang memakai kategori tersebut sebagai kategori sekunder.
3. **PD-03** — Sebagai pengunjung, saya bisa menggabungkan pencarian dan kategori serta berpindah halaman dengan kriteria yang sama agar dapat mempersempit daftar dan melanjutkan penelusuran.
4. **PD-04** — Sebagai pengunjung, saya melihat hasil dari toko yang saya buka dan bisa melihat detail produk terbit yang habis agar saya tahu ketersediaannya.
5. **PD-05** — Sebagai pengunjung, saya bisa memperbaiki pencarian atau menghapus filter saat tidak ada produk yang cocok agar bisa melanjutkan penelusuran.
6. **PD-06** — Sebagai pengunjung, saya bisa melihat pilihan kategori publik toko yang sama saat mengubah pencarian, filter, atau halaman agar bisa berpindah kategori, termasuk saat daftar hasil kosong.

## Implementation Decisions

### Daftar dan kontrak API

Gunakan `GET /api/v1/storefront/products` relatif terhadap URL toko. Pada tahap PD-API, pencarian dan filter mempertahankan bentuk `ApiResponse`, kartu produk, dan metadata pagination. Untuk memenuhi PM-08, [SF-SPEC](storefront-management.md#implementation-decisions) menambahkan `availability` pada kartu di tahap SF-DATA. Status ini juga tampil pada hasil pencarian tanpa mengubah field lama, kriteria, urutan, atau perhitungan total. Klien yang memeriksa bentuk kartu secara persis perlu menyesuaikan ekspektasinya.

Daftar menerima dua parameter pencarian dan filter opsional.

| Parameter | Perilaku |
| --- | --- |
| `q` | Pangkas spasi di awal dan akhir. Nilai kosong setelah dipangkas setara dengan menghilangkan parameter. Cocokkan teks literal yang berurutan di posisi mana pun dalam nama produk, dengan mengabaikan kapitalisasi. |
| `categoryId` | Satu UUID kategori. Produk cocok jika terhubung ke kategori itu melalui `product_categories` dalam tenant yang sama. Bila parameter dihilangkan, daftar mencakup semua kategori. UUID kategori yang tidak dikenal di toko tersebut, termasuk UUID milik toko lain, menghasilkan `200` dengan `data: []` dan `meta.totalElements: 0`. |

- Untuk `q=arabika`, **Biji Arabika 250 g** dan **Kopi Arabika Gayo** cocok. ` ARABIKA ` dan `arabik` juga cocok dengan keduanya. **Kopi Gayo** tersaring jika `arabika` hanya ada dalam deskripsinya. Pencarian memeriksa nama produk saja.
- **Kopi Arabika Gayo** dengan Primary Category **Kopi** dan kategori sekunder **Oleh-oleh Gayo** cocok dengan filter untuk salah satu kategori itu. Setiap produk yang cocok muncul sekali. Ikuti aturan kepemilikan dan relasi di [Product Management — PM-01 dan PM-02](product-management.md#tenant-kategori-dan-permission).
- Bila kedua parameter aktif, terapkan kedua kondisi pada daftar produk terbit milik tenant sebelum pengurutan dan pagination. Pakai kondisi yang sama untuk data hasil dan `meta.totalElements`. Untuk toko yang terpetakan, pencarian tanpa kecocokan menghasilkan `200` dengan `data: []` dan `meta.totalElements: 0`.
- Urutkan hasil dengan urutan daftar yang sudah berlaku, yaitu nama produk lalu ID untuk nama yang sama. **Biji Arabika 250 g** tampil sebelum **Kopi Arabika Gayo**. Pertahankan pagination yang berlaku dengan `page` mulai dari `0`, `size` bawaan `20`, dan ukuran maksimum `100`. Permintaan tanpa kriteria mengikuti perilaku daftar yang sudah ada.

### Tenant, publikasi, dan stok

- Server menentukan tenant dari hostname atau pasangan hostname dan prefiks toko. Cakupan tenant berlaku pada produk, kategori, relasi kategori, dan hitungan hasil. Jalur toko yang tidak terpetakan mengikuti respons `404` storefront. [Product Management — PM-08](product-management.md#publikasi-dan-storefront)
- Kandidat hasil adalah produk `PUBLISHED`. Produk `DRAFT` tersembunyi meski punya stok dan memenuhi kriteria. Produk terbit tetap dapat ditemukan saat semua variannya habis. Detail publik tetap membaca status per varian melalui Inventory dan menampilkan **Habis** untuk varian bersaldo nol. [Product Management — PM-07 dan PM-08](product-management.md#publikasi-dan-storefront) · [Inventory Management — IM-05](inventory-management.md#ketersediaan-untuk-storefront)

### PD-CATEGORIES — Sumber pilihan kategori publik

GET tersendiri menambah satu permintaan saat daftar pilihan dimuat. Metadata pada respons produk dapat menghemat permintaan awal, dengan biaya mengirim ulang daftar pilihan pada setiap perubahan pencarian, filter, atau halaman. Dengan GET tersendiri, pilihan dapat dimuat dan dicoba ulang secara independen, sehingga daftar pilihan tetap tersedia saat hasil produk diperbarui.

- Server menyediakan `GET /api/v1/storefront/categories` relatif terhadap URL toko, termasuk prefiks bila berlaku. Endpoint dapat dipanggil tanpa login. Server menentukan tenant aktif dari hostname dan prefiks sesuai pemetaan storefront. Parameter, header identitas tenant, dan sesi klien tidak dapat mengganti tenant dari URL. Untuk toko nonaktif atau alamat yang tidak terpetakan, respons yang setara adalah `404` `ProblemDetail` dengan `errorCode: "NOT_FOUND"`, tanpa data toko. [Product Management — PM-08](product-management.md#publikasi-dan-storefront) · [Tenant Management](tenant-management.md#url-publik-tenant-nonaktif)
- Ambil kategori milik tenant apabila setidaknya satu produk `PUBLISHED` di tenant itu terhubung dengannya melalui `product_categories`. Cocokkan kepemilikan tenant pada kategori, relasi, dan produk. Relasi utama dan sekunder sama-sama memenuhi syarat, termasuk jika seluruh varian produk habis. Kategori tanpa produk dan kategori yang hanya terhubung ke Draft tidak tampil. [Product Management — PM-01 dan PM-02](product-management.md#tenant-kategori-dan-permission) · [Inventory Management — IM-05](inventory-management.md#ketersediaan-untuk-storefront)
- Untuk tenant aktif, kembalikan `200` dengan `ApiResponse` sukses dan `data` berisi daftar `{ id, name }`. Gunakan UUID kategori sebagai `id` dan nama tersimpan sebagai `name`. Sertakan setiap ID sekali. Urutan berdasarkan nama mengikuti urutan katalog dan memudahkan pengunjung menemukan pilihan. UUID menjadi pembeda yang konsisten saat nama diurutkan setara. Tanpa kategori yang memenuhi syarat, kembalikan `data: []`. Respons memuat seluruh pilihan tanpa metadata pagination.
- Baca keadaan katalog terkini pada setiap permintaan kategori. Kestabilan pilihan mengasumsikan tenant yang sama tetap aktif pada URL tersebut serta nama, keanggotaan kategori, dan publikasi produk yang menentukan pilihan tetap sama. Dalam keadaan itu, isi dan urutan pilihan tetap sama saat `q`, `categoryId`, `page`, dan `size` berubah, sekalipun parameter itu turut dikirim ke API kategori. Jika produk terbit terakhir yang memenuhi syarat ditarik ke Draft atau relasinya dilepas, pembacaan berikutnya menghilangkan kategori tersebut. Perubahan saldo varian tidak memengaruhi pilihan.

### Perilaku tahap frontend

- Sediakan pencarian nama dan satu pilihan kategori pada daftar publik `/products`. Muat pilihan dari [API kategori publik](#pd-categories--sumber-pilihan-kategori-publik) untuk URL toko yang sama dengan daftar produk. Gunakan nama kategori sebagai label dan UUID sebagai nilai `categoryId`. Pilihan **Semua kategori** menghapus `categoryId` dari URL. Pertahankan pilihan saat pengunjung menyaring hasil, berpindah halaman, atau mendapat hasil kosong.
- Simpan `q` dan `categoryId` yang aktif di URL relatif terhadap toko. Pertahankan kriteria saat pengunjung memilih **Sebelumnya** atau **Berikutnya**, membuka ulang URL, atau memuat ulang halaman. Kembali ke `page=0` saat kata pencarian atau kategori berubah.
- Saat kriteria aktif menghasilkan total `0`, tampilkan **Tidak ada produk yang cocok**. Pertahankan kata pencarian dan kategori yang dipilih, serta sediakan satu tindakan untuk menghapus keduanya dan kembali ke halaman pertama daftar publik toko. Daftar tanpa kriteria mengikuti tampilan kosong yang sudah berlaku.
- Jika `categoryId` di URL adalah UUID yang absen dari respons kategori yang berhasil, pertahankan UUID di URL dan teruskan sebagai `categoryId` ke API daftar produk. Dengan begitu, tautan tetap menjalankan filter yang diminta sampai pengunjung mengubahnya. Tampilkan status umum **Kategori yang dipilih tidak tersedia** tanpa nama kategori dari luar daftar pilihan. Pengunjung dapat memilih kategori lain atau **Semua kategori**, atau menghapus pencarian dan filter melalui tindakan pada hasil kosong.
- Jika permintaan pilihan kategori mengalami gangguan sementara seperti galat jaringan atau `503`, tampilkan kegagalan pada kontrol kategori dan sediakan tindakan coba lagi. Pertahankan kriteria di URL dan hasil produk yang berhasil dimuat. Keberhasilan dengan `data: []` mengikuti keadaan kosong yang sesuai dengan kriteria aktif.
- Jika URL merujuk ke toko nonaktif atau alamat tidak terpetakan, gunakan keadaan **Toko tidak tersedia** untuk seluruh halaman sesuai kontrak `404` storefront. [Tenant Management](tenant-management.md#url-publik-tenant-nonaktif)
- Gunakan aturan identitas publik toko yang berlaku saat menampilkan daftar, termasuk saat hasilnya kosong. [Store Settings](store-settings.md#isian-penyimpanan-dan-tampilan)

## Testing Decisions

Gunakan Bruno untuk penerimaan HTTP. Jalankan dari `bruno/` dengan `bru run --env Local`. Jalankan skenario browser di tahap frontend melalui browser bawaan Orca dengan Orca CLI. Pakai data uji yang sama dan jalankan skenario publik tanpa login.

Petakan Toko A lewat prefiks di hostname platform dan Toko B lewat hostname langsung. Keduanya memiliki kategori **Kopi** dan produk terbit **Kopi Arabika Gayo**, dengan UUID kategori, ID produk, dan harga berbeda. Di Toko A, kelompokkan **Kopi Arabika Gayo** ke **Kopi** sebagai Primary Category dan **Oleh-oleh Gayo** sebagai kategori sekunder. Jadikan seluruh variannya habis. Tambahkan **Biji Arabika 250 g** yang terbit di **Kopi**, **Teh Gayo** yang terbit di **Teh** dan **Kopi** dengan teks `arabika` hanya di deskripsi, serta **Arabika Toraja** yang masih Draft dan memiliki stok. Masukkan Draft ke **Kopi** dan **Khusus Draft**, dengan kategori terakhir berisi Draft saja.

| ID | Metode | Kondisi, aksi, dan hasil yang teramati |
| --- | --- | --- |
| **PD-AT-01** | Bruno | Cari `arabika`, ` ARABIKA `, dan `arabik` di Toko A. Periksa hasil dalam urutan **Biji Arabika 250 g** lalu **Kopi Arabika Gayo**, dengan total `2`. **Teh Gayo** dan **Arabika Toraja** tersaring. Kueri yang hanya berisi spasi menghasilkan data dan metadata yang sama seperti daftar tanpa `q`. |
| **PD-AT-02** | Bruno | Filter **Oleh-oleh Gayo** dengan dan tanpa `q=arabika`. Keduanya mengembalikan satu kartu **Kopi Arabika Gayo** dengan total `1`. Filter **Kopi** tanpa pencarian mengembalikan seluruh produk terbit di kategori itu pada data uji, termasuk **Teh Gayo**. |
| **PD-AT-03** | Bruno | Gabungkan `q=arabika` dan kategori **Kopi** di Toko A dengan `size=1`. Periksa **Biji Arabika 250 g** pada `page=0` dan **Kopi Arabika Gayo** pada `page=1`. Kedua halaman melaporkan `totalElements=2` dan `totalPages=2`. Ganti filter ke **Oleh-oleh Gayo** pada `page=0` dan periksa bahwa **Kopi Arabika Gayo** langsung muncul dengan total `1`. Dalam skenario terpisah, cari dua produk terbit bernama sama di satu toko dan periksa urutan ID keduanya. |
| **PD-AT-04** | Bruno | Cari `arabika` dan pakai UUID **Kopi** milik masing-masing toko pada URL tokonya. Cocokkan ID dan harga kartu dengan data toko tersebut. Pakai UUID **Kopi** milik B pada URL A dan bandingkan hasilnya dengan UUID kategori yang tidak dikenal. Keduanya memberi `200`, daftar kosong, dan total `0`. URL toko yang tidak terpetakan memberi `404`. |
| **PD-AT-05** | Bruno | Cari `arabika` dalam kategori **Kopi** di Toko A. Draft **Arabika Toraja** absen dan detail publiknya memberi `404`. Produk terbit **Kopi Arabika Gayo** tetap muncul, dan detail publiknya mengembalikan `OUT_OF_STOCK` untuk semua variannya. |
| **PD-AT-06** | Bruno | Cari nama tanpa kecocokan dan gabungkan `arabika` dengan kategori **Teh** di Toko A. Periksa `200`, daftar kosong, dan total `0` pada kedua permintaan. |
| **PD-AT-07** | Browser | Buka URL kedua toko dan cari `arabika` dengan filter **Kopi**. Periksa kartu menggunakan harga yang berbeda. Pilihan kategori Toko A berisi **Kopi**, **Oleh-oleh Gayo**, dan **Teh**. Pilihan kategori Toko B berisi **Kopi**. Di Toko A, pilih **Oleh-oleh Gayo** untuk menemukan produk terbit yang habis. **Khusus Draft** dan kartu **Arabika Toraja** absen. Buka detail **Kopi Arabika Gayo** di Toko A dan periksa label **Habis** pada varian terdaftar. |
| **PD-AT-08** | Browser | Di Toko A, cari `arabika` dan pilih **Kopi** lewat kontrol halaman. Buka URL hasil yang sama dengan `size=1`. Klik **Berikutnya**, muat ulang, lalu klik **Sebelumnya**. Periksa urutan kartu, kriteria di URL, dan nilai kontrol. Dari halaman berikutnya, ubah kategori ke **Oleh-oleh Gayo** dan periksa hasil pada halaman pertama. Ulangi dari halaman berikutnya dengan mengubah kata pencarian untuk membuktikan reset halaman pada kedua kontrol. |
| **PD-AT-09** | Browser | Pilih **Teh** sambil mencari `arabika`. Periksa pesan **Tidak ada produk yang cocok**, kata pencarian, dan pilihan kategori. Gunakan tindakan hapus pencarian dan filter, lalu periksa bahwa daftar awal toko kembali pada halaman pertama. |

Untuk **PD-CATEGORIES-DATA**, tambahkan skenario HTTP berikut ke koleksi Discovery dan jalankan bersama regresi PD-AT-01 sampai PD-AT-06. Gunakan fixture Discovery dan perluas data uji dengan kategori tanpa relasi, toko aktif tanpa produk terbit, dan toko nonaktif dengan produk terbit. Gunakan fixture terisolasi untuk skenario yang mengubah keadaan.

| ID | Metode | Kondisi, aksi, dan hasil yang teramati |
| --- | --- | --- |
| **PD-CAT-AT-01** | Bruno | Fixture A dan B aktif → panggil API kategori lewat prefiks A dan hostname langsung B → keduanya memberi `200` dengan entri `{ id, name }` sesuai tenant. A berisi **Kopi** sekali, **Oleh-oleh Gayo** dari relasi sekunder produk habis, dan **Teh**, dalam urutan itu. **Khusus Draft** dan kategori tanpa relasi absen. B hanya berisi **Kopi** dengan UUID B. |
| **PD-CAT-AT-02** | Bruno | Katalog A tetap sama → ubah `q`, `categoryId`, `page`, dan `size` saat memanggil API kategori dan daftar produk, termasuk untuk hasil berhalaman dan total `0` → isi dan urutan kategori tetap sama, sedangkan hasil produk mengikuti kriteria. |
| **PD-CAT-AT-03** | Bruno | A dan B memiliki UUID kategori berbeda → panggil API kategori A dengan `tenantId` B, lalu API produk A dengan `categoryId` milik B, UUID tak dikenal, dan nilai bukan UUID → pilihan tetap milik A. API produk memberi `200` dengan daftar kosong dan total `0` untuk kedua UUID, serta `400 INVALID_PARAMETER` untuk nilai bukan UUID. |
| **PD-CAT-AT-04** | Bruno | Toko aktif tanpa produk terbit, toko nonaktif dengan produk terbit, dan alamat tak terpetakan → panggil API kategori pada ketiga URL → toko aktif memberi `200` dengan `data: []`. Dua URL lainnya memberi `404 NOT_FOUND` yang setara tanpa data kategori atau identitas toko. |
| **PD-CAT-AT-05** | Bruno | **Kopi Arabika Gayo** adalah satu-satunya produk terbit di **Oleh-oleh Gayo** dan semua variannya habis → tarik ke Draft dan baca kategori, lalu terbitkan kembali dan baca ulang → **Oleh-oleh Gayo** hilang lalu muncul kembali. **Kopi** dan **Teh** tetap ada. |

Untuk **PD-UI**, jalankan build Storefront dan verifikasi PD-AT-07 sampai PD-AT-09 beserta skenario berikut di browser bawaan Orca dengan backend lokal.

| ID | Metode | Kondisi, aksi, dan hasil yang teramati |
| --- | --- | --- |
| **PD-CAT-AT-06** | Browser | Katalog A tetap sama → cari `arabika` di **Kopi** dengan `size=1`, pindah halaman, lalu muat ulang → pilihan tetap sama dan kriteria pulih dari URL. Dari halaman lanjutan → pilih **Oleh-oleh Gayo** → halaman pertama menampilkan **Kopi Arabika Gayo** dengan varian **Habis** di detail. Dengan `arabika` aktif → pilih **Teh** lalu hapus pencarian dan filter → pesan kosong tampil dengan pilihan tetap tersedia, lalu daftar awal kembali pada halaman pertama. Di URL B → pilih **Kopi** → UUID kategori dan produk mengikuti B. |
| **PD-CAT-AT-07** | Browser | UUID kategori B atau kategori A yang sudah tidak memenuhi syarat → buka URL A dengan UUID tersebut, lalu pilih **Kopi** → UUID awal tetap di URL dengan status kategori tidak tersedia dan hasil kosong, lalu URL memakai UUID **Kopi** A pada halaman pertama. Toko aktif tanpa produk terbit → buka daftar tanpa kriteria → tampil keadaan katalog kosong beserta identitas toko. |
| **PD-CAT-AT-08** | Browser | Daftar produk toko aktif termuat → simulasikan `503` pada API kategori, pulihkan, lalu coba lagi → pesan kegagalan dan tindakan coba lagi tampil, hasil produk serta kriteria URL tetap tersedia, lalu pilihan pulih dalam urutan semula. Toko nonaktif atau alamat tak terpetakan → buka URL daftar → respons storefront `404` menampilkan **Toko tidak tersedia** untuk seluruh halaman. |

## Out of Scope

- Implementasi halaman dan kontrol frontend pada tahap API versi pertama.
- Pencarian lintas toko, pencarian deskripsi atau SKU, koreksi salah ketik, pengurutan berdasarkan relevansi, dan pilihan pengurutan baru.
- Filter beberapa kategori sekaligus, filter stok atau harga, serta halaman koleksi.
- Hierarki kategori storefront, kurasi urutan kategori, dan hitungan produk atau stok per pilihan.
- Perubahan aturan pemetaan tenant, publikasi, stok, dan detail produk.

## Further Notes

Spec ini memperluas daftar publik yang tersedia melalui [Product 03 — Publikasi dan storefront tenant](../tickets/product-management/03-publikasi-dan-storefront.md). Bukti isolasi dan visibilitas katalog mengikuti IG-01 dan IG-02. [Module Roadmap](../planning/module-roadmap.md#module-matrix) · [Development Dependencies](../planning/development-dependencies.md#integration-gates--acceptance-scenarios)

Pada baseline PD-API, daftar Spring sudah menyaring berdasarkan publikasi, tenant, dan relasi kategori. Respons daftar memuat kartu, sedangkan respons detail menyertakan kategori produk yang dibuka. HTML Spring memuat daftar atau detail serta identitas toko. Endpoint kategori admin memakai `catalog.read`. [Kode StorefrontController](../../backend/src/main/java/com/dagantara/backend/modules/catalog/controller/StorefrontController.java) · [Bukti PD-API melalui Bruno](../../bruno/product-discovery/README.md#hasil-verifikasi)

Fase frontend sudah dibuka melalui PD-API, TX-AT, dan CUS-AT. Endpoint pilihan kategori publik merupakan pekerjaan **PD-CATEGORIES-DATA** setelah **PD-CATEGORIES** dan **PD-API**. **PD-UI** menggunakan endpoint tersebut setelah **SF-UI** dan **PD-CATEGORIES-DATA**. [Prompt PD-CATEGORIES](../planning/progress-prompts.md#pd-categories) · [Development Dependencies](../planning/development-dependencies.md#fondasi-dan-integrasi-frontend)

### Referensi UX

- **Otten Coffee.** Di browser Orca, halaman **Coffee** menampilkan **Semua** dan kelompok seperti **Coffee Beans**, **Capsules**, serta **Drip Coffee**. Memilih **Coffee Beans** membuka daftar biji kopi dengan tautan kelompok tetap tersedia. Panel filter menampilkan pilihan seperti **Arabica** dan kelompok **Roast Profile**. Dagantara mengadaptasi ketersediaan kelompok saat daftar menyempit melalui satu pilihan kategori publik sesuai PD-02, PD-03, dan PD-06. PD-CAT-AT-06 menguji adaptasi itu dari **Kopi** ke **Oleh-oleh Gayo** setelah pencarian dan perpindahan halaman. Observasi Otten mencakup navigasi kelompok serta pembukaan panel filter. Stok, pagination, dan hasil kosong di Otten belum diamati. [Katalog Coffee Otten](https://ottencoffee.co.id/categories/coffee) · [Coffee Beans Otten](https://ottencoffee.co.id/categories/coffee-beans)
- **Carbon Design System.** Panduan membedakan ketiadaan data, hasil kosong akibat tindakan pengguna, dan data yang gagal dimuat. Untuk hasil pencarian kosong, panduan menempatkan pesan pada ruang hasil dan mengarahkan pengguna menyesuaikan pencarian atau filter. Adaptasi PD-05 menjaga kata pencarian dan pilihan kategori terlihat. Pada PD-CAT-AT-06, `arabika` bersama **Teh** memberi pesan kosong dan satu tindakan reset memulihkan daftar awal. Pada PD-CAT-AT-08, kegagalan pilihan menawarkan percobaan ulang, dengan area hasil yang berhasil tetap tersedia. [Carbon Design System — Empty states](https://www.carbondesignsystem.com/building-blocks/core/patterns/empty-states)
