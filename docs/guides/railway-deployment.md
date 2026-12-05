# Deploy Dagantara ke Railway

Gunakan environment `staging` dan branch GitHub `dev`. Buat satu service dan satu domain HTTPS untuk tiap aplikasi frontend. `Backend` dan `Postgres` berkomunikasi lewat jaringan privat dalam environment yang sama.

| Service | Root Directory | Domain | Halaman utama |
| --- | --- | --- | --- |
| `Postgres` | Template PostgreSQL Railway | Privat | |
| `Backend` | `/backend` | Privat | |
| `platform-admin` | `/frontend` | `platform.example.com` | `/login` |
| `tenant-admin` | `/frontend` | `tenant.example.com` | `/admin` |
| `storefront` | `/frontend` | `store.example.com` | `/products` |

## 1. Buat service dan domain

1. Buat project dan environment `staging`. Pilih **New → Database → PostgreSQL**, gunakan nama `Postgres`, lalu tunggu hingga aktif.
2. Buat empat **Empty Service** sesuai tabel. Pada **Settings → Source**, set **Root Directory** dan hubungkan repo GitHub ke branch `dev` yang memuat `frontend/railway-web.mjs`. Opsional, set **Watch Paths** ke `/backend/**` atau `/frontend/**` sesuai service.
3. Pada tiga service frontend, set **Builder** ke **Railpack**, lalu isi perintah berikut. Gunakan `PORT=8080` dan **Healthcheck Path** `/healthz` untuk ketiganya.

   | Service | Build Command | Start Command |
   | --- | --- | --- |
   | `platform-admin` | `npm run build:platform-admin` | `node railway-web.mjs platform-admin` |
   | `tenant-admin` | `npm run build:tenant-admin` | `node railway-web.mjs tenant-admin` |
   | `storefront` | `npm run build:storefront` | `node railway-web.mjs storefront` |

4. Deploy ketiga frontend. Pada masing-masing service, buka **Settings → Networking → Public Networking → Generate Domain** dan pilih target port `8080` bila diminta. Catat tiga hostname yang diberikan Railway. Untuk domain sendiri, pilih **Custom Domain** lalu tambahkan CNAME dan TXT yang ditampilkan Railway.

Railway menangani domain dan HTTPS. **Build Command** menghasilkan file Angular. **Start Command** `node railway-web.mjs ...` menjalankan server yang menyajikan file tersebut dan meneruskan `/api/...` ke Spring Boot dengan hostname asli. Dengan begitu browser tetap memakai origin frontend, termasuk untuk login dan keranjang Storefront. [Start Command Railway](https://docs.railway.com/deployments/start-command) · [Domain Railway](https://docs.railway.com/networking/domains)

### Uji build Platform Admin dengan mode statis Railpack

Jika log menampilkan `No start command could be found` dan kamu hanya ingin membuka halaman Platform Admin, gunakan konfigurasi statis berikut pada service `platform-admin`. Pastikan ejaannya `platform-admin`. Skrip `build:platfom-admin` tidak ada di `package.json`.

1. Set **Root Directory** ke `/frontend` dan **Build Command** ke `npm run build:platform-admin`.
2. Kosongkan **Start Command** dan ubah **Healthcheck Path** menjadi `/`. Railpack akan menjalankan server statisnya.
3. Di **Variables → Raw Editor**, tambahkan JSON berikut, lalu deploy dan buka `/login`.

   ```json
   {
     "PORT": "8080",
     "RAILPACK_SPA_OUTPUT_DIR": "dist/platform-admin/browser"
   }
   ```

Mode ini menyajikan halaman Angular. Untuk login dan fitur yang memanggil API, gunakan setup server Node di atas. Hapus `RAILPACK_SPA_OUTPUT_DIR`, pulihkan **Start Command** `node railway-web.mjs platform-admin` dan **Healthcheck Path** `/healthz`, lalu isi `BACKEND_URL` di langkah 3. Railpack memakai variabel output tersebut untuk mengaktifkan mode statis. [Mode statis Railpack](https://railpack.com/languages/node/#static-sites)

## 2. Jalankan SQL sekali pada database kosong

1. Pilih skrip untuk database kosong. Gunakan [SQL staging siap pakai](dagantara-railway-init-staging.sql) jika memakai domain Tenant Admin dan Storefront Dagantara yang sudah diisi. Untuk domain staging lain, gunakan [template SQL](dagantara-railway-init.sql).
2. Jika memakai template, isi dua baris berikut dengan hostname yang kamu catat. Gunakan hostname saja, tanpa `https://`, port, atau path.

   ```sql
   staging_tenant_admin_host text := 'tenant.example.com';
   staging_storefront_host text := 'store.example.com';
   ```

3. Salin seluruh SQL ke editor di **Railway → staging → Postgres → Data**, lalu klik **Run** sekali. Muat ulang daftar tabel dan cek `tenants`, `users`, serta `tenant_domains`. Skrip membuat akun `pemilik-staging` dan mengaitkan kedua hostname dengan **Toko Staging** dalam transaksi yang sama.

Password demo `pemilik-staging` tersedia di langkah 4. Akun Admin Platform dibuat lewat bootstrap Backend di langkah 3. Untuk database produksi yang kosong, biarkan kedua hostname kosong agar skrip hanya membuat skema dan data awal sistem. Untuk database yang sudah berisi skema, terapkan perubahan skema yang belum dijalankan sesuai riwayat database tersebut. [Editor SQL Railway](https://railway.com/changelog/2026-03-20-new-dashboard-layout)

## 3. Deploy Backend dan sambungkan frontend

Pada `Backend`, biarkan **Build Command** dan **Start Command** kosong agar Railway memakai [Dockerfile backend](../../backend/Dockerfile). Set **Healthcheck Path** ke `/actuator/health`, lalu tempel JSON berikut di **Backend → Variables → Raw Editor**.

```json
{
  "SPRING_PROFILES_ACTIVE": "staging",
  "PORT": "8080",
  "DB_URL": "jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}",
  "DB_USERNAME": "${{Postgres.PGUSER}}",
  "DB_PASSWORD": "${{Postgres.PGPASSWORD}}",
  "APP_PLATFORM_HOST": "platfom-production.up.railway.app",
  "APP_JWT_SECRET_BASE64": "",
  "SERVER_FORWARD_HEADERS_STRATEGY": "native",
  "SERVER_TOMCAT_REMOTEIP_PROTOCOL_HEADER": "X-Forwarded-Proto",
  "APP_STORE_SETTINGS_LOGO_DIRECTORY": "/data/store-logos"
}
```

- **`APP_PLATFORM_HOST`** diambil dari **Platform Admin → Settings → Networking → Public Networking**. Isi hostname tanpa `https://` atau `/login`. Backend memakainya untuk mengenali request Platform Admin dan menentukan konteks login. JSON ini sudah memakai hostname untuk setup SQL staging siap pakai.
- **`APP_JWT_SECRET_BASE64`** dipakai Backend untuk menandatangani dan memverifikasi token login. Isi dengan JWT secret untuk environment ini sebelum menyimpan variabel. Jika sudah punya nilainya, langsung tempel ke kolom ini.

Jika belum punya JWT secret, jalankan perintah berikut di PowerShell lokal untuk menyalin nilai acak ke clipboard.

```powershell
$jwtBytes = New-Object byte[] 48
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $rng.GetBytes($jwtBytes) } finally { $rng.Dispose() }
[Convert]::ToBase64String($jwtBytes) | Set-Clipboard
Remove-Variable jwtBytes, rng
```

### Buat akun Admin Platform pertama

Isi konfigurasi bootstrap apabila akun Admin Platform pertama belum dibuat. Jika sudah ada, gunakan kredensial akun tersebut dan langsung ke bagian **Sambungkan frontend**.

1. Tentukan username Admin Platform, misalnya `superadmin`, dan simpan password yang akan dipakai untuk login. Jika username, password, dan hash BCrypt sudah disiapkan, lanjut ke poin 2. Untuk membuat hash sendiri, jalankan `htpasswd -nBC 12 superadmin` di terminal Ubuntu atau WSL. Ketik password saat diminta dan salin bagian setelah `superadmin:`. Perintah `htpasswd` tersedia di paket `apache2-utils`.
2. Tambahkan dua baris `.env` berikut di **Backend → Variables → Raw Editor** dan pertahankan variabel yang sudah ada. Isi placeholder dengan hash BCrypt cost 12, termasuk semua karakter `$` dalam hash.

   ```dotenv
   APP_BOOTSTRAP_USERNAME=superadmin
   APP_BOOTSTRAP_PASSWORD_HASH=GANTI_DENGAN_HASH_BCRYPT_COST_12
   ```

3. Saat startup berikutnya, Backend membuat akun Admin Platform pertama dengan role `SUPERADMIN`. Kalau akun awal sudah ada, Backend mempertahankan username dan password yang ditetapkan saat akun itu dibuat.

Jika perlu mengecek username admin yang sudah ada, jalankan query berikut di **Postgres → Data**. Untuk login, pakai password yang disimpan saat setup akun tersebut. Database menyimpan hash password.

```sql
SELECT username FROM users WHERE is_initial_platform_admin;
```

### Sambungkan frontend

Deploy atau redeploy `Backend` setelah SQL langkah 2 berhasil dan semua variabel sudah diisi. Setelah health check Backend lulus, tambahkan JSON berikut di **Variables → Raw Editor** pada masing-masing service `platform-admin`, `tenant-admin`, dan `storefront`. Pertahankan variabel lain yang sudah ada, lalu deploy ulang ketiga service.

```json
{
  "PORT": "8080",
  "BACKEND_URL": "http://${{Backend.RAILWAY_PRIVATE_DOMAIN}}:${{Backend.PORT}}"
}
```

Biarkan `APP_CORS_ALLOWED_ORIGINS` di Backend kosong karena browser memakai API dari origin frontend masing-masing. [Variabel Railway](https://docs.railway.com/variables) · [Jaringan privat Railway](https://docs.railway.com/networking/private-networking)

Untuk menyimpan logo, pasang volume `/data` pada `Backend` dan gunakan satu replika. Jika volume baru dimiliki root, set sementara `RAILWAY_RUN_UID=0` dan deploy. Pasang CLI dengan `npm install -g @railway/cli` jika perlu, lalu jalankan `railway login` dan `railway link` untuk memilih project. Sambungkan dengan `railway ssh --service Backend --environment staging`. Di container, jalankan `mkdir -p /data/store-logos`, `chown app:app /data/store-logos`, dan `chmod 750 /data/store-logos`. Setelah itu hapus `RAILWAY_RUN_UID` dan deploy ulang. [Volume Railway](https://docs.railway.com/volumes)

## 4. Uji deployment sampai login Tenant Admin

1. Buka `/actuator/health` pada domain `platform-admin` dan `tenant-admin`. Keduanya harus mengembalikan HTTP 200 dengan JSON `"status":"UP"`.
2. Buka `/login` pada domain Platform Admin. Masuk dengan username bootstrap dan password yang dipakai untuk membuat hash, atau kredensial akun awal yang sudah ada. Pastikan halaman **Operator** terbuka. Jika akun baru saja dibuat, hapus kedua variabel `APP_BOOTSTRAP_*` dari Backend dan deploy ulang. [Platform Admin staging](https://platfom-production.up.railway.app/login)
3. Buka `/admin` pada domain Tenant Admin dan login dengan akun demo staging di bawah. [Tenant Admin staging](https://tenant-admin-production-e4f9aa7a.up.railway.app/admin)

   | Kredensial | Nilai |
   | --- | --- |
   | Username | `pemilik-staging` |
   | Password sementara | `DemoDagantara!42` |

4. Saat layar **Buat password baru** muncul di Tenant Admin, tentukan password baru dan pilih **Simpan password baru**. Aplikasi akan mencoba login ulang dan membuka dashboard Tenant Admin. Untuk memeriksa password baru, keluar lalu masuk lagi dengan password tersebut.
5. Buka `/products` pada domain Storefront, lalu cek `/api/v1/storefront/products` di domain yang sama mengembalikan JSON untuk Toko Staging. Katalog toko demo bisa kosong. [Storefront staging](https://storefront-production-33931f39.up.railway.app/products)

Jika `/actuator/health` mengembalikan 502, periksa deploy `Backend` dan nilai `BACKEND_URL` pada frontend. Jika health sudah `UP` tetapi akun demo gagal login, cocokkan hostname yang dibuka dengan `staging_tenant_admin_host` di SQL. Untuk produksi, gunakan environment, database, volume, domain, dan JWT secret tersendiri serta jalankan skrip awal dengan kedua hostname demo kosong.
