---
title: "Isi folder \"sumber data\" (LPP BPJS Ketenagakerjaan 2014-2025), bank data SQLite, dan…"
author: Fanul
date: 2026-12-07
id: l-04351b9c
scope: repo
status: active
touches:
  - bank_data.sqlite
  - website/index.html
  - index.html
---

## Decided
Folder /Users/mohammad.afwanul/Documents/Claude/sumber data berisi LPP (Laporan Pengelolaan Program) BPJS Ketenagakerjaan 2014 sampai 2025. "LPP 2025 (Audited).pdf" ditambahkan user 2026-12-07; zip "LPP 2014 sd 2025" sebenarnya hanya berisi 2014-2024. Laporan semester I 2026 belum ada.

- bank_data.sqlite: tabel FTS5 `halaman` (dokumen, tahun, halaman_pdf, isi; 1.972 halaman termasuk LPP 2025) dan tabel `indikator` (8 indikator x 2023/2024/2025/2026-06-30 dengan sumber). Cari dengan `WHERE halaman MATCH '...'` sebelum membuka PDF, untuk hemat token.
- Website: website/index.html, judul "Sumber Data" (dulu "Kepesertaan dan Layanan Jaminan"), artifact publik https://claude.ai/artifact/A7QyKoaxq4LSAf141oyZ1N (slug 49c77bb8-31d7-4789-aa1f-44b7b5fc84f5; republish wajib shared_live "public" + artifact_title "Sumber Data"). Data 2014 sampai 2025 per indikator, pilihan tahun di samping kotak cari, tanpa banner header, animasi idle pada ikon dan kartu, catatan data di pop up.
- Preferensi user: hanya angka dari dokumen di folder (tanpa sumber luar; yang tidak ada ditulis "tidak ada data"); gaya dasbor clay pastel ungu dengan latar putih keunguan, tema terang tetap (juga saat viewer mode gelap); pop up angka lengkap tanpa singkatan saat angka diklik.
- LPP 2023 Tabel III.14 total kasus tercetak 3.936.838 tapi rincian berjumlah 4.575.307.
…

## Watch out
saat laporan baru masuk folder, indeks ke bank_data.sqlite dan perbarui website. Skill Impeccable terpasang di ~/.claude/skills/impeccable.
- LPP 2014-2022: terdaftar (aktif+nonaktif) tidak ada untuk 2014-2015, 2016 diambil dari LPP 2017; JMO baru ada sejak 2021 (2021 "pengguna aktif", 2022 "pengguna aktif baru", 2023+ "terdaftar"); proporsi klaim JHT via JMO baru ada mulai 2023; total kasus 2014-2019 dijumlah dari kasus per program; LPP 2014, 2015, 2017 menulis rupiah dalam miliar. Selalu pakai angka LPP tahun itu sendiri, bukan sajian ulang di LPP berikutnya.
…

_From Claude Code's memory of this repo, last updated Dec 7._
