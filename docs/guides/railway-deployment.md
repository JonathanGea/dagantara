# Deploy Dagantara ke Railway

Mulai dari environment Railway `staging` yang mengikuti branch GitHub `dev`. Panduan ini menjalankan Spring Boot, PostgreSQL, dan tiga aplikasi Angular melalui satu domain HTTPS. Setelah smoke test lulus, ulangi setup di environment produksi dengan branch rilis, database, volume, domain, dan secret tersendiri.

| Service | Sumber | Akses |
| --- | --- | --- |
| `Postgres` | Template PostgreSQL Railway | Jaringan privat |
| `Backend` | Repo pada root `/backend`, Dockerfile Java 25 yang sudah tersedia | Jaringan privat, port `8080` |
| `Web` | Repo pada root `/frontend`, Dockerfile dan Caddyfile dari panduan ini | Domain publik HTTPS, port internal `8080` |

`Web` melayani Platform Admin di `/login`, Tenant Admin di `/{shopSlug}/admin`, serta Storefront di `/{shopSlug}/products`. Browser mengakses API melalui domain yang sama. Caddy meneruskan hostname dan path lengkap agar backend bisa membedakan platform dari tenant.

## 1. Siapkan build frontend

Siapkan akses GitHub ke repository, project Railway, PostgreSQL client `psql`, Railway CLI terbaru, dan OpenSSL. Pasang CLI dengan `npm install -g @railway/cli@latest` bila menggunakan npm. Pastikan `railway connect --help` menampilkan opsi `--ssh`. Untuk mengisi hash password Admin Platform pertama, gunakan `htpasswd`, misalnya dari paket `apache2-utils` pada Debian, Ubuntu, atau WSL. [Railway CLI](https://docs.railway.com/cli) · [Koneksi PostgreSQL lewat Railway CLI](https://docs.railway.com/cli/connect)

Dari root repository, buat `frontend/Dockerfile` dengan isi berikut. Opsi `--deploy-url` memisahkan aset tiap aplikasi, sementara Angular tetap menangani rute pada domain yang sama.

```dockerfile
FROM node:24.15.0-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm install --global npm@11.12.1 && npm ci
COPY angular.json tsconfig.json .postcssrc.json ./
COPY apps ./apps
RUN npm run build:platform-admin -- --deploy-url /_assets/platform-admin/ \
    && npm run build:tenant-admin -- --deploy-url /_assets/tenant-admin/ \
    && npm run build:storefront -- --deploy-url /_assets/storefront/

FROM caddy:2.11-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/platform-admin/browser/ /srv/platform-admin/
COPY --from=build /app/dist/tenant-admin/browser/ /srv/tenant-admin/
COPY --from=build /app/dist/storefront/browser/ /srv/storefront/
EXPOSE 8080
```

Buat `frontend/Caddyfile` berikut. Railway menangani TLS publik. Caddy meneruskan permintaan ke backend privat dengan skema publik HTTPS dan port 443. Blok API diletakkan sebelum fallback Angular supaya respons API, termasuk error, tetap berasal dari Spring Boot.

```caddyfile
http://:{$PORT:8080} {
    @backend path_regexp backend ^/(?:[^/]+/)?(?:api(?:/|$)|admin/store-settings$)|^/actuator/health$
    @tenantAdmin path_regexp tenantAdmin ^/[^/]+/admin(?:/|$)
    @platformAdmin path / /login /login/

    route {
        handle @backend {
            reverse_proxy {$BACKEND_ADDR:127.0.0.1:8081} {
                header_up -Forwarded
                header_up -X-Forwarded-Host
                header_up X-Forwarded-Proto https
                header_up X-Forwarded-Port 443
            }
        }

        handle_path /_assets/* {
            root * /srv
            file_server
        }

        handle @tenantAdmin {
            root * /srv/tenant-admin
            rewrite * /index.html
            file_server
        }

        handle @platformAdmin {
            root * /srv/platform-admin
            rewrite * /index.html
            file_server
        }

        handle {
            root * /srv/storefront
            rewrite * /index.html
            file_server
        }
    }
}
```

Commit kedua file dan push atau merge ke branch yang akan dipilih Railway, misalnya `dev`. Cek di GitHub bahwa branch tersebut memuat keduanya. [Build Angular](https://angular.dev/cli/build) · [Caddy reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)

## 2. Buat environment dan service Railway

1. Buka dashboard Railway, buat project, lalu pilih atau buat environment `staging`.
2. Dari canvas environment tersebut pilih **New → Database → PostgreSQL**. Gunakan nama service `Postgres` dan tunggu deployment database aktif. Pakai jaringan privat untuk koneksi backend dan SSH untuk migrasi.
3. Tambahkan dua service dari repository GitHub yang sama dan beri nama `Backend` serta `Web`. Di **Settings → Source**, pilih branch `dev` di kedua service. Isi **Root Directory** mengikuti tabel di bawah. Biarkan **Build Command** dan **Start Command** kosong agar Railway memakai Dockerfile dan perintah bawaan image.
4. Pada `Web`, buka **Settings → Networking → Public Networking → Generate Domain**. Jika diminta, pilih target port `8080`. Salin hostname yang muncul untuk konfigurasi `Backend`. Aktifkan domain publik hanya pada `Web`.
5. Di pengaturan deploy kedua service, isi **Healthcheck Path** dengan `/actuator/health`. Health check `Web` diteruskan ke backend. Deployment awal dapat gagal sampai variabel dan skema database siap. Selesaikan tiga bagian berikutnya sebelum memeriksa hasil deployment.

| Service | Root Directory | Watch Paths |
| --- | --- | --- |
| `Backend` | `/backend` | `/backend/**` |
| `Web` | `/frontend` | `/frontend/**` |

Nama environment Railway, branch Git, dan profil Spring diatur secara terpisah. Pola **Watch Paths** dimulai dari root repository. [Monorepo Railway](https://docs.railway.com/deployments/monorepo) · [Dockerfile Railway](https://docs.railway.com/builds/dockerfiles) · [Domain publik](https://docs.railway.com/networking/public-networking) · [Health check](https://docs.railway.com/deployments/healthchecks)

## 3. Terapkan migrasi PostgreSQL sebelum startup

Jalankan perintah berikut dari root checkout yang sama dengan kode yang akan dideploy. Siapkan file pengarah sementara untuk database kosong. Setelah `railway link`, pilih project yang baru dibuat.

```powershell
railway login
railway link
Set-Location backend

$migrationScript = New-TemporaryFile
$migrationLines = @('\set ON_ERROR_STOP on', '\conninfo')
$migrationLines += Get-ChildItem src/main/resources/db -Filter '*.sql' |
    Where-Object { $_.Name -match '^\d{2}-' } |
    Sort-Object Name |
    ForEach-Object { "\i 'src/main/resources/db/$($_.Name)'" }
Set-Content -LiteralPath $migrationScript.FullName -Value $migrationLines -Encoding Ascii
$migrationPath = $migrationScript.FullName.Replace('\', '/')
Write-Output "\i '$migrationPath'"

railway connect Postgres --environment staging --ssh
```

Di prompt `psql`, jalankan `\conninfo` untuk memastikan koneksi menuju database staging. Salin perintah `\i '...'` yang dicetak PowerShell. Skrip menerapkan file bernomor `01-platform-accounts.sql` sampai `13-cart-management.sql` secara berurutan dan berhenti pada error pertama. Periksa bahwa migrasi terakhir mencapai `COMMIT`, lalu keluar dengan `\q`. Hapus file pengarah sementara dengan `Remove-Item -LiteralPath $migrationScript.FullName`.

Untuk database yang sudah berisi skema, buat backup, cocokkan riwayat perubahan, dan jalankan hanya file bernomor yang belum diterapkan. Jika eksekusi berhenti, cek migrasi terakhir yang sudah `COMMIT`, perbaiki masalahnya, dan lanjutkan dari file yang gagal. Aplikasi memakai `ddl-auto: none` dan skema dikelola lewat SQL manual. [Urutan migrasi backend](../../backend/README.md#setup-admin-platform-pertama-um-07) · [Backup volume Railway](https://docs.railway.com/volumes/backups)

## 4. Konfigurasi service dan bootstrap Admin Platform

Di **Variables** service `Backend`, masukkan nilai berikut. Referensi `${{Postgres.*}}` memakai nama service yang dibuat sebelumnya. Ganti hostname contoh dengan domain `Web` dari langkah 2, tanpa `https://`, port, atau path.

| Variabel | Nilai staging |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `staging` |
| `PORT` | `8080` |
| `DB_URL` | `jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}` |
| `DB_USERNAME` | `${{Postgres.PGUSER}}` |
| `DB_PASSWORD` | `${{Postgres.PGPASSWORD}}` |
| `APP_PLATFORM_HOST` | `dagantara-staging.up.railway.app` sebagai contoh |
| `APP_JWT_SECRET_BASE64` | Hasil `openssl rand -base64 48`. Buat nilai baru untuk setiap environment. |
| `SERVER_FORWARD_HEADERS_STRATEGY` | `native` |
| `SERVER_TOMCAT_REMOTEIP_PROTOCOL_HEADER` | `X-Forwarded-Proto` |
| `APP_STORE_SETTINGS_LOGO_DIRECTORY` | `/data/store-logos` |
| `APP_BOOTSTRAP_USERNAME` | Username Admin Platform pertama yang dipilih |
| `APP_BOOTSTRAP_PASSWORD_HASH` | Hash BCrypt cost 12 dari perintah di bawah |

```sh
htpasswd -nBC 12 bootstrap
```

Masukkan password admin ketika diminta lalu salin bagian sesudah `bootstrap:` ke Railway. Pertahankan semua karakter `$` pada hash. Simpan secret dan hash di Variables Railway. Pada deploy pertama setelah migrasi, backend membuat akun `SUPERADMIN`. Setelah login berhasil, hapus kedua variabel `APP_BOOTSTRAP_*` dan deploy ulang. [Bootstrap UM-07](../../backend/README.md#setup-admin-platform-pertama-um-07)

Di **Variables** service `Web`, isi `PORT=8080` dan `BACKEND_ADDR=${{Backend.RAILWAY_PRIVATE_DOMAIN}}:${{Backend.PORT}}`. Biarkan `APP_CORS_ALLOWED_ORIGINS` kosong di backend karena browser memakai origin `Web` untuk semua aplikasi dan API. Tomcat menggunakan header skema dan port dari Caddy melalui jaringan privat, agar pengecekan origin dan atribut `Secure` pada cookie keranjang bekerja. Caddy mempertahankan header `Host` asli. [Referensi variabel Railway](https://docs.railway.com/variables/reference) · [Forwarded headers Spring Boot](https://docs.spring.io/spring-boot/3.5/how-to/webserver.html) · [Kontrak keranjang](../specs/cart-management.md#kontrak-http-cart)

## 5. Pasang volume logo dan deploy

1. Tambahkan volume ke service `Backend` dengan mount path `/data`. Gunakan satu replika backend untuk susunan dengan volume lokal ini. Aktifkan backup pada volume PostgreSQL dan volume logo bila tersedia di plan yang dipakai.
2. Image backend menjalankan Java sebagai user `app`. Untuk volume baru yang dimiliki root, isi sementara `RAILWAY_RUN_UID=0` pada `Backend`. Terapkan konfigurasi dan trigger deploy setelah migrasi database selesai.
3. Setelah `Backend` aktif, jalankan `railway ssh --service Backend --environment staging`. Railway CLI dapat meminta registrasi SSH key. Di shell container, jalankan perintah berikut.

```sh
id
mkdir -p /data/store-logos
chown app:app /data/store-logos
chmod 750 /data/store-logos
exit
```

4. Hapus `RAILWAY_RUN_UID` dan deploy ulang `Backend`. Sambungkan lagi ke container dan jalankan `id` serta `test -w /data/store-logos`. Proses harus kembali berjalan sebagai user `app` dan cek akses tulis harus berhasil. Terapkan perubahan pada `Web` dan deploy ulang jika deployment sebelumnya gagal saat backend belum siap.

Volume mempertahankan logo saat container diganti. Redeploy service dengan volume dapat menyebabkan jeda layanan singkat. Metadata logo tersimpan di PostgreSQL, jadi sertakan kedua volume dalam rencana backup dan pemulihan. [Volume Railway](https://docs.railway.com/volumes) · [Railway SSH](https://docs.railway.com/cli/ssh)

## 6. Verifikasi deployment

Sesuaikan domain pada contoh PowerShell dengan domain `Web`. Cek bahwa health adalah HTTP 200 dengan `status: UP` dan halaman platform bisa dibuka.

```powershell
$baseUrl = 'https://dagantara-staging.up.railway.app'
Invoke-RestMethod "$baseUrl/actuator/health"
Invoke-WebRequest -UseBasicParsing "$baseUrl/login" | Select-Object StatusCode
```

Platform Admin pada checkout ini masih berupa halaman pembuka. Verifikasi akun bootstrap dan buat tenant uji melalui API. Contoh ini memakai kredensial yang dimasukkan lewat prompt dan menyimpan respons di variabel PowerShell sesi tersebut.

```powershell
$credential = Get-Credential -Message 'Admin Platform Railway staging'
$loginBody = @{
    username = $credential.UserName
    password = $credential.GetNetworkCredential().Password
} | ConvertTo-Json
$login = Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post `
    -ContentType 'application/json' -Body $loginBody
Remove-Variable loginBody, credential

$shopSlug = 'kopi-staging'
$tenantBody = @{
    storeName = 'Kopi Staging'
    phoneNumber = (Read-Host 'Nomor telepon toko uji')
    ownerUsername = 'pemilik-kopi-staging'
    loginUrl = "$baseUrl/$shopSlug"
    loginUrlReady = $true
} | ConvertTo-Json
$tenant = Invoke-RestMethod "$baseUrl/api/v1/tenants" -Method Post `
    -Headers @{ Authorization = "Bearer $($login.data.accessToken)" } `
    -ContentType 'application/json' -Body $tenantBody
Remove-Variable login, tenantBody
$tenant.data | Select-Object tenantId, ownerUsername, loginUrl
```

Pilih slug unik untuk setiap tenant dan hindari nama jalur publik seperti `login` dan `api`. `loginUrl` berisi URL dasar toko, misalnya `https://dagantara-staging.up.railway.app/kopi-staging`. Password sementara tersedia di `$tenant.data.temporaryPassword`. Gunakan secara privat untuk login pertama lalu ganti password dan login ulang. Hapus variabel `tenant` dari sesi setelah selesai. [Kontrak provisioning dan login tenant](../../backend/README.md#pengajuan-dan-onboarding-tenant-um-02-um-06-um-08-um-11)

| Yang diperiksa | Hasil yang diharapkan |
| --- | --- |
| `/{shopSlug}/admin/tim-akses/staf` dibuka langsung dan di-refresh | Tenant Admin dimuat, login pemilik berhasil, dan daftar Staf memakai konteks tenant yang benar. |
| `/{shopSlug}/products` lalu `/{shopSlug}/api/v1/storefront/products` | Halaman katalog dan respons JSON tampil untuk slug yang sudah diprovisikan. Tenant baru dapat memiliki katalog kosong. |
| `/slug-tidak-terdaftar/api/v1/storefront/products` | Backend mengembalikan HTTP 404. Ulangi dengan tenant uji kedua untuk memeriksa isolasi akun dan data. |
| `PUT /{shopSlug}/api/v1/storefront/cart/items/{variantId}` dengan `{"quantity":1}`, varian terbit dan berstok, serta sesi browser baru | Pada HTTPS, respons pertama memuat `Set-Cookie` dengan `Secure`, `HttpOnly`, `SameSite=Lax`, dan `Path=/{shopSlug}`. Pembacaan berikutnya melalui `GET /{shopSlug}/api/v1/storefront/cart` menampilkan item yang sama. |
| Upload logo melalui `/{shopSlug}/admin/store-settings`, lalu redeploy `Backend` | Halaman Spring Boot dapat dibuka dari URL toko dan logo tetap tersedia melalui URL `/{shopSlug}/api/v1/storefront/logo/{logoId}` yang dikembalikan API pengaturan toko. |

Untuk skenario API bertoken dan skenario lintas tenant, gunakan database uji terisolasi dan ikuti penyiapan fixture yang sesuai. [Skenario penerimaan aplikasi](../planning/mvp-acceptance.md) · [Skenario keranjang](../specs/cart-management.md#testing-decisions) · [Skenario Store Settings](../specs/store-settings.md#testing-decisions)

## 7. Rilis berikutnya dan penanganan masalah

- Sebelum rilis yang mengubah skema, buat backup PostgreSQL dan volume logo. Jalankan migrasi baru sesuai urutan dan kompatibilitasnya dengan versi aplikasi yang masih aktif. Rencanakan jendela pemeliharaan jika migrasi dan pergantian versi harus berurutan.
- Railway dapat membangun ulang service ketika branch terhubung menerima commit yang cocok dengan **Watch Paths**. Untuk produksi, promosikan commit yang lolos staging dan cek SHA di **Deployments**. Jika harus rollback, pilih deployment sebelumnya yang kompatibel dengan skema saat ini dan cek kembali variabelnya karena Railway juga memulihkan nilai variabel deployment tersebut. Migrasi PostgreSQL dan perubahan file volume memerlukan pemulihan tersendiri.
- Untuk custom domain, tambahkan domain pada `Web` dan ikuti instruksi DNS Railway. Jika hostname platform berubah, perbarui `APP_PLATFORM_HOST` dan rencanakan pemindahan pemetaan URL tenant yang sudah tersimpan sebelum mengganti alamat publik. [GitHub autodeploy](https://docs.railway.com/deployments/github-autodeploys) · [Aksi deployment](https://docs.railway.com/deployments/deployment-actions) · [Domain Railway](https://docs.railway.com/networking/domains)

| Gejala | Pemeriksaan |
| --- | --- |
| Build mendeteksi runtime yang salah | Cocokkan branch, **Root Directory**, dan keberadaan `Dockerfile`. Periksa pesan deteksi Dockerfile pada build log. |
| Health timeout, HTTP 502, atau `Application failed to respond` | Cek deploy log `Backend`, nilai `PORT`, target port domain `Web`, dan referensi `BACKEND_ADDR`. Pastikan service berada dalam environment yang sama. |
| `relation does not exist` atau login bootstrap gagal | Cocokkan database target di `DB_URL` dengan `\conninfo`. Periksa hasil migrasi, format BCrypt, dan bahwa kedua variabel bootstrap terisi saat startup pertama. |
| API mendapat HTML atau refresh halaman gagal | Cek urutan blok Caddy, path API dengan prefiks tenant, dan bahwa ketiga build memakai `--deploy-url` sesuai direktori aset pada Dockerfile. |
| Tenant aktif mendapat 404 atau login masuk konteks yang salah | Cocokkan `Host`, `APP_PLATFORM_HOST`, dan `loginUrl` hasil provisioning. Pastikan Caddy meneruskan path dan hostname asli. |
| Mutasi cart 403 atau cookie tanpa `Secure` | Gunakan HTTPS di domain `Web`. Cek header skema dan port yang dikirim Caddy, konfigurasi Tomcat, dan origin request di browser. |
| Upload logo gagal atau logo hilang setelah redeploy | Periksa mount `/data`, `APP_STORE_SETTINGS_LOGO_DIRECTORY`, dan akses tulis user `app`. |
