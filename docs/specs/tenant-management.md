# Tenant Management — Penonaktifan dan Aktivasi Kembali Tenant

## Problem Statement

Operator platform perlu menemukan toko yang sudah diprovisioning, menghentikan aksesnya, dan memulihkannya tanpa kehilangan alamat atau data toko. Pemilik dan staf perlu mengetahui kapan mereka dapat kembali bekerja. Pengunjung yang membuka tautan saat toko nonaktif perlu mendapat pesan yang jelas tanpa melihat katalog toko.

## Solution

Operator berizin melihat daftar tenant dan mengubah status tenant yang dipilih. Saat tenant nonaktif, storefront dan akses internal ditutup. Saat diaktifkan kembali, storefront tersedia di alamat yang sama, data toko tetap tersedia, dan akun internal yang memenuhi syarat dapat login ulang.

## User Stories

1. **TM-01** — Sebagai operator platform dengan izin baca, saya dapat melihat ID, nama, URL toko, dan status semua tenant yang sudah diprovisioning agar dapat membedakan toko bernama sama dan memilih target yang tepat.
2. **TM-02** — Sebagai operator platform dengan izin penonaktifan atau aktivasi kembali, saya dapat melakukan tindakan yang diizinkan pada tenant yang dipilih agar dapat menghentikan atau memulihkan aksesnya.
3. **TM-03** — Sebagai pengunjung, saya mendapat pesan “Toko tidak tersedia” saat membuka halaman katalog tenant nonaktif, dan saya dapat memakai kembali tautan yang sama setelah toko aktif.
4. **TM-04** — Sebagai pemilik atau staf tenant, akses internal saya berhenti saat tenant nonaktif. Setelah tenant aktif kembali, saya dapat login ulang jika akun saya masih memenuhi syarat.

## Implementation Decisions

### Status tenant dan pemetaan URL

- Simpan status pada `tenants` dengan nilai `ACTIVE` atau `INACTIVE`. Tenant yang sudah ada berstatus `ACTIVE` saat migrasi. Penyelesaian pengajuan dan onboarding langsung membuat tenant `ACTIVE` dalam transaksi provisioning yang sudah berlaku. [User Management](user-management.md#pengajuan-dan-provisioning-tenant)
- Pertahankan pemetaan unik `(hostname, shop_path)` pada `tenant_domains` untuk domain toko dan alamat Dagantara dengan jalur toko. Penonaktifan tetap mencadangkan alamat itu. Provisioning tenant lain dengan alamat yang sama menghasilkan `409 LOGIN_URL_IN_USE`.
- Perubahan status berlaku pada tenant yang ditargetkan saja. Pertahankan ID tenant, pemetaan URL, status akun dan role, serta data operasional seperti katalog dan stok. Aktivasi kembali membuka akses melalui pemetaan yang sama.

### URL publik tenant nonaktif

- Tentukan tenant dari pemetaan yang diperiksa server, lalu periksa status aktif sebelum membaca data publik. Pada tenant nonaktif, API storefront mengembalikan `404 NOT_FOUND` seperti alamat toko yang tidak terpetakan. Respons tidak memuat data toko.
- Halaman daftar `/products` dan detail `/products/{productId}`, relatif terhadap URL toko, mengembalikan HTML `404` dengan pesan umum “Toko tidak tersedia” bagi pengunjung tenant nonaktif. Setelah aktivasi kembali, halaman dan API mengikuti aturan publikasi yang berlaku. [Product Management — PM-08](product-management.md#publikasi-dan-storefront)

### Akses internal tenant nonaktif

- Tolak login pemilik, admin, dan staf tenant nonaktif dengan `401 INVALID_CREDENTIALS`. Permintaan ke rute internal yang dilindungi dengan sesi yang dicabut menghasilkan `401`.
- Terapkan perubahan status dan pencabutan sesi tenant dalam satu transaksi saat berpindah dari `ACTIVE` ke `INACTIVE`. Setelah transaksi berhasil, permintaan baru dengan sesi terdahulu ditolak. Pertahankan pemeriksaan status tenant di jalur login dan validasi sesi.
- Setelah aktivasi kembali, sesi yang telah dicabut tetap tidak berlaku. Akun yang masih memenuhi syarat bisa login ulang dengan kredensialnya, termasuk mengikuti kewajiban ganti password sementara jika berlaku. [User Management](user-management.md#login-dan-konteks-tenant)

### API pengelolaan tenant

- Gunakan akses platform dan permission eksplisit dari role efektif. Berikan ketiga permission pada role Admin Platform bawaan dan sediakan melalui mekanisme delegasi platform yang berlaku. Izin `tenants.provision` hanya mencakup provisioning. [User Management](user-management.md#role-permission-dan-akun-yang-dilindungi)
- Respons daftar dan tindakan memakai `ApiResponse` dengan data `id` (UUID), `name`, `storeAddress`, dan `status`. `storeAddress` menampilkan hostname dan jalur toko yang tersimpan, misalnya `toko.dagantara/kopi-gayo` atau `kopigayo.example`. Nilai ini berlaku juga untuk tenant lama yang hanya menyimpan hostname dan jalur.
- Daftar berisi tenant aktif dan nonaktif. Gunakan pagination standar API (`page` dan `size`) dengan urutan nama lalu ID agar hasil tetap deterministik untuk toko bernama sama.

| Operasi | Permission platform | Hasil sukses |
| --- | --- | --- |
| `GET /api/v1/tenants` | `tenants.read` | `200` dengan daftar tenant dan metadata pagination. |
| `POST /api/v1/tenants/{tenantId}/deactivate` | `tenants.deactivate` | `200` dengan tenant berstatus `INACTIVE`. |
| `POST /api/v1/tenants/{tenantId}/reactivate` | `tenants.activate` | `200` dengan tenant berstatus `ACTIVE`. |

- Kembalikan `401` untuk permintaan tanpa autentikasi yang valid, `403` untuk akun terautentikasi tanpa cakupan atau izin yang sesuai, dan `404` untuk ID tenant yang tidak ditemukan setelah pemeriksaan izin.
- Periksa izin tindakan pada setiap permintaan. Permintaan berizin untuk status yang sudah berlaku mengembalikan status itu tanpa melakukan perubahan tambahan. Serialisasikan perubahan status pada tenant yang sama agar status dan pencabutan sesi konsisten.

## Testing Decisions

Gunakan Bruno untuk pengujian HTTP dengan `bru run --env Local` dari `bruno/`. Gunakan browser untuk memeriksa halaman storefront tanpa login. Siapkan tenant dengan domain toko dan tenant dengan jalur Dagantara, masing-masing dengan produk terbit dan akun internal. Jalankan siklus nonaktif dan aktif kembali untuk kedua jenis alamat secara bergantian agar tenant lainnya menjadi pembanding yang tetap aktif.

| ID | Requirement | Metode | Kriteria penerimaan |
| --- | --- | --- | --- |
| **TM-AT-01** | TM-01 | Bruno | Selesaikan provisioning dari pengajuan dan onboarding langsung. Operator dengan `tenants.read` melihat kedua tenant berstatus `ACTIVE` beserta ID, nama, dan alamat masing-masing. Tenant dari data uji sebelum migrasi juga muncul sebagai `ACTIVE` dengan ID dan alamat yang sama. Dua toko bernama sama tetap dapat dibedakan berdasarkan ID dan alamat. Setelah tenant dinonaktifkan, daftar masih memuatnya dengan status `INACTIVE`. |
| **TM-AT-02** | TM-01, TM-02 | Bruno | Operator dengan izin yang sesuai dapat menonaktifkan dan mengaktifkan kembali tenant. Ulangi tiap tindakan dan pastikan status tetap konsisten. Uji permintaan anonim, akun tenant, operator dengan izin provisioning saja, serta operator yang hanya memiliki izin untuk tindakan sebaliknya. Pastikan daftar atau tindakan ditolak sesuai izin dan periksa kembali status setelah penolakan. Uji juga `404` untuk ID tenant yang tidak dikenal dengan operator berizin. |
| **TM-AT-03** | TM-02, TM-03 | Bruno | Setelah penonaktifan, API daftar dan detail produk memberi `404` tanpa data toko. Provisioning tenant lain dengan pemetaan yang sama memberi `409`, dan daftar tenant menunjukkan hanya tenant asal memiliki alamat tersebut. Tenant pembanding tetap `ACTIVE` dan katalog publiknya tersedia. Setelah aktivasi kembali, API di alamat asal mengembalikan daftar dan detail produk yang sama. |
| **TM-AT-04** | TM-02, TM-04 | Bruno | Login sebagai pemilik dan staf aktif sebelum penonaktifan. Setelah penonaktifan, coba login baru dan lakukan permintaan internal dengan sesi lama. Keduanya ditolak dengan `401`. Setelah aktivasi kembali, sesi lama tetap ditolak, akun aktif bisa login ulang, dan akun yang sudah nonaktif sebelumnya tetap ditolak. Baca kembali data katalog atau stok untuk memastikan data tenant tetap tersedia. |
| **TM-AT-05** | TM-03 | Browser | Buka daftar dan detail produk sebelum penonaktifan. Setelah penonaktifan, muat ulang daftar dan buka tautan langsung ke detail. Keduanya menampilkan “Toko tidak tersedia” tanpa katalog. Setelah aktivasi kembali, tautan yang sama menampilkan katalog dan detail produk. |

## Desain UI (UI-TENANTS)

### Rujukan dan cakupan

- Desain ini memenuhi [TM-01 sampai TM-04](#user-stories) dan memuat pemeriksaan storefront untuk [TM-AT-05](#testing-decisions). Perilaku API, status, dampak penonaktifan, dan aktivasi kembali tetap mengikuti keputusan modul di atas.
- Gunakan shell, token tema, breadcrumb, navigasi responsif, serta pola izin efektif dari [Layout Platform Admin (1A)](../design-notes/platform-admin-layout.md) dan [UI-PA-ACCESS](../design-notes/platform-admin-access-ui.md). Titik masuk halaman adalah **Platform → Tenant** setelah operator masuk dan izin efektif diketahui.
- Daftar memakai `GET /api/v1/tenants?page={page}&size={size}` dengan urutan nama lalu ID dari API. Jangan menambahkan pencarian, filter, sortir, detail tenant, atau perubahan data lain karena kontrak yang ditetapkan hanya menjanjikan pagination dan tiga operasi tenant di atas.

### Daftar tenant dan aksi status

- Gunakan halaman penuh dengan breadcrumb **Platform → Tenant**, judul **Tenant**, dan deskripsi **Toko yang telah diprovisioning di Dagantara**. Tabel semantik menampilkan kolom **ID**, **Nama toko**, **Alamat toko**, **Status**, dan **Aksi**. ID dan alamat tetap ditampilkan agar tenant bernama sama bisa dibedakan. Tampilkan `storeAddress` sesuai nilai API tanpa membentuk ulang URL dari input browser.
- Status `ACTIVE` tampil sebagai **Aktif** dan `INACTIVE` sebagai **Nonaktif**, selalu dengan teks selain perbedaan warna. Urutan dan halaman mengikuti metadata pagination API. Kontrol **Sebelumnya**/**Berikutnya** dinonaktifkan saat tidak relevan atau ketika request berlangsung.
- Baris `ACTIVE` menawarkan **Nonaktifkan** hanya jika `tenants.deactivate` tersedia. Baris `INACTIVE` menawarkan **Aktifkan kembali** hanya jika `tenants.activate` tersedia. Jangan tampilkan aksi untuk status lain. Izin `tenants.provision` tidak menggantikan `tenants.read`, `tenants.deactivate`, ataupun `tenants.activate`.
- Setiap aksi membuka dialog konfirmasi yang menyebut nama, ID, alamat, status saat ini, dan dampak yang sesuai. Konfirmasi nonaktifkan menjelaskan bahwa storefront serta akses internal tenant akan berhenti dan sesi internal aktif dicabut, sedangkan alamat dan data toko tetap disimpan. Konfirmasi aktifkan kembali menjelaskan bahwa storefront kembali tersedia pada alamat yang sama; sesi lama tetap tidak berlaku dan akun internal yang masih memenuhi syarat perlu login ulang. Tombol dialog **Batal** menutup tanpa request dan mengembalikan fokus ke aksi baris; tombol utama **Nonaktifkan** atau **Aktifkan kembali** mengirim operasi yang sesuai.
- Selama aksi berlangsung, cegah submit ganda, umumkan status proses, dan jangan izinkan penutupan dialog yang membuat hasil request ambigu. Setelah `200`, gunakan status dari respons, tutup dialog, umumkan hasil, dan segarkan halaman daftar aktif. Jika API menerima permintaan berulang pada status yang sudah berlaku, tampilkan status hasil yang sama tanpa menganggapnya kegagalan.

### Izin, kondisi, dan pemulihan

- Sebelum merender daftar atau meminta data, muat izin terbaru dari `GET /api/v1/auth/access`. Selama izin belum diketahui, tahan tabel dan aksi dengan status **Memeriksa akses…**. Tanpa `tenants.read`, tampilkan **Anda tidak memiliki akses untuk melihat tenant** dan jangan meminta daftar. Menu **Tenant** hanya tampil jika `tenants.read` tersedia; server tetap menjadi otoritas untuk setiap operasi.
- Operator yang memiliki `tenants.read` tetap bisa melihat daftar walau tidak memiliki izin perubahan status. Tombol yang tak diizinkan tidak dirender. Jika operator hanya punya salah satu izin aksi, hanya aksi itu yang tersedia dan hanya pada baris dengan status yang berlawanan. Izin `tenants.provision` saja tidak membuka halaman daftar.
- Pemuatan awal menampilkan skeleton dengan status aksesibel **Memuat tenant**. Daftar kosong menampilkan **Belum ada tenant yang diprovisioning.** Kegagalan jaringan/server menampilkan **Daftar tenant gagal dimuat** dengan **Coba lagi**; pertahankan nomor halaman yang diminta. Pembaruan daftar mengumumkan status tanpa menghapus hasil valid dari sesi platform yang sama.
- `401` membersihkan sesi dan data terlindungi, lalu mengarahkan operator ke `/login` sesuai pola UI-PA-ACCESS. `403` dari daftar atau aksi menolak operasi tanpa retry otomatis dan memuat ulang izin satu kali; bila izin baca dicabut, kosongkan data tenant dan tampilkan penolakan. Bila izin baca masih ada, tampilkan **Akses untuk tindakan ini ditolak. Status tenant belum diubah.** `404` dari operasi menyatakan **Tenant tidak ditemukan atau tidak lagi tersedia** dan memuat ulang daftar agar baris usang hilang. Kegagalan lain memberi pesan **Perubahan status gagal. Coba lagi.** tanpa klaim perubahan berhasil.
- Pada viewport 760 px ke bawah, toolbar dan heading membungkus; tabel berada dalam region fokus bernama **Daftar tenant** yang dapat digulir horizontal. Urutan keyboard bergerak dari navigasi/heading ke pagination dan aksi baris sesuai urutan DOM. Dialog mengunci fokus, mendukung Escape untuk batal, mengembalikan fokus ke pemicu, dan mengumumkan judul serta dampak aksi.

### Skenario browser: kondisi → aksi → hasil

| Kondisi | Aksi | Hasil yang terlihat |
| --- | --- | --- |
| Operator memiliki `tenants.read` | Masuk ke Platform Admin lalu buka **Tenant**; pindah halaman | Daftar menampilkan ID, nama, alamat, status aktif maupun nonaktif, urutan API, dan metadata pagination. Tenant bernama sama tetap dapat dibedakan. |
| Operator tidak memiliki `tenants.read` atau hanya memiliki `tenants.provision` | Buka **Tenant** atau masukkan URL daftar secara langsung | Menu tidak menawarkan halaman Tenant; halaman langsung menampilkan penolakan tanpa meminta daftar tenant. |
| Operator memiliki `tenants.read`, tetapi tidak memiliki `tenants.deactivate` maupun `tenants.activate` | Buka daftar tenant | Daftar terbaca, tetapi tidak ada aksi perubahan status pada baris mana pun. |
| Operator hanya memiliki `tenants.deactivate` dan ada tenant `ACTIVE` serta `INACTIVE` | Buka daftar | **Nonaktifkan** hanya muncul pada tenant aktif; tidak ada aksi untuk tenant nonaktif. |
| Operator hanya memiliki `tenants.activate` dan ada tenant `ACTIVE` serta `INACTIVE` | Buka daftar | **Aktifkan kembali** hanya muncul pada tenant nonaktif; tidak ada aksi untuk tenant aktif. |
| Operator berizin dan tenant berstatus `ACTIVE` | Pilih **Nonaktifkan**, periksa dampak, lalu pilih **Batal** | Dialog tertutup tanpa request atau perubahan status; fokus kembali ke **Nonaktifkan**. |
| Operator berizin dan tenant berstatus `ACTIVE` | Konfirmasi **Nonaktifkan** | Baris berubah menjadi **Nonaktif**; alamat dan data tetap tercantum. Storefront pada daftar dan detail produk menampilkan **Toko tidak tersedia** tanpa katalog (TM-AT-05), dan akses internal tenant dicabut sesuai TM-04. |
| Operator berizin dan tenant berstatus `INACTIVE` | Konfirmasi **Aktifkan kembali** | Baris berubah menjadi **Aktif** dengan alamat yang sama. Tautan storefront daftar/detail yang sama kembali menampilkan katalog (TM-AT-05); pemilik/staf yang memenuhi syarat dapat login ulang, sementara sesi lama tetap ditolak. |
| Status telah berubah sejak daftar dimuat atau ID tidak ditemukan | Konfirmasi aksi yang ditampilkan pada baris lama | API menolak dengan `404`; UI menyatakan tenant tidak ditemukan/tersedia lagi, memuat ulang daftar, dan tidak menampilkan sukses palsu. |
| Izin dicabut sebelum aksi atau daftar selesai | Lanjutkan navigasi/aksi sampai API mengembalikan `403` | Operasi tidak dikirim ulang; izin efektif dimuat ulang satu kali. Jika baca dicabut, data dihapus dan halaman menampilkan penolakan; jika hanya aksi ditolak, status tidak diklaim berubah. |
| Sesi berakhir saat daftar/dialog terbuka | Jalankan muat ulang atau konfirmasi aksi | Data terlindungi dan dialog dibersihkan, lalu operator diarahkan ke `/login`; tidak ada data cache tenant yang tertinggal. |
| Permintaan daftar gagal sementara | Pilih **Coba lagi** setelah layanan pulih | Daftar berhasil dimuat kembali pada halaman yang sama dan status hasil diumumkan. |
| Viewport 390 × 844 dan keyboard-only | Navigasi ke tabel, scroll region, buka dialog, lalu batalkan | Region daftar dapat difokuskan dan digulir; semua aksi terjangkau keyboard; fokus terkurung di dialog dan kembali ke pemicu setelah batal. |

**Cara verifikasi storefront TM-AT-05:** gunakan browser tanpa login pada URL tenant yang sama, catat tautan daftar dan detail produk, nonaktifkan tenant dari Platform Admin, muat ulang kedua tautan dan pastikan pesan **Toko tidak tersedia** tanpa katalog, lalu aktifkan kembali dan buka ulang tautan yang sama. Pemeriksaan ini memverifikasi hasil storefront publik, bukan hanya badge status admin.

## Out of Scope

- Penggantian URL toko setelah provisioning ditunda menjadi enhancement. URL yang disepakati saat onboarding tetap digunakan saat tenant aktif, nonaktif, dan aktif kembali.
- Otomasi penyiapan domain, penghapusan tenant, dan pengarsipan tenant.

## Further Notes

**Enhancement — Penggantian URL toko.** Cakup perpindahan yang dilakukan operator setelah alamat tujuan siap. Desain enhancement perlu menetapkan perpindahan pemetaan storefront dan login secara atomik, penanganan konflik alamat, serta perilaku URL lama.

Cakupan ini menyelesaikan keputusan status tenant dan akses storefront pada [DEP-01](../planning/development-dependencies.md#dep-01-tenant-lifecycle). Verifikasi isolasi domain mengikuti [IG-01](../planning/development-dependencies.md#integration-gates--acceptance-scenarios).
