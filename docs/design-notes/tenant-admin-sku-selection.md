# Desain UI — Pemilihan produk, varian, dan SKU (UI-SKU-PATTERN)

Catatan pola bersama untuk UI-CATALOG dan UI-INVENTORY. Pengguna adalah pengelola katalog yang mendaftarkan kombinasi varian dan petugas gudang yang memilih SKU saat menerima barang. Hasil yang dicari adalah pemilihan yang tetap mudah dibaca melalui nama produk, nilai opsi, serta SKU, sambil mempertahankan UUID varian sebagai identitas transaksi.

Rujukan utama: [Product Management — Opsi, varian, dan SKU](../specs/product-management.md#opsi-varian-dan-sku), [Inventory Management — Penerimaan barang](../specs/inventory-management.md#penerimaan-barang), [Inventory Management — Gudang, tenant, dan permission](../specs/inventory-management.md#gudang-tenant-dan-permission), dan [prototipe Produk Tenant Admin](../../frontend/apps/tenant-admin/src/app/features/product-management/product-preview.html). Persyaratan relevan: PM-05, PM-06, PM-AT-05, PM-AT-06, IM-01, IM-02, IM-AT-01, IM-AT-02.

## Temuan prototipe

Halaman Produk prototipe menyediakan pencarian nama atau SKU, tabel produk dengan satu SKU, kategori, status, dan harga, serta ringkasan detail produk. Belum ada tampilan opsi, kombinasi, daftar varian, atau pemilih SKU untuk penerimaan. Pola tabel yang ada cocok untuk menemukan produk; detail perlu berkembang menjadi ringkasan produk dan tabel varian yang menampilkan satu baris per kombinasi.

## Keputusan desain

### Pola bersama

- Tampilkan SKU sebagai label referensi yang selalu berdampingan dengan nama produk dan nilai opsi lengkap. Jangan meminta pengguna mengingat atau memilih UUID; aksi UI membawa UUID varian yang diterima API. SKU ditampilkan dalam huruf kapital sesuai normalisasi server.
- Pencarian dapat menerima nama produk atau SKU dan mengabaikan kapitalisasi. Untuk penerimaan, input SKU menampilkan saran yang menggabungkan nama produk, seluruh nilai opsi dalam urutan opsi, SKU, serta status Draft/Terbit. Hasil hanya berasal dari tenant sesi aktif. Jangan tampilkan opsi tenant lain atau mengungkap apakah SKU tenant lain ada.
- Pilihan yang belum lengkap bukan varian. UI katalog hanya mendaftarkan varian setelah pengguna memilih tepat satu nilai dari setiap opsi. UI tidak membuat semua kemungkinan kombinasi otomatis; toko mendaftarkan kombinasi yang benar-benar disediakan.
- Urutan dimensi mengikuti urutan opsi produk yang sudah ditetapkan, misalnya Warna lalu Ukuran. Saat pilihan berubah, hapus pilihan yang tak lagi valid pada dimensi berikutnya dan hitung ulang pratinjau SKU AUTO.
- Produk tanpa opsi mempunyai satu varian bawaan dan satu SKU, yaitu kode produk dalam mode AUTO. Tampilkan sebagai `Varian bawaan` agar tidak tampak seperti pilihan yang hilang.
- Pola AUTO hanya untuk pratinjau: kode produk + kode nilai pilihan menurut urutan opsi, dipisahkan `-`, dinormalisasi huruf besar setelah trim. Contoh `KBS` + `HTM` + `M` → `KBS-HTM-M`. SKU final berasal dari respons simpan server. Mode MANUAL menampilkan kolom SKU; aturan karakter mengikuti spec.
- Konflik SKU atau kombinasi (409) mempertahankan input pengguna, menyorot baris/kontrol terkait, dan memberi tindakan untuk memperbaiki kode atau memilih MANUAL. Jangan mendaftarkan varian duplikat.
- Setelah penerimaan pertama, SKU dan kombinasinya terkunci permanen, sekalipun saldo kembali nol. UI katalog menampilkan SKU dan nilai opsi dalam keadaan baca-saja, menjelaskan bahwa varian sudah memiliki riwayat stok. Nama label nilai opsi tetap bisa diperbarui sesuai kontrak; identitas nilai tidak berubah.
- Untuk penerimaan, gunakan satu pemilih produk/SKU per baris. Beberapa baris boleh berasal dari satu atau beberapa produk. SKU yang sama berulang dijumlahkan menurut UUID varian sebelum dikirim; UI sebaiknya menggabungkan baris berulang secara langsung dan menampilkan kuantitas gabungan agar ringkasan sesuai penerimaan.
- Satu gudang bawaan per tenant tidak ditampilkan sebagai pilihan. Konteks tenant terlihat pada chrome Tenant Admin; tidak ada kontrol ganti tenant atau gudang dalam form ini.

### Contoh katalog: mendaftarkan kombinasi

Produk Draft **Kaos Basic**, kode produk `KBS`, opsi berurutan **Warna** lalu **Ukuran**. Nilai warna **Hitam** (`HTM`) dan **Putih** (`PTH`); ukuran **M** (`M`) dan **L** (`L`). Toko hanya menyediakan tiga kombinasi berikut.

| Pilihan | Mode | Pratinjau / SKU tersimpan |
| --- | --- | --- |
| Hitam / M | AUTO | `KBS-HTM-M` |
| Hitam / L | AUTO | `KBS-HTM-L` |
| Putih / L | MANUAL | `KAOS-PUTIH-L` |

Pada detail Produk, bagian **Varian dan SKU** berisi tabel dengan kolom **Warna**, **Ukuran**, **SKU**, **Metode**, dan **Aksi**. Tombol **Tambah varian** membuka panel **Daftarkan varian**. Panel berisi pilihan nilai opsi dalam urutan produk, mode AUTO/MANUAL, pratinjau SKU langsung untuk AUTO atau input SKU untuk MANUAL, lalu **Simpan varian** dan **Batal**. Pratinjau diberi keterangan “Pratinjau; SKU final dikonfirmasi saat disimpan”. Setelah berhasil, baris muncul dengan SKU respons server.

Jangan menampilkan gabungan Putih/M sebagai varian yang telah tersedia. Jika pengguna mencoba mendaftarkan kombinasi yang sudah ada, tampilkan konflik di panel dan tautkan ke baris yang sudah terdaftar. Edit SKU menggunakan aksi baris dan kontrol mode yang sama; nonaktifkan bila penerimaan telah terjadi, dengan alasan yang terlihat dan bukan tooltip saja.

### Contoh penerimaan stok: memilih beberapa SKU

Petugas toko mencatat satu kiriman: 8 unit **Kaos Basic — Hitam / M — `KBS-HTM-M`**, 5 unit **Kaos Basic — Putih / L — `KAOS-PUTIH-L`**, dan 3 unit **Filter Kertas — Varian bawaan — `AK-FLT`**. Tabel penerimaan menampilkan **Produk dan varian**, **SKU**, **Jumlah (unit)**, dan **Hapus**. Pencarian baris berikutnya menerima SKU atau nama produk dan setiap saran menampilkan konteks lengkap; setelah dipilih, fokus pindah ke jumlah. Pengguna bisa menambah baris, menghapus baris, atau mengubah jumlah sebelum mengonfirmasi.

Ringkasan sebelum konfirmasi menunjukkan tiga baris dan total 16 unit. Aksi **Konfirmasi penerimaan** menegaskan bahwa seluruh baris akan dicatat sekaligus. Jika validasi salah satu SKU/jumlah gagal, seluruh penerimaan ditolak, form mempertahankan baris yang dimasukkan dan menandai baris bermasalah; saldo tidak berubah. Setelah sukses, tampilkan nomor/ID penerimaan yang tersedia, waktu, daftar baris, SKU saat transaksi, jumlah, dan tautan untuk membuka detail. Form kosong berikutnya tidak mengubah catatan yang sudah dikonfirmasi.

### Hierarki layar dan responsif

- Pertahankan judul halaman dan breadcrumb Tenant Admin. Form katalog menggunakan panel detail produk dan tabel varian; penerimaan menggunakan form berorientasi baris dengan pencarian SKU di atas/di baris baru dan ringkasan konfirmasi yang tetap terlihat.
- Desktop: tabel varian dan penerimaan memakai kolom terpisah untuk opsi/SKU/jumlah. Seluler: tiap baris menjadi kartu berlabel dengan SKU tetap terlihat dan kuantitas sebagai kontrol mudah disentuh; konfirmasi tetap tersedia setelah ringkasan, tanpa gulir horizontal seluruh halaman.
- Gunakan token permukaan, border, fokus, dan status tema Tenant Admin yang sudah dipakai prototipe. Status konflik, terkunci, Draft, dan stok tidak hanya dibedakan warna.
- Semua kontrol memiliki label aksesibel. Picker dapat dicari dengan keyboard; panah memilih saran, Enter mengonfirmasi, Escape menutup daftar tanpa menghapus kueri. Setelah pemilihan, fokus menuju jumlah. Setelah tambah/hapus baris atau hasil simpan, umumkan perubahan melalui status aksesibel dan pertahankan fokus pada konteks yang masuk akal.

## Kondisi yang perlu ditangani

| Kondisi | Respons UI |
| --- | --- |
| Opsi belum lengkap | Tahan pembuatan varian dan pratinjau final; tunjukkan dimensi yang masih perlu dipilih. |
| Kombinasi belum didaftarkan | Di katalog, tawarkan pendaftaran kombinasi tersebut. Di penerimaan, jangan tawarkan sebagai SKU yang bisa dipilih. |
| Produk tanpa opsi | Tampilkan satu pilihan `Varian bawaan` beserta SKU produk. |
| Konflik SKU/kombinasi 409 | Pertahankan nilai, tandai kontrol, izinkan perbaikan/manual, dan jangan menghapus isian lain. |
| SKU tak ditemukan atau jumlah bukan bilangan bulat positif | Tandai baris; cegah konfirmasi bila terdeteksi lokal. Jika server menolak, pertahankan seluruh penerimaan dan tandai kesalahan. |
| SKU berulang pada beberapa baris | Gabungkan kuantitas per varian atau tampilkan satu baris gabungan sebelum konfirmasi; cegah pengiriman yang menampilkan total berbeda dari hasil pencatatan. |
| SKU terkunci karena pernah diterima | Tampilkan nilai baca-saja dengan alasan “SKU terkunci setelah penerimaan pertama”; jangan izinkan perubahan SKU/kombinasi. |
| Tidak ada hasil pencarian | Tampilkan “SKU atau produk tidak ditemukan di toko ini” dan opsi coba kata lain; jangan mengungkap tenant lain. |
| Submit gagal atau jaringan terputus | Pertahankan draft form dan jelaskan status; untuk retry setelah hasil belum diketahui, gunakan mekanisme idempotensi yang ditangani integrasi sesuai kontrak API. Jangan mengirim ulang sebagai transaksi baru secara diam-diam. |

## Skenario browser kondisi → aksi → hasil

### Dapat dicoba pada prototipe saat ini

Jalankan `npm ci` lalu `npm run dev:tenant-admin` dari `frontend/`. Buka `/admin/katalog/produk` atau `/kopi-gayo/admin/katalog/produk`. Prototipe saat ini hanya membuktikan pencarian produk/SKU dan navigasi detail; alur di bawah yang menyangkut varian dan penerimaan menjadi acceptance untuk UI-CATALOG/UI-INVENTORY.

| Kondisi | Aksi | Hasil |
| --- | --- | --- |
| Daftar Produk terbuka | Cari `KG-250`, lalu ubah ke `kopi gayo` | Daftar tersaring berdasarkan SKU maupun nama, jumlah hasil diumumkan, dan tanpa kecocokan menampilkan “Produk tidak ditemukan.” |
| Detail produk prototipe terbuka | Ikuti tautan produk dari daftar | Detail menampilkan fakta produk termasuk SKU; prototipe belum memiliki daftar opsi/varian. |

### Acceptance UI-CATALOG dan UI-INVENTORY

| Kondisi | Aksi | Hasil |
| --- | --- | --- |
| Kaos Basic mempunyai opsi Warna lalu Ukuran dan kode `KBS`, `HTM`, `PTH`, `M`, `L` | Pilih Hitam/M, mode AUTO, lalu simpan | Pratinjau `KBS-HTM-M`; server mengembalikan SKU final pada UUID varian baru dan satu baris Hitam/M tampil. |
| Kombinasi Hitam/M sudah terdaftar | Coba daftarkan Hitam/M lagi | UI menolak atau menampilkan konflik 409 tanpa baris duplikat; input tetap ada dan baris lama dapat dikenali. |
| Kombinasi Putih/M belum didaftarkan | Cari/pilih kombinasi itu di pemilih penerimaan | Tidak ada hasil SKU untuk kombinasi itu; UI menyatakan varian tidak didaftarkan dan tidak membolehkan penerimaan dengan kombinasi rekaan. |
| Produk tanpa opsi dan kode `AK-FLT` | Buka pilihan SKU penerimaan dan pilih produk tersebut | Satu pilihan `Varian bawaan — AK-FLT` tersedia dan mengikat UUID varian bawaan. |
| SKU `KAOS-PUTIH-L` diberikan secara manual | Pilih MANUAL, isi SKU, lalu simpan | SKU dinormalisasi server dan dikembalikan pada varian; nilai tampil di tabel. Konflik mempertahankan input dan mengarahkan perbaikan. |
| SKU belum pernah menerima stok | Ubah SKU pada varian | Perubahan berhasil dan baris memakai SKU baru pada pemuatan berikutnya. |
| Varian sudah memiliki penerimaan, termasuk saldo kini nol | Buka aksi ubah SKU | Kontrol perubahan nonaktif/baca-saja dan alasan kunci terlihat. |
| Form penerimaan berisi tiga varian contoh dengan kuantitas 8, 5, 3 | Tinjau ringkasan lalu konfirmasi | Satu penerimaan berisi tiga SKU dan 16 unit tercatat atomik pada gudang tenant; hasil menampilkan baris dan SKU saat transaksi. |
| Satu baris valid dan satu SKU tak ditemukan atau kuantitas nol | Konfirmasi penerimaan | Seluruh submit ditolak, kesalahan terkait baris ditampilkan, form tetap terisi, dan pembacaan saldo tidak berubah. |
| SKU sama ditambahkan dua kali dengan jumlah 2 dan 3 | Tinjau sebelum konfirmasi | UI menggabungkan jadi satu baris berjumlah 5 (atau menampilkan total gabungan eksplisit); penerimaan mengacu pada satu UUID varian. |
| Picker aktif dengan keyboard | Ketik SKU parsial, navigasi saran dengan panah, Enter; tekan Escape pada percobaan berikutnya | Saran memperlihatkan produk, semua nilai opsi, dan SKU. Enter memilih satu hasil dan memindahkan fokus ke jumlah; Escape menutup saran tanpa memilih atau menghapus kueri. |
| Dua tenant mempunyai SKU berbeda dengan awalan yang sama | Cari pada sesi tenant A | Hanya hasil tenant A tampil; tidak ada label atau umpan balik yang mengungkap keberadaan SKU tenant B. |

## Dependensi dan batas cakupan

- UI-CATALOG dan UI-INVENTORY menggunakan pola label, pencarian, urutan opsi, identitas varian, status konflik, serta SKU terkunci dari catatan ini; masing-masing tetap mengikuti permission dan kontrak endpoint di spec modulnya.
- UI-CATALOG memerlukan `catalog.read` untuk membaca dan `catalog.manage` untuk mutasi. UI-INVENTORY memerlukan `inventory.receive` untuk pencatatan dan `inventory.read` untuk membaca saldo/riwayat. Server tetap menjadi otoritas tenant, permission, keunikan, dan SKU final.
- SKU boleh diubah hanya sebelum penerimaan pertama. Form UI harus menangani 409 dari pemeriksaan bersamaan sebagai kemungkinan setelah pratinjau.
- Desain ini tidak menambah aturan bisnis, gudang, endpoint, pencarian lintas tenant, ataupun transaksi parsial.
