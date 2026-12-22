# Dagantara

Baca [Gambaran Umum Dagantara](overview.md) untuk mengenal aplikasinya.

## Dokumentasi Modul

- [Progres Modul](planning/progress.md)
- [Penerimaan MVP di development](planning/mvp-acceptance.md)
- [Module Roadmap & Ownership](planning/module-roadmap.md)
- [Development Dependencies & Parallel Workstreams](planning/development-dependencies.md)

## Spesifikasi Perubahan

Spesifikasi yang disepakati ditautkan di bagian ini. Judul atau nama file tanpa ekstensi dapat dipakai untuk memilih spec.

- [User Management — Akses Platform dan Tenant](specs/user-management.md)
- [Platform Admin dan Tenant Admin — Izin Efektif dari Sesi Aktif](specs/admin-effective-access.md)
- [Product Management](specs/product-management.md)
- [Tenant Management — Penonaktifan dan Aktivasi Kembali Tenant](specs/tenant-management.md)
- [Inventory Management](specs/inventory-management.md)
- [Inventory — Reservasi Stok Pesanan Checkout](specs/inventory-stock-reservation.md)
- [Store Settings — Identitas Publik Toko](specs/store-settings.md)
- [Storefront Management — Navigasi Katalog, Identitas Toko, dan Ketersediaan](specs/storefront-management.md)
- [Product Catalog / Discovery — Pencarian dan Filter Produk Publik](specs/product-discovery.md)
- [Customer Management — Checkout Tamu v1](specs/customer-management.md)
- [Address & Location Management](specs/address-location-management.md)
- [Cart Management — Keranjang Tamu dan Ketersediaan Stok v1](specs/cart-management.md) · [Desain keranjang tamu](design-notes/storefront-cart-ui.md)
- [Kontrak Transaksi Checkout, Order, Payment, Shipping, dan Inventory](specs/transaction-contract.md)
- [Payment Management — Transfer Bank Manual dan Verifikasi](specs/payment-management.md) · [Desain bukti transfer dan verifikasi](design-notes/payment-ui.md)
- [Shipping Management — Ongkir Checkout dan Pemenuhan Pesanan v1](specs/shipping-management.md) · [Desain pemenuhan dan pelacakan](design-notes/shipping-ui.md)
- [Order Management — Siklus dan Akses Pesanan Tamu v1](specs/order-management.md) · [Desain pesanan staf dan tamu](design-notes/order-ui.md)
- [Checkout Management — Pengiriman Pesanan Tamu v1](specs/checkout-management.md) · [Desain checkout tamu](design-notes/storefront-checkout-ui.md)
- [Tenant Admin — Tema Warna dari Satu File](specs/tenant-admin-color-theme.md)
- [Tenant Admin — Tema Light, Dark, dan Ikuti Sistem](specs/tenant-admin-light-dark-theme.md)

Draf spec ditautkan dari todo pembahasannya di [Progres Modul](planning/progress.md).

## Memperbarui progres

- Simpan status tiap tahap di [Progres Modul](planning/progress.md). Pisahkan **Dokumen** dan **Implementasi** bila keduanya diperlukan. Pertahankan ID pekerjaan dan tautkan prompt dari setiap baris.
- Saat pengguna bilang **lanjutkan**, ambil baris pertama yang belum dicentang. Ikuti [panduan skill](guides/skill-guide.md#mulai-dari-checklist) dan [prasyarat](planning/development-dependencies.md#prasyarat-untuk-todo). Catat penghalang pada baris terkait dan tempatkan pekerjaan yang bisa membukanya lebih dulu jika masih berada dalam cakupan.
- Centang **Dokumen** setelah keputusan dalam cakupannya disepakati dan hasilnya ditautkan. Centang **Implementasi** atau **Verifikasi** setelah kriteria penerimaan terpenuhi dan buktinya ditautkan. Untuk penerimaan API HTTP, jalankan `bru run --env Local` dari `bruno/`.
- Catat bukti `MVP-AT` serta `MVP-DEV-AT` di [Penerimaan MVP di development](planning/mvp-acceptance.md) dan centang statusnya di Progres Modul.
- Pertahankan tautan dari draf spec ke pekerjaan pembahasannya. Regenerasi viewer setelah memperbarui checklist, prompt, atau dokumen planning.

## Penggunaan dalam Pengembangan

- [Aturan kerja repository](../AGENTS.md) memuat sumber requirement, invarian domain, dan alur verifikasi.
- [Panduan Penggunaan Skill](guides/skill-guide.md) memuat alur pembahasan, desain, implementasi, dan contoh prompt.
- [Deploy Dagantara ke Railway](guides/railway-deployment.md) mencakup PostgreSQL, backend, tiga aplikasi frontend, dan verifikasi deployment.

## Regenerasi viewer

Setelah menambah, mengubah, atau menghapus skill atau dokumen, jalankan `powershell -ExecutionPolicy Bypass -File .\docs\viewer\generate-skills.ps1` dari root repository. Skrip memperbarui navigasi dan salinan Markdown di `index.html` dari seluruh file `.md` di `docs/` serta skill di `.agents/skills/`. Dokumen baru otomatis masuk ke viewer saat skrip dijalankan. Spec dengan penanda **Status — Draf awal** tampil di menu **Draf spesifikasi**. Saat viewer disajikan melalui HTTP, isi Markdown terbaru dibaca dari file sumber.
