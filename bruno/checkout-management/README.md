# Penerimaan API Checkout

Gunakan database PostgreSQL uji kosong bernama `dagantara_cart_fixture_checkout` atau `dagantara_cart_fixture_checkout_<suffix>`. Terapkan migrasi bernomor dari `backend/src/main/resources/db/` sesuai urutan, lalu jalankan `cart-management/fixture.sql` dan `checkout-management/fixture.sql` dari koleksi ini. Jalankan backend dari branch yang sama dengan database fixture dan `APP_PLATFORM_HOST=localhost`.

Dari folder `bruno/`, simpan laporan HTML di luar repository tanpa header dan body.

```powershell
bru run checkout-management/CHK-AT-01-submit-and-replay --env Local --bail --reporter-html "$env:TEMP/checkout-acceptance.html" --reporter-skip-all-headers --reporter-skip-body
psql -X -v ON_ERROR_STOP=1 -f checkout-management/verify.sql
```

Skenario menguji harga dua varian, tarif nol, alamat dan data tamu opsional, tenggat, akses pesanan, snapshot tagihan Payment, serta pengulangan dan konflik idempotensi. Gunakan database fixture baru untuk setiap run karena keberhasilan Checkout menahan stok. [Kriteria CHK-AT](../../docs/specs/checkout-management.md#testing-decisions)
