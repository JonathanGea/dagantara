# Dagantara

Dagantara adalah platform e-commerce multi-tenant. Setiap tenant beroperasi dalam ruang data miliknya sendiri.

## Dokumentasi Modul

- [Progres Modul](planning/progress.md)
- [Module Roadmap & Ownership](planning/module-roadmap.md)
- [Development Dependencies & Parallel Workstreams](planning/development-dependencies.md)

## Spesifikasi Perubahan

Spesifikasi yang disepakati ditautkan di bagian ini. Judul atau nama file tanpa ekstensi dapat dipakai untuk memilih spec.

- [User Management — Akses Platform dan Tenant](specs/user-management.md)
- [Product Management](specs/product-management.md)
- [Tenant Management — Penonaktifan dan Aktivasi Kembali Tenant](specs/tenant-management.md)
- [Inventory Management](specs/inventory-management.md)
- [Store Settings — Identitas Publik Toko](specs/store-settings.md)
- [Product Catalog / Discovery — Pencarian dan Filter Produk Publik](specs/product-discovery.md)
- [Customer Management — Checkout Tamu v1](specs/customer-management.md)
- [Cart Management — Keranjang Tamu dan Ketersediaan Stok v1](specs/cart-management.md)
- [Tenant Admin — Tema Warna dari Satu File](specs/tenant-admin-color-theme.md)
- [Tenant Admin — Tema Light, Dark, dan Ikuti Sistem](specs/tenant-admin-light-dark-theme.md)

Draf spec ditautkan dari todo pembahasannya di [Progres Modul](planning/progress.md).

## Memperbarui progres

- Catat **Spec selesai** dan **Kode selesai** pada entri tiap modul. Pertahankan ID pekerjaan, tautkan spec atau tiket terkait, dan sertakan prompt yang bisa disalin ke sesi baru.
- Catat prasyarat di [Development Dependencies](planning/development-dependencies.md#prasyarat-untuk-todo). Tautkan pekerjaan yang bisa dimulai dari bagian **Siap dikerjakan**.
- Saat pekerjaan benar-benar dimulai, beri tanda **Sedang dikerjakan** pada checklist tahap yang terkait dan tambahkan tautan ke modul di ringkasan atas. Lepas tanda dan tautan saat pekerjaan selesai atau berhenti. Entri modul tetap di bagian asalnya.
- Centang **Spec selesai** setelah spec disetujui dan dicatat. Centang **Kode selesai** setelah implementasi dan penerimaan dalam cakupan yang dilacak terverifikasi. Tautkan buktinya, lalu cek pekerjaan berikutnya yang bisa dimulai. Untuk penerimaan API HTTP, jalankan `bru run --env Local` dari `bruno/`.
- Pertahankan tautan dari draf spec ke prompt pembahasan yang masih terbuka. Regenerasi viewer setelah memperbarui tracker atau dokumen planning.

## Penggunaan dalam Pengembangan

- [Aturan kerja repository](../AGENTS.md) memuat sumber requirement, invarian domain, dan alur verifikasi.
- [Panduan Penggunaan Skill](guides/skill-guide.md) memuat alur pembahasan, desain, implementasi, dan contoh prompt.

## Regenerasi viewer

Setelah mengubah skill, dokumen yang tampil di viewer, atau daftar dan judul tiket, jalankan `powershell -ExecutionPolicy Bypass -File .\docs\viewer\generate-skills.ps1` dari root repository. Skrip menanamkan skill dari `.agents/skills/`, daftar tiket dari `docs/tickets/`, dan salinan dokumen di `index.html`. Viewer membaca tiket dan draf spec dari file Markdown masing-masing. Untuk halaman baru yang akan tampil di indeks, tambahkan tautan di sini dan blok `data-doc` di viewer agar halaman juga tersedia saat HTML dibuka langsung.
