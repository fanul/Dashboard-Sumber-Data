---
title: Aturan tampilan dasbor dan Asisten Data dengan API key dari secret deploy
author: Adi
date: 2026-12-08
branch: main
id: l-66080bba
scope: repo
status: active
replaces: l-76258528
src: agent
touches:
  - js/ui/wheelpick.js
  - css/wheelpick.css
  - docs/ARSITEKTUR.md
  - CLAUDE.md
  - js/chat/env.js
  - js/chat/config.js
  - ".github/workflows/pages.yml"
---

## Decided
- User (Adi) menetapkan: setiap halaman, termasuk analisa/, harus sama dengan dasbor utama dalam warna, animasi, filter, dropdown/spinner, dan cara kerja trail-code (docs/ARSITEKTUR.md bagian Aturan pengembangan tampilan, ringkasan di CLAUDE.md).
- Semua dropdown memakai pemilih roda js/ui/wheelpick.js (pil, popover, kotak cari, roda dengan lensa), because user menolak <select> bawaan: warna dan tidak adanya kotak cari berbeda dari pemilih Tahun. Varian pill ungu untuk filter halaman, inline putih di grup .rg kepala panel tabel.
- Warna hanya dari css/tokens.css dan delapan pasangan aksen/latar katalog.json; naik baik #257a4c, turun buruk #b23a56; animasi hanya keyframes css/motion.css, mati pada prefers-reduced-motion.
- Asisten Data (js/chat/) memanggil API chat completions langsung dari browser dengan tool di browser. API key diisi ke js/chat/env.js oleh .github/workflows/pages.yml dari secret ASISTEN_API_KEY saat deploy; di repo env.js kosong. User sengaja menerima key terbaca di browser because pemakaian wajar sudah dibatasi di server LLM dan kata sandi terlalu menyulitkan pengunjung.

## Tried and ruled out
- <select> bawaan yang distyle seperti .rg select, dan tema sendiri untuk halaman analisa: ditolak user.
- Enkripsi key dengan kata sandi asisten (secret.js, enkripsi_key.mjs): aman tetapi ditolak user karena pengunjung harus memasukkan kata sandi; dihapus.

## Watch out
- Pages harus memakai Source = GitHub Actions; selama masih terbit dari branch, env.js kosong dan asisten menampilkan pesan belum terpasang. Jangan pernah commit key ke env.js.
- Filter rentang tahun tabel Semua indikator (#ra, #rb) masih <select>; pindahkan ke wheelpick.js.
- Di dalam .rg, gaya input pencarian memakai selektor anak langsung (.rg > input).
