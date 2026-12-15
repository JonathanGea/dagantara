# Shipping Management Bruno

`SHP-AT-01-quote-and-isolation/` memeriksa quote Pengiriman Reguler dari asal dan tarif tenant, normalisasi tujuan, tarif nol, penolakan tarif pecahan, isolasi tenant dan izin, serta siklus pemenuhan `READY_TO_SHIP → SHIPPED → RECEIVED`, akses tamu, dan pengulangan aksi.

Jalankan dari folder `bruno/` terhadap backend yang memakai database uji terisolasi dengan dua tenant aktif (`/shp-a` dan `/shp-b`). Setel kredensial melalui environment proses, bukan collection:

- `DAGANTARA_TEST_SHIPPING_USERNAME` / `DAGANTARA_TEST_SHIPPING_PASSWORD`: staf tenant A dengan `shipping.manage`.
- `DAGANTARA_TEST_SHIPPING_OTHER_USERNAME` / `DAGANTARA_TEST_SHIPPING_OTHER_PASSWORD`: staf tenant B.
- `DAGANTARA_TEST_SHIPPING_LIMITED_USERNAME` / `DAGANTARA_TEST_SHIPPING_LIMITED_PASSWORD`: staf tenant A tanpa `shipping.manage`.
- `DAGANTARA_TEST_SHIPPING_ORDER_ID` / `DAGANTARA_TEST_SHIPPING_ORDER_ACCESS`: order uji berstatus `PAID`/`READY_TO_SHIP` dan bukti akses acak milik tenant A. Untuk menegakkan jumlah riwayat setelah replay, siapkan order baru setiap run.

```powershell
bru run shipping-management/SHP-AT-01-quote-and-isolation --env Local --bail
```

Gunakan database uji terisolasi. Untuk menghasilkan report HTML, simpan di luar repository dengan `--reporter-html <path>` serta opsi `--reporter-skip-all-headers --reporter-skip-body`.
