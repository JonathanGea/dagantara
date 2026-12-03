# Dagantara — pengembangan lokal

Panduan ini menjelaskan cara menjalankan backend Spring Boot dan tiga aplikasi frontend di Windows PowerShell. Perintah dijalankan dari root repository kecuali disebutkan lain.

## Environment lokal

| Komponen | Port default | URL |
| --- | ---: | --- |
| Backend Spring Boot | 8080 | `http://localhost:8080` |
| PostgreSQL | 5433 | `127.0.0.1:5433/dagantara` |
| Platform Admin | 4200 | `http://localhost:4200` |
| Tenant Admin | 4201 | `http://localhost:4201` |
| Storefront | 4202 | `http://localhost:4202` |

Frontend memakai proxy API ke `http://localhost:8080` dari `frontend/proxy.conf.json`. Backend profil `dev` memakai PostgreSQL `dagantara` pada port `5433` dengan user `dagantara_app`. Password database dan secret JWT harus tersedia sebagai environment variables saat backend dijalankan.

Saat README ini diperbarui, backend merespons sehat di port `8080` dan `8082`, PostgreSQL mendengarkan di `5432` dan `5433`, serta ketiga frontend merespons di port `4200–4202`. URL lokal lama `4303` tidak aktif. Perintah di bawah memakai port default project (backend `8080`, frontend `4200–4202`); gunakan satu backend pada satu waktu untuk menghindari kebingungan data/API.

## Prasyarat

- JDK 25 dan `JAVA_HOME` yang menunjuk ke JDK tersebut. Maven Wrapper sudah disertakan.
- PostgreSQL 15 atau lebih baru dengan database dan migrasi lokal yang sudah disiapkan.
- Node.js `24.15.0` dan npm `11.12.1` untuk frontend (lihat `frontend/.nvmrc` dan `frontend/package.json`).

## Siapkan environment backend

Salin template lokal lalu isi `DB_PASSWORD` dan `APP_JWT_SECRET_BASE64` dengan nilai lokal. Buat secret JWT baru menggunakan `openssl rand -base64 48`. Jangan commit `.env` atau menyalin nilai rahasia ke dokumentasi.

```powershell
Copy-Item backend/.env.example backend/.env
notepad backend/.env
```

Untuk memuat variabel dari `backend/.env` ke sesi PowerShell yang sedang dipakai, jalankan dari root repository:

```powershell
Get-Content backend/.env | Where-Object { $_ -match '^\s*[^#\s][^=]*=' } | ForEach-Object {
    $name, $value = $_ -split '=', 2
    [Environment]::SetEnvironmentVariable($name.Trim(), $value.Trim(), 'Process')
}
```

Pengaturan di `.env.example` menggunakan port backend `8080`, host platform `localhost`, dan CORS frontend `4200` serta `4201`. Sesuaikan `DB_URL` atau `DB_USERNAME` hanya jika setup PostgreSQL berbeda. Untuk akun demo tenant, URL, dan kredensial, lihat [catatan kredensial tenant lokal](docs/development/local-tenant-demo-credentials.md).

## Jalankan backend

Dari root repository, setelah environment disiapkan dan PostgreSQL lokal aktif:

```powershell
& .\.agents\skills\spring-boot-run\scripts\run-backend.ps1
```

Skrip memeriksa JDK dan port, membangun JAR dengan Maven Wrapper, menjalankan backend di background, lalu menunggu status health `UP`. Periksa `http://localhost:8080/actuator/health`. Untuk menjalankan backend di terminal aktif dan melihat log langsung:

```powershell
& .\.agents\skills\spring-boot-run\scripts\run-backend.ps1 -Foreground
```

Jika port `8080` sudah dipakai, jangan hentikan proses yang tidak dikenal. Periksa prosesnya terlebih dahulu. Backend dapat dijalankan pada port lain dengan `-Port 8082`; agar frontend memakai backend itu, ubah `target` di `frontend/proxy.conf.json` ke `http://localhost:8082` lalu restart dev server.

## Pasang dan jalankan frontend

Pasang dependency satu kali dari root repository:

```powershell
Set-Location frontend
npm ci
```

Jalankan tiap aplikasi di terminal PowerShell tersendiri dari folder `frontend`:

```powershell
npm run dev:platform-admin
```

```powershell
npm run dev:tenant-admin
```

```powershell
npm run dev:storefront
```

| Aplikasi | URL awal |
| --- | --- |
| Platform Admin | `http://localhost:4200` (dialihkan ke `/login`) |
| Tenant Admin | `http://localhost:4201/kopi-pagi-demo/admin` |
| Storefront | `http://localhost:4202/kopi-pagi-demo/products` |

URL toko juga mendukung host bersama dengan slug toko. Contoh tenant lain: `http://localhost:4201/roti-rumah-demo/admin`.

## Menjalankan semua aplikasi

1. Pastikan PostgreSQL lokal aktif di port `5433` dan database `dagantara` sudah memiliki migrasi yang dibutuhkan.
2. Siapkan dan muat environment backend, lalu jalankan backend dengan skrip di atas.
3. Dari folder `frontend`, jalankan `npm ci` bila belum pernah dilakukan.
4. Buka tiga terminal PowerShell pada folder `frontend`; jalankan masing-masing `npm run dev:platform-admin`, `npm run dev:tenant-admin`, dan `npm run dev:storefront`.
5. Buka URL aplikasi pada tabel di atas. Periksa backend langsung di `http://localhost:8080/actuator/health`; health melalui proxy frontend juga tersedia di `http://localhost:4200/actuator/health`.

Hentikan tiap server dengan `Ctrl+C` pada terminalnya. Detail perintah build frontend ada di [frontend/README.md](frontend/README.md), sedangkan dokumentasi backend dan migrasi ada di [backend/README.md](backend/README.md).
