# Desain UI — Login, daftar, dan detail operator Platform Admin (UI-PA-ACCESS)

## Tujuan dan rujukan

Catatan ini merinci akses operator melalui `/login`, halaman daftar operator, dan detail satu operator di Platform Admin. Layout dan token visual mengikuti [desain 1A](platform-admin-layout.md); form dan pola tabel mengikuti [0C](user-management-ui-patterns.md). Desain menjaga cakupan akun platform terpisah dari tenant dan menggunakan izin efektif dari sesi aktif.

- [User Management — login dan konteks tenant](../specs/user-management.md#login-dan-konteks-tenant) dan user stories [UM-05](../specs/user-management.md#user-stories), [UM-10](../specs/user-management.md#user-stories).
- [Tiket 03 — akun, role, dan delegasi operator platform](../tickets/user-management/03-operator-platform.md): pembuatan operator, baca akun, penetapan role, siklus akun, batas delegasi, dan perlindungan Admin Platform pertama.
- [ADMIN-ACCESS-DATA](../specs/admin-effective-access.md#implementation-decisions): `GET /api/v1/auth/access` mengambil permission terkini; token login tidak memuat daftar permission.
- Rute aplikasi dari 0B: titik masuk `/login`. Implementasi API yang tersedia: `POST /api/v1/auth/login`, `GET /api/v1/users`, dan `GET /api/v1/users/{userId}`.

## Alur dan keputusan desain

### 1. Titik masuk dan login

- Buka `/` atau `/login` tanpa sesi biasa → tampilkan halaman login Platform Admin mandiri, tanpa sidebar. Kartu memakai identitas Dagantara, aksen token platform, judul **Masuk ke Admin Platform**, field **Username** dan **Password**, tombol **Masuk**, serta kontrol tampilkan/sembunyikan password yang berlabel aksesibel.
- Jangan tampilkan pemilih toko/tenant atau field `tenant_id`. Backend menentukan cakupan akun platform dari akses platform. Kredensial dikirim melalui `POST /api/v1/auth/login`.
- Field wajib divalidasi di klien sebelum request. Saat request berjalan, tombol berubah menjadi **Memeriksa…**, submit ganda dicegah, dan status diumumkan. Nilai username dipertahankan saat gagal; password dibersihkan setelah kredensial ditolak.
- Kredensial salah ditampilkan dengan pesan generik **Username atau password tidak valid**. Jangan membedakan apakah username tidak ditemukan atau akun berada di cakupan yang salah. Gangguan jaringan/server memberi pesan **Tidak dapat menghubungi layanan. Coba lagi.** dan mempertahankan input username.
- Respons login biasa berisi token, kedaluwarsa, dan `passwordChangeRequired`, bukan izin. Setelah login, baca izin dari `GET /api/v1/auth/access` sebelum membuka shell atau mengambil daftar operator.
- Jika `passwordChangeRequired=true`, arahkan hanya ke alur ganti password wajib. Jangan tampilkan navigasi atau memanggil daftar operator. Setelah ganti password berhasil, lanjutkan sesuai respons dan aturan sesi alur ganti password; jangan membuka area operator sebelum syarat itu terpenuhi.
- Penanganan token dan penyimpanan sesi mengikuti mekanisme auth aplikasi; catatan ini tidak menetapkan media penyimpanan baru.

### 2. Shell dan daftar operator

Wireframe pada desktop:

```text
┌ Dagantara / Platform / Operator                     Akun ▾ ┐
│ Operator platform                 [Buat operator]           │
│ Akun internal Dagantara.                                     │
│ [Cari username…] [Role ▾] [Status ▾] [Reset filter]         │
│ Username       Role aktif       Status       Perlindungan     │
│ nina.ops       PROVISIONING     Aktif        —          Detail│
│ admin.awal     SUPERADMIN       Aktif        Admin awal Detail│
│                                      Sebelumnya 1 Berikutnya  │
└──────────────────────────────────────────────────────────────┘
```

- Setelah sesi biasa dan izin diketahui, `users.read` membuka route desain `/operators`. Menu **Operator** dan kontennya tidak dirender sebelum izin diketahui. Route langsung juga menjalankan guard akses; backend tetap otoritatif.
- Scope halaman selalu **Operator platform**. Endpoint daftar `GET /api/v1/users` memakai pagination; UI tidak mengirim tenant dari klien, tidak menambahkan akun tenant, dan tidak menafsirkan `tenant_id = NULL` sebagai izin tanpa batas.
- Daftar memakai tabel semantik 0C. Kolom minimum yang didukung data saat ini: **Username**, **Role aktif**, **Status**, **Perlindungan**, **Aksi**. DTO sekarang memuat `id`, `username`, `roleId`, `roleCode`, `status`, dan `initialPlatformAdmin`; jangan mengarang nama lengkap atau nomor kontak. Penanda Admin Platform pertama berupa teks, bukan warna saja.
- Pencarian, filter role/status, dan pagination hanya ditawarkan sejauh parameter kontrak daftar mendukungnya. Implementasi saat ini menerima `Pageable`; pencarian/filter tambahan belum diasumsikan tersedia. **Reset filter** muncul bila filter yang didukung aktif.
- **Buat operator** hanya tampil bila `users.create` dan `users.role.assign` tersedia. Pembuatan juga mensyaratkan delegasi atas permission dalam role terpilih; detail form pembuatan dan pengelolaan role diserahkan ke UI-PA-ACCOUNTS. UI tidak boleh mengizinkan role lintas scope atau permission di luar kewenangan aktor.
- Pilih **Detail** untuk menuju route desain `/operators/{userId}`. Muat ulang rute langsung mempertahankan halaman detail setelah sesi/izin diperiksa kembali.

### 3. Detail operator

- Gunakan halaman penuh di area kerja, breadcrumb **Platform → Operator → [username]**, tautan **Kembali ke operator**, dan satu `h1` berisi username. Ambil data dari `GET /api/v1/users/{userId}` hanya setelah `users.read` dipastikan.
- Susun ringkasan dalam panel: **Username**, **Role aktif** (`roleCode`), **Status** (Aktif/Nonaktif/Diarsipkan), dan **Perlindungan**. Untuk akun awal tampilkan **Admin Platform pertama** beserta keterangan bahwa akun ini dilindungi.
- Tampilkan tindakan yang berlaku hanya jika permission dan perlindungan target mengizinkan: ubah role (`users.role.assign`), reset password (`users.password.reset`), nonaktifkan (`users.deactivate`), aktifkan kembali (`users.activate`), arsipkan (`users.archive`). Kewenangan delegasi role tetap diperiksa, dan hanya Admin Platform pertama boleh memberi atau mencabut role `SUPERADMIN`.
- Admin Platform pertama tidak dapat diubah rolenya, direset, dinonaktifkan, atau diarsipkan melalui pengelolaan operator biasa. Untuk target ini, sembunyikan kontrol tersebut dan jelaskan perlindungannya; backend dapat mengembalikan `403 INITIAL_ADMIN_PROTECTED` untuk percobaan yang ditolak.
- Reset, nonaktifkan, aktifkan kembali, dan arsipkan memakai dialog konfirmasi dengan dampak yang jelas. Sukses menyegarkan ringkasan; reset menampilkan password sementara hanya pada hasil reset, dengan tombol salin dan instruksi aman untuk menyerahkannya. Jangan menaruh password di URL, pesan log, atau riwayat halaman. Perubahan status/role/reset yang mencabut sesi tidak mempertahankan tampilan data terlindungi setelah sesi aktor sendiri tidak valid.
- Akun arsip tampil sebagai detail historis bila API mengembalikannya, dengan aksi perubahan status biasa tidak tersedia. Jangan menawarkan aktivasi ulang akun arsip; tiket 03 menyatakan akun arsip tidak bisa diaktifkan kembali melalui aksi biasa.

### 4. Sesi, izin, dan kegagalan

- **Izin sedang dimuat:** tahan sidebar, tombol, tabel, dan detail terlindungi; tampilkan status **Memeriksa akses…**. Jangan memakai permission dari sesi atau respons lama.
- **Akses `200` dengan `permissionCodes: []`:** tampilkan keadaan **Akun ini tidak memiliki akses ke halaman operator** dan tautan **Keluar**. Jangan meminta daftar.
- **`users.read` tidak ada:** sembunyikan Operator dari menu; untuk URL langsung tampilkan **Anda tidak memiliki akses untuk melihat operator** tanpa memanggil daftar/detail.
- **Pengambilan izin gagal selain sesi tidak valid:** tampilkan **Akses belum dapat dimuat** dan **Coba lagi**; tetap tahan konten terlindungi.
- **`401` pada login terlindungi/akses/daftar/detail:** hapus keadaan sesi dan izin, arahkan ke `/login`, dan tampilkan pesan sesi berakhir bila konteks navigasi aman mengizinkan. Jangan render data cache setelah logout atau sesi dicabut.
- **`403` dari `GET /api/v1/auth/access`:** konteks platform tidak cocok atau sesi tidak memenuhi syarat. Jangan mengulang akses otomatis dan jangan menggunakan izin sebelumnya; bersihkan keadaan akses lalu tampilkan penolakan dengan pilihan kembali ke login.
- **`403` dari operasi daftar/detail/tindakan biasa:** tampilkan penolakan tanpa mengirim ulang operasi. Ambil ulang izin satu kali; bila izin baca dicabut, hapus konten/operator yang sedang terlihat dan tutup akses ke route.
- **`404` detail:** tampilkan **Operator tidak ditemukan** dan tautan kembali ke daftar tanpa membuka data lain.
- **Request daftar/detail gagal:** tampilkan pesan khusus konteks dan **Coba lagi**; pertahankan filter/pagination daftar. Skeleton hanya untuk pemuatan awal; pembaruan tidak menyamarkan hasil yang masih valid dalam sesi dan scope sama.

### 5. Responsif dan keyboard

- Pertahankan shell desktop 1A. Pada 760 px ke bawah gunakan drawer, gutter 16 px, toolbar membungkus, dan tabel dalam region bernama **Daftar operator** yang dapat difokuskan untuk scroll horizontal.
- Login: urutan fokus username → password/tampilkan password → **Masuk**. Pesan validasi terhubung ke field; setelah submit invalid fokus menuju field invalid pertama. Enter mengirim satu request.
- Daftar: urutan fokus CTA (jika ada) → pencarian/filter → tautan detail baris → pagination. Perubahan hasil diumumkan dan fokus tetap pada kontrol filter.
- Detail: tautan kembali → tindakan yang tersedia → konten ringkasan. Menu aksi ditutup dengan Escape dan fokus kembali ke pemicu. Dialog konfirmasi mengunci fokus dan mengembalikannya setelah ditutup.
- Gunakan token tema Platform Admin dari 1A untuk fokus, teks, dan permukaan; status/proteksi selalu disertai label teks.

## Skenario browser: kondisi → aksi → hasil

| Kondisi | Aksi | Hasil yang terlihat |
| --- | --- | --- |
| Sesi kosong | Buka `/` lalu `/login` | `/` mengarah ke form login platform mandiri; tidak ada menu tenant atau navigasi operator. |
| Username/password valid untuk akun platform biasa | Isi form dan tekan Enter | Login berhasil; izin dimuat dari endpoint akses, lalu shell/menu sesuai permission tampil. |
| Satu field kosong | Submit form | Field invalid dijelaskan dan fokus menuju field pertama; request login tidak dikirim. |
| Kredensial salah | Submit kredensial | Pesan generik **Username atau password tidak valid**; tidak membocorkan keberadaan akun; username tetap terisi dan password dikosongkan. |
| Jaringan login gagal | Submit lalu pulihkan koneksi dan pilih **Coba lagi** | Pesan pemulihan tampil, username tetap ada, dan request baru hanya dikirim setelah aksi ulang. |
| Akun memakai password sementara | Login berhasil dengan respons `passwordChangeRequired=true` | Pengguna hanya masuk ke alur ganti password; shell dan daftar operator tidak dimuat. |
| Sesi biasa berizin `users.read` | Setelah login buka Operator, pilih satu baris, muat ulang detail | Daftar hanya berisi akun platform; detail menampilkan data DTO, breadcrumb, dan status/proteksi yang benar. |
| Akun memiliki `tenant_id = NULL`, tetapi permission kosong | Login dan buka rute Operator langsung | Menu/daftar tidak tersedia; keadaan tanpa akses tampil. Nilai tenant null tidak memberi bypass izin. |
| Sesi hilang/kedaluwarsa saat di daftar atau detail | Muat ulang halaman atau lakukan request | Keadaan sesi dan data terlindungi dibersihkan, lalu diarahkan ke `/login`. |
| Sesi platform dipakai dalam konteks URL yang salah | Muat halaman dan biarkan endpoint akses mengembalikan `403` | Izin lama tidak dipakai; halaman menampilkan penolakan dan opsi kembali ke login, tanpa loop retry. |
| Izin `users.read` dicabut saat detail terbuka | Beralih tab/kembali atau picu operasi yang menerima `403` | Izin dimuat ulang sekali tanpa mengulang operasi; detail dihapus dan route menampilkan penolakan. |
| Aktor biasa membuka detail Admin Platform pertama | Buka detail dan menu tindakan | Penanda perlindungan terlihat; role/reset/nonaktif/arsip tidak tersedia. Percobaan API langsung ditolak tanpa perubahan. |
| `users.read` ada tetapi `users.create` atau `users.role.assign` tidak ada | Buka daftar | Daftar/detail tersedia; **Buat operator** tidak ditampilkan. |
| API mengembalikan `404` untuk ID detail | Buka tautan detail yang tidak ditemukan | Tampil keadaan **Operator tidak ditemukan** dan tautan kembali ke daftar. |
| Viewport 390 × 844 dan keyboard-only | Buka drawer, pindah ke Operator, lalu Tab ke tabel | Drawer menutup dan fokus pindah ke konten; tabel tetap semantik dan region daftar dapat digulir horizontal. |

## Dependensi dan cara meninjau

- Rute `/operators` dan `/operators/{userId}` adalah usulan rute frontend untuk memenuhi alur; rute itu belum tersedia pada Platform Admin. Backend saat ini menyediakan daftar/detail di `/api/v1/users` dan `/api/v1/users/{userId}`.
- API daftar sekarang menerima pagination; filter pencarian/role/status perlu mengikuti kontrak yang benar-benar tersedia. Jangan mengarang field nama, kontrol pemulihan Help Center, atau tombol tenant.
- Detail pembuatan operator, role/permission editor, dan alur Help Center diteruskan ke UI-PA-ACCOUNTS. UI-PA-ACCESS hanya menampilkan CTA atau aksi yang dapat dirutekan sesuai izin dan kontrak.
- Jalankan `npm run dev:platform-admin` dari `frontend/`, buka `http://localhost:4200/login`, lalu setelah integrasi ulangi skenario di atas pada desktop dan viewport 390 × 844 dengan akun yang memiliki permission berbeda. Saat ini aplikasi frontend masih menampilkan placeholder login; skenario selain titik masuk belum bisa dijalankan di browser.
