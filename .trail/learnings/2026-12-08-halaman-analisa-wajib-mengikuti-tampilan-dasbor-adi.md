---
title: "Halaman analisa wajib mengikuti tampilan dasbor: warna, animasi, filter, pemilih roda, trail"
author: Adi
date: 2026-12-08
branch: main
id: l-76258528
scope: repo
status: active
src: agent
touches:
  - js/ui/wheelpick.js
  - css/wheelpick.css
  - analisa/tk-grace/js/ui/filters.js
  - analisa/tk-grace/js/ui/kanwil.js
  - docs/ARSITEKTUR.md
  - CLAUDE.md
---

## Decided
- User (Adi) menetapkan: setiap halaman, termasuk analisa/, harus sama dengan dasbor utama dalam warna, animasi, filter, dropdown/spinner, dan cara kerja trail-code. Aturannya ditulis di docs/ARSITEKTUR.md bagian "Aturan pengembangan tampilan (wajib)" dan dirangkum di CLAUDE.md.
- Semua dropdown memakai pemilih roda js/ui/wheelpick.js (tombol pil, popover, kotak cari, roda vertikal dengan lensa, Enter memilih, Escape menutup), dibangun dari logika js/ui/picker.js, because user menolak <select> bawaan: warnanya dan tidak adanya kotak cari berbeda dari pemilih Tahun. Varian pill (ungu) untuk filter halaman, varian inline (putih) di dalam grup .rg di kepala panel tabel.
- Warna hanya dari css/tokens.css dan delapan pasangan aksen/latar katalog.json; naik baik #257a4c, turun buruk #b23a56; animasi hanya keyframes css/motion.css plus css/motion.css halaman yang dimuat terakhir dan mati pada prefers-reduced-motion.
- Tabel kanwil di analisa/tk-grace mendapat filter seperti tabel Semua indikator: rentang kolom rasio (dari, s.d.), pilihan Tampilkan (memburuk, membaik, TK membayar turun, di atas nasional, grace naik lebih cepat), kalimat Menampilkan X dari Y, dan Export CSV.
- trail-code dipakai di setiap sesi: npm install -g @trailhq/trail-code, trail init --no-agents, trail ask/grep sebelum menjelajah, trail check sebelum commit, trail note untuk keputusan baru.

## Tried and ruled out
- Native <select> yang distyle seperti .rg select: ditolak user karena warna dan tidak ada kotak cari.
- Tema sendiri untuk halaman analisa (warna seri #6a4ce2/#f47230, kartu putih): ditolak, diganti CSS dasbor utama.

## Watch out
- Filter rentang tahun tabel Semua indikator di halaman utama (#ra, #rb) masih <select> dan perlu dipindah ke wheelpick.js agar aturan berlaku penuh.
- Di dalam .rg, gaya input pencarian harus memakai selektor anak langsung (.rg > input) supaya tidak menimpa kotak cari di popover roda.
