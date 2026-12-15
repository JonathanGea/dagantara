# Shipping Management Bruno

`SHP-AT-01-quote-and-isolation/` memeriksa quote Pengiriman Reguler dari asal dan tarif tenant, normalisasi tujuan, tarif nol, penolakan tarif pecahan, serta isolasi tenant dan izin `shipping.manage`.

Jalankan dari folder `bruno/` terhadap backend yang memakai database uji terisolasi dengan dua tenant aktif (`/shp-a` dan `/shp-b`). Setel kredensial melalui environment proses, bukan collection:

- `DAGANTARA_TEST_SHIPPING_USERNAME` / `DAGANTARA_TEST_SHIPPING_PASSWORD`: staf tenant A dengan `shipping.manage`.
- `DAGANTARA_TEST_SHIPPING_OTHER_USERNAME` / `DAGANTARA_TEST_SHIPPING_OTHER_PASSWORD`: staf tenant B.
- `DAGANTARA_TEST_SHIPPING_LIMITED_USERNAME` / `DAGANTARA_TEST_SHIPPING_LIMITED_PASSWORD`: staf tenant A tanpa `shipping.manage`.

```powershell
bru run shipping-management/SHP-AT-01-quote-and-isolation --env Local --bail
```

Gunakan data database uji yang dapat dibuang atau bersihkan baris `shipping_origins` dan `shipping_rates` tenant fixture setelah run. Report HTML harus disimpan di luar repository dan dijalankan dengan body/header tersembunyi.
