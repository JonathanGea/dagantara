# Desain UI — Layout Platform Admin (1A)

## Tujuan dan rujukan

Layout ini ditujukan untuk operator Dagantara yang mengelola platform dari `/login`. Shell mengikuti pola Tenant Admin yang sudah dikenal—sidebar, header, breadcrumb, area kerja, navigasi ringkas, dan drawer seluler—dengan identitas visual Platform Admin sendiri. Palet token platform memakai aksen teal yang tenang untuk membedakan pekerjaan lintas tenant dari operasional toko, sementara warna status, fokus, permukaan, dan teks tetap punya pasangan kontras yang jelas pada tema terang maupun gelap.

- [User Management — login dan konteks tenant](../specs/user-management.md#login-dan-konteks-tenant): akun platform masuk melalui akses platform; konteks akses berasal dari akun terautentikasi.
- [User Management — role, permission, dan akun yang dilindungi](../specs/user-management.md#role-permission-dan-akun-yang-dilindungi): role aktif tunggal, izin eksplisit termasuk bagi akun dengan `tenant_id = NULL`, batas delegasi, dan perlindungan Admin Platform pertama.
- [User Management — UM-04, UM-05, UM-10](../specs/user-management.md#user-stories): pembuatan role dan delegasi, pemisahan operator provisioning/Help Center/pengelola akun, serta siklus akun sesuai izin.
- [Izin efektif dari sesi aktif](../specs/admin-effective-access.md#implementation-decisions): izin dari `GET /api/v1/auth/access`; server tetap menegakkan izin.
- [Pola form dan tabel 0C](user-management-ui-patterns.md) dan [rute 0B](../planning/progress-prompts.md#bukti-0b).
- Implementasi Tenant Admin sebagai rujukan shell: [layout](../../frontend/apps/tenant-admin/src/app/layout/app-layout.html), [tema](../../frontend/apps/tenant-admin/src/theme.css). Platform Admin saat ini hanya menyiapkan rute `/login` dan placeholder masuk.

## Keputusan desain

### Shell dan navigasi

- Pada desktop, gunakan sidebar tetap yang dapat diringkas, header sticky berisi breadcrumb dan kontrol akun, serta area kerja dengan gutter konsisten. Sidebar ringkas menampilkan ikon dan flyout berlabel. Pada lebar 760 px ke bawah, pindahkan navigasi ke drawer dengan tombol **Buka menu** di header.
- Header selalu menunjukkan identitas **Dagantara** dan konteks **Admin Platform**. Jangan tampilkan nama tenant seolah-olah pengguna sedang berada di tenant tertentu. Breadcrumb mulai dari **Platform** dan mengikuti halaman aktif.
- Terapkan token khusus aplikasi Platform Admin, misalnya `--platform-color-primary` teal, token permukaan/latar, teks, batas, hover, navigasi aktif, dan fokus. Nilai token Light dan Dark harus memenuhi kontras teks dan fokus. Jangan mengubah token Tenant Admin atau menganggap aksen platform sebagai status.
- Navigasi hanya memuat tujuan yang telah tersedia dan diizinkan oleh permission efektif. Kelompok **Operator & Akses** dapat memuat **Operator** (`users.read`) dan **Role** hanya ketika izin baca/pengelolaan role yang sesuai tersedia. Tujuan provisioning, tenant, atau Help Center mengikuti cakupan tiket dan permission terkait saat halaman tersebut diimplementasikan. Nama menu sendiri tidak memberikan otorisasi.
- Saat operator memilih halaman, tampilkan tujuan pada breadcrumb dan pertahankan sidebar selama pemeriksaan izin. Jika layanan izin tidak terjangkau, tampilkan **Coba lagi** di area konten dan nonaktifkan tujuan di sidebar. Setelah layanan pulih, periksa kembali rute yang dipilih. Pada sesi baru, tunggu izin terverifikasi sebelum menampilkan menu operator. Lihat [spesifikasi akses admin](../specs/admin-effective-access.md#pemakaian-di-aplikasi-admin).
- Menu akun menampilkan nama operator dari sesi bila tersedia, menyediakan **Keluar** dan **Ganti password** hanya jika alurnya disepakati. Jangan menampilkan pemilih tenant sebagai jalan pintas untuk mengubah cakupan akun.

### Area kerja: daftar operator

```text
┌ Dagantara / Platform / Operator                         Akun ▾ ┐
│ Operator platform                    [Buat operator]             │
│ Akun internal yang mengelola layanan Dagantara.                  │
│ [Cari nama atau username…] [Role ▾] [Status ▾] [Reset filter]    │
│ Nama       Username       Role aktif       Status      Aksi       │
│ …                                                               │
│                                           Sebelumnya  1  Berikutnya│
└──────────────────────────────────────────────────────────────────┘
```

- Gunakan halaman penuh dengan judul tunggal **Operator platform**, deskripsi scope yang eksplisit, lalu tombol utama **Buat operator** hanya jika `users.create` diizinkan. Toolbar pencarian, filter Role/Status, reset filter, tabel semantik, dan pagination mengikuti pola 0C serta kontrak API ketika tersedia.
- Kolom awal: **Nama**, **Username**, **Role aktif**, **Status**, **Perlindungan**, dan **Aksi**. Tampilkan penanda akun Admin Platform pertama tanpa mengandalkan warna saja. Hindari nomor telepon atau data pribadi yang tidak diperlukan untuk tugas daftar operator.
- Aksi baris mengikuti permission masing-masing (`users.read`, `users.role.assign`, izin reset/nonaktif/aktif/arsip yang tersedia) serta batas delegasi. Detail hanya bila baca diizinkan. Aksi yang tidak sah tidak dirender; server tetap memvalidasi setiap request.
- Lindungi Admin Platform pertama dari perubahan role, penonaktifan, pengarsipan, dan reset melalui pengelolaan operator biasa. Hanya akun pertama yang dapat memberi/mencabut role `SUPERADMIN` pada akun lain. Untuk target ini, tampilkan label **Admin Platform pertama** dan alasan ringkas mengapa aksi tertentu tidak tersedia.
- Pisahkan izin provisioning dari izin Help Center. Operator provisioning saja tidak mendapat aksi reset admin tenant. Aksi Help Center, bila nanti tersedia pada alur khusus, harus mempertahankan langkah verifikasi identitas dan jejak audit; jangan masukkan sebagai reset generik pada tabel operator.

### Kondisi, respons, dan aksesibilitas

- **Memuat awal:** skeleton baris dengan status aksesibel **Memuat operator**; jangan menampilkan total lama dari sesi/scope lain.
- **Memperbarui filter/halaman:** pertahankan hasil dalam scope platform yang sama dan umumkan pembaruan serta jumlah hasil.
- **Kosong:** **Belum ada operator di platform.** Tampilkan **Buat operator** hanya jika diizinkan.
- **Hasil filter kosong:** **Tidak ada operator yang cocok** dengan aksi **Reset filter**.
- **Gagal:** tampilkan **Daftar operator gagal dimuat** dan **Coba lagi**; pertahankan filter.
- **Tidak berizin:** jangan panggil daftar tanpa `users.read`; tampilkan **Anda tidak memiliki akses untuk melihat operator**.
- **Simpan/aksi berhasil:** umumkan hasil dan segarkan data. Validasi atau penolakan menampilkan pesan dekat aksi/form tanpa membocorkan akun atau izin yang tidak dapat dilihat pengguna.
- Pada seluler, toolbar boleh membungkus; tabel lebar berada dalam region bernama **Daftar operator** yang dapat difokuskan dan digulir horizontal. Drawer memfokuskan tombol **Tutup menu**, menahan fokus saat terbuka, dan Escape mengembalikan fokus ke tombol pemicu. Setelah navigasi berhasil, fokus menuju `main` dan URL tetap di area platform.
- Semua kontrol dapat dijalankan dengan keyboard, menggunakan label/nama aksesibel dan indikator fokus dari token platform. Menu aksi menutup dengan Escape dan mengembalikan fokus ke pemicu; dialog konfirmasi mengunci fokus sementara dan mengembalikannya setelah selesai.

## Skenario browser: kondisi → aksi → hasil

| Kondisi | Aksi | Hasil yang terlihat |
| --- | --- | --- |
| Belum masuk | Buka `/` atau `/login` di Platform Admin | Titik masuk 0B membuka halaman login platform; tidak ada navigasi operator sebelum sesi valid. |
| Operator memiliki `users.read` | Masuk dan buka **Operator** dari sidebar; muat ulang URL | Halaman menampilkan hanya akun platform, breadcrumb dan scope menyebut platform, serta pagination/count tetap dalam scope itu. Akun tenant tidak tercampur. |
| Operator tidak memiliki `users.read` | Masuk lalu coba buka URL Operator langsung | Menu Operator tidak tampil; halaman menunjukkan penolakan dan tidak meminta daftar akun. API tetap menolak akses langsung. |
| Operator memiliki `users.create` | Buka daftar Operator | **Buat operator** terlihat; tanpa izin tersebut tombol tidak ada. Submit yang tidak valid memberi pesan dan fokus ke field invalid; berhasil membuat akun dengan role platform yang sah. |
| Izin akses belum termuat atau request gagal | Muat ulang halaman, lalu tekan **Coba lagi** setelah jaringan pulih | Navigasi dan aksi dilindungi tetap ditahan sampai izin diketahui; percobaan yang berhasil merender kontrol sesuai izin terbaru. |
| Role efektif berubah pada sesi pengelola lain | Kembali ke tab atau berpindah halaman admin | Menu dan tombol mengikuti izin terbaru. Jika operasi lama menerima `403`, UI menolak operasi tanpa mengirim ulang, mengambil ulang izin, dan menyembunyikan akses yang dicabut. |
| Target adalah Admin Platform pertama | Buka detail/menu aksi dari akun operator lain | Penanda perlindungan terlihat; aksi role, reset, nonaktif, dan arsip yang dilarang tidak tampil. API menolak percobaan langsung tanpa perubahan data. |
| Operator hanya berizin provisioning | Buka daftar operator dan tujuan Help Center | Aktivitas provisioning mengikuti izin; aksi reset admin tenant tidak tampil dan tidak tersedia melalui aksi operator generik. |
| Filter tidak menemukan hasil atau API daftar gagal | Terapkan filter lalu pulihkan koneksi dan pilih **Coba lagi** | Keadaan kosong filter menawarkan reset; kegagalan mempertahankan filter dan retry mengembalikan data serta jumlah yang sesuai. |
| Viewport 390 × 844 dan keyboard-only | Buka drawer, tekan Escape; buka lagi dan pilih halaman Operator | Escape menutup drawer serta mengembalikan fokus ke pemicu. Memilih Operator menutup drawer, mempertahankan rute platform, dan memfokuskan area kerja. Tabel bisa digulir horizontal melalui region bernama. |

## Dependensi dan batas review

- Rute 0B menyediakan `/login`; halaman dan rute operator belum ada pada aplikasi Platform Admin. Skenario daftar operator menjadi kriteria untuk UI-PA-ACCESS, bukan klaim bahwa alurnya sudah berjalan sekarang.
- Kontrak API menentukan pencarian/filter/sort/pagination, nama permission tindakan, data status, dan bentuk detail operator. Desain ini tidak menetapkan kontrak baru atau menambah izin.
- Tema platform teal merupakan arahan visual untuk membedakan shell platform dari shell tenant. Implementasi dapat menyempurnakan nilai warna selama token tetap terpisah dan memenuhi keterbacaan Light/Dark serta fokus.

Untuk mencoba titik masuk yang tersedia, jalankan `npm run dev:platform-admin` dari `frontend/` dan buka `http://localhost:4200/login`. Daftar operator belum dapat diuji di browser sampai UI-PA-ACCESS diimplementasikan. Setelah integrasi, ulangi skenario di atas pada desktop, viewport 390 × 844, tema terang/gelap, dan akun operator dengan permission berbeda.
