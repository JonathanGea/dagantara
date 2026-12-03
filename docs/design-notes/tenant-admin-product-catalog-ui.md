# Desain UI — Katalog Produk Tenant Admin (UI-CATALOG)

Rancangan ini merinci pengelolaan kategori dan produk tenant dari Draft sampai Terbit, termasuk opsi, varian, SKU, dan media. Implementasi frontend berikutnya mengikuti [Product Management](../specs/product-management.md) dan tiket [Product 01](../tickets/product-management/01-katalog-draft-dan-sku.md), [Product 02](../tickets/product-management/02-media-dan-tautan-opsi.md), serta [Product 03](../tickets/product-management/03-publikasi-dan-storefront.md).

Requirement utama: PM-01–PM-08 dan PM-AT-01–PM-AT-09. Prototipe yang ditinjau: [Produk Tenant Admin](../../frontend/apps/tenant-admin/src/app/features/product-management/product-preview.html). Pola SKU bersama: [UI-SKU-PATTERN](tenant-admin-sku-selection.md).

## Pengguna dan hasil

Pengelola katalog tenant membuat kategori dan produk, mendaftarkan kombinasi yang benar-benar disediakan, menyiapkan SKU serta foto, lalu menerbitkan produk. Pengelola katalog dengan `catalog.read` dapat mencari dan membaca; perubahan kategori, detail produk, opsi, varian, media, dan status memerlukan `catalog.manage`. Konteks tenant berasal dari sesi dan route toko yang aktif. UI tidak menyediakan pemilih tenant dan tidak mengirim tenant ID sebagai otorisasi.

## Struktur dan titik masuk

- Pertahankan chrome Tenant Admin, breadcrumb, token tema, dan prefix route tenant yang sudah aktif. Navigasi **Catalog → Products** membuka daftar produk; **Catalog → Categories** membuka pengelolaan kategori.
- Pertahankan pola prototipe untuk daftar: kolom Produk, SKU contoh/utama, Kategori utama, Status, dan Harga; pencarian nama atau SKU mengabaikan kapitalisasi, status jumlah hasil diumumkan, dan hasil kosong menyatakan **Produk tidak ditemukan**. Detail produk menjadi halaman tersendiri agar perubahan dan tautannya dapat dibuka kembali.
- Detail menampilkan breadcrumb **Produk / {nama}**, status Draft/Terbit, aksi utama sesuai status, ringkasan produk, lalu bagian **Kategori**, **Opsi dan varian**, dan **Media**. Pada layar sempit tiap baris tabel berubah menjadi kartu berlabel, tanpa gulir horizontal seluruh halaman.
- Tampilkan status memuat, gagal memuat dengan **Coba lagi**, dan akses ditolak sesuai kontrak. `401` meminta login; `403` menjelaskan akun tidak memiliki izin; `404` untuk target yang tak tersedia dalam tenant menampilkan halaman tidak ditemukan tanpa mengungkap tenant lain.

## Alur kategori

Daftar kategori tenant menampilkan nama dan produk yang memakai kategori bila data tersedia pada kontrak; jangan menambah agregat API untuk angka yang belum tersedia. Aksi **Tambah kategori** membuka dialog ringan berisi nama, **Simpan**, dan **Batal**. Trim nama di UI; hasil `201` menambahkan kategori ke daftar dan kategori dapat langsung dipilih saat mengedit produk. Kesalahan `400` menempel pada input tanpa mengosongkannya. Batal menutup dialog tanpa mutasi.

Pada form produk, pilih satu atau lebih kategori dari daftar tenant dan tetapkan tepat satu sebagai **Kategori utama** melalui radio yang berada dalam setiap pilihan terpilih. Primary hanya dapat dipilih dari kategori yang dicentang. Bila kategori utama dilepas, minta pilihan baru sebelum simpan; jangan mengirim keadaan parsial. Simpan `categoryIds` dan `primaryCategoryId` bersama dalam satu `PUT .../categories`. Kegagalan `400` mempertahankan pilihan dan kategori tersimpan sebelumnya. Produk harus selalu memiliki minimal satu kategori dan Primary Category sejak dibuat (PM-02).

## Alur membuat dan menyunting Draft

1. Dari daftar, **Tambah produk** membuka halaman form penuh dengan status **Draft**. Jika pengguna `catalog.read` saja, tombol mutasi tidak tampil; jika tidak ada kategori, tampilkan langkah **Tambah kategori** tanpa menghilangkan isian produk.
2. Bagian **Informasi produk** berisi nama (wajib), deskripsi (opsional), harga dalam rupiah (boleh kosong atau nol selama Draft), dan kode produk untuk generator SKU. Harga diformat IDR tanpa desimal; kirim bilangan rupiah bulat `priceIdr`, bukan string format lokal. URL foto dan deskripsi tidak wajib untuk publikasi.
3. Bagian **Kategori** menetapkan kategori tenant dan Primary Category. Bagian **Opsi** menentukan dimensi dan urutannya ketika produk dibuat, misalnya Warna lalu Ukuran. Tiap opsi berisi label dan nilai awal; kode nilai opsional hanya diperlukan untuk AUTO. Jelaskan bahwa urutan dimensi dipakai saat merangkai SKU. Daftar dimensi terkunci setelah produk dibuat; nilai baru dapat ditambahkan kemudian.
4. **Simpan Draft** memanggil `POST /api/v1/catalog/products` dengan data awal, kategori, kode produk, opsi, dan detail SKU manual jika produk tanpa opsi. Selama submit tombol dinonaktifkan dan indikator **Menyimpan…** tampil. Respons `201` membuka detail Draft memakai ID dari server. `400` mempertahankan semua isian dan fokus ke error pertama; `409` menjelaskan konflik yang dikembalikan server. Navigasi pergi saat form kotor meminta konfirmasi untuk meninggalkan perubahan.
5. Pada detail gunakan **Edit detail** untuk nama, deskripsi, harga, dan kode produk melalui `PUT .../details`. Perubahan kategori memakai aksi terpisah `PUT .../categories`. Status Terbit tetap terlihat saat edit; perubahan yang akan membuat produk Terbit tidak memenuhi syarat harga/varian ditolak dengan `409` dan nilai tersimpan tetap ditampilkan.

Produk Draft dapat memiliki harga kosong, media kosong, dan menerima stok menurut aturan domain. Simpan draft tidak menerbitkan produk. Jangan membuat wizard yang mengharuskan harga/foto sebelum bisa menyimpan Draft.

## Alur varian dan SKU

- Panel **Opsi dan varian** merangkum dimensi sesuai urutan yang dibuat. Tambahkan nilai melalui opsi terkait; label dapat diedit dengan ID nilai tetap, kode singkat mengatur hasil AUTO berikutnya, dan perubahan label tidak mengganti SKU tersimpan.
- Tabel varian menampilkan satu baris per kombinasi yang didaftarkan, kolom nilai opsi, SKU, metode AUTO/MANUAL, dan aksi. Produk tanpa opsi menampilkan satu baris **Varian bawaan**. Jangan membuat kombinasi Cartesian secara otomatis.
- **Tambah varian** membuka panel/dialog **Daftarkan varian** dengan satu pilihan dari setiap dimensi, mode AUTO/MANUAL, dan pratinjau. AUTO menggabungkan kode produk dan kode nilai menurut urutan opsi, dipisahkan `-`, setelah trim dan huruf besar; contoh `KBS` + `HTM` + `M` menghasilkan `KBS-HTM-M`. MANUAL meminta SKU. Tampilkan teks **Pratinjau; SKU final dikonfirmasi saat disimpan**. `POST .../variants` mengembalikan UUID serta SKU final yang ditampilkan.
- Jika kombinasi atau SKU bentrok (`409`), pertahankan pilihan, tandai konflik, dan tawarkan edit input atau MANUAL. Jangan tampilkan baris duplikat. SKU unik dalam tenant, pencarian tak peka kapitalisasi; tenant lain tidak boleh terungkap.
- Aksi **Ubah SKU** memakai `PUT .../variants/{variantId}/sku`. Jika pernah tercatat penerimaan stok, tampilkan SKU dan kombinasi baca-saja dengan alasan **SKU terkunci setelah penerimaan pertama**. Jangan membuka edit saat saldo nol apabila varian memiliki riwayat.
- Semua mutasi mengikat aksi ke ID produk/varian dari respons server. UI tidak menggunakan SKU sebagai pengganti UUID varian untuk relasi atau transaksi.

## Alur media

Bagian **Media** menerima URL absolut HTTP/HTTPS lewat **Tambah media**; unggah file tidak termasuk kontrak atau cakupan. Form memvalidasi URL lokal, tetapi server tetap sumber validasi. Tambah memanggil `POST .../media`, lalu tampilkan kartu thumbnail/tautan URL, urutan, serta opsi tertaut. Kegagalan mempertahankan input URL.

Kartu media mengikuti urutan `created_at, id`; media paling awal menjadi foto kartu storefront. Aksi **Tautkan ke nilai opsi** membuka pemilih nilai opsi dari produk saat ini dan mencentang himpunan yang tersimpan. Simpan mengganti seluruh `optionValueIds` media melalui `PUT .../option-values`; daftar kosong berarti lepas semua tautan pada media itu saja. Satu media boleh dikaitkan ke beberapa nilai, dan satu nilai ke beberapa media. Nilai dari produk lain tidak pernah ditawarkan. Respons `400` mempertahankan pilihan awal, menampilkan kesalahan pada panel, dan tidak mengubah galeri yang tersimpan. Media tetap milik produk saat tautan opsi diganti.

## Penerbitan dan penarikan

- Detail Draft menampilkan badge **Draft**, tombol utama **Terbitkan**, serta penjelasan bahwa produk Draft tidak tampil di storefront. Aksi membuka dialog ringkasan syarat: harga rupiah sudah diisi dan setidaknya satu varian tersedia. Foto/deskripsi opsional. Jika belum siap, tombol/aksi tidak melanjutkan dan menautkan ke bagian yang perlu diperbaiki; server tetap memvalidasi.
- Konfirmasi memanggil `PUT .../publication` dengan `PUBLISHED`. Saat menunggu tampilkan status proses dan cegah submit ganda. Sukses mengganti badge menjadi **Terbit**, menampilkan toast, dan memberi tautan **Lihat di toko** bila konteks URL publik tersedia. Pengiriman status yang sama bersifat idempoten.
- Produk Terbit menampilkan aksi **Tarik ke Draft** dalam dialog konfirmasi yang menjelaskan produk tidak lagi tampil di daftar maupun detail publik. Konfirmasi mengirim `DRAFT`; sukses mengganti badge dan aksi utama. Penarikan tidak menghapus produk, kategori, varian, SKU, media, atau tautan. Draft dapat diterbitkan lagi setelah memenuhi syarat.
- `409` pada publikasi mempertahankan status dan rincian form, mengarahkan ke harga atau varian yang kurang; `403` tidak mengubah data. Jangan menyatakan perubahan berhasil sebelum respons server sukses. Storefront mengembalikan hasil setara `404` untuk Draft.

## Kontrak dan keadaan layar

| Bagian UI | Kontrak | Izin |
| --- | --- | --- |
| Daftar kategori/produk | `GET /api/v1/catalog/categories`, `GET /api/v1/catalog/products` | `catalog.read` |
| Buat kategori/produk | `POST /api/v1/catalog/categories`, `POST /api/v1/catalog/products` | `catalog.manage` |
| Detail dan edit | `GET /api/v1/catalog/products/{productId}`, `PUT .../details`, `PUT .../categories` | `catalog.read` / `catalog.manage` |
| Nilai, varian, SKU | endpoint `options/.../values`, `variants`, `variants/{variantId}/sku` pada kontrak Product Management | `catalog.manage` untuk mutasi |
| Media | `POST .../media`, `PUT .../media/{mediaId}/option-values` | `catalog.manage` |
| Terbit/tarik | `PUT .../publication` | `catalog.manage` |

Gunakan `ApiResponse`, pagination daftar, dan pesan `ProblemDetail` dari server. Saat memuat detail, tampilkan skeleton per bagian atau indikator pada halaman; gagal pada bagian detail menawarkan retry tanpa mengirim mutasi. Setelah sukses, ganti data dengan respons terbaru, umumkan status lewat live region, dan kembalikan fokus ke tombol pemicu. Jika jaringan putus, beri tahu hasil belum dipastikan dan sediakan muat ulang; jangan mengulang mutasi secara diam-diam.

## Aksesibilitas dan responsif

- Semua input memiliki label terlihat, field wajib ditandai teks, dan validasi dihubungkan dengan `aria-describedby`; error ringkasan dapat difokuskan setelah submit gagal.
- Dialog memiliki judul aksesibel, fokus awal yang masuk akal, perangkap fokus, Escape untuk batal, serta mengembalikan fokus ke pemicu setelah tutup. Tombol simpan punya nama yang unik dan state sibuk diumumkan.
- Tabel memakai header kolom, region scroll lokal yang berlabel bila diperlukan, dan aksi dapat dicapai keyboard. Radio Primary Category dan pilihan nilai opsi dapat dioperasikan tanpa pointer.
- Badge Draft/Terbit dan keadaan terkunci menyertakan teks, bukan warna saja. Kontras, fokus terlihat, serta token warna/surface mengikuti tema Tenant Admin.
- Desktop menggunakan kolom kategori, varian, dan media yang jelas. Di ponsel, tabel menjadi kartu/daftar bertumpuk dengan label kolom; tombol simpan/terbit tetap mudah dijangkau dan tidak menutupi error.

## Skenario browser — kondisi → aksi → hasil

Gunakan UI Tenant Admin pada sesi tenant aktif dengan data katalog terisolasi. URL route mempertahankan prefix toko bila tenant memakai URL berjalur. Skenario berikut adalah acceptance UI untuk UI-CATALOG, bukan klaim bahwa prototipe statis saat ini sudah mendukung semua alur.

| Kondisi | Aksi | Hasil |
| --- | --- | --- |
| Daftar Produk terbuka pada tenant A | Cari `KG-250`, lalu ganti kueri menjadi `kopi gayo` | Hasil cocok dengan SKU atau nama tanpa membedakan kapitalisasi; jumlah hasil diumumkan; tanpa hasil, tampil **Produk tidak ditemukan**. |
| Pengelola memiliki `catalog.manage` dan belum ada kategori | Tambah kategori `Kaos`, lalu pilih **Simpan** | Kategori tercipta, muncul pada daftar kategori tenant A, dan tersedia di form produk. |
| Form produk Draft terbuka dan memiliki dua kategori tenant A | Pilih keduanya, tetapkan kategori kedua sebagai Primary, lalu simpan kategori | Detail menampilkan dua kategori dan tepat satu Primary Category yang merupakan anggotanya. |
| Form produk Draft terbuka; satu kategori dicentang sebagai utama | Hapus centang kategori utama tanpa memilih pengganti | UI meminta pilihan Primary Category sebelum simpan; tidak mengirim daftar kategori yang invalid. |
| Pengelola membuat Draft dengan Warna lalu Ukuran, harga kosong, dua kategori, dan kombinasi awal | Simpan Draft | Respons sukses membuka detail berstatus Draft; produk tetap dapat disunting dan belum tampil pada storefront. |
| Draft Kaos Basic memiliki kode `KBS`, pilihan Hitam (`HTM`) dan M (`M`) | Daftarkan Hitam/M dalam mode AUTO | Pratinjau `KBS-HTM-M` terlihat; setelah simpan baris memakai SKU final server dan UUID varian stabil. |
| Hitam/M telah terdaftar | Coba mendaftarkan Hitam/M sekali lagi | Konflik 409 terlihat, isian dipertahankan, baris lama dapat dikenali, dan tidak ada baris duplikat. |
| Varian belum pernah menerima stok | Ganti SKU melalui aksi baris | SKU tersimpan berubah setelah server merespons; pemuatan detail berikutnya menampilkan nilai baru pada UUID varian yang sama. |
| Varian pernah menerima stok lalu saldonya menjadi nol | Buka aksi SKU | SKU dan kombinasi tampil baca-saja dengan alasan kunci; tidak ada aksi perubahan yang dapat dikirim. |
| Detail produk menampilkan tiga opsi nilai produk yang sama dan URL media valid | Tambah media lalu tautkan ke dua nilai opsi | Media tersimpan sebagai milik produk; detail menampilkan kedua tautan dan urutan media tetap menurut waktu/ID. |
| Media pertama tertaut ke dua nilai; media kedua tertaut pada satu nilai yang sama | Kosongkan seluruh pilihan media kedua dan simpan | Tautan media kedua dilepas saja; relasi media pertama tetap ada dan media tetap milik produk. |
| Pengelola memasukkan URL yang bukan HTTP/HTTPS atau nilai opsi bukan milik produk | Simpan media/tautan | UI memberi error pada kontrol terkait atau menampilkan `400`; input/tautan sebelumnya tetap terlihat dan tidak terjadi perubahan parsial. |
| Draft memiliki varian tetapi harga belum diisi | Pilih **Terbitkan** | UI menjelaskan harga masih diperlukan; status tetap Draft dan produk tidak muncul di storefront. |
| Draft memiliki harga rupiah dan setidaknya satu varian | Konfirmasi **Terbitkan** | Status menjadi Terbit setelah respons sukses; produk muncul pada daftar dan URL detail toko yang dipetakan. |
| Produk Terbit terlihat di storefront | Konfirmasi **Tarik ke Draft**, lalu muat ulang daftar dan URL detail publik | Status admin menjadi Draft; produk hilang dari daftar dan detail publik memberi hasil setara 404; data admin tetap ada. |
| Produk berstatus Draft dan memenuhi syarat | Terbitkan kembali | Status menjadi Terbit dan storefront menampilkan produk yang sama dengan ID produk/varian tetap. |
| Akun hanya memiliki `catalog.read` | Buka detail lalu coba mencari aksi ubah/terbit | Detail dapat dibaca, kontrol mutasi tidak tersedia; pemanggilan mutasi yang ditolak `403` tidak mengubah data. |
| Akun tenant B membuka ID produk tenant A atau kategori/nilai opsi lintas tenant | Buka detail atau coba menyimpan referensi | Target tak tersedia menampilkan 404 atau referensi body mendapat 400 sesuai kontrak; UI tidak mengungkap data tenant A dan data tetap utuh. |

## Dependensi dan batas

- Primary Category sudah ditetapkan pada `products.primary_category_id` dan relasinya. UI selalu mengirim kategori beserta primary dalam satu operasi; jangan membuka produk tanpa kategori utama.
- URL foto disimpan langsung; unggah file, Brands, Collections, Option Library, harga per varian, dan pencarian/filter katalog lanjutan di luar cakupan.
- API adalah sumber kebenaran untuk tenant, permission, SKU final, konflik serentak, dan kesiapan publikasi. UI mengikuti status dan pesan server, tidak menambah aturan bisnis atau endpoint.
- Prototype Produk saat ini baru menunjukkan pencarian nama/SKU, tabel statis, navigasi detail, dan fakta produk dasar. Bagian opsi/varian/media serta publikasi di atas adalah rancangan implementasi yang belum tersedia pada prototipe.
