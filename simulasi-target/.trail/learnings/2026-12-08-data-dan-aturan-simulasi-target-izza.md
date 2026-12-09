---
title: Data dan aturan simulasi target
author: Izza
date: 2026-12-08
branch: main
cost: { minutes: 1, tokens: 1861 }
id: l-cdd44ae0
scope: repo
status: active
src: agent
touches:
  - simtarget/infra/kantor_repo.py
  - simtarget/stats/greedy.py
  - simtarget/services/technical.py
  - data/seed/nasional_lpp.json
  - data/seed/ick_2027.json
  - web/css/tokens.css
---

## Decided
- sumber_data.xlsx hanya dipakai sebagai porsi antarkantor (simtarget/infra/kantor_repo.py), because kolom blth_itrf kosong di semua baris dan totalnya beberapa kali angka nasional LPP (TK JKK 189,2 juta, iuran Rp509 T vs LPP 2025 48,6 juta dan Rp113,46 T). Angka absolut kantor menunggu kepastian periode dari user.
- Seri nasional diambil dari LPP posisi Desember (data/seed/nasional_lpp.json) dengan halaman sumber per angka, because user melarang angka tebakan. TK JKK = seluruh peserta aktif; JHT dan JP dari paragraf "Rincian peserta aktif per program". 2015 diambil dari kolom 2015 di LPP 2016 hal. 89.
- Target ICK 2027: TK JKK (angka target) (P1.1 KPJ), JHT (angka target) (jumlah P4.1 sampai P4.3), JP (angka target) (P5.1). ICK tidak punya target nominal iuran, jadi target iuran diisi pengguna di halaman nasional.
- Uji greedy (simtarget/stats/greedy.py) berhenti di model pertama yang lolos lima gerbang (MAPE <= 5%, relatif naive < 1, Ljung-Box, Shapiro, bias), because user meminta uji satu per satu sampai ada yang cocok berdasarkan bukti. Hasil pertama: JHT tren linear dan JP Holt teredam lolos; TK JKK dan iuran tidak ada yang lolos (pandemi 2020 dan lonjakan BPU), dipakai MAPE terendah dengan peringatan.
- Proyeksi bersarang JKK >= JHT >= JP dijaga di services/technical.py, because user menetapkan peserta JP pasti ikut JHT, JKK, JKM dan peserta JHT pasti ikut JKK, JKM.
- CSS akar web/css disalin apa adanya dari origin/main Dashboard-Sumber-Data (bukan branch lokal folder sumber data yang masih memakai tema lain), because user meminta tema persis sama.

## Watch out
- Definisi iuran berubah di 2020 (penerimaan ke pendapatan) dan 2025 (PSAK 117); LPP 2016 punya dua angka iuran (48.623 vs 48.464 miliar), dipakai ringkasan hal. 6.
- Kode kantor K12 tidak ada di daftar kantor 2026 (kanwil "Belum dipetakan"); 901, 904, J23, N35, W03 nol.
