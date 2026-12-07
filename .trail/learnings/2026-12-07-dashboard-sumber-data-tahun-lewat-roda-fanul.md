---
title: "Dashboard Sumber Data: tahun lewat roda vertikal di kanan, export CSV butuh hosting di luar Claude"
author: Fanul
date: 2026-12-07
branch: main
cost: { minutes: 30, tokens: 373125 }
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
