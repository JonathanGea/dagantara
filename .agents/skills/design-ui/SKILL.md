---
name: design-ui
description: Rinci perilaku dan layout UI dari spec, tiket, aplikasi, atau brief. Serahkan catatan desain untuk implementasi atau buat prototipe alternatif untuk menindaklanjuti review.
---

# Desain UI

Tentukan pengguna, tugas utama, dan hasil desain yang diminta. Mulai dari spec atau tiket jika tersedia, pola aplikasi jika layar sudah ada, atau tujuan dan platform sasaran jika berangkat dari brief.

## Rinci desain sebelum implementasi

1. Petakan alur dari titik masuk sampai hasil yang terlihat. Tentukan isi layar, hierarki aksi, label, komponen yang dipakai, serta perpindahan setelah simpan atau batal. Saat memakai spec atau tiket, kaitkan keputusan dengan ID requirement, izin, konteks tenant, dan kontrak API yang memengaruhi layar.
2. Rinci kondisi yang relevan, seperti memuat, kosong, menyimpan, sukses, validasi, penolakan akses, dan pemulihan setelah gagal. Gunakan pola komponen dan token tema proyek. Tentukan perilaku pada ukuran layar sasaran serta akses lewat keyboard dan fokus jika interaksinya terpengaruh.
3. Usulkan pilihan yang memengaruhi cara pengguna menyelesaikan tugas, seperti halaman penuh atau panel samping. Gunakan wireframe bila susunan layar perlu diperjelas. Jika pilihan mengubah kemampuan produk, izin, atau aturan bisnis, bawa keputusan itu ke spec untuk disepakati. Lanjutkan bagian yang sudah jelas dan tandai bagian terdampak sebagai usulan.
4. Serahkan catatan **Desain UI** di spec atau tiket. Jika alurnya melibatkan banyak layar atau kondisi, tautkan catatan Markdown terpisah. Sertakan rujukan, keputusan, asumsi atau dependensi yang masih terbuka, dan skenario **kondisi → aksi → hasil** yang bisa diulang di browser. Tautkan artefak dan cara mencobanya jika ada. Gunakan `$implement-from-spec` dengan cakupan frontend untuk membangun rancangan di Dagantara.

## Buat prototipe alternatif

- Gunakan saat pengguna meminta prototipe atau ingin membandingkan pilihan setelah meninjau aplikasi. Ambil keputusan yang masih terbuka dan gambarkan alternatif dengan data contoh. Gunakan prototipe yang bisa diklik ketika urutan langkah, transisi, atau umpan balik perlu dicoba. Jika [Stitch Skills](https://github.com/google-labs-code/stitch-skills) dan Stitch MCP sudah tersedia, keduanya bisa membantu membuat alternatif layar.
- Simpan prototipe sebagai artefak desain dan sertakan cara mencoba serta perbedaan yang perlu dinilai. Setelah pengguna memilih, catat keputusan di spec atau tiket sebelum revisi aplikasi. Jika pengguna sudah meminta perubahan yang spesifik dan dapat langsung diterapkan, arahkan ke implementasi atau revisi UI.
