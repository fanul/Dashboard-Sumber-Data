---
title: "Data dan aturan simulasi target (data kantor per blth_proses, Jakon dipisah)"
author: Fanul
date: 2026-12-08
branch: main
cost: { minutes: 10, tokens: 168632 }
id: l-8c22c592
scope: repo
status: active
replaces: l-cdd44ae0
src: agent
touches:
  - simtarget/infra/kantor_repo.py
  - simtarget/services/kantor_technical.py
  - config/app.json
  - data/seed/nasional_lpp.json
  - docs/ARSITEKTUR.md
  - simtarget/config.py
  - simtarget/services/observasi.py
  - web/js/breakdown/notes.js
  - README.md
  - data/seed/ick_2027.json
---

## Decided
- Data kantor dari sumbar_data#2.xlsx (nama file memang "sumbar"; config/app.json menerima juga sumber_data#2.xlsx), periode dari kolom blth_proses, bukan blth_itrf, because Izza mengoreksi file pertama yang salah memakai blth_itrf. Posisi Desember 2022 sampai 2026 per kantor; totalnya cocok dengan LPP.
- File kantor tidak memuat Jasa Konstruksi, jadi TK JKK nasional dipecah: tk_jkk = non-Jakon (dibagi ke kantor) dan jakon (seri sendiri, tetap nasional). Target ICK non-Jakon (angka target) (PPU+PBPU+PMI), Jakon (angka target), total KPJ (angka target).
- Seri nasional = LPP posisi Desember (data/seed/nasional_lpp.json, halaman sumber per angka) + total file kantor untuk tahun sesudah LPP terakhir (services/observasi.py), because user melarang angka tebakan.
- Iuran per kantor memakai tahun lengkap terakhir (kantor_tahun_iuran_lengkap = 2025) sampai user memastikan iuran blth_proses 2026-12 sudah setahun penuh.
- Uji greedy nasional berhenti di model pertama yang lolos lima gerbang (MAPE <= 5%, relatif naive < 1, Ljung-Box, Shapiro, bias), because user meminta uji satu per satu sampai cocok berdasarkan bukti. Uji per kantor (services/kantor_technical.py): naive, drift, linear, loglinear; backtest h=1 dari 2023; lolos bila MAPE <= 10% dan lebih baik dari naive; gagal semua = MAPE terendah.
- Baseline kantor punya dua dasar: porsi realisasi terakhir atau tren (proyeksi per kantor diskalakan ke proyeksi nasional). Pembulatan sisa terbesar menjaga jumlah kantor = target nasional.
- Proyeksi bersarang JKK >= JHT >= JP, because peserta JP pasti ikut JHT, JKK, JKM.
- CSS akar web/css disalin dari origin/main Dashboard-Sumber-Data, because user meminta tema persis sama.
- Data blth_proses 2026-12 diambil saat Desember masih berjalan (Izza: selisih sekitar satu bulan). TK aktif dipakai apa adanya sebagai posisi; iuran adalah arus sehingga 2026 (11 bulan) disetahunkan x 12/11, because tanpa itu iuran 2026 terbaca turun dari 2025.
- Tahun dari file kantor yang belum ada di LPP dirangkai ke level LPP tahun terakhir (nilai kantor x LPP/kantor tahun itu), because iuran file kantor sekitar 1,3% di bawah LPP dan tanpa rangkaian pertumbuhan 2026 terpotong.

## Watch out
- Definisi iuran berubah di 2020 (penerimaan ke pendapatan) dan 2025 (PSAK 117).
- Kantor yang tidak ada di kantor_master.json masuk kanwil "Belum dipetakan".
- Hapus entri kantor_iuran_bulan setelah data Desember lengkap, kalau tidak iuran akan terlalu besar 1/11.

In the code: config/app.json kantor_iuran_bulan {"2026": 11}; simtarget/infra/kantor_repo.py panel(); simtarget/services/observasi.py seri().
