# Arsitektur Simulasi Target

Aplikasi lokal dengan lapisan satu arah: **infra** (baca data) → **stats** (model dan uji) → **services** (aturan bisnis) → **api** (JSON) → **web** (tampilan). Lapisan bawah tidak mengenal lapisan di atasnya.

```mermaid
flowchart LR
  subgraph infra
    S[seed_repo: LPP, ICK, kantor]
    K[kantor_repo: sumber_data.xlsx]
    E[external_repo: makro.csv, lokal.csv]
  end
  subgraph stats
    C[candidates: 11 model]
    B[backtest rolling origin]
    D[diagnostics: Ljung-Box, Shapiro, bias]
    G[greedy: pilih model pertama yang lolos]
    M[makro_model: dlog y ~ x]
  end
  subgraph services
    T[technical: proyeksi + bersarang]
    MA[macro: seleksi variabel greedy]
    N[national: gap terhadap ICK]
    BR[breakdown + allocation]
  end
  S --> T
  C --> B --> G
  D --> G --> T
  E --> MA
  M --> MA
  T --> MA --> N --> BR
  K --> BR
  N --> API[api/app.py]
  BR --> API
  API --> W[web: index.html, breakdown.html]
```

## Struktur folder

```
simtarget/
  config.py               lokasi folder, ambang uji dari config/app.json
  domain/types.py         Series, UjiModel, Proyeksi, BarisAlokasi
  infra/                  seed_repo, kantor_repo, external_repo (satu-satunya yang membaca file)
  stats/                  candidates, backtest, diagnostics, greedy, makro_model (fungsi murni)
  services/               technical, macro, national, breakdown, allocation
  api/app.py              FastAPI: /api/nasional, /api/breakdown, /api/metode, /api/muat-ulang
web/
  css/                    CSS akar disalin apa adanya dari Dashboard-Sumber-Data (tokens sampai motion),
                          page-*.css dari analisa/tk-grace, app.css tambahan halaman ini
  js/core/                api.js (satu-satunya fetch), state.js, fmt.js
  js/ui/                  wheelpick, sidebar, tip, detail, icons, csv (dipakai kedua halaman)
  js/nasional/            komponen halaman Target Nasional
  js/breakdown/           komponen halaman Breakdown Target
data/seed/                angka bersumber (LPP, ICK, daftar kantor)
data/eksternal/           data makro/geopolitik dan lokal (diisi dari sumber resmi)
tests/                    pytest: pembulatan, greedy, keseimbangan breakdown
```

## Uji statistik greedy

Kandidat diuji berurutan dari yang paling sederhana: naive (pembanding), random walk dengan drift, tren linear, tren log-linear, keduanya dengan dummy pandemi 2020 dan 2021, Holt, Holt teredam, ARIMA(1,1,0), ARIMA(0,1,1), dan ARIMA dengan dummy pandemi. Model log bekerja pada log(nilai).

Setiap kandidat menjalani backtest rolling origin (asal 2017 sampai tahun terakhir dikurangi 1, horizon 1 dan 2 tahun), lalu lima gerbang: MAPE <= 5%, lebih akurat dari naive, Ljung-Box p > 0,05, Shapiro-Wilk p > 0,05, dan uji t bias p > 0,05. Pencarian **berhenti pada model pertama yang lolos**. Bila tidak ada yang lolos, dipakai MAPE terendah dan halaman menampilkan peringatan. Ambang ada di `config/app.json`.

Rentang 80% = proyeksi x (1 ± 1,28 x RMSPE backtest horizon yang sama).

## Aturan program bersarang

Peserta JP pasti ikut JHT, JKK, dan JKM; peserta JHT pasti ikut JKK dan JKM. Maka TK JKK >= TK JHT >= TK JP. Setiap seri diproyeksikan sendiri, lalu proyeksi anak dipangkas ke induknya bila melebihi (`services/technical.py`). Iuran diproyeksikan akumulatif, tidak per program.

## Lapisan makro dan geopolitik

`dlog(y_t) = b0 + b1 x1_t + ...`, variabel dari `data/eksternal/makro.csv`. Variabel ditambahkan satu per satu dan hanya dipertahankan bila MAPE backtest turun (greedy), lalu dibandingkan dengan model teknikal pada titik backtest yang sama. Backtest memakai realisasi x (uji kondisional); proyeksi 2026 sampai 2027 butuh baris `jenis = proyeksi`.

## Breakdown ke kantor

```
baseline_k = proyeksi_nasional x porsi_k          porsi_k = realisasi_k / jumlah realisasi
target_k   = baseline_k + gap_nasional x bobot_k  gap = target ICK - proyeksi
```

Metode bobot: proporsional (porsi realisasi), ruang (JHT: TK JKK belum JHT; JP: TK PU ber-JHT belum JP), campuran 50:50, dan potensi lokal (dari `lokal.csv`). Pembulatan sisa terbesar menjamin jumlah target kantor sama persis dengan target nasional.

## Keterbatasan yang diketahui

- `sumber_data.xlsx` tidak punya periode (blth_itrf kosong) dan totalnya beberapa kali angka nasional, jadi hanya porsinya yang dipakai.
- Seri nasional tahunan hanya 12 titik; uji per kantor dan ekonometrika lokal menunggu riwayat per kantor dari Impala.
- Definisi iuran berubah: penerimaan iuran (2014 sampai 2019), pendapatan iuran (2020 ke atas), PSAK 117 untuk JKK/JKM/JKP di 2025.
