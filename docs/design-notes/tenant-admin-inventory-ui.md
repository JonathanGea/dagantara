# Desain UI — Penerimaan, koreksi, dan saldo stok (UI-INVENTORY)

Catatan desain untuk Tenant Admin. Pengguna utamanya adalah petugas yang mencatat barang masuk dan pengelola/pengawas yang membaca saldo atau menelusuri serta mengoreksi penerimaan. Tujuannya mencatat satu kiriman dengan benar, mengetahui saldo per SKU dan totalnya, serta memahami perubahan stok tanpa kehilangan jejak transaksi.

Rujukan: [Inventory Management](../specs/inventory-management.md), [Inventory 01 — Penerimaan beberapa SKU dan saldo](../tickets/inventory-management/01-penerimaan-dan-saldo.md), [Inventory 02 — Koreksi penerimaan dan agregat stok](../tickets/inventory-management/02-koreksi-dan-agregat.md), dan [pola pemilihan SKU](tenant-admin-sku-selection.md). Requirement utama IM-01 sampai IM-04 dan IM-AT-01 sampai IM-AT-07. Status ketersediaan storefront IM-05 tetap mengikuti kontrak publik Product Management.

## Keputusan dan batas desain

- Gunakan halaman **Saldo Stok**, **Riwayat Stok**, dan **Terima Barang** di navigasi Inventaris yang sudah ada. Koreksi dimulai dari detail penerimaan melalui aksi **Koreksi penerimaan**; tidak menambah entri navigasi atau jenis transaksi baru.
- Satu gudang bawaan per tenant tidak dipilih atau diedit di UI. Konteks toko pada sesi Tenant Admin menentukan ruang data. UI tidak meminta tenant atau gudang di form dan hasil hanya menampilkan data tenant aktif.
- Pilihan barang memakai pola UI-SKU-PATTERN: cari nama produk atau SKU, tampilkan nama produk, semua nilai opsi berurutan, SKU, serta status Draft/Terbit. Simpan pilihan UUID varian yang dikembalikan katalog; jangan meminta pengguna memilih UUID atau membuat kombinasi yang belum terdaftar. Produk tanpa opsi ditampilkan sebagai **Varian bawaan**. Picker hanya mencari katalog tenant aktif.
- Hak **inventory.read** membuka saldo, daftar/detail penerimaan, dan riwayat. Hak **inventory.receive** membuka aksi penerimaan. Hak **inventory.correct** membuka aksi koreksi. Untuk sesi tanpa tenant atau tanpa izin, tampilkan penolakan akses yang sesuai; jangan mengandalkan penyembunyian tombol sebagai kontrol keamanan.
- Penerimaan adalah satu submit atomik. UI menggabungkan baris berulang untuk varian yang sama dan memperlihatkan jumlah gabungan sebelum konfirmasi. Konfirmasi menghasilkan catatan tetap; tidak ada edit atau hapus penerimaan tersimpan.
- Koreksi selalu terkait satu penerimaan dan satu atau beberapa baris asal dari penerimaan itu. Form menampilkan jumlah awal dan jumlah efektif terkini; pengguna mengisi **jumlah baru yang benar**, bukan delta. Baris yang tidak dipilih tidak berubah. Alasan wajib diisi. Bila SKU awal salah, arahkan petugas mengoreksi jumlahnya menjadi nol lalu mencatat SKU yang benar melalui penerimaan baru.
- Saldo per SKU adalah angka sumber untuk total produk dan agregat nilai opsi. Varian yang belum pernah mendapat saldo tampil sebagai nol. Produk tanpa opsi tetap memiliki satu saldo varian bawaan dan tidak menampilkan rincian opsi.
- Setiap aksi tulis memakai mekanisme idempotensi pada integrasi. Jika hasil request belum diketahui karena jaringan terputus, pertahankan draft dan status belum pasti; retry mengulang operasi yang sama dengan key yang sama, bukan membuat transaksi baru. Muat ulang saldo dan riwayat setelah sukses.

## Struktur layar dan alur

### Saldo Stok

Tampilkan judul **Saldo Stok**, pencarian nama/SKU, lalu daftar produk dengan nama, total unit, dan ringkasan nilai opsi. Membuka produk menampilkan tabel **Varian/SKU**: nilai opsi lengkap, SKU, dan saldo unit. Sertakan total produk di atas tabel. Untuk setiap opsi produk, tampilkan kelompok nilai dan jumlahnya (contoh: Warna Hitam 10, Putih 5; Ukuran M 8, L 7); beri keterangan bahwa total opsi adalah pengelompokan dari SKU yang sama dan tidak dijumlahkan lagi ke total produk.

Gunakan saldo nol untuk varian belum bersaldo agar petugas dapat membedakan varian yang terdaftar tetapi belum diterima dari varian yang tidak terdaftar. Perbarui data sesudah penerimaan/koreksi berhasil dan beri waktu/status pembacaan jika tersedia di pola aplikasi. Pencarian kosong, memuat, dan gagal muat memiliki pesan serta tindakan coba lagi.

### Terima Barang

Halaman berisi tanggal/waktu saat server mencatat (baca-saja pada hasil), tabel baris **Produk dan varian**, **SKU**, **Jumlah (unit)**, serta aksi hapus baris. Setiap baris baru dimulai dengan picker SKU dan saran lengkap sesuai pola bersama. Setelah memilih SKU, pindahkan fokus ke jumlah. Jumlah harus bilangan bulat positif. Tampilkan jumlah baris unik dan total unit; konfirmasi menyatakan semua baris dicatat dalam satu penerimaan.

Sebelum submit, validasi baris kosong, duplikat (gabungkan menurut varian), dan jumlah. Sesudah submit sukses tampilkan ID/waktu penerimaan, SKU saat transaksi, jumlah, serta tautan **Lihat penerimaan** dan **Lihat saldo**. Jika server menolak seluruh transaksi, pertahankan seluruh baris, tandai kesalahan di baris yang relevan bila dapat diidentifikasi, dan jelaskan saldo tidak berubah. Jangan membuat penerimaan sebagian.

### Riwayat Stok dan detail penerimaan

Riwayat menampilkan penerimaan dan koreksi sebagai kejadian terpisah dengan waktu, jenis transaksi, ID/rujukan penerimaan, jumlah baris atau ringkasan SKU, alasan untuk koreksi, dan pencatat jika disediakan kontrak. Gunakan urutan kejadian terbaru lebih dulu dan kontrol pagination untuk daftar yang memiliki halaman. Membuka penerimaan menampilkan detail tetap dan kronologi koreksinya.

Detail penerimaan per baris menunjukkan SKU saat diterima, jumlah awal, serta jumlah efektif terkini. Pada setiap koreksi tampilkan waktu, alasan, pencatat, jumlah efektif sebelumnya, jumlah baru, dan delta bertanda. Koreksi tidak mengubah baris penerimaan awal. Jika pengguna berizin `inventory.correct`, sediakan aksi **Koreksi penerimaan**; jika tidak, detail dan riwayat tetap dapat dibaca sesuai `inventory.read` tetapi aksi tulis tidak tampil.

### Koreksi penerimaan

Form/panel koreksi memuat ID dan waktu penerimaan, alasan wajib, serta daftar baris awal. Setiap baris memperlihatkan produk/opsi, SKU historis, jumlah awal, dan jumlah efektif saat ini. Pengguna memilih baris yang perlu diperbaiki lalu memasukkan jumlah baru berupa bilangan bulat nonnegatif. Tampilkan pratinjau delta `jumlah baru − jumlah efektif` dan dampak saldo untuk SKU sebelum konfirmasi. Baris yang tidak berubah tidak dikirim sebagai koreksi.

Sebelum menyimpan, ringkas baris yang berubah, delta, alasan, dan peringatan bahwa koreksi menjadi catatan baru. Setelah sukses, tampilkan koreksi baru beserta delta, muat ulang detail/riwayat dan saldo agregat. Bila koreksi ditolak karena saldo akan negatif (`409`), pertahankan input dan jelaskan bahwa stok saat ini tidak cukup untuk koreksi itu. Validasi alasan/baris tidak sah (`400`), akses terlarang (`403`) dan penerimaan di luar tenant (`404`) tidak boleh mengubah saldo maupun riwayat.

## Kondisi antarmuka, aksesibilitas, dan responsif

- Sediakan status memuat, kosong, gagal muat, menyimpan, sukses, validasi per baris, ditolak server, dan hasil request belum diketahui. Saat gagal simpan, jangan mengosongkan form atau menghapus konteks penerimaan.
- Picker dapat dioperasikan dengan keyboard: ketik untuk mencari, panah untuk menelusuri saran, Enter untuk memilih dan memindahkan fokus ke jumlah, Escape untuk menutup saran tanpa menghapus kueri. Label seluruh input secara eksplisit; umumkan penambahan/penghapusan baris, error, dan sukses melalui status aksesibel. Setelah dialog/panel ditutup, kembalikan fokus ke pemicu.
- Pada layar lebar gunakan tabel dengan kolom berlabel dan ringkasan total yang mudah ditemukan. Pada layar sempit ubah setiap baris menjadi kartu dengan SKU dan opsi tetap terlihat, kontrol jumlah mudah disentuh, ringkasan dan aksi utama dapat dicapai tanpa gulir horizontal seluruh halaman.
- Ikuti token warna, permukaan, border, fokus, tombol, dan status dari tema Tenant Admin. Draft, penolakan, nilai negatif pada pratinjau, dan konflik tidak hanya dibedakan dengan warna.

## Skenario browser kondisi → aksi → hasil

Skenario berikut menjadi acceptance untuk implementasi UI-INVENTORY. Dataset contoh mengikuti IM-AT-01, IM-AT-04, dan IM-AT-06.

| Kondisi | Aksi | Hasil |
| --- | --- | --- |
| Staf dengan `inventory.receive` berada di Tenant A; Kaos Basic memiliki SKU Hitam/M dan Putih/L, serta Filter Kertas memiliki varian bawaan | Buka **Terima Barang**, cari SKU/nama, pilih 8 Hitam/M, 5 Putih/L, dan 3 varian bawaan; tinjau lalu konfirmasi | Saran hanya berasal dari Tenant A dan menampilkan opsi lengkap serta SKU. Ringkasan menunjukkan 3 baris dan 16 unit. Satu penerimaan sukses menampilkan ID, SKU historis, jumlah dan tautan detail; stok diperbarui. |
| Form penerimaan berisi satu baris valid dan satu SKU yang tidak ditemukan atau jumlah 0 | Konfirmasi penerimaan | Seluruh submit ditolak; kesalahan ditautkan ke baris, form tetap terisi, tidak ada penerimaan baru dan saldo tetap. |
| Picker SKU terbuka dengan keyboard | Ketik awalan SKU, telusuri saran dengan panah dan tekan Enter; ulangi lalu tekan Escape | Enter memilih satu varian lengkap dan memindahkan fokus ke jumlah. Escape hanya menutup saran; kueri tetap ada dan tidak ada SKU terpilih. |
| Varian yang sama dimasukkan pada dua baris dengan jumlah 2 dan 3 | Tinjau penerimaan sebelum submit | UI menampilkan satu baris varian dengan jumlah gabungan 5 dan ringkasan total yang sama dengan payload; transaksi tidak tampak sebagai dua SKU berbeda. |
| Dua tenant memiliki awalan SKU yang sama dan staf sedang berada di Tenant A | Cari awalan tersebut | Hanya SKU Tenant A yang muncul. Pesan hasil kosong tidak menyebut keberadaan data Tenant B. |
| Penerimaan A sukses lalu pengguna mengulang aksi karena respons jaringan tidak diketahui | Pilih retry pada status belum pasti | Retry memakai operasi/key yang sama; hasil mengacu pada penerimaan pertama, tidak menggandakan saldo, lalu detail dan saldo dimuat ulang. |
| Saldo Kaos Basic adalah 8 Hitam/M, 2 Hitam/L, dan 5 Putih/L | Buka **Saldo Stok** lalu detail produk | Total produk 15; Warna Hitam 10 dan Putih 5; Ukuran M 8 dan L 7. Tabel SKU menunjukkan 8, 2, dan 5. Label menjelaskan agregat opsi adalah pandangan lain atas unit yang sama. |
| Produk tanpa opsi belum pernah menerima stok | Cari dan buka produk pada saldo | Varian tampil sebagai **Varian bawaan** dengan SKU produk dan saldo 0; bagian agregat nilai opsi tidak ditampilkan. |
| Staf tanpa `inventory.correct` memiliki `inventory.read` | Buka detail penerimaan | Penerimaan dan koreksi historis dapat dibaca, tetapi aksi koreksi tidak tersedia. API tetap menjadi otoritas akses. |
| Penerimaan memiliki baris efektif 8 dan staf punya `inventory.correct` | Buka **Koreksi penerimaan**, isi alasan dan jumlah baru 6, lalu tinjau | Form menyatakan jumlah efektif 8, jumlah baru 6, delta −2 serta penerimaan/varian asal. Baris lain tetap tak berubah. |
| Koreksi 8 menjadi 6 telah sukses dan detail dimuat ulang | Koreksi baris yang sama menjadi 7 dengan alasan baru | Form memakai jumlah efektif 6; pratinjau delta +1. Setelah simpan, riwayat menampilkan dua koreksi −2 lalu +1 dan saldo efektif 7. |
| Pengguna memasukkan alasan kosong, jumlah pecahan, atau memilih baris yang tidak sah | Simpan koreksi | UI menolak input yang diketahui sebelum submit atau menampilkan validasi server; nilai tetap terisi dan saldo/riwayat tidak berubah. |
| Delta koreksi akan membuat saldo SKU negatif | Tinjau lalu simpan koreksi | Jika terdeteksi dari saldo terbaru, UI memberi peringatan sebelum simpan; jika server mengembalikan `409`, UI mempertahankan draft, menerangkan saldo tidak cukup, dan menyediakan muat ulang. Tidak ada perubahan parsial. |
| Pengguna mencoba membuka ID penerimaan milik Tenant B dari sesi Tenant A | Buka tautan/detail tersebut | UI menampilkan not-found tanpa data penerimaan; daftar, riwayat, dan saldo Tenant A tetap terisolasi. |
| Penerimaan atau koreksi baru berhasil | Kembali ke Saldo Stok dan Riwayat Stok | Saldo SKU, total produk, agregat opsi, dan kronologi menampilkan hasil commit terbaru; koreksi tampil sebagai kejadian tersendiri dengan alasan dan delta. |

## Dependensi dan keputusan terbuka

- Implementasi mengikuti endpoint dan permission di spec IM-01–IM-04 serta tiket Inventory 01–02. Picker tidak menetapkan endpoint katalog baru; gunakan sumber pencarian SKU/varian tenant yang sudah disediakan Product Management.
- Kontrak saat ini belum menetapkan format waktu lokal, nama tampilan pencatat, maupun skema pagination UI secara rinci. Gunakan format waktu dan komponen pagination Tenant Admin yang telah disepakati aplikasi saat implementasi; jangan mengubah kontrak API untuk catatan desain ini.
- Rancangan ini tidak menambahkan stok keluar, reservasi, opname, gudang tambahan, pemilihan gudang, edit/hapus transaksi, ataupun penerimaan parsial.
