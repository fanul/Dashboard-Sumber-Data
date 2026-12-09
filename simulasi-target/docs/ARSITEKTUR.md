# Arsitektur Simulasi Target

Aplikasi lokal dengan lapisan satu arah: **infra** (baca data) → **stats** (model dan uji) → **services** (aturan bisnis) → **api** (JSON) → **web** (tampilan). Lapisan bawah tidak mengenal lapisan di atasnya.

```mermaid
flowchart LR
  subgraph infra
    S[seed_repo: LPP, ICK, kantor]
    K[kantor_repo: sumbar_data#2.xlsx]
    E[external_repo: makro.csv, lokal.csv]
  end
  subgraph stats
    C[candidates: 13 model]
    B[backtest rolling origin]
    D[diagnostics: Ljung-Box, Shapiro, bias]
    G[seleksi: MAPE terendah di antara yang lolos]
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
  api/app.py              FastAPI: /api/nasional, /api/breakdown, /api/metode, /api/muat-ulang, /api/uji-mundur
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

## Uji statistik dan pemilihan model

Kandidat diuji berurutan dari yang paling sederhana: naive (pembanding), random walk dengan drift, tren linear, tren log-linear, keduanya dengan dummy pandemi 2020 dan 2021, Holt, Holt teredam, Theta (SES pada log dengan drift separuh tren linear, bentuk setara Hyndman dan Billah 2003), ARIMA(1,1,0), ARIMA(0,1,1), ARIMA dengan dummy pandemi, dan kombinasi (rata-rata log Holt teredam, ARIMA(0,1,1), dan Theta, gaya kombinasi M4). Model log bekerja pada log(nilai). Theta dan kombinasi ditambahkan 8 Des 2026 setelah riset (Theta juara M3 dan patokan M4; kombinasi sederhana masuk jajaran atas M4). Dampaknya: iuran sekarang memakai Theta (lolos semua gerbang, MAPE 3,9%; sebelumnya tidak ada yang lolos dan dipakai drift 3,3%), Jakon memakai kombinasi (tidak ada yang lolos, MAPE terendah 21,7% lawan Holt teredam 25,4%), TK JKK, JHT, dan JP tidak berubah.

Tiga kandidat ditambahkan di akhir urutan 8 Des 2026 atas permintaan Izza (`stats/kandidat_tambahan.py`), jadi pilihan yang sudah lolos tidak berubah: kombinasi berbobot deviasi-error (bobot 1/MSE deviasi-error log satu langkah di tiga titik terakhir data latih, Bates dan Granger 1969), kurva Gompertz, dan kurva logistik. Kurva S memakai plafon potensi nasional (`kolam.nasional`: PU + BPU untuk TK JKK dan JHT, PU untuk JP, potensi Jakon untuk Jakon) yang dititipkan lewat ContextVar `stats/plafon.py`; setiap layanan yang mencocokkan model nasional (technical, skenario, uji_mundur, mint) membungkusnya dengan `plafon.pakai`. Tanpa plafon (iuran), K ditaksir dari kisi 1,05 sampai 5 kali nilai tertinggi. Dengan K tetap, kurva dilinearkan dan ditaksir OLS. Jakon gagal dicocokkan karena realisasi 2017 sampai 2019 melewati potensi Jakon di sheet. Dampak 8 Des 2026: hanya Jakon berubah (kombinasi berbobot, MAPE 16,9% lawan 21,7%; proyeksi 2026 7,39 juta lawan 7,41 juta); TK JKK 2050 dengan Gompertz 76,6 juta dan logistik 80,7 juta, lawan 549 juta dari model terpilih.

Sambungan jangka panjang (`services/sambung.py`, config `kurva_s`: mulai 2030, transisi 5): Izza setuju kurva S menjadi bawaan untuk tahun jauh. Proyeksi terpilih greedy dipakai sampai 2030; setelahnya laju tumbuh beralih linear selama lima tahun ke kurva Gompertz atau logistik (MAPE uji mundur lebih kecil) yang ditambatkan ke level 2030 dalam bentuk sisa ruang ke plafon, dan nilai tidak boleh melewati plafon potensi. Rentang 80% mengikuti lebar relatif tanpa dipotong plafon. Hasil 8 Des 2026: TK JKK memakai logistik dan menyentuh plafon 82,6 juta pada 2033 karena ARIMA terpilih tumbuh sekitar 10% per tahun sampai 2030; JHT logistik 42,4 juta di 2050; JP Gompertz 27,4 juta; Jakon (kurva gagal) dan iuran (tanpa kolam) tidak disambung.

Jakon open polis (arahan Izza 9 Des 2026): sebelum 2021 TK Jakon dicatat open polis (per proyek, belum per individu), jadi angka 2014 sampai 2020 (naik 3,1 ke 11,3 juta lalu turun) tidak sebanding dengan 2021 ke atas (datar 6,0 sampai 7,4 juta). `nasional_lpp.json` menandai seri jakon dengan `mulai_model` 2021 dan `patahan` (sampai 2020, label, keterangan). `observasi.seri` (dipakai semua model, uji, skenario, Monte Carlo) membuang tahun sebelum `mulai_model`; `observasi.lengkap` dipakai untuk riwayat di grafik, yang mengarsir 2014 sampai 2020 kuning berlabel "Open polis: tidak dipakai proyeksi" (web/js/nasional/chart.js, juga di tooltip dan keterangan grafik). Dampak: Jakon memakai drift (tidak ada yang lolos; data 5 titik), 2027 7,38 juta (dulu 7,68 juta dari kombinasi berbobot), gap Jakon 2027 0,57 juta (dulu 0,27 juta), 2050 7,76 juta karena diredam ke potensi Jakon 7,76 juta (dulu 17,6 juta). Kurva S Jakon masih tidak disambung karena 5 titik terlalu pendek untuk backtest kurva (min_n 5).

Perlambatan (diminishing return, `sambung.redam`): Izza bertanya apakah pertumbuhan melambat saat kolam hampir penuh. Sebelumnya tidak: TK JKK tumbuh 10,9% per tahun sampai 2030 walau kolam terisi 84%, lalu mentok di plafon 2033. Sekarang sejak tahun proyeksi pertama v_t = v_{t-1} x (1 + g_t x (K - v_{t-1}) / (K - y_T)), g_t laju model terpilih dan y_T realisasi terakhir; tahun pertama tidak berubah, jadi target 2027 dan gap tidak bergeser. Kolam yang pernah dilampaui realisasi (Jakon) tidak dipakai sebagai plafon. Simulasi model lain (skenario) ikut diredam dan disambung. Uji mundur 2017-2025 model terpilih: MAPE h2 TK JKK 9,84% lawan 9,43% tanpa redam, h3 7,74% lawan 6,45%; JP h2 17,97% lawan 16,93%; JHT sama. Hasil: TK JKK 2030 64,1 juta (dulu 69,7), 2035 74,7 juta, 2040 79,9 juta, laju turun mulus 9,1% (2028) ke 1,0% (2040).

Ukuran tambahan (informasi, bukan gerbang): relatif naive, MASE (deviasi-error absolut backtest dibagi rata-rata perubahan tahunan seri penuh), sMAPE, WAPE, hit rate arah, cakupan pita 80% leave-one-out (conformal dan normal lama), skor Winkler (stats/uji_info.py), dan p Diebold-Mariano dengan koreksi Harvey-Leybourne-Newbold. DM tidak dijadikan gerbang karena dayanya lemah dengan belasan titik uji (Costantini dan Kunst).

Setiap kandidat menjalani backtest rolling origin (asal 2017 sampai tahun terakhir dikurangi 1, horizon 1 dan 2 tahun), lalu lima gerbang: MAPE <= 15%, Theil U < 1, Ljung-Box p > 0,05, Shapiro-Wilk p > 0,05, dan uji t bias p > 0,05. **Semua kandidat diuji, lalu dipakai MAPE terendah di antara yang lolos.** Bila tidak ada yang lolos, dipakai MAPE terendah (naive ikut dihitung) dan halaman menampilkan peringatan. Ambang ada di `config/app.json`.

Rentang 80% conformal = proyeksi x (1 ± q), q = kuantil peringkat ceil((n+1) x 0,8) dari |deviasi-error persen| backtest per horizon (maksimum sampai horizon itu), dilebarkan x akar(h/2) setelah 2 tahun; cadangan 1,28 x RMSPE (`greedy.pita`, juga dipakai lapisan makro). Uji Chow (log seri, tren linear) dengan patahan 2020 dan 2021 dihitung per indikator sebagai informasi (`technical` hasil `chow`).

Review statistik 9 Des 2026 (Izza memilih bagian 1 dan 2 sesuai rekomendasi): sebelumnya batas MAPE 5%, gerbang nilai tambah relatif naive, pencarian berhenti pada model pertama yang lolos, dan rentang 1,28 x RMSPE. Dampak 2027: TK JKK tetap arimax_covid 51,22 juta; JHT linear 21,15 juta menjadi holt 21,64 juta; JP holt_damped 16,17 juta menjadi kombinasi_bobot 16,54 juta; iuran tetap theta; Jakon drift 7,38 juta menjadi naive 7,05 juta (tidak ada yang lolos; drift MAPE 22,4% dan Theil U 1,51, naive 12,6%). Pita conformal lebih lebar dari pita normal karena titik uji sedikit (TK JKK 2027 41,8 sampai 60,6 juta). Ditolak dari review: LOOCV, Giacomini-White, ADF/KPSS/PP, ARCH-LM (titik terlalu sedikit), winsorizing 2020-2021 (dummy pandemi sudah ada).

## Aturan program bersarang

Peserta JP pasti ikut JHT, JKK, dan JKM; peserta JHT pasti ikut JKK dan JKM. Maka TK JKK >= TK JHT >= TK JP. Setiap seri diproyeksikan sendiri, lalu proyeksi anak dipangkas ke induknya bila melebihi (`services/technical.py`). Iuran diproyeksikan akumulatif, tidak per program.

## Lapisan makro dan geopolitik

`dlog(y_t) = b0 + b1 x1_t + ...`, variabel dari `data/eksternal/makro.csv`. Variabel ditambahkan satu per satu dan hanya dipertahankan bila MAPE backtest turun (greedy), lalu dibandingkan dengan model teknikal pada titik backtest yang sama. Backtest memakai realisasi x (uji kondisional); proyeksi 2026 sampai 2027 butuh baris `jenis = proyeksi`.

## Breakdown ke kantor

```
baseline_k = proyeksi_nasional x dasar_k
target_k   = baseline_k + gap_nasional x bobot_k  gap = target ICK - proyeksi
```

Pilihan `dasar_k`: porsi realisasi Desember terakhir, tren (proyeksi uji greedy per kantor dibagi jumlah proyeksi semua kantor), MinT, atau `uji` (bawaan) yang memilih di antara ketiganya lewat uji mundur. MinT (`services/mint.py`, Wickramasuriya, Athanasopoulos, Hyndman 2019): ramalan dasar nasional (model terpilih), kanwil, dan kantor (uji greedy per kantor) digabung menjadi b~ = (S'W⁻¹S)⁻¹S'W⁻¹ŷ dengan W diagonal = (MAPE x ramalan)², karena seri kantor 4 sampai 5 titik terlalu pendek untuk kovarians penuh. Uji dasar: porsi setiap cara dari data sampai 2024 dan 2025 dikali jumlah kantor sebenarnya tahun berikutnya, deviasi-error WAPE per kantor. Hasil 8 Des 2026: TK JKK porsi realisasi 11,9% lawan tren 14,1% dan MinT 14,5%; JHT dan JP tren sedikit lebih baik (4,5% dan 4,2%); iuran MinT 4,13% lawan tren 4,15%. Jadi untuk TK JKK pembagian porsi realisasi memang paling tepat menurut uji, bukan karena malas. Uji per kantor memakai titik Desember 2022 sampai 2026 dan backtest 1 tahun dari 2023. Kandidat (`stats/kandidat_kantor.py`): naive, drift, linear, loglinear, theta, serta pool_kanwil dan pool_nasional (laju log kantor dirata-rata 50/50 dengan laju kanwil atau semua kantor pada tahun latih yang sama). Setelah semua kantor diuji, `stats/uji_gabungan.py` menguji deviasi-error gabungan per rumus: bias (uji t, gagal bila p <= 0,05 dan |MPE| >= 2%) dan autokorelasi deviasi-error asal berurutan (Pearson lag 1, gagal bila p <= 0,05 dan |r| >= 0,2; ambang di config uji_kantor). Jarque-Bera, DM berpasangan terhadap naive, dan MASE median hanya informasi. Kantor lolos bila MAPE paling besar 10%, lebih akurat dari naive, dan rumusnya lolos uji gabungan; bila tidak ada yang lolos dipakai MAPE terendah. Hasil 8 Des 2026: TK JKK hanya theta lolos gabungan (drift bias +3,9%), 91 kantor lolos (dulu 105), MAPE median 9,0% (dulu 9,8%); JHT 209 lolos, JP 177; iuran semua rumus gagal autokorelasi (drift r = -0,84: iuran kantor sering melonjak sekali lalu kembali, jadi deviasi-error drift berganti tanda; bukan dari anualisasi 2026 karena jumlah semua kantor tumbuh mulus 8% per tahun), jadi semua kantor memakai MAPE terendah, median 3,1%. TK JKK nasional dipecah menjadi non-Jakon (yang dibagi ke kantor) dan Jakon (tetap nasional), karena file kantor tidak memuat Jakon.

Metode bobot: proporsional (porsi realisasi), ruang (JHT: TK JKK belum JHT; JP: TK PU ber-JHT belum JP), campuran 50:50, dan potensi lokal.

Potensi (simtarget/services/kolam.py): potensi PU + BPU per kabupaten/kota dari sheet potensi Pak Pram Cascading 2025 dijumlahkan ke kantor yang melayaninya, lalu ke kanwil. Empat calon bobot gap ikut backtest lokal: sisa potensi per kantor, sisa potensi per kanwil lalu porsi di dalam kanwil, rata-rata porsi dengan sisa potensi, dan rata-rata yang sama dengan Jabodetabek sebagai satu potensi bersama (DKI ditambah Bogor, Depok, Bekasi, Tangerang kabupaten dan kota). Untuk TK JKK 2027 yang terpilih rata-rata porsi dan sisa potensi (WAPE 82,0% lawan porsi 87,6%); JHT dan JP tetap porsi karena kolam tidak menurunkan deviasi-error. Sisa potensi murni kalah karena kantor DKI dan Banten mencatat peserta menurut alamat pemberi kerja, sedangkan potensi menurut tempat tinggal pekerja (cakupan DKI 767%, Banten 106%). Kolam bersama Jabodetabek juga ditolak: peserta 11,78 juta lawan kolam 5,59 juta (cakupan 211%), WAPE 82,4% lawan 82,0%, karena pemberi kerja dari luar Jabodetabek juga mendaftar di kantor pusatnya di Jakarta. Kantor yang melampaui potensinya mendapat sisa potensi nol, jadi bagian gapnya hanya dari separuh porsi. Metode bawaan breakdown sekarang Potensi lokal (lapisan_lokal true). Tahun data potensi tidak tertulis di sheet; Izza (8 Des 2026) menetapkan dipakai sebagai posisi terkini, jadi kolam dan plafon kurva S dibaca sebagai posisi 2026 dan dipakai tetap untuk tahun-tahun berikutnya.

Potensi lokal (`services/lokal.py`) memakai data provinsi BPS. Kandidat bobot: porsi (pembanding), potensi pekerja belum terlindungi (penduduk bekerja dikurangi TK JKK provinsi, dibagi ke kantor sesuai porsinya di provinsi), porsi x laju PDRB, dan campuran. Backtest: kenaikan nasional aktual tahun asal 2023 sampai 2025 dibagi dengan tiap bobot, deviasi-error-nya WAPE kenaikan per kantor. Bobot lokal hanya dipakai bila deviasi-error-nya lebih kecil dari pembanding pada tahun asal yang sama (greedy, seperti lapisan makro). Isian manual `lokal.csv` didahulukan bila ada. Lapisan ini dimatikan sementara atas permintaan Izza (`"lapisan_lokal": false` di config/app.json); ubah ke true untuk menyalakan lagi. Pembulatan sisa terbesar menjamin jumlah target kantor sama persis dengan target nasional.

Jakon ikut dibagi (`services/jakon.py`): Izza menegaskan yang dibagi ke kantor adalah total TK aktif KPJ P1.1 ((angka target) di ICK 2027), bukan hanya non-Jakon (angka target). File kantor tidak memuat peserta Jakon, jadi target Jakon nasional (angka target) dan proyeksinya dibagi menurut porsi potensi Jakon kabupaten/kota yang dilayani kantor (POT_JAKON sheet potensi), dengan porsi realisasi non-Jakon sebagai cadangan bila sheet tidak ada. Bagian Jakon belum bisa diuji mundur karena tidak ada realisasi per kantor. Indikator TK JKK di halaman breakdown sekarang menampilkan target non-Jakon, target Jakon, dan target total per kantor dan kanwil; Monte Carlo masih hanya untuk bagian non-Jakon.

Kunci target nasional bertingkat (`services/kunci_nasional.py`, panel di halaman Target Nasional `web/js/nasional/kunci.js`, parameter `kunci` di /api/nasional, /api/breakdown, /api/monte-carlo): Izza mengoreksi bahwa soft-lock dipasang di tingkat nasional. Tingkatnya TK aktif total (KPJ) -> program -> segmen. Isian pengguna selalu dipakai, null berarti dilepas, dan sel yang tidak disebut ikut ICK kecuali induknya diisi pengguna (maka menyesuaikan). Bila TK total dikunci, segmen TK JKK dan Jakon yang tidak diisi berbagi sisanya menurut komposisi acuan (ICK di tahun ICK, proyeksi di tahun lain); JHT dan JP mengikuti komposisinya terhadap TK total. Pembulatan Hamilton menjaga TK total utuh. Halaman Breakdown hanya menampilkan ringkasan kunci nasional dan memasang kunci kantor. Isian target lama per indikator (`simtarget.target`) dipindah sekali ke kunci total program.

Kunci target per segmen (`services/segmen.py`, `services/bagi_segmen.py`, parameter API `kunci`): target nasional dipecah per program x segmen (TK JKK: PPU, PBPU, PMI; JHT: PPU, PBPU, PMI; JP: PPU; iuran: satu segmen). Setiap sel bisa dikunci (bawaan rincian ICK di tahun ICK, atau isian pengguna) atau dilepas. Segmen dilepas memakai proyeksinya sendiri, yaitu proyeksi program x porsi segmen (porsi terakhir atau tren porsi, dipilih uji mundur satu tahun), atau berbagi sisa menurut proyeksi bila total program dikunci. Pembagian ke kantor per segmen: baseline kantor dipecah menurut campuran segmen kantor lalu diseimbangkan RAS (Stone 1961) supaya baris = baseline kantor dan kolom = baseline nasional per segmen; gap segmen dibagi dengan bobot w_k x campuran, lalu pembulatan Hamilton per segmen sehingga habis terbagi. Kantor yang dikunci tetap; selisihnya dipikul kantor lain per segmen. Untuk TK JKK kunci kantor adalah total KPJ termasuk Jakon. Kunci disimpan di localStorage `simtarget.kunci` per tahun (web/js/breakdown/kunci.js); animasi kantor bab 8 menampilkan total KPJ per segmen dan cek jumlah seluruh kantor.

Simulasi Monte Carlo (`services/monte_carlo.py`, `/api/monte-carlo`): 2000 putaran, seed 2027. Setiap putaran mengacak proyeksi nasional N = proyeksi x (1 + sd_n z) dengan sd_n dari rentang 80% model nasional, dan ramalan setiap kantor P_k = ramalan x (1 + sd_k z) dengan sd_k = MAPE uji mundur kantor x akar(pi/2), dibatasi 2% sampai 60%. Hasil alami = N x P_k / jumlah P. Peluang tercapai = bagian putaran yang hasil alaminya menyentuh target resmi. Target putaran = N x porsi + (target nasional - N) x bobot gap, sehingga terlihat seberapa jauh target kantor bergeser bila proyeksi meleset. Deviasi-error antarkantor dianggap saling bebas. TK JKK 2027: peluang nasional 23,5%, kanwil 14% (Sumbagsel) sampai 35% (DKI). Teori chaos tidak dipakai: 13 titik tahunan nasional dan 5 titik per kantor terlalu sedikit untuk mengukur eksponen Lyapunov atau merekonstruksi atraktor.

Simulasi model lain (`services/skenario.py`): parameter `model` memaksa salah satu dari 13 model nasional; model itu tetap diuji mundur dengan greedy.uji_satu dan rentang 80%-nya dari deviasi-error ujinya sendiri. Parameter `rumus` memaksa rumus kantor (naive, drift, linear, loglinear, theta, pool_kanwil, pool_nasional); kantor yang datanya kurang untuk rumus itu tetap memakai pilihan greedy. Rekonsiliasi JKK >= JHT >= JP hanya berlaku untuk proyeksi terpilih. Halaman breakdown punya dua pemilih untuk keduanya.

## Keterbatasan yang diketahui

- Riwayat per kantor hanya 5 titik Desember (2022 sampai 2026), jadi uji per kantor memakai kandidat sederhana dan backtest 1 tahun.
- Data blth_proses 2026-12 diambil saat Desember masih berjalan: TK aktif 2026 adalah posisi sekitar satu bulan sebelum Desember, dan iuran 2026 baru 11 bulan sehingga disetahunkan x 12/11 (`kantor_iuran_bulan` di config/app.json). Ubah atau hapus entri itu setelah data Desember lengkap.
- Seri nasional tahunan hanya 12 titik dari LPP, ditambah total file kantor untuk tahun sesudah LPP; ekonometrika lokal menunggu data wilayah.
- Definisi iuran berubah: penerimaan iuran (2014 sampai 2019), pendapatan iuran (2020 ke atas), PSAK 117 untuk JKK/JKM/JKP di 2025.

## Tahun simulasi

Tahun simulasi dipilih di kedua halaman (`?tahun=` di API), dari `tahun_target` sampai `tahun_maks` di config/app.json (2027 sampai 2050). Proyeksi teknikal dihitung sekali sampai `tahun_maks`; rentang 80% setelah horizon 2 dilebarkan x akar(h/2). Target ICK hanya berlaku untuk tahun ICK (2027); tahun lain memakai target isian pengguna per indikator, disimpan di browser per tahun. Lapisan makro hanya sampai tahun terakhir data makro (2027). Payload nasional memuat `peringatan`: horizon 5 tahun atau lebih, dan proyeksi TK yang melebihi penduduk bekerja BPS.

### Target per tahun di grafik timeline

Grafik Target Nasional melukis dua seri target. Seri utama adalah target ICK penetapan DJSN (`data/seed/ick_riwayat.json` untuk 2018, 2019, 2023 sampai 2026, sumbernya dokumen di folder sumber data/ICK BADAN; TK JKK non-Jakon dan Jakon 2026 belum punya penetapan DJSN di folder itu, jadi memakai target usulan ICK 2026 BPJS dari B 3054/052025 dan sumbernya menyebut "usulan"; 2027 dari `ick_2027.json`) ditambah isian pengguna untuk tahun proyeksi. Seri acuan tambahan adalah target RKAT dari kolom Target/RKAT LPP 2014 sampai 2025 (`data/seed/target_riwayat.json`); seri ini tidak diganti oleh ICK. Grafiknya grafik garis (web/js/nasional/chart.js) dengan warna dasbor: pasangan aksen PASTEL indikator untuk garis realisasi, area bergradasi, dan rentang proyeksi 80%; bayangan clay `feDropShadow` ungu; proyeksi makro oranye; titik target ICK merah muda (PASTEL.pink) dan cincin abu `--mut` untuk RKAT, tanpa angka di setiap titik. Pengguna menolak versi batang, jadi jangan kembali ke `.bars`. Angka selisih hanya ditampilkan untuk tahun simulasi, yaitu target ICK (atau isian) dibanding proyeksi; tahun lain cukup lewat tooltip. Setiap tahun adalah satu kolom sorot (`g.hit` dengan `rect.bg`): titik mana pun di tahun itu memunculkan tooltip yang sama dan paling lengkap (web/js/nasional/chart-tip.js). Efek 3D memakai web/js/ui/clay.js: gradasi linear dan radial dari pasangan aksen PASTEL, bayangan `feDropShadow`, dan kilap putih tipis di atas garis. Payload nasional memuat `ick_seri` dan `target_seri` per indikator.

Semua target TK memakai basis KPJ: P1.1 (angka target) dan P2.1 sampai P2.4 yang jumlahnya sama dengan P1.1. Target P1.2 berbasis NIK (angka target) tidak dipakai, karena realisasi LPP dan data per kantor dihitung per KPJ.

### Komposisi paket program

Panel komposisi (web/js/nasional/paket.js) menghitung paket per tahun dari seri TK JKK non-Jakon, JHT, dan JP: realisasi LPP untuk tahun yang ketiganya ada, proyeksi teknikal yang dipangkas bersarang, dan tahun simulasi dari `paket` di payload (sudah direkonsiliasi). Pengguna bisa memilih orang atau persen, mengklik tahun di jalur komposisi, dan mengklik paket untuk menyorotnya di batang, lingkaran bersarang, dan kartu.

### Naskah akademik uji statistik

Nama model dan nama uji di tabel uji greedy, panel makro, tabel kantor, dan dialog metode adalah tombol `data-nk`. Kliknya membuka pop up naskah (web/js/ui/naskah.js) dari web/naskah/uji.json. Setiap naskah punya bagian `awam` (bahasa sehari-hari, untuk pembaca umum, ditulis ulang dengan skill humanizer dan no-ai-slop), `catatan`, lalu `teknis` (rumus, estimasi, rujukan) yang dilipat di bawah. Setiap halaman menambahkan "Simulasi dengan data ini": di nasional, langkah hitung rumus dan hasil uji dengan angka indikator terpilih (nasional/naskah-hasil.js); di breakdown, hitungan target satu kantor cabang dari riwayat, rumus kantor, porsi, baseline, bagian gap, sampai target (breakdown/naskah-hasil.js, memakai `proyeksi_kantor` dan `porsi_dasar` di payload). Bila model atau uji di kode statistik berubah, perbarui naskahnya juga.

### Animasi di naskah

Pop up naskah punya tombol "Putar animasi" (web/js/ui/animasi.js). Animasinya SVG yang dimainkan langsung di browser, tanpa video. Adegan ditulis sebagai garis waktu deklaratif (web/js/ui/lini.js): setiap langkah (muncul, hilang, gambar garis, tumbuh, tunggu, bersama) mencatat segmen per elemen, lalu `rakit()` menyusun satu Web Animation per elemen dan properti dengan durasi total yang sama. Karena itu animasi bisa digeser ke detik mana pun. Pemutarnya (web/js/ui/pemutar.js, gaya di web/css/page-pemutar.css) meniru YouTube: ikon play/pause, penggeser waktu dengan tanda bab, label menit, kecepatan 1x/1,5x/2x/0,75x, tombol bab, dan saat selesai gambar dipudarkan dengan ikon putar ulang di tengah. Durasi tiap animasi berbeda menurut datanya. Bantuan gambar (judul, sumbu, label, kartu uji, paragraf) ada di web/js/ui/adegan.js.

Di nasional (web/js/nasional/anim-uji.js, anim-uji-bt.js, anim-uji-tes.js) ada tujuh bab: data, garis cocok dan residual, uji mundur (tutup data sesudah tahun asal, ramal, buka kenyataan, papan meleset, MAPE terhadap batas), banding naive, tiga uji residual (Ljung-Box, Shapiro, bias) dengan p terhadap alpha, urutan greedy, lalu proyeksi dengan pita 80%. Datanya dari /api/uji-mundur (simtarget/services/uji_mundur.py, memakai greedy.uji_satu dan technical.proyeksi yang sama dengan tabel uji).

Di breakdown (web/js/breakdown/anim-kantor*.js), untuk kantor yang diklik, 12 bab (13 bila data peserta keluar tersedia): (1) riwayat kantor dan daftar model (x model sendiri + ikut trendline kanwil/nasional); (2) backtest pembuktian model satu per satu sampai ada yang lolos; (3) baseline beserta asal MAPE/WAPE tiga cara dasar (anim-kantor-dasar.js, contoh hitungan kantor dari `ilustrasi.dasar`); (4) uji calon bobot gap dengan contoh selisih kantor itu lalu WAPE semua kantor (`ilustrasi.bobot`); (5) bagian gap memakai bagian efektif alokasi_gap ÷ gap karena gap dibagi per segmen; (6) pembulatan sisa terbesar diperagakan per segmen (anim-kantor-bulat.js, nilai pecahan `segmen_mentah` dari bagi_segmen): bulat bawah, sisa, batang pecahan semua kantor terurut, garis batas, kantor ini dapat +1 atau tidak, tabel per segmen; (7) target; (8) segmen; (9) simulasi Monte Carlo dengan bahasa sederhana (anim-kantor-peluang.js): angka acak PCG64 benih 2027, kurva lonceng, dua angka acak per ulangan, contoh satu ulangan, plot 20 titik kuantil (Kay dkk. 2016, satu titik = 100 hasil), P10/P50/P90; (10) peluang tercapai (anim-kantor-tercapai.js): garis target, titik di kanannya, lalu layar penghubung target x% di atas P50 ÷ satu langkah sebaran ((P90−P10)/(2×1,28)) = z langkah, luas ekor lonceng ≈ peluang; (11) pembanding peluang (anim-kantor-banding.js, services/peluang_banding.py): Monte Carlo normal, rumus z, bootstrap deviasi-error backtest historis (nasional dari model terpilih, kantor gabungan per rumus), ekonometrika panel laju tumbuh kantor (stats/ekonometrika_kantor.py, OLS g_t pada g_{t-1}, ukuran, dan sisa potensi; R² kecil sehingga hanya pembanding), kesimpulan rentang dan searah bila selisih ≤ 15 poin; (12) peserta masuk dan keluar (anim-kantor-arus.js, hanya bila ada data keluar): air terjun aktif tahun lalu + peserta baru − keluar = aktif, segmen paling bocor, lalu versi target: peserta baru perlu dan tuas laju keluar turun 1 poin, plus proyeksi komponen sebagai pembanding; (13) analisa cabang (anim-kantor-analisa.js): segmen andalan BAU dan tercepat (segmen_real vs segmen_lalu), segmen dengan kekurangan terbesar (target − baseline segmen) dan sisa potensi, faktor X = (target − realisasi) ÷ (P50 − realisasi), wajar ≤ 1,5, berat ≤ 3, tanda tanya bila > 3 atau laju yang dibutuhkan pernah dicapai < 5% kantor-tahun. Semua kotak memakai kartu clay (`kartu` di ui/adegan.js); pemutar punya tombol layar penuh di pojok kanan atas. Izza minta istilah awam: kata galat diganti deviasi-error, kolam diganti potensi, tanpa kode internal. Efek suara (web/js/ui/bunyi.js, Web Audio tanpa file, bukan narasi): isyarat `l.bunyi(jenis)` di lini.js, dibunyikan pemutar hanya saat diputar; tombol speaker menyimpan pilihan di localStorage simtarget.suara. Titik uji per kantor dari /api/uji-kantor (simtarget/services/uji_kantor.py, kandidat dan aturan lolos sama dengan kantor_technical).

Bahasa dan tata letak animasi (audit 9 Desember 2026, karena animasi diputar untuk stakeholder): narasi ditulis seperti menjelaskan ke anak SD, tanpa kata pura-pura, malas, galat, jitu, bocor, tebakan, atau istilah uji mentah (p-value, Ljung-Box) di layar; alasan gagal rumus diterjemahkan ke bahasa sehari-hari (`sebab` di anim-uji-tes.js). Setiap bab inti ditutup kalimat "Intinya: …". Keterangan atas (`kepala` ket) dan label dibungkus otomatis sesuai lebar terukur (`bungkus` di adegan.js, paling banyak 2 baris untuk keterangan dan 3 baris per label; huruf mengecil bila masih kepanjangan). Teks berwarna diisi `color-mix(warna 52%, --ink)` agar kontrasnya minimal sekitar 4,4:1 di kartu putih; teks putih dibiarkan. Tempo: `l.bab(judul, true)` menandai bab informasi (riwayat data, pembulatan, pembanding peluang) yang diputar 0,65 kali durasi; ulangan yang banyak memakai `dinamis(n, dasar)` = dasar ÷ n (batas 0,35 sampai 1), jadi item ke-n makin cepat tanpa memotong dua item pertama.

Tombol "Unduh video" di pemutar (web/js/ui/rekam.js): animasi diputar dari awal pada kecepatan yang dipilih, setiap bingkai SVG disalin dengan gaya terhitung (hanya yang berbeda dari induknya), elemen bergerak disalin opacity/transform/stroke-dashoffset-nya, digambar ke kanvas 1920×1080, lalu direkam MediaRecorder (MP4 H.264 bila peramban mendukung, selain itu WebM) bersama efek suara dari `aliranSuara()` di bunyi.js. Huruf Nunito disematkan sebagai data URL dari Google Fonts karena SVG yang digambar sebagai gambar tidak boleh memuat file luar. Perekaman mengikuti jam dinding, jadi tab harus tetap terlihat; peramban memperlambat tab yang tersembunyi.

Baseline kantor bawaan sekarang `dasar=tren` (ramalan statistik per kantor yang disetarakan ke proyeksi nasional), bukan porsi realisasi. Pengguna menilai pembagian murni proporsional tanpa uji statistik terlalu malas; porsi realisasi tetap bisa dipilih.

Versi pertama merender video MP4 dengan Manim (Python); pengguna minta animasi langsung di HTML tanpa render video, jadi jalur Manim dihapus.

## Peserta masuk dan keluar (proyeksi komponen)

Sumber: `kantor_impala.xlsx` (tarikan query-impala 9 Des 2026, git-ignore, urutan pertama di `config/app.json` kantor_xlsx). Selain aktif Desember, file ini punya `sum(tk_keluar_jkk/jht/jpn)` per kantor, segmen, tahun 2022-2026 (`kantor_repo.KELUAR`, `panel_segmen`). Iuran dan Jakon tidak punya data keluar.

Rumus (simtarget/stats/komponen.py): peserta baru B_t = A_t − A_{t−1} + K_t (termasuk yang aktif kembali); laju keluar c_t = K_t ÷ (A_t + K_t), yaitu bagian yang keluar dari semua yang pernah aktif di tahun itu (tetap di bawah 100% walau BPU keluar-masuk). Proyeksi: c = rata-rata 3 tahun, B = tren garis lurus peserta baru; A_{t+1} = (A_t + B) × (1 − c). Peserta baru perlu untuk target dihitung balik dari rumus yang sama; tuas retensi = (A_t + B) × 1 poin. Backtest asal 2024 dan 2025, horizon 1-2, dibanding naive dan model nasional terpilih pada pasangan tahun yang sama (services/peserta.py `_model_sama`). Hasil 2027 TK JKK: komponen 47,51 juta (MAPE uji 2,9%) vs model terpilih 51,22 juta (2,8%); data baru 4 transisi sehingga komponen hanya pembanding, tidak menggantikan model. Tampil di panel "Peserta masuk dan keluar" halaman Target Nasional (web/js/nasional/peserta.js) dan bab 12 animasi kantor.

## Pop up kantor: semua program, segmen, dan skala usaha

Permintaan Izza 9 Des 2026: pop up kantor lebih besar dan dalam satu klik menampilkan target per program, per segmen, dan per skala. `/api/kantor-rinci` (services/kantor_rinci.py) menjalankan breakdown keempat indikator dengan pilihan halaman yang sama (kunci kantor per indikator ikut; model dan rumus hanya untuk indikator yang tampil) lalu mengambil baris kantor itu. Target per skala usaha belum ada di breakdown, jadi dibuat di sini: target PU kantor x porsi realisasi PU per `skala_usaha` tahun terakhir, dibulatkan sisa terbesar (jumlahnya tepat = target PU). Iuran tidak punya target per segmen, jadi target totalnya dibagi ke PU per skala, BPU, dan PMI. Kode skala 1 besar, 2 menengah, 3 kecil, 4 mikro, 5 non ASN (dikonfirmasi Izza 9 Des 2026). Tampilan (web/js/breakdown/kantor-rinci.js, css/page-kantor*.css, dialog kelas `kantor` lebar 1120px): kartu target semua program dengan batang realisasi terhadap target, matriks program x segmen (perlu naik dibanding realisasi, merah muda bila lebih berat dari programnya, plus pertumbuhan tahun lalu), batang komposisi skala per program, dan matriks skala x program (pertumbuhan tahun lalu hijau bila sudah secepat kenaikan yang diperlukan). Kunci kantor dan cara menghitung tetap ada di bawahnya (lipatan). Info bubble (web/js/breakdown/kantor-rinci-tip.js, `spark` di ui/tip.js) muncul saat kursor di kartu, sel segmen, sel atau batang skala: target, baseline dan tambahan dari gap (program dan segmen), porsi (skala), perlu naik, tumbuh tahun lalu, rata-rata tumbuh, realisasi tiap tahun, dan garis riwayat ke titik target. Elemen #tip dipindah ke dalam dialog selama pop up kantor terbuka karena dialog berada di lapisan atas.

## Halaman nasional: komposisi segmen dan skala, uji ringkas, tombol sumber

Permintaan Izza 9 Des 2026.
- Panel baru "Komposisi per segmen dan skala usaha" (web/js/nasional/komposisi.js, services/komposisi.py, payload `komposisi`): satu batang 100% per program agar porsi sebanding, pilihan target tahun simulasi atau realisasi terakhir, info bubble dengan angka dan garis riwayat. Realisasi segmen dan skala = jumlah semua kantor dari data kantor; Jakon dari LPP. Target segmen dari rencana nasional; iuran dibagi porsi realisasi segmen; target skala = target PU x porsi realisasi skala tahun terakhir (sama dengan pop up kantor).
- Tabel uji statistik diurutkan dari yang paling cocok (terpilih, lalu lolos, lalu sisanya; MAPE terkecil dulu), tampil 5 teratas dengan tombol tampilkan semua.
- Sumber angka riwayat dan catatan data pindah ke tombol di bilah atas; isinya muncul di pop up.
- Proyeksi komponen peserta (stats/komponen.py `pilih`): laju keluar dan peserta baru masing-masing punya tiga cara (angka terakhir, rata-rata 3 tahun, tren garis lurus); sembilan kombinasi diuji mundur pada pasangan tahun yang sama dan dipakai MAPE terkecil, lalu dipakai untuk setiap tahun sampai tahun simulasi (`jalur`). Titik uji baru 3 (data 2022-2026), jadi horizon di atas 2 tahun belum bisa diuji langsung.
