# Desain UI — Pola Login dan Tabel Akun (0C)

Status: selesai untuk cakupan review 0C. Implementasi dan verifikasi browser dilacak pada UI-PA-ACCESS dan UI-TA-ACCESS. Dokumen ini menetapkan pola UI yang dapat dipakai Platform Admin dan Tenant Admin; ia tidak menambah izin, endpoint, atau aturan domain.

## Rujukan dan batas

- [User Management — Login dan konteks tenant](../specs/user-management.md#login-dan-konteks-tenant): username dan password; URL menentukan tenant kandidat; akun platform masuk lewat akses platform; tenant nonaktif menolak login.
- [User Management — Role, permission, dan akun yang dilindungi](../specs/user-management.md#role-permission-dan-akun-yang-dilindungi): satu role aktif; permission efektif dari role; data platform dan tenant terpisah; tindakan akun terikat izin dan perlindungan akun.
- [User Management — Siklus akun dan pemulihan password](../specs/user-management.md#siklus-akun-dan-pemulihan-password): password sementara hanya membuka ganti password; pemulihan admin tenant melalui Help Center.
- [Prototipe Tenant Admin](../../frontend/apps/tenant-admin/src/app/features/product-management/product-preview.html) dan [token tema](../../frontend/apps/tenant-admin/src/theme.css): panel permukaan, toolbar sederhana, tabel bergaris, indikator status, fokus terlihat, light/dark.
- Titik pelacakan: [0C — Review pola form dan tabel admin](../planning/progress.md#fondasi-angular-dan-tailwind).

## Keputusan pola

1. Satu pola form login dan satu pola tabel akun digunakan pada kedua aplikasi admin. Judul, logo/identitas, dan pesan konteks mengikuti aplikasi/rute; field dan perilaku inti tetap konsisten.
2. URL tenant yang sudah disiapkan menjadi konteks login tenant. Form tidak menyediakan pemilih tenant dan tidak mengirim `tenant_id` dari field, query, atau header buatan UI sebagai dasar otorisasi. Platform Admin menggunakan titik masuk platform.
3. Tabel akun hanya menampilkan cakupan yang diizinkan untuk akun terautentikasi: akun/operator platform di area platform atau akun tenant yang terkait dengan tenant aktif. Filter bukan pengganti otorisasi server.
4. Kontrol tindakan ditampilkan berdasarkan permission efektif dan batas delegasi. Backend tetap otoritatif dan harus menolak aksi tanpa izin atau lintas tenant.
5. Tanda “Pemilik Tenant”, “Admin Tenant”, dan “Admin Platform pertama” membantu pengenalan akun terlindungi. Tindakan yang dilarang bagi aktor disembunyikan dari menu aksi; jangan menampilkan kontrol mati yang menyiratkan bahwa aksi dapat diminta. Perubahan kredensial sendiri dan jalur Help Center tetap terpisah.
6. Filter tabel awal: pencarian teks (username/nama), role, dan status akun. Opsi status harus berasal dari kontrak siklus akun yang tersedia; filter diterapkan dalam scope pelaku oleh server. Parameter, urutan, dan ukuran halaman mengikuti kontrak API saat disepakati.

## Pola A — Form login

### Susunan

- Halaman mandiri tanpa sidebar operasional. Kartu form berukuran nyaman di tengah area konten, dengan identitas Dagantara/toko dan judul “Masuk ke [nama aplikasi/toko]”. Pada viewport sempit, kartu memenuhi lebar dengan gutter 16 px.
- Urutan: judul dan petunjuk konteks → pesan status/kesalahan (bila ada) → `Username` → `Password` dengan tombol tampil/sembunyikan yang dapat diakses → tombol utama `Masuk` → tautan `Butuh bantuan? Hubungi Help Center`.
- Field memakai label terlihat, bukan placeholder sebagai label. Username tidak mengubah kapitalisasi kecuali kontrak backend menyatakannya; password tidak pernah dipangkas spasi atau dicatat ke log.
- Tidak ada tautan “lupa password” yang memulai reset mandiri. Pemulihan admin tenant dijelaskan melalui Help Center. Jika password sementara valid, login meneruskan ke alur wajib ganti password; sesi tersebut belum boleh mengakses area operasional.
- Untuk kredensial salah, gunakan pesan generik “Username atau password tidak valid.” Jangan ungkap apakah username ada, tenant cocok, akun terlindungi, atau status tertentu.

### Fokus dan keyboard

- Saat halaman dimuat, fokus awal berada pada heading halaman atau field username sesuai navigasi rute; jangan mengambil fokus secara agresif jika pengguna kembali dengan riwayat browser.
- Urutan Tab: username → password → tampil/sembunyikan password → Masuk → tautan Help Center. Enter dari field mengirim form. Spasi/Enter mengoperasikan tombol.
- Fokus memakai `--color-focus` dengan outline yang jelas pada light/dark. Tampilkan pesan validasi dekat field dan hubungkan dengan `aria-describedby`; kesalahan pengiriman diumumkan lewat `role="alert"`/live region dan fokus diarahkan ke ringkasan kesalahan hanya setelah submit gagal.
- Saat mengirim, tombol menampilkan “Memeriksa…” dan dinonaktifkan untuk mencegah submit ganda. Status dimuat diumumkan secara nonmodal. Field tetap terlihat dan nilainya tidak dihapus oleh kegagalan jaringan.

### Skenario Login: kondisi → aksi → hasil

| Kondisi | Aksi | Hasil yang terlihat |
| --- | --- | --- |
| Halaman login tenant dibuka di URL toko yang telah dipetakan | Pengguna mengisi username/password lalu memilih **Masuk** | Backend menentukan tenant dari URL; login berhasil membuka area tenant sesuai izin. Form tidak mengirim pilihan tenant. |
| Halaman akses platform dibuka | Operator/Admin Platform mengirim username/password | Backend mengautentikasi akun platform; UI membuka area platform sesuai permission eksplisit. |
| Satu atau lebih field wajib kosong | Pengguna submit | Field wajib ditandai dan dijelaskan; fokus ke field pertama yang invalid; tidak ada request login. |
| Kredensial salah atau tidak cocok dengan URL tenant | Pengguna submit | Pesan generik kredensial tidak valid; tidak ada petunjuk username/tenant mana yang salah. |
| Tenant nonaktif | Akun tenant mencoba login | Login ditolak dengan pesan akses toko tidak tersedia dan arahan bantuan umum; sesi operasional tidak dibuat. Detail status tenant tidak dibocorkan ke pihak tak berwenang. |
| Akun masuk dengan password sementara | Login berhasil | Pengguna diarahkan hanya ke ganti password; navigasi operasional tidak tersedia sampai password baru berhasil disimpan. |
| Request login berjalan | Pengguna menekan Enter/klik berulang | Tombol menunjukkan keadaan memuat dan request tidak dikirim ganda; status diumumkan. |
| Jaringan/server gagal | Request login gagal selain kredensial | Pesan “Tidak dapat menghubungi layanan. Coba lagi.” Nilai tetap ada; fokus tetap di form dan tombol dapat digunakan ulang. |
| Keyboard-only | Pengguna berpindah dengan Tab, membuka toggle password, mengirim dengan Enter | Semua kontrol memiliki fokus terlihat, label/nama aksesibel, dan urutan fokus sesuai susunan visual. |

## Pola B — Tabel akun

### Susunan

- Gunakan shell Tenant Admin yang sudah diprototipekan: breadcrumb/header, judul halaman “Akun”, deskripsi scope (“Akun di [toko]” untuk tenant; “Operator platform” untuk platform), lalu tombol utama `Buat akun` hanya jika `users.create` tersedia.
- Toolbar di atas panel tabel: pencarian teks; filter `Role`; filter `Status`; tombol `Reset filter` saat filter aktif. Pencarian menerapkan jeda singkat atau submit eksplisit agar tidak membanjiri request. Perilaku ini harus mengikuti kontrak API.
- Kolom inti: Nama, Username, Role aktif, Status, Penanda perlindungan (jika ada), Aksi. Nomor HP hanya ditambahkan bila detail tugas pemulihan mengharuskannya dan aktor memiliki izin terkait; jangan tampilkan data pribadi tanpa kebutuhan.
- Gunakan elemen tabel HTML semantik, caption tersembunyi yang menjelaskan scope, `th scope="col"`, baris hover/fokus yang memakai token proyek, dan panel border/radius yang sama dengan prototipe produk.
- Aksi per baris mengikuti izin dan perlindungan: `Detail` bila baca diizinkan; `Ubah role`, `Reset password`, `Nonaktifkan/Aktifkan kembali`, dan `Arsipkan` hanya jika izin serta aturan aktor-target mengizinkan. Tindakan yang mengubah akses meminta konfirmasi dan mengumumkan hasilnya. Reset Admin Tenant melalui alur Help Center terverifikasi, bukan aksi generik tabel.
- Paginasi dan jumlah total mengikuti API. Server menerapkan tenant/scope sebelum filter, pagination, dan penghitungan. UI tidak menerima `tenant_id` sebagai filter otorisasi.

### Kondisi tabel

- **Memuat awal:** tampilkan skeleton beberapa baris dengan label aksesibel “Memuat akun”; toolbar tetap stabil. Hindari tabel lama dari scope sebelumnya saat pergantian toko/akun.
- **Memuat filter/halaman:** pertahankan hasil saat ini dengan indikator “Memperbarui daftar…”; cegah submit pencarian berulang jika request berjalan.
- **Kosong tanpa filter:** ilustrasi/teks sederhana “Belum ada akun di cakupan ini.” Tampilkan `Buat akun` hanya bila izin create tersedia.
- **Kosong setelah filter:** “Tidak ada akun yang cocok.” Sediakan `Reset filter`; jangan menawarkan pembuatan akun seolah hasil pencarian kosong berarti akun belum ada.
- **Gagal:** pertahankan filter, sembunyikan data lama jika scope autentikasi berubah, tampilkan “Daftar akun gagal dimuat.” dan tombol `Coba lagi`. Status diumumkan dan fokus dipertahankan di konteks aksi.
- **Tidak berizin:** bila `users.read` tidak tersedia, jangan panggil daftar dan jangan render tabel kosong; tampilkan pesan “Anda tidak memiliki akses untuk melihat akun.” Otorisasi server tetap wajib untuk semua request.
- **Target dilindungi:** tandai peran pemilik/admin utama secara jelas. Pengelola staf tidak mendapat aksi terlarang pada akun Admin Tenant; siapa pun selain Admin Platform pertama tidak mendapat aksi yang dilarang terhadap Admin Platform pertama. Jangan menganggap `tenant_id = NULL` sebagai bypass izin.

### Fokus dan keyboard

- Urutan fokus: tombol `Buat akun` (bila ada) → pencarian → filter role → filter status → reset filter (bila ada) → link/aksi baris → kontrol pagination.
- Filter dapat dioperasikan native dengan keyboard. Setelah hasil dimuat, pertahankan fokus di kontrol filter; umumkan jumlah hasil lewat `role="status"`.
- Untuk tabel yang overflow horizontal di layar kecil, bungkus dalam region bernama yang dapat difokuskan (`tabindex="0"`) seperti pola daftar produk. Jangan mengubah semantik tabel menjadi grid interaktif.
- Menu aksi dibuka dengan Enter/Space; Escape menutup dan mengembalikan fokus ke pemicu. Dialog konfirmasi mengunci fokus, memiliki judul dan tombol batal/konfirmasi, dan mengembalikan fokus setelah ditutup.
- Semua kontrol punya focus ring terlihat sesuai token tema; jangan mengandalkan warna saja untuk status atau perlindungan akun.

### Skenario Tabel Akun: kondisi → aksi → hasil

| Kondisi | Aksi | Hasil yang terlihat |
| --- | --- | --- |
| Pengguna punya `users.read` di scope tenant | Buka halaman Akun toko aktif | Daftar hanya berisi akun tenant tersebut; judul menyebut toko; pagination/count juga hanya untuk scope tersebut. |
| Pengguna punya `users.read` di scope platform | Buka daftar operator | Daftar platform saja; akun tenant tidak tercampur meski operator memiliki `tenant_id = NULL`. |
| Pengguna tanpa `users.read` membuka rute atau memanggil daftar | Buka halaman akun | UI menampilkan penolakan akses yang jelas; server tetap menolak request dan tidak membocorkan data. |
| Daftar sedang diminta | Buka halaman atau ubah filter | Skeleton/indikator memuat; jumlah lama tidak ditampilkan sebagai hasil baru. |
| Scope memiliki akun | Pilih filter role/status dan masukkan kata pencarian | Hasil dan count berubah di scope yang sama; server tetap menerapkan scope sebelum filter/pagination. |
| Scope tidak punya akun | Muat daftar tanpa filter | Pesan kosong awal; `Buat akun` hanya tampil jika `users.create` tersedia. |
| Filter tidak menemukan kecocokan | Aktifkan filter/pencarian | Pesan kosong hasil filter dan `Reset filter`; reset kembali ke daftar scope tanpa filter. |
| API daftar gagal | Pilih `Coba lagi` | Pesan gagal dan tombol retry; filter tetap; sukses retry mengembalikan tabel dan count. |
| Akun target adalah Admin Tenant / pemilik / Admin Platform pertama | Pengelola biasa membuka menu baris | Penanda perlindungan tampil; aksi terlarang tidak ditampilkan. Detail hanya tersedia bila pembacaan diizinkan. |
| Aktor tidak memiliki izin salah satu tindakan | Buka menu baris | Tindakan itu tidak tampil; request langsung ke API tetap akan ditolak server. |
| Keyboard-only dan tabel overflow | Tab ke region tabel, navigasi kontrol baris, buka menu lalu Escape | Fokus terlihat dan dapat dipulihkan; region dapat digulir horizontal; semantik tabel tetap tersedia. |

## Dependensi dan keputusan terbuka

- **ADMIN-ACCESS-SPEC / ADMIN-ACCESS-DATA:** [kontrak izin efektif](../specs/admin-effective-access.md) menetapkan sumber izin dan perilaku UI saat izin berubah atau halaman dimuat ulang. Implementasi endpoint dilacak di `ADMIN-ACCESS-DATA`. Backend tetap memutuskan akses.
- **0B:** rute dan titik masuk tenant/platform perlu tersedia agar judul/konteks form login dan area akun konsisten.
- **API akun:** perlu mengonfirmasi parameter pencarian/filter, status yang ditampilkan, sorting/pagination, serta bentuk error dan jumlah hasil. Filter UI adalah pola yang diminta 0C, bukan klaim bahwa seluruh kontraknya sudah tersedia.
- Nama status spesifik, ukuran halaman, debounce pencarian, dan informasi detail akun menunggu kontrak API/tiket implementasi; jangan mengunci aturan domain lewat desain ini.

## Cara meninjau

Gunakan wireframe dan skenario di dokumen ini bersama [prototipe Tenant Admin](../../frontend/apps/tenant-admin). Saat rute dan data tersedia, ulangi setiap skenario kondisi → aksi → hasil di browser pada desktop dan viewport sempit, dalam light dan dark mode. 0C adalah catatan desain; belum ada perubahan implementasi UI pada artefak ini.
