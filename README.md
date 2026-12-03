# Dagantara — local

Jalankan tiap bagian di terminal PowerShell terpisah, dari root repository.

## Backend

```powershell
.\.agents\skills\spring-boot-run\scripts\run-backend.ps1
```

## Platform Admin — terminal terpisah

```powershell
Set-Location frontend
npm run dev:platform-admin
```

## Tenant Admin — terminal terpisah

```powershell
Set-Location frontend
npm run dev:tenant-admin
```

## Storefront — terminal terpisah

```powershell
Set-Location frontend
npm run dev:storefront
```
