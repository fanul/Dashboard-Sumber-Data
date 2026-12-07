---
title: "Dashboard Sumber Data: tahun lewat roda vertikal di kanan, export CSV butuh hosting di luar Claude"
author: Fanul
date: 2026-12-07
branch: main
cost: { minutes: 47, tokens: 606427 }
id: l-aaf3306e
scope: repo
status: active
src: agent
touches:
  - website/index.html
  - index.html
  - ".github/workflows/data.yml"
  - ".nojekyll"
  - README.md
  - docs/ARSITEKTUR.md
  - js/ui/detail.js
  - scripts/add_record.py
  - css/cards.css
  - css/chart.css
---

## Decided
- Dashboard is called "Sumber Data", shows 2014 to 2025 (plus an empty 30/06/2026 slot), no hero banner, gentle idle animation on icons and cards.
- Year choice is one button at the far right of the top bar that opens a vertical wheel with a year search box. The user rejected a horizontal row of year chips and rejected placing the button right next to the search bar.
- Table "Semua indikator" has Export CSV (semicolon separated, BOM, full numbers, one value and one source column per year) and a year range filter defaulting to 2014 to 2025.
- The dashboard is hosted on GitHub Pages so Export CSV downloads directly.
- Each number lives in its own file data/<indikator>/<tahun>/<bulan>/<indikator>_<tahun>_<bulan>_<hari>.json so daily updates are just new files; the page shows, per year, the latest date in data/manifest.json. Static hosting cannot list folders, so the manifest is the index, built by scripts/build_manifest.py and rebuilt by the GitHub Actions workflow on main.
- No build step and no npm: index.html at the repo root loads css/*.css and js/main.js as ES modules, so GitHub Pages and the claude.ai artifact serve the same files. Every code file stays at or under 200 lines (scripts/check_loc.py, enforced in CI).
- Only js/data/repository.js calls fetch; ui modules read from js/state.js.
- The user worried the dashboard showed growth that is really a change of unit. LPP 2025 counts claims per program in mixed units (JKK and JKM per transaction, JHT per worker, JP and JKP per case) from a different report than LPP 2024 (cases, from the OJK report), so 2025 total claims (+34%) is not real growth. Same for JMO users 2022 and 2023 (active, new active, registered) and the JHT-via-JMO share 2025 (different denominator).
- Such records carry a text field tidak_sebanding (the reason). Cards and popups then show no up or down change, and the bar is hatched with a line explaining it. Records whose components mix units carry catatan_rincian, shown under the donut.
- Numbers themselves were kept as the LPP prints them; LPP 2025 also gives JKK per worker 319.382 (Tabel III.16) and JKM 95.374 workers who died, mentioned in the reason text.
- The user ruled that every headline number must be apple-to-apple across years; details may be classified differently. When an LPP year only has a different measure, the record's nilai is null with keterangan, and the other measure goes in rincian or proporsi (shown in the popup without a total).
- Jumlah kasus klaim: JKM counted only deaths up to 2022; LPP 2023 and 2024 added scholarships (beasiswa), so 2023 is 4.492.134 and 2024 is 4.121.625 without beasiswa. 2025 is null: LPP 2025 dropped the case count from the SLA table and gives JKK only per worker (319.382) or per transaction (989.402), neither matching earlier JKK cases (payment growth +26% fits neither -31% nor +114%).
- Pengguna JMO headline is registered users only: 2021 (active) and 2022 (new active) are null with the figures in rincian. Proporsi klaim JHT via JMO 2025 (66,3% of all JHT claims) is null; 2023 and 2024 use claims under Rp10 juta.
User (Izza) minta: kalau LPP menyajikan dua tabel untuk hal yang sama (misalnya JKK per tenaga kerja dan per transaksi), keduanya ditulis di detail. Because sebelumnya satu ukuran masuk rincian dan ukuran lain hanya disebut di kalimat info, sehingga pembaca tidak melihat komposisi ukuran kedua. Rekaman mendapat kunci opsional `tabel` yang dirender berdampingan, satu kolom per ukuran, baris `Jumlah` tebal, sumber per tabel.
User (Izza) menilai "tidak ada data" untuk kasus klaim 2025 aneh, because angka per program ada di LPP. Jadi total 2025 diisi 4.927.557 (jumlah rincian: JKK, JKM meninggal, JHT per tenaga kerja; JP, JKP per kasus; tanpa beasiswa seperti 2023 dan 2024) dan diberi tanda *, dengan kunci rekaman baru `asumsi` yang menjelaskan bahwa satu tenaga kerja dianggap satu kasus. Kenaikan dari 2024 tetap dihitung (+19,55%), otherwise pembaca kehilangan tren. Ini pengecualian dari aturan apple to apple: angka dengan asumsi boleh, asal bertanda * dan asumsinya tertulis.
User (Izza) minta pop up detail menunjukkan bila suatu tahun beda dengan tahun lain, dan penjelasannya tersimpan di folder data, because catatan umum di katalog tidak terlihat saat orang membuka satu angka. Rekaman mendapat kunci `perbedaan` (daftar kalimat), dirender sebagai kotak "Beda dengan tahun lain" tepat di bawah angka dan kenaikan. 43 rekaman diisi: istilah perusahaan terdaftar 2014 sampai 2022, angka miliar 2014/2015/2017, JP belum ada 2014, JKP baru 2021/2022, PMI dipisah 2025, beasiswa JKM 2023/2024, satuan 2025, ukuran JMO 2021/2022, dasar proporsi JMO, sajian ulang LPP berikutnya.
User minta detail unik tiap tahun diungkap sampai 2014, termasuk tahun tanpa data, dan informasi LPP diaudit ulang. Semua angka utama dan rincian dicocokkan otomatis ke teks halaman sumber di bank_data.sqlite; yang tidak ketemu hanya angka hasil jumlah atau selisih yang memang disusun dasbor. Catatan data 7 diganti because LPP 2017 sampai 2025 sudah memakai "Pemberi Kerja/Badan Usaha Aktif" di tabel, bukan hanya mulai 2023. Rincian skala usaha pemberi kerja 2017 sampai 2025 dan pemanfaatan BPJSTK Mobile 2014/2015 ditambahkan, otherwise donat pemberi kerja kosong dan tahun JMO kosong tidak menjelaskan apa yang sebenarnya dicatat LPP.

## Tried and ruled out
- Export from the claude.ai artifact: the artifact frame refuses page-started downloads. The `downloads` capability was declared, but for the public link it resolved null and fell back to a copy pop-up, which the user did not want.
- Opening index.html straight from disk: ES modules and fetch fail on file://. Use python3 -m http.server.

## Watch out
- Keep the artifact and the GitHub repo in step: republish the artifact (shared_live public, title "Sumber Data") and push to main after every change.
- Only use numbers found in the LPP PDFs in the folder; missing values are "tidak ada data" with the reason.

In the code:
- website/index.html: IND data array (13 slots per indicator, index 12 = 30/06/2026), setYear(), wheel picker (#ypb, #wl), csv() and the downloads fallback.
- index.html at repo root redirects to website/ for GitHub Pages (main, root).
- Repo git@github.com:fanul/Dashboard-Sumber-Data, site https://fanul.github.io/Dashboard-Sumber-Data/
- Right after publish_files, the public artifact link showed "Memuat data…" for a while (files still under review for outside viewers); it loaded on its own after a reload a minute later.
- CSS link order in index.html matters: layout.css (with the breakpoints) must load after cards.css, and motion.css last, or the old cascade breaks.
- First load on Pages makes about 98 small requests and takes a few seconds; if data grows, point the manifest at a per-year summary file instead of changing the UI.

In the code: data/katalog.json, data/manifest.json, js/data/model.js (buildPeriods), scripts/validate_data.py, scripts/add_record.py, .github/workflows/data.yml, docs/ARSITEKTUR.md
- Before showing a year-on-year change, check that the LPP table title and unit match the previous year's; new LPPs change units without saying why.

In the code: data/jumlah_kasus_klaim/2025/..., data/pengguna_jmo/2022 and 2023, data/proporsi_klaim_jht_jmo/2025, js/ui/tiles.js, js/ui/detail.js, js/ui/chart.js, js/ui/donut.js, scripts/validate_data.py
- Check each new LPP table's title and unit against the previous year before adding a headline number; JKM per worker (95.374) tracked payment growth, per transaction did not.

In the code: data/jumlah_kasus_klaim/2023..2025, data/pengguna_jmo/2021 and 2022, data/proporsi_klaim_jht_jmo/2025, data/katalog.json (catatan 3, 4, 6, 8, 11), js/ui/detail.js (looseParts), js/ui/tiles.js, js/ui/donut.js
Hanya LPP 2025 yang punya tabel ganda (JKK III.16/III.17, JKM III.18/III.19, JKP III.22 kasus dan TK), because pencarian bank_data.sqlite tidak menemukan tabel "per transaksi" di tahun lain. Angka di `tabel` tidak dipakai untuk angka utama, otherwise aturan apple to apple dilanggar. Klaim JHT di Tabel III.20 satuannya tenaga kerja, bukan kasus.

In the code: js/ui/lpp-tables.js, js/ui/detail.js, scripts/validate_data.py check_tables, data/jumlah_kasus_klaim/2025/12/jumlah_kasus_klaim_2025_12_31.json
Asumsi paling lemah di JKK (2024 462.241 kasus, 2025 319.382 tenaga kerja); kalimat asumsi menyebutnya. Versi transaksi (5.663.964) tidak dipakai karena satuan transaksi lebih jauh dari kasus.

In the code: js/format.js star(), tiles/table/chart/detail/export memakai star dan asumsi; scripts/validate_data.py KUNCI_TEKS; data/katalog.json catatan 6.
Kalimat perbedaan hanya boleh menyatakan apa yang tertulis di LPP, otherwise jadi tafsiran: misalnya jangan menyimpulkan klaim JKK 2025 turun atau tidak, cukup sebut satuannya beda.

In the code: js/ui/detail.js differences(), css/dialog.css .beda, scripts/validate_data.py, docs/ARSITEKTUR.md
Saat membuat teks dengan angka berformat Indonesia, jangan replace(",", ".") pada kalimat utuh; itu mengubah koma kalimat menjadi titik. Format angkanya saja. Klaim seperti "pertama kali" harus dicek ke semua tahun di bank data dulu (komposisi skala usaha ternyata sudah ada sejak 2017).

In the code: data/pemberi_kerja_aktif/*, data/pengguna_jmo/2014-2017, data/proporsi_klaim_jht_jmo/*, data/katalog.json catatan 7
