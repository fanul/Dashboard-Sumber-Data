---
title: "Aturan tampilan dasbor, pemilih roda di semua halaman, dan Asisten Data"
author: Adi
date: 2026-12-08
branch: main
id: l-e141702f
scope: repo
status: active
replaces: l-66080bba
src: agent
touches:
  - js/ui/wheelpick.js
  - js/ui/table.js
  - css/wheelpick.css
  - docs/ARSITEKTUR.md
  - CLAUDE.md
  - index.html
  - js/chat/env.js
  - ".github/workflows/pages.yml"
---

## Decided
- User (Adi) menetapkan: setiap halaman harus sama dengan dasbor utama dalam warna, animasi, filter, dropdown/spinner, dan cara kerja trail-code (docs/ARSITEKTUR.md bagian Aturan pengembangan tampilan, ringkasan di CLAUDE.md).
- Semua dropdown di repo memakai pemilih roda js/ui/wheelpick.js (pil, popover, kotak cari, roda dengan lensa), because user menolak <select> bawaan: warna dan tidak adanya kotak cari berbeda dari pemilih Tahun. Termasuk filter rentang tahun tabel Semua indikator (#ra, #rb), yang rentangnya kini disimpan di variabel modul js/ui/table.js. Varian pill ungu untuk filter halaman, inline putih di grup .rg kepala panel tabel.
- Warna hanya dari css/tokens.css dan delapan pasangan aksen/latar katalog.json; naik baik #257a4c, turun buruk #b23a56; animasi hanya keyframes css/motion.css, mati pada prefers-reduced-motion.
- Judul sidebar "Bank Data" (bukan "Bank data LPP"), because sidebar juga memuat halaman analisa yang bukan LPP.
- Asisten Data (js/chat/) memanggil API chat completions langsung dari browser dengan tool di browser. API key diisi ke js/chat/env.js oleh .github/workflows/pages.yml (job bangun lalu terbit) dari secret ASISTEN_API_KEY; di repo env.js kosong. User menerima key terbaca di browser because pemakaian wajar dibatasi di server LLM dan kata sandi terlalu menyulitkan pengunjung.

## Tried and ruled out
- <select> bawaan yang distyle seperti .rg select, dan tema sendiri untuk halaman analisa: ditolak user.
- Enkripsi key dengan kata sandi asisten: aman tetapi ditolak user; dihapus.
- deploy-pages di job yang sama dengan upload-pages-artifact: gagal No artifacts named github-pages; dipisah jadi dua job.

## Watch out
- Pages memakai Source = GitHub Actions. Jangan pernah commit key ke env.js.
- Popover roda di tepi kanan bisa keluar layar; wheelPick.fit() meratakannya ke kanan. Di dalam .rg, gaya input memakai selektor anak langsung (.rg > input).
