# Data tenant lokal untuk development

> Kredensial dan data sintetis untuk database Dagantara lokal. Jangan gunakan ulang di lingkungan staging atau production.

## Database

- JDBC: `jdbc:postgresql://127.0.0.1:5433/dagantara`
- Username: `dagantara_app`
- Password: `
3feb7ab8752de7abdb1c68db8baf99bdd92db654bf3a478551b6d09d21c5524a
`
- Backend lokal saat ini: `http://localhost:8082`
- Tenant Admin lokal saat ini: `http://localhost:4303`
- Database tetap tersimpan pada instance PostgreSQL lokal port `5433`.

## Akun platform

| Username | Password |
| --- | --- |
| `
dev-platform
` | `
Dg!Platform-c46efef032a244149ef123d3dacae735
` |

## Akun tenant

| Tenant | URL Admin | Username | Password | Hak akses |
| --- | --- | --- | --- | --- |
| Kopi Pagi Demo | `http://localhost:4303/kopi-pagi-demo/admin` | `kopi-owner` | `Dg!Owner-c6da92f779c54d71b7bd3a95f7d2cad9` | Pemilik / Admin Tenant |
| Kopi Pagi Demo | `http://localhost:4303/kopi-pagi-demo/admin` | `kopi-operator` | `Dg!Staff-41ec9dea11da44f59dc255b4df76e83e` | Staf Operasional (`catalog.read`, `inventory.read`, `inventory.receive`) |
| Roti Rumah Demo | `http://localhost:4303/roti-rumah-demo/admin` | `roti-owner` | `Dg!Owner-534eb5bcfe4445b585364572881a23fb` | Pemilik / Admin Tenant |
| Roti Rumah Demo | `http://localhost:4303/roti-rumah-demo/admin` | `roti-operator` | `Dg!Staff-a9952950c1d34a509d7cfbd27b73b497` | Staf Operasional (`catalog.read`, `inventory.read`, `inventory.receive`) |

## Data tersedia

| Tenant | Kategori | Produk | SKU | Harga | Stok awal |
| --- | --- | --- | --- | ---: | ---: |
| Kopi Pagi Demo | Kopi | Kopi Arabika 250 g | `KPG250` | IDR 85.000 | 24 |
| Roti Rumah Demo | Roti | Roti Sourdough | `RTR001` | IDR 42.000 | 18 |

Setiap tenant memiliki satu akun pemilik, satu akun staf operasional, satu produk terbit, dan satu penerimaan stok awal. Login pemilik/staf memakai URL tenant masing-masing.