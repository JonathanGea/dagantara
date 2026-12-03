# Panduan Penggunaan Skill

Buka chat Codex di root proyek. Tekan **Copy** pada blok prompt yang sesuai, lalu tempel ke chat. Awalan `$nama-skill` memilih skill. Sertakan tujuan, dokumen atau ID requirement jika ada, dan hasil yang ingin kamu lihat.

## Mulai dari checklist

Buka [Progres Modul](../planning/progress.md) dan ambil baris pertama yang belum dicentang. Bilang **lanjutkan** di chat proyek, atau buka **Prompt** pada baris itu lalu salin isinya. Agen membaca prompt, memakai skill yang dirujuk, dan memeriksa prasyaratnya. Jika ada penghalang, agen mencatatnya pada baris terkait beserta langkah yang bisa membuka pekerjaan itu.

1. **Dokumen.** Pakai `$write-module-spec` untuk membahas keputusan fitur dan penerimaannya. Jika spec sudah ada dan pekerjaan masih perlu rancangan layar, pakai `$design-ui`. Centang saat keputusan dalam cakupan sudah disepakati dan dokumennya ditautkan.
2. **Implementasi.** Pakai `$implement-from-spec` dengan path spec atau tiket dan ID todo. Jalankan penerimaan sesuai cakupan. Untuk API HTTP gunakan `$bruno-api-testing`. Untuk frontend jalankan build dan skenario browser. Centang saat verifikasi lulus dan buktinya ditautkan.

Jika pekerjaan berikutnya adalah verifikasi tersendiri, jalankan prompt verifikasi pada barisnya. Setelah satu baris selesai, **lanjutkan** mengambil baris terbuka berikutnya.

## Pilih alur kerja

- **Mulai dari ide fitur.** Gunakan `$write-module-spec` untuk menyepakati perilaku dan pengujian. Ikuti workflow frontend di bawah untuk perubahan UI, atau gunakan `$implement-from-spec` dengan cakupan backend sesuai spec dan tiket.
- **Mulai dari layout dasar atau aplikasi yang sudah ada.** Gunakan `$design-ui` dengan brief atau rujukan layar. Bawa keputusan yang mengubah fitur, izin, atau aturan bisnis ke pembahasan spesifikasi sebelum implementasi.
- **Kerjakan atau verifikasi backend.** Gunakan skill API, database, security, atau testing sesuai cakupan. Gunakan skill penyiapan PostgreSQL atau menjalankan backend untuk kebutuhan lingkungan lokal.

## Workflow frontend dari spec sampai review

Kalau spec sudah disepakati, mulai dari desain UI. Ikuti prasyarat implementasi yang tercatat di tiket dan [Development Dependencies](../planning/development-dependencies.md).

1. **Sepakati spec.** Gunakan `$write-module-spec` untuk menetapkan perilaku fitur, izin, aturan tenant, dan hasil yang perlu dibuktikan. Untuk Tambah Staf di Tenant Admin, gunakan [spec User Management](../specs/user-management.md) dan [tiket akun dan role tenant](../tickets/user-management/04-akun-dan-role-tenant.md) sebagai rujukan.
2. **Rinci desain UI.** Gunakan `$design-ui` untuk menentukan titik masuk, urutan layar, field dan tombol, kondisi saat memuat atau menyimpan, serta respons saat berhasil, gagal, atau akses ditolak. Catat keputusan dan skenario **kondisi → aksi → hasil** di bagian **Desain UI** pada spec atau tiket. Untuk alur yang kompleks, tautkan catatan Markdown terpisah. Gunakan wireframe jika susunan layar perlu diperjelas.
3. **Implementasikan.** Gunakan `$implement-from-spec` dengan cakupan frontend, backend, atau end-to-end. Untuk UI, ikuti catatan desain, komponen, dan token tema aplikasi target. Jika tersedia, gunakan UI UX Pro Max sebagai pendamping untuk hierarki visual, keterbacaan formulir, dan aksesibilitas. [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
4. **Verifikasi lalu review aplikasi.** Agen menjalankan build dan skenario penerimaan di browser, dengan backend lokal untuk alur yang bergantung pada API. Setelah itu kamu mencoba hasilnya di aplikasi. Jika ingin audit visual tambahan, gunakan Hallmark dalam mode audit bila tersedia. [Hallmark](https://github.com/nutlope/hallmark)
5. **Tindak lanjuti review.** Langsung revisi bila perubahan yang diinginkan sudah jelas. Kalau kamu ingin membandingkan pilihan, pakai `$design-ui` untuk membuat prototipe alternatif. Stitch Skills bisa membantu jika Stitch MCP sudah tersedia. Catat pilihan yang kamu setujui lalu terapkan dengan `$implement-from-spec`. [Stitch Skills](https://github.com/google-labs-code/stitch-skills)

## $write-module-spec

Gunakan saat ide atau perubahan perilaku masih perlu dibahas. Skill ini merangkum keputusan untuk dikonfirmasi, lalu menulis spesifikasi dan mengusulkan pembagian tiket jika perlu. [Instruksi skill](../index.html?skill=write-module-spec)

```text
$write-module-spec Bahas alur Tambah Staf di Tenant Admin.
Mulai dari aturan User Management yang berlaku. Bahas siapa yang boleh membuat
akun, role yang boleh ditetapkan, dan alur password sementara. Rekomendasikan
pilihan untuk keputusan yang masih terbuka dan rangkum skenario penerimaannya.
```

## $design-ui

Gunakan untuk merinci layout dan perilaku UI, atau membuat prototipe alternatif setelah review. Mulai dari brief, aplikasi yang berjalan, atau spec. Untuk memakai skill ini di proyek lain, salin folder `.agents/skills/design-ui` ke lokasi skill yang dipakai proyek atau akun Codex kamu. [Instruksi skill](../index.html?skill=design-ui)

**Contoh layout dasar tanpa spec**

```text
$design-ui Buat prototipe HTML untuk portal reservasi yang dipakai pelanggan di HP.
Pelanggan perlu melihat jadwal dan memilih satu slot. Buat data contoh dan alur
yang bisa diklik sampai slot terpilih. Catat asumsi dan cara mencoba prototipenya.
```

**Contoh alur dari requirement Dagantara**

```text
$design-ui Rinci alur Tambah Staf untuk UI-TA-ACCOUNTS di Tenant Admin.
Rujuk @docs/specs/user-management.md dan kontrak akun serta role dari tiket 04.
Catat alur formulir, pemilihan role, hasil simpan, dan skenario penolakan
yang perlu diuji di browser. Buat wireframe jika susunan layar perlu diperjelas.
```

**Contoh prototipe alternatif setelah review**

```text
$design-ui Setelah mencoba Tambah Staf, saya ingin membandingkan formulir
halaman penuh dengan panel samping. Buat dua prototipe dengan field dan kondisi
simpan yang sama. Tunjukkan bagaimana masing-masing bekerja di layar kecil.
```

## $implement-from-spec

Gunakan untuk membangun dan memverifikasi cakupan yang disepakati. Pilih spec lewat slug, tiket lewat slug dan nomor, atau cakupan modul lewat path dan ID requirement. Sebutkan cakupan backend, frontend, atau end-to-end bila ingin membatasi pekerjaan. Untuk tiket bernomor, pastikan statusnya `ready-for-agent` dan prasyaratnya sudah tersedia di branch dasar. Pengujian API HTTP dalam cakupan dijalankan dengan `$bruno-api-testing` sebagai bagian dari verifikasi. [Instruksi skill](../index.html?skill=implement-from-spec)

```text
$implement-from-spec @docs/specs/user-management.md
Fokus pada frontend Tambah Staf dalam cakupan UI-TA-ACCOUNTS.
Pakai catatan Desain UI yang sudah disepakati dan kontrak akun serta role tiket 04.
Verifikasi alur sukses dan penolakan dengan backend lokal di browser.
```

Di sesi Orca, panggil spec yang menautkan tiket yang sudah disetujui untuk mengoordinasikan seluruh tiket. Koordinator membaca kondisi branch dan worktree untuk melanjutkan pekerjaan yang sudah ada. Ia menjalankan satu worker Codex CLI per child dengan model `gpt-6-luna`. Effort disesuaikan per tiket, mulai dari `low` untuk tiket kecil, `medium` untuk tiket rutin, hingga `high` untuk tiket kompleks atau berisiko tinggi. Tiket independen berjalan paralel. Tambahkan nomor tiket untuk mengerjakan satu tiket saja.

```text
$implement-from-spec @docs/specs/user-management.md
```

## $spring-boot-api

Gunakan untuk mengerjakan atau meninjau controller, DTO, validasi input, serta kontrak respons dan error. Contoh ini meminta peninjauan kontrak yang tersedia. [Instruksi skill](../index.html?skill=spring-boot-api)

```text
$spring-boot-api Tinjau kontrak REST untuk pembuatan pengguna pada UM-01 dan UM-02.
Periksa controller, DTO, validasi request, dan respons error yang sudah ada.
Laporkan yang sesuai dengan spec dan tunjukkan keputusan kontrak yang masih terbuka.
```

## $spring-boot-database

Gunakan untuk merancang atau mengubah migration, entity, relasi, query, dan transaksi. Hubungkan perubahan data dengan aturan dan skenario yang sudah diputuskan. [Instruksi skill](../index.html?skill=spring-boot-database)

```text
$spring-boot-database Rancang perubahan PostgreSQL dan JPA untuk PM-03 dan PM-04.
Periksa bagaimana media produk bisa ditautkan ke beberapa nilai opsi pada produk
yang sama. Tunjukkan constraint dan batas transaksi yang diperlukan untuk
PM-AT-03 dan PM-AT-04.
```

## $spring-boot-security

Gunakan untuk autentikasi, pemetaan role dan permission, serta isolasi tenant. Contoh ini meninjau keamanan alur tambah pengguna. [Instruksi skill](../index.html?skill=spring-boot-security)

```text
$spring-boot-security Tinjau izin pada alur tambah pengguna berdasarkan UM-01,
UM-02, dan UM-06. Telusuri cara backend menentukan permission users.create,
konteks tenant, dan scope role target. Laporkan pemeriksaan yang sudah tersedia
dan bagian yang masih tergantung pada keputusan domain.
```

## $create-postgres-database

Gunakan untuk menyiapkan PostgreSQL pengembangan Dagantara di Windows. Contoh ini memakai instance lokal bawaan dan meminta verifikasi koneksi dengan akun aplikasi. [Instruksi skill](../index.html?skill=create-postgres-database)

```text
$create-postgres-database Siapkan PostgreSQL lokal Dagantara di Windows dengan
konfigurasi bawaan. Gunakan ulang instance lokal jika sudah tersedia. Verifikasi
koneksi ke database dagantara sebagai dagantara_app dan laporkan host serta port
tanpa menampilkan kata sandi.
```

## $spring-boot-run

Gunakan untuk menyalakan atau memeriksa backend lokal. Prompt ini meminta alamat untuk pengujian berikutnya dan membiarkan proses tetap berjalan. [Instruksi skill](../index.html?skill=spring-boot-run)

```text
$spring-boot-run Jalankan backend Dagantara secara lokal untuk pengujian Bruno.
Jika sudah berjalan, periksa statusnya. Laporkan Base URL dan hasil pemeriksaan
health jika tersedia, lalu biarkan backend tetap berjalan.
```

## $spring-boot-testing

Gunakan untuk menulis atau menjalankan unit, MVC, integration, repository, dan security test Spring Boot. [Instruksi skill](../index.html?skill=spring-boot-testing)

```text
$spring-boot-testing Jalankan tes Spring Boot untuk perubahan yang sedang
dikerjakan. Laporkan perintah, hasil, dan kriteria penerimaan yang dibuktikan.
```

## $bruno-api-testing

Gunakan untuk menulis atau menjalankan smoke test dan skenario penerimaan API HTTP. Periksa status, isi respons yang dijanjikan, dan keadaan data sesudah aksi bila relevan. [Instruksi skill](../index.html?skill=bruno-api-testing)

```text
$bruno-api-testing Jalankan smoke test Dagantara dengan environment Local.
Siapkan backend lokal bila diperlukan. Jalankan dari folder bruno dan
laporkan perintah serta hasilnya.
```
