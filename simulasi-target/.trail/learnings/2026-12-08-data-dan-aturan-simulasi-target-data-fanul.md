---
title: "Data dan aturan simulasi target (data kantor per blth_proses, Jakon dipisah)"
author: Fanul
date: 2026-12-08
branch: main
cost: { minutes: 268, tokens: 5434147 }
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
- File kantor tidak memuat Jasa Konstruksi, jadi TK JKK nasional dipecah: tk_jkk = non-Jakon (dibagi ke kantor) dan jakon (seri sendiri, tetap nasional). Target ICK non-Jakon 54.729.381 (PPU+PBPU+PMI), Jakon 7.951.259, total KPJ 62.680.640.
- Seri nasional = LPP posisi Desember (data/seed/nasional_lpp.json, halaman sumber per angka) + total file kantor untuk tahun sesudah LPP terakhir (services/observasi.py), because user melarang angka tebakan.
- Iuran per kantor memakai tahun lengkap terakhir (kantor_tahun_iuran_lengkap = 2025) sampai user memastikan iuran blth_proses 2026-12 sudah setahun penuh.
- Uji greedy nasional berhenti di model pertama yang lolos lima gerbang (MAPE <= 5%, relatif naive < 1, Ljung-Box, Shapiro, bias), because user meminta uji satu per satu sampai cocok berdasarkan bukti. Uji per kantor (services/kantor_technical.py): naive, drift, linear, loglinear; backtest h=1 dari 2023; lolos bila MAPE <= 10% dan lebih baik dari naive; gagal semua = MAPE terendah.
- Baseline kantor punya dua dasar: porsi realisasi terakhir atau tren (proyeksi per kantor diskalakan ke proyeksi nasional). Pembulatan sisa terbesar menjaga jumlah kantor = target nasional.
- Proyeksi bersarang JKK >= JHT >= JP, because peserta JP pasti ikut JHT, JKK, JKM.
- CSS akar web/css disalin dari origin/main Dashboard-Sumber-Data, because user meminta tema persis sama.
- Data blth_proses 2026-12 diambil saat Desember masih berjalan (Izza: selisih sekitar satu bulan). TK aktif dipakai apa adanya sebagai posisi; iuran adalah arus sehingga 2026 (11 bulan) disetahunkan x 12/11, because tanpa itu iuran 2026 terbaca turun dari 2025.
- Tahun dari file kantor yang belum ada di LPP dirangkai ke level LPP tahun terakhir (nilai kantor x LPP/kantor tahun itu), because iuran file kantor sekitar 1,3% di bawah LPP dan tanpa rangkaian pertumbuhan 2026 terpotong.
- Izza mengizinkan unduh data makro publik dan meminta crawling untuk data lokal. Makro: WDI (realisasi), IMF WEO DataMapper (proyeksi 2026-2027), FRED + EIA STEO (Brent), Caldara-Iacoviello (GPR), BI-Rate dari bi.go.id. GPR dan BI-Rate 2027 tidak punya proyeksi resmi, jadi diisi asumsi tetap dan ditulis di kolom sumber.
- Data lokal per provinsi, bukan kab/kota: BPS hanya menyajikan tabel penduduk bekerja per provinsi di Tabel Statistik, dan tidak ada peta kantor ke kab/kota. Kantor dipetakan ke provinsi dari awalan kode + daftar pengecualian; enam provinsi Papua digabung (pemekaran 2023).
- Uji lokal = backtest pembagian kenaikan nasional aktual (asal 2023-2025) ke kantor, galat WAPE kenaikan; bobot lokal dipakai hanya bila lebih kecil dari porsi pada tahun asal yang sama. Hasil awal: TK JKK campuran porsi+potensi, iuran porsi x PDRB, JHT dan JP tetap porsi.
- Makro tanpa variabel terpilih tidak boleh diklaim lebih baik (model konstanta saja bukan makro).
- Izza meminta "tidak pakai local dulu": lapisan lokal dimatikan lewat saklar config, kode dan data provinsi tetap disimpan supaya bisa dinyalakan lagi tanpa crawling ulang.
- Izza meminta simulasi bisa sampai 2050 ("bebas"). Proyeksi teknikal dihitung sekali sampai tahun_maks dan dipotong per permintaan; target ICK hanya untuk 2027, tahun lain dari isian pengguna per tahun (localStorage, kunci per tahun; format lama tanpa tahun dibaca sebagai 2027).
- Angka proyeksi tidak dipangkas: model terpilih (misalnya ARIMA drift log pada TK JKK) memberi 549 juta di 2050, jauh di atas penduduk bekerja 147,7 juta. Aplikasi menampilkan peringatan, bukan mengarang plafon.
- Semua target TK memakai basis KPJ: P1.1 62.680.640 dan P2.1 sampai P2.4 (PPU 29.960.843, PBPU 23.268.538, Jakon 7.951.259, PMI 1.500.000), yang jumlahnya sama dengan P1.1. P1.2 berbasis NIK (51.246.030) tidak dipakai karena realisasi LPP dan data kantor dihitung per KPJ. Izza menegaskan basis KPJ (8 Des 2026); angka aplikasi memang sudah KPJ sejak awal, hanya labelnya yang diperjelas.
- Grafik timeline melukis target di setiap tahun: 2014-2025 dari kolom Target/RKAT tabel kepesertaan dan iuran LPP tahun yang sama, 2027 dari ICK, tahun proyeksi lain dari isian pengguna. Garis vertikal gap diberi label % dan nominal ringkas, warna dari token --up (di bawah target) dan --down.
- Izza menyediakan folder "ICK BADAN" (di ~/Documents/Claude/sumber data/) berisi dokumen ICK resmi. Target ICK penetapan DJSN sekarang diambil dari sana: 2023 (PPU 28.160.000, PBPU 7.650.000, Jakon 8.110.000), 2024 (PPU 32.571.711, PBPU 11.948.387, Jakon 9.000.000), 2025 KEP DJSN 04/2024 (PPU 36.143.110, PBPU 18.122.968, Jakon 10.473.626, JHT 20.299.415 + 1.269.056, JP 17.280.236), JP 2026 18.866.000, iuran 2018 dan 2019 dari self assessment pindaian.
- Izza: target RKAT dari LPP tidak diganti; ICK menambah titik. Grafik punya dua seri: ICK (utama, pink, label di tiap titik) dan RKAT (ungu kecil, label hanya di tahun tanpa ICK). Ini menggantikan catatan sebelumnya bahwa dokumen DJSN tidak tersedia.
- Izza: label % dan nominal di setiap titik terlalu ramai; angka gap cukup untuk tahun simulasi saja (target ICK vs proyeksi). Tahun lain hanya penanda target, angkanya lewat tooltip.
- Izza: grafik garis SVG tidak sesuai dasbor. Dasbor tidak punya grafik garis; grafik tahunannya batang clay (.bars/.col/.bar di css/chart.css). Timeline sekarang memakai itu: realisasi utuh, proyeksi berarsir dengan rentang 80%, target sebagai garis melintang (ICK pink, RKAT violet dari pasangan aksen).

In the code: web/js/nasional/chart.js, web/css/page-timeline.css.
Grafik timeline Target Nasional tetap grafik garis. Versi batang (gaya `.bars` dasbor) sempat dibuat lalu ditolak pengguna: "jangan diagram batang, betul diagram garis seperti semula namun warnanya sesuaikan".
Warnanya dari dasbor: pasangan aksen PASTEL indikator untuk garis, area bergradasi dan rentang proyeksi; bayangan clay feDropShadow ungu (#6e5abe, .22); makro oranye; target ICK titik merah muda PASTEL.pink; RKAT cincin abu var(--mut).
Angka gap (% dan nominal compact) hanya satu pill di tahun simulasi: target ICK atau isian pengguna dibanding proyeksi. Tahun lain cukup lewat tooltip; label di setiap titik dinilai terlalu ramai.
Izza minta titik ICK 2026 ditampilkan dari dokumen DJSN B 1907/032025. Penetapan DJSN 2026 untuk segmen PPU, PBPU, dan Jakon tidak ada di folder ICK BADAN (surat ICK 2027 hanya menyebut penetapan 2026 untuk JP 18.866.000 dan JHT/JKP PPU 22.475.000). Jadi dipakai target usulan ICK 2026 BPJS dari B 3054/052025 hal. PDF 22, revisi atas B 1907: PPU 32.125.473 (termasuk PMI) + PBPU 18.273.549 = TK JKK non-Jakon 50.399.022, Jakon 8.114.834, total 58.513.856. Sumbernya menyebut "usulan".
Izza minta setiap titik di satu tahun menampilkan informasi yang sama dan paling lengkap. Grafik timeline sekarang memakai satu kolom sorot per tahun (g.hit + rect.bg, gaya dasbor), dan semua titik di kolom itu berbagi tooltip yang memuat realisasi atau proyeksi dengan rentang 80%, pertumbuhan, target ICK dan RKAT, selisih, capaian, serta sumber.
Efek 3D "seperti di tema" dibuat dari pasangan aksen PASTEL saja: gradasi linear untuk garis, gradasi radial berkilap kiri atas untuk titik (meniru grads() dasbor), bayangan feDropShadow ungu, dan garis kilap putih tipis di atas garis.
Naskah akademik setiap model dan uji disimpan sebagai web/naskah/uji.json (bukan di JS) karena panjang dan batas 200 baris hanya berlaku untuk .js/.py/.css/.html/.yml. Tes test_naskah memastikan setiap kandidat di DAFTAR punya naskah.
Izza minta naskah uji statistik bisa dipahami orang awam dan ditulis ulang dengan skill humanizer dan no-ai-slop. Setiap naskah sekarang dimulai dengan bahasa sehari-hari (bagian awam, analogi, batas lulus dalam kalimat biasa), lalu "Yang perlu diingat", dan rumus serta rujukan dilipat di bagian teknis. Jangan memindahkan rumus kembali ke atas.
Di Breakdown, naskah selalu memuat simulasi angka satu kantor cabang: riwayat, rumus kantor dan ramalannya, porsi, baseline, bagian gap, target, dan pertumbuhan yang dibutuhkan. Kalau dibuka tanpa kantor tertentu, contohnya kantor teratas di tabel.
- Pengguna minta animasi Manim (repo iart-ai/manim-skills) supaya simulasi di pop up naskah lebih mudah dipahami. Video dirender di server saat tombol "Putar animasi" diklik, dari angka yang sama dengan API, lalu disimpan per hash data + isi berkas adegan.
- Manim dipasang di .venv-manim, bukan .venv server: dependensinya berat (pycairo, manimpango, numpy versi sendiri) dan aplikasi tetap jalan tanpanya (endpoint 503, tombol menampilkan pesan).
- Dua adegan saja: uji mundur nasional (dipakai untuk naskah rumus, greedy, MAPE, relatif naive, bias, rentang 80%) dan hitungan satu kantor. Rentang 80% hanya untuk rumus yang dipakai server; rumus lain cuma garis ramalannya.
- Izza menolak video hasil render: animasi harus langsung diputar di HTML. Jalur Manim (adegan Python, .venv-manim, /api/animasi/*, cache MP4) dihapus seluruhnya.
- Mesin kecil web/js/ui/panggung.js: adegan = fungsi async yang memanggil langkah (muncul, gambar, tumbuh, tunggu, ganti); tiap langkah satu Web Animation, sehingga jeda/lanjut/ulangi cukup pause/play/cancel. Gaya mengikuti Manim (langkah berurutan, keterangan berganti) dengan warna clay dasbor.
- Nasional butuh titik backtest per rumus yang tidak ada di payload, jadi ada endpoint JSON /api/uji-mundur. Breakdown tidak butuh endpoint: semua angka kantor sudah ada di baris payload.
- Animasi naskah tidak lagi berupa langkah async berurutan. Setiap adegan dicatat sebagai garis waktu deklaratif lalu dirakit menjadi Web Animations dengan durasi total sama, supaya pemutar ala YouTube (play/pause ikon, penggeser waktu, bab, kecepatan, putar ulang dengan layar dipudarkan) bisa melompat ke detik mana pun. Durasi tiap animasi mengikuti datanya.
- Animasi breakdown harus menunjukkan uji statistik per kantor (empat rumus diuji mundur, greedy sampai lolos) dan rekonsiliasi ke proyeksi nasional. Pengguna menolak penjelasan yang hanya proporsi ("cara paling malas").
- Baseline kantor bawaan diganti ke dasar=tren (ramalan per kantor disetarakan ke proyeksi nasional).
- Kolam potensi kabupaten/kota (sheet potensi, Pak Pram Cascading 2025) dipakai sebagai calon bobot gap di backtest lokal, bukan langsung menggantikan porsi. Untuk TK JKK menang rata-rata porsi dan sisa kolam (WAPE 82,0% lawan 87,6%); JHT dan JP tetap porsi.
- Metode bawaan breakdown jadi Potensi lokal dan lapisan_lokal dinyalakan lagi, karena pengguna menolak pembagian murni proporsional.
- Pembagian dua tingkat (kanwil menurut sisa kolam, lalu kantor menurut porsi) diuji sebagai calon sendiri; galatnya lebih besar dari porsi untuk TK JKK. Bila bobotnya aditif, dua tingkat sama saja dengan satu tingkat.
- Ketidakpastian target kantor dan kanwil diukur dengan Monte Carlo (2000 putaran, seed 2027): proyeksi nasional diacak dari rentang 80% modelnya, ramalan kantor diacak dari MAPE uji mundurnya. Peluang tercapai = bagian putaran yang hasil alaminya (tren tanpa usaha tambahan) menyentuh target resmi.
- Pengguna bisa memaksa model nasional lain dan rumus kantor lain untuk simulasi; model paksaan tetap diuji mundur dan dilaporkan lolos atau tidak.
- Izza (8 Des 2026): target yang dibagi ke kantor harus total P1.1 basis KPJ (62.680.640 untuk 2027), bukan TK JKK non-Jakon 54.729.381 saja. Ini menggantikan aturan lama bahwa Jakon tetap nasional.
- Data kantor tidak punya peserta Jakon, jadi target dan proyeksi Jakon nasional dibagi menurut porsi potensi Jakon kabupaten/kota yang dilayani kantor (POT_JAKON sheet potensi). Bila sheet tidak ada, cadangannya porsi realisasi non-Jakon.
- Izza minta algoritma hasil riset dikerjakan. Model nasional ditambah Theta (setelah Holt teredam) dan kombinasi Holt teredam + ARIMA(0,1,1) + Theta (paling akhir). Iuran berganti ke Theta, Jakon ke kombinasi; TK JKK, JHT, JP tetap.
- Baseline kantor sekarang bawaannya "uji": memilih porsi realisasi, porsi tren, atau rekonsiliasi MinT menurut WAPE pembagian pada tahun asal 2024 dan 2025. TK JKK memilih porsi realisasi (11,9% lawan tren 14,1%, MinT 14,5%).
Di file TK aktif per kantor, 670 baris tahun 2022 (BPU dan PMI, sekitar 4,06 juta TK) tidak punya skala_usaha. Ekspor komposisi memasukkannya ke kode 0 (bukan pemberi kerja), karena kode 0 memang hanya berisi BPU dan PMI dan segmen ini tidak punya pemberi kerja. Tanpa ini jumlah skala 2022 hanya 25,1 juta dari 29,1 juta TK aktif JKK dan grafik skala 2022 terlihat timpang.

Label kode skala 1 sampai 5 (Besar, Menengah, Kecil, Mikro, Non ASN) dicocokkan dengan LPP 2025 Tabel III.8 halaman PDF 126: PU Desember 2025 per kode selisih di bawah 0,1%.
Target nasional TK aktif tidak lagi satu angka per program. Tiap sel program×segmen bisa dikunci (bawaan = rincian ICK tahun ICK) atau dilepas. Dilepas berarti segmen memakai proyeksinya sendiri (proyeksi program × porsi segmen; cara porsi "porsi terakhir" atau "tren" dipilih uji mundur satu tahun), atau berbagi sisa bila total program dikunci.
Breakdown kantor dikerjakan per segmen: baseline kantor (bottom-up dari uji dasar) dipecah menurut campuran segmen kantor, lalu diseimbangkan RAS (Stone 1961) supaya baris = baseline kantor dan kolom = baseline nasional per segmen. Gap segmen (target top-down − baseline) dibagi dengan bobot w_k × campuran, lalu pembulatan Hamilton per segmen sehingga jumlah habis terbagi tanpa iterasi manual.
Kantor yang dikunci tetap; selisihnya dipikul kantor lain per segmen (carry). Untuk tk_jkk kunci kantor = total KPJ termasuk Jakon, jadi kunci non-Jakon = L − target Jakon kantor.
Izza setuju menambah kombinasi berbobot galat, kurva Gompertz dan logistik dengan plafon kolam potensi, serta MASE, Theil's U2, dan Diebold-Mariano. Kandidat baru diletakkan di akhir urutan greedy supaya pilihan yang sudah lolos tidak berubah; mereka hanya menentukan hasil bila tidak ada yang lolos sebelumnya atau bila dipaksa lewat pemilih model. MASE, Theil U, dan DM hanya kolom informasi: DM lemah dengan belasan titik uji dan literatur menyebut uji signifikansi tidak menambah akurasi pemilihan model.
Izza mengoreksi: soft-lock bukan di halaman breakdown per segmen, tetapi di tingkat nasional. Bila TK aktif total dikunci, program dan segmen yang tidak diisi menyesuaikan otomatis; breakdown, Monte Carlo, dan animasi mengikuti. Sel yang tidak disebut ikut ICK kecuali induknya diisi pengguna. Komposisi acuan = ICK di tahun ICK, proyeksi di tahun lain (pakai proyeksi di 2027 membuat JHT turun di bawah ICK saat TK total dinaikkan). Halaman breakdown hanya ringkasan + kunci kantor.
Seri kantor hanya 4 sampai 5 titik, jadi Ljung-Box, Shapiro, dan uji t bias per kantor tidak bisa. Pengganti: galat uji mundur semua kantor dikumpulkan per rumus, lalu bias (uji t) dan autokorelasi galat asal berurutan (Pearson lag 1) jadi gerbang. Rumus yang gagal tidak dihitung lolos di kantor mana pun. Kandidat ditambah theta dan dua rumus partial pooling (laju kanwil, laju semua kantor) karena Holt, ARIMA, dan kurva S butuh 6 sampai 8 titik.
- Izza minta pembanding algoritma peluang. Dipakai tiga pembanding di samping Monte Carlo normal: rumus z (tanpa ulangan), bootstrap deviasi-error backtest historis, dan ekonometrika panel laju tumbuh kantor. Kesimpulan "searah" bila selisih tertinggi dan terendah paling banyak 15 poin.
- Faktor X = (target − realisasi) ÷ (P50 Monte Carlo − realisasi). Wajar bila ≤ 1,5, berat bila ≤ 3, tanda tanya bila > 3 atau laju yang dibutuhkan pernah dicapai kurang dari 5% kantor-tahun di panel. Bila P50 tidak di atas realisasi, faktor X tidak dihitung dan kenaikan dianggap harus dari usaha tambahan.
- Bab 5 dan 6 memakai angka efektif per segmen (alokasi_gap ÷ gap, segmen_mentah dari bagi_segmen), karena gap dibagi per segmen dengan bobot × campuran segmen kantor; rumus lama baseline × porsi + gap × bobot tidak sama dengan hasil sebenarnya dan membuat lompatan pembulatan terlihat besar.
- Izza (9 Des 2026): TK Jakon sebelum 2021 dicatat open polis (per proyek), baru 2021 ke atas per individu. Angka 2014-2020 tidak sebanding, jadi model, backtest, skenario, dan Monte Carlo memakai 2021 ke atas saja. Grafik tetap menampilkan semua tahun dengan arsir kuning "Open polis: tidak dipakai proyeksi".
- Dipilih memotong seri, bukan dummy patahan, karena hasilnya hampir sama dan lebih mudah dijelaskan.
- Data kantor query-impala (9 Des 2026) punya peserta keluar per kantor, segmen, tahun 2022-2026. Peserta baru tersirat = aktif − aktif tahun lalu + keluar.
- Laju keluar = keluar ÷ (aktif + keluar), bukan keluar ÷ aktif tahun lalu. BPU keluar-masuk berkali-kali dalam setahun sehingga keluar ÷ aktif awal bisa mendekati 60%; penyebut aktif + keluar tetap di bawah 100% dan bisa dibaca "dari semua yang pernah aktif".
- Proyeksi komponen (laju rata-rata 3 tahun, peserta baru tren garis lurus) hanya pembanding di panel nasional dan bab animasi kantor. Backtest baru 3 pasang tahun; MAPE setara model terpilih (2,9% vs 2,8%) tapi angka 2027 jauh lebih rendah (47,5 vs 51,2 juta TK JKK), jadi tidak dipakai menggantikan model sampai Izza memutuskan.
- Izza (9 Des 2026) memilih review statistik bagian 1 dan 2 sesuai rekomendasi. Ini menggantikan aturan lama "berhenti di model pertama yang lolos" dan "fallback bukan naive".
- Semua kandidat diuji; dipakai MAPE backtest terendah di antara yang lolos. Batas MAPE nasional 15% (dulu 5%). Gerbang nilai tambah memakai Theil U < 1 (dulu relatif naive). Fallback bila tak ada yang lolos: MAPE terendah termasuk naive, sehingga Jakon 2021+ memakai naive 7,05 juta.
- Rentang 80% conformal: kuantil peringkat ceil((n+1)x0,8) |deviasi-error persen| per horizon, maksimum sampai horizon itu supaya pita tidak menyempit, x akar(h/2) setelah 2 tahun.
- Informasi saja: sMAPE, WAPE, hit rate arah, cakupan leave-one-out (conformal vs normal), Winkler, Chow 2020/2021.
- Pop up kantor memuat semua program sekaligus lewat endpoint rincian kantor yang menjalankan breakdown keempat indikator (cepat setelah cache hangat, sekitar 0,1 detik).
- Target per skala usaha dibuat dari target PU kantor x porsi realisasi PU per skala tahun terakhir, dibulatkan sisa terbesar. Karena proporsional, kenaikan yang diperlukan sama untuk semua skala; yang dibandingkan adalah pertumbuhan tahun lalu tiap skala.
- Izza mengonfirmasi (9 Des 2026) arti kode skala_usaha di data kantor query-impala: 1 besar, 2 menengah, 3 kecil, 4 mikro, 5 non ASN. Label di pop up kantor tidak lagi disebut dugaan. BPU dan TKI memakai skala 0.
In the code: simtarget/services/kantor_rinci.py SKALA.
- Izza bertanya apakah proyeksi peserta keluar 2027 ke atas diuji statistik, bukan cara naif. Sekarang laju keluar dan peserta baru masing-masing punya tiga cara (angka terakhir, rata-rata 3 tahun, tren garis lurus, laju dibatasi 0 sampai 95%); sembilan kombinasi diuji mundur dan dipakai MAPE terkecil (seri: bawaan rata-rata 3 tahun untuk laju dan tren untuk peserta baru).
- Izza (9 Des 2026): animasi diputar di depan stakeholder, jadi narasi harus bisa dipahami anak SD. Kata pura-pura, malas, galat, jitu, bocor, tebakan dihapus; istilah uji mentah (p-value, Ljung-Box) tidak tampil di layar, alasan gagal diterjemahkan ke bahasa sehari-hari. Setiap bab inti ditutup "Intinya: …".
- Bab yang sifatnya informasi (FYI) diputar lebih cepat: `l.bab(judul, true)` memberi tempo 0,65. Ulangan banyak memakai `dinamis(n)` supaya makin cepat.
- Tombol unduh video merekam kanvas yang digambar ulang dari SVG tiap bingkai (MediaRecorder, MP4 bila bisa). Dipilih karena tanpa pustaka tambahan dan tanpa server.
Tombol Unduh video membuat MP4 dengan menggeser animasi ke setiap detik bingkai (30 fps) lalu mengodekannya dengan WebCodecs; efek suara dirender di OfflineAudioContext pada detik yang sama dan digabung mp4-muxer. Waktu dihitung, bukan diukur, jadi suara dan gambar tidak bisa bergeser dan tab boleh tersembunyi.
Gap nasional bisa dibagi ke kanwil dulu menurut salah satu dari enam skenario (ukuran, kenaikan lalu, sisa potensi, campuran, dua varian Jabodetabek satu potensi). Skenario dipilih otomatis lewat uji mundur WAPE atau manual, karena satu skenario saja bisa salah arah: potensi domisili membuat Jawa Barat tampak longgar padahal pekerjanya bekerja di Jakarta. Setelah itu gap dibagi ke kantor di dalam kanwil dan diperiksa dari bawah terhadap potensi kantor. Metode ini ditawarkan sebagai pilihan, tidak menjadi bawaan, because mengubahnya menggeser angka resmi.
Tiga cara menebak komposisi segmen dan skala usaha diuji mundur (tahun terakhir, rata-rata tiga tahun, tren). Komposisi tahun terakhir kantor tetap dipakai untuk membagi target, because per kantor galatnya terkecil di JKK segmen (15,1% lawan 16,0% tren), JKK skala (16,0% lawan 17,5%), JP, JHT skala, dan iuran skala.
Kanwil diperlakukan sama seperti cabang, because Izza menunjuk bahwa perlakuannya sama: seri kanwil (jumlah kantornya) diramal dengan rumus kandidat cabang, diuji mundur, diuji gabungan per rumus (bias dan autokorelasi sebagai gerbang), lalu greedy. Hasilnya tiga skenario porsi baru yang ikut diuji mundur bersama enam skenario lain.
Peluang bila ada tahun bencana (ekor kiri) atau durian runtuh (ekor kanan) dihitung dengan campuran rezim berlompatan acak, bukan lonceng normal. Peluang dan dampak kejadian dibaca dari laju tumbuh tahunan nasional (menyimpang lebih dari 1,5 simpangan robust dari median), because aturan proyek melarang mengarang angka dan seri nasional cuma belasan tahun.
Izza menetapkan setiap program non-negotiable dibedah per segmen, jadi iuran kini dibagi ke PPU, PBPU, PMI seperti program lain dan tidak lagi satu sel Total. Skala usaha tetap turunan dari target PPU, dan program dihitung langsung dari total (skala dulu tidak lebih akurat pada uji mundur kantor), because ketiganya diminta selaras di semua halaman.
Kerangka lima lapis dari chat Gemini dipakai untuk diagnosis kantor, tetapi hanya lapis yang punya data yang diukur: L1 (kolam potensi, pasar kerja provinsi) dan L5 (aktif, keluar, peserta baru). L3 dan L4 digabung lewat laju peserta baru, L2 tidak diukur dan dicatat di tak_tersedia. Ambang lapis terikat memakai persentil data sendiri (churn p75, akuisisi p25), bukan angka dari Gemini. Kantor dengan aktif melebihi kolam diberi label DATA, tidak didiagnosis; kolam Jabodetabek bersama tidak dipakai lagi karena sudah ditolak.

## Watch out
- Definisi iuran berubah di 2020 (penerimaan ke pendapatan) dan 2025 (PSAK 117).
- Kantor yang tidak ada di kantor_master.json masuk kanwil "Belum dipetakan".
- Hapus entri kantor_iuran_bulan setelah data Desember lengkap, kalau tidak iuran akan terlalu besar 1/11.

In the code: config/app.json kantor_iuran_bulan {"2026": 11}; simtarget/infra/kantor_repo.py panel(); simtarget/services/observasi.py seri().
- Atribut hidden tidak menyembunyikan .clay.panel karena CSS tema memberi display flex; panel disembunyikan dengan style.display.

In the code: config/app.json "lapisan_lokal": false; breakdown.metode_aktif(); web/js/breakdown/lokal.js.
- Model tren jangka pendek tidak cocok untuk 20+ tahun; kalau user butuh angka 2050 yang masuk akal, perlu model jenuh (logistik dengan plafon penduduk bekerja/proyeksi penduduk) yang diuji ulang dengan backtest.
- Lapisan makro berhenti di 2027 karena proyeksi IMF/EIA hanya sampai situ.
- Browser menyimpan JS lama; server sekarang mengirim Cache-Control no-cache untuk file statis.

In the code: config/app.json tahun_maks; national.tahun_sah(); web/js/core/api.js overrides(tahun); web/js/ui/tahun.js.
- Tidak semua tahun punya target: JHT/JP kosong untuk 2017 dan 2022-2025 (LPP menulis N/A); JP 2026 (18.866.000) dari dokumen ICK 2027 hal. PDF 16.
- Target 2016 dan 2015 TK JKK = target PU JKK + BPU; Jakon punya baris target sendiri.

In the code: data/seed/target_riwayat.json, simtarget/services/national.py target_seri, web/js/nasional/targets.js, tests/test_target_seri.py. Halaman PDF LPP ada di ~/Documents/Claude/sumber data/.
- ICK 2025 diturunkan Rapat Tingkat Menteri Nov 2024 ke 57.556.168; angka itu sama dengan RKAT LPP 2025, jadi tampil sebagai titik RKAT. Seri ICK memakai KEP DJSN 04/2024.
- ICK 2021 dan 2022 memakai persen cakupan, bukan jumlah peserta; ICK 2018 dan 2019 hanya total TK aktif dan iuran. Usulan BPJS (misalnya usulan ICK 2026 58.513.856, Renstra 70 juta) bukan target penetapan dan tidak dipakai.

In the code: data/seed/ick_riwayat.json, national.ick_seri, web/js/nasional/targets.js.
Pill gap di tepi kanan harus dijepit ke [L, W-R] supaya tidak terpotong.

In the code: web/js/nasional/chart.js renderChart, web/js/nasional/targets.js markSvg dan gapSvg.
JHT 2026 belum diisi: kalimat "kenaikan dibandingkan target tahun 2026 lalu yang sebesar 1.249.239" untuk JHT PBPU ambigu (selisih atau target), jadi total JHT 2026 tidak bisa dihitung pasti.

In the code: data/seed/ick_riwayat.json seri tk_jkk/jakon "2026"; tests/test_target_seri.py test_ick_2026_usulan_bpjs.
Statsmodels ARIMA dengan trend="t" dan d=1 adalah regresi dengan galat ARIMA: drift δ adalah rata-rata pertumbuhan langsung, bukan c/(1−φ). Naskah ARIMA ditulis dalam bentuk itu.
Bila model, gerbang, atau konfigurasi uji berubah, perbarui naskahnya juga.

In the code: web/js/nasional/chart.js dan chart-tip.js, web/js/ui/clay.js, web/js/nasional/paket.js, web/js/ui/naskah.js, nasional/naskah-hasil.js, breakdown/naskah-hasil.js, tests/test_naskah.py.
Simulasi kantor butuh proyeksi_kantor dan porsi_dasar di payload breakdown; tes test_breakdown_memuat_angka_untuk_simulasi_per_kantor menjaganya.

In the code: web/naskah/uji.json (awam, catatan, teknis), web/js/ui/naskah.js, nasional/naskah-hasil.js, breakdown/naskah-hasil.js, simtarget/services/breakdown.py.
- Angka di adegan tidak boleh dihitung ulang dengan cara lain: data_nasional memakai backtest.jalankan dan technical.proyeksi, data_kantor memakai baris breakdown.hitung yang sama dengan tabel.
- Ubah gaya.py atau berkas adegan = semua video lama tidak terpakai lagi (kunci hash berubah); data/cache/animasi boleh dihapus kapan saja.

In the code: animasi/gaya.py, animasi/uji_mundur.py, animasi/hitung_kantor.py, simtarget/services/animasi.py, /api/animasi/nasional dan /api/animasi/kantor di simtarget/api/app.py, web/js/ui/animasi.js, scripts/pasang_manim.sh.
- Elemen yang dimunculkan dengan muncul() berakhir opacity 1 (commitStyles); transparansi permanen harus lewat fill-opacity/stroke-opacity, bukan opacity.
- CSS ".pg text:not([fill])" memberi warna tinta; teks berwarna harus pakai atribut fill.

In the code: web/js/ui/panggung.js, web/js/ui/adegan.js, web/js/ui/animasi.js (daftarAdegan), web/js/nasional/anim-uji.js, web/js/breakdown/anim-kantor.js, simtarget/services/uji_mundur.py.
- Lini.muncul mengakhiri opacity di 1; untuk elemen transparan permanen pakai fill-opacity atau stroke-opacity.
- Wadah yang disembunyikan lalu dimunculkan lagi butuh penanda agar opacity awalnya tidak jadi 0 sejak detik nol.
- Jumlah kantor di teks animasi dihitung dari kantor dengan target > 0 (316), bukan semua kode (331).

In the code: web/js/ui/lini.js, web/js/ui/pemutar.js, web/js/breakdown/anim-kantor-bagi.js, /api/uji-kantor.
- Cakupan DKI 767% dan Banten 106%: peserta dicatat menurut alamat pemberi kerja, potensi menurut tempat tinggal pekerja. Sisa kolam murni memberi DKI nol gap.
- Kode kantor angka (Maluku, Papua) di sheet tertulis 0, 2, 101; ditulis ulang tiga digit. Baris kode 905 (Kanwil Jateng & DIY) bernilai kosong.
- Data potensi internal, disimpan di data/eksternal/raw (tidak ikut git); tesnya dilewati bila file tidak ada.
- Tahun data potensi tidak tertulis di sheet, jadi backtest dari 2023 memakai satu potret yang sama.

In the code: simtarget/services/kolam.py, simtarget/infra/external_repo.kolam, config/app.json lapisan_lokal.
- Galat antarkantor dianggap saling bebas, jadi rentang kanwil cenderung terlalu sempit.

In the code: simtarget/services/monte_carlo.py, simtarget/services/skenario.py, kolam_jabo di simtarget/services/kolam.py, /api/monte-carlo dan parameter model/rumus di simtarget/api/app.py.
- Bagian Jakon belum diuji mundur dan tidak ikut Monte Carlo; kalau ada data realisasi Jakon per kantor, ganti bobotnya dengan uji yang sama seperti non-Jakon.

In the code: simtarget/services/jakon.py, kolom target_jakon dan target_total di simtarget/services/breakdown.py, tests/test_kolam.py test_jakon_ikut_dibagi_sampai_total_kpj.
- Izza pernah menolak porsi realisasi sebagai "cara malas". Sekarang porsi realisasi bisa terpilih untuk TK JKK karena menang uji mundur; jelaskan itu bila Izza bertanya.

In the code: simtarget/stats/candidates.py (_theta, _kombinasi), simtarget/services/mint.py, _porsi_dasar di simtarget/services/breakdown.py, panel Uji dasar baseline kantor di web/js/breakdown/lokal.js.
Baris PU tanpa kode skala tetap tidak dihitung di skala (saat ini 0 baris). Catatan di data.json menyebut jumlahnya.

In the code: scripts/ekspor_komposisi.py bangun(); output dipakai analisa/komposisi-tk/data.json di repo Dashboard-Sumber-Data.
Animasi lama menampilkan target non-Jakon (54,73 juta) sehingga pengguna mengira total tidak 62,68 juta. Bab 8 "Total KPJ per segmen" sekarang menunjukkan jumlah semua segmen + Jakon dan cek habis terbagi.
Kunci disimpan di localStorage per tahun; parameter API `kunci` (JSON) di /api/breakdown dan /api/monte-carlo.

In the code: simtarget/services/segmen.py, simtarget/services/bagi_segmen.py, simtarget/services/breakdown.py, web/js/breakdown/kunci.js, web/js/breakdown/anim-kantor-segmen.js, tests/test_kunci.py
Plafon kurva S dititipkan lewat ContextVar (stats/plafon.py). Setiap layanan baru yang memanggil fit model nasional harus membungkusnya dengan plafon.pakai(kolam.nasional(key)), kalau tidak kurva S menaksir plafonnya sendiri dan hasilnya beda dengan tabel uji.
Jakon gagal dicocokkan kurva S karena realisasi 2017 sampai 2019 (sampai 11,28 juta) melewati potensi Jakon di sheet (7,76 juta). Tahun data potensi belum dipastikan Izza.

In the code: simtarget/stats/kandidat_tambahan.py, simtarget/stats/plafon.py, simtarget/stats/backtest.py (_dm, theil_u, mase), simtarget/services/kolam.py (nasional), web/naskah/uji.json
Pembulatan harus di tingkat nasional (Hamilton) supaya TK total 70.000.000 tetap utuh setelah dibagi ke non-Jakon dan Jakon. Kunci lama tk_jkk._total (non-Jakon) masih dibaca. Target nasional tahun non-ICK tetap None bila tidak ada yang dikunci.

In the code: simtarget/services/kunci_nasional.py, simtarget/services/national.py (rencana, target, gap, total), web/js/nasional/kunci.js, web/js/ui/kunci-ui.js, tests/test_kunci_nasional.py
Iuran: semua rumus gagal autokorelasi (drift r = -0,84) karena iuran kantor melonjak sekali lalu kembali. Bukan dari anualisasi 2026: jumlah semua kantor tumbuh mulus. Hasilnya semua kantor iuran memakai MAPE terendah.

In the code: simtarget/stats/kandidat_kantor.py, simtarget/stats/uji_gabungan.py, simtarget/services/kantor_technical.py _semua/_lolos/_pilih; config/app.json uji_kantor bias_min, autokorelasi_min.
- Ekonometrika panel R² sekitar 0,05 (TK JKK); hanya dipakai sebagai rambu, teks animasi menyebut ini.

In the code: web/js/breakdown/anim-kantor-banding.js, anim-kantor-analisa.js (WAJAR, BERAT), anim-kantor-bulat.js, simtarget/services/peluang_banding.py, simtarget/stats/ekonometrika_kantor.py, simtarget/services/ilustrasi.py.
- Penggantian kata galat menjadi deviasi-error (commit a0dc0c5) juga mengubah satu nama variabel JS (`const galat` di animasi uji mundur nasional) menjadi `const deviasi-error`. Itu SyntaxError, sehingga seluruh halaman Target Nasional berhenti di "Memuat dan menguji model…" tanpa error di log server (yang terlihat hanya 304 untuk file JS). Ditemukan 2026-12-09 dari laporan Izza.
- Setelah mengganti istilah di banyak file, jalankan scripts/cek_js.sh (node --check semua modul) selain pytest; pytest tidak menyentuh JS.

In the code: web/js/nasional/anim-uji-bt.js baris 43, scripts/cek_js.sh.
- Data Jakon tinggal 5 titik: tidak ada model yang lolos (dipakai drift), kurva S tidak bisa diuji mundur (min_n 5), rentang 80% lebih lebar.
- Kegagalan kurva S Jakon dulu (realisasi melewati potensi) berasal dari angka open polis 2017-2019.

In the code: data/seed/nasional_lpp.json (jakon.mulai_model, jakon.patahan), simtarget/services/observasi.py (seri vs lengkap), simtarget/infra/seed_repo.py patahan(), web/js/nasional/chart.js arsir().
- Asumsi: kolom keluar = jumlah keluar Jan-Des tahun itu. Belum dikonfirmasi Izza.
- Desember 2026 di file ini tarikan lebih baru (TK JKK 45,18 juta vs 45,07 juta file lama).
In the code: simtarget/stats/komponen.py, simtarget/services/peserta.py, kantor_repo.KELUAR/panel_segmen, web/js/nasional/peserta.js, web/js/breakdown/anim-kantor-arus.js.
- Pita conformal lebih lebar dari pita normal lama karena per horizon hanya 6-7 titik, kuantilnya sering = meleset terbesar.
In the code: simtarget/stats/greedy.py (pilih, lebar, pita), simtarget/stats/uji_info.py, config/app.json uji.mape_maks, web/naskah/uji.json greedy/rentang80/cakupan/chow.
- Kode skala_usaha 1-5 dinamai besar, menengah, kecil, mikro, non ASN dari dugaan (rata-rata peserta per pemberi kerja dan LPP 2025 Tabel III.8). Tanyakan Izza sebelum dipakai di laporan.
In the code: simtarget/services/kantor_rinci.py (SKALA, _skala), /api/kantor-rinci di simtarget/api/app.py, web/js/breakdown/kantor-rinci.js.
- Data kantor baru 2022-2026, jadi uji mundurnya hanya 3 pasang tahun dan horizon 3 tahun ke atas tidak teruji. Jangan klaim cara terpilih pasti lebih baik; selisih MAPE antarcara kecil.
In the code: simtarget/stats/komponen.py (CARA_LAJU, CARA_BARU, pilih), simtarget/services/peserta.py ringkas.
- Perekaman mengikuti jam dinding: kalau tab disembunyikan, requestAnimationFrame melambat dan video patah-patah.
- Warna teks dari pasangan aksen pastel terlalu pucat di kartu putih; lini.teks mencampur 52% warna dengan --ink. Teks putih dikecualikan.

In the code: web/js/ui/rekam.js, web/js/ui/lini.js (tempo, bab, teks), web/js/ui/adegan.js (dinamis, bungkus), web/js/ui/bunyi.js (aliranSuara).
- Satu bingkai yang keadaannya sama dengan sebelumnya tidak digambar ulang; tanda keadaan dari opacity/transform/stroke-dashoffset semua elemen bergerak. Properti animasi baru di lini harus ditambahkan ke GERAK di rekam-bingkai.js.
- Ukuran uji 9 Des 2026: animasi kantor 250 detik pada 2x selesai sekitar 190 detik, 30 MB, selisih bunyi bab dengan gambar di bawah 60 ms dan tetap dari awal sampai akhir (itu waktu naik amplop desir).

In the code: web/js/ui/rekam.js, web/js/ui/rekam-bingkai.js, jadwalkan/rekamSuara di web/js/ui/bunyi.js.
Kantor DKI dan Banten tidak dibatasi potensi, because peserta dicatat di alamat pemberi kerja sedangkan potensi menurut domisili pekerja (DKI 768% dari potensinya).
In the code: simtarget/services/skenario_kanwil.py, simtarget/services/iterasi_kanwil.py, breakdown.hitung(metode="kanwil").
JHT segmen sedikit lebih baik dengan tren (2,1% lawan 2,4%), selisih kecil dan belum dipakai. Metode breakdown bawaan jadi "Per kanwil dulu" atas permintaan Izza.
In the code: simtarget/services/uji_porsi.py, /api/uji-porsi.
Batas titik uji gabungan kanwil 10 (bukan 30 seperti kantor), because hanya ada sebelas kanwil dan dengan 30 semua rumus otomatis gagal. Pada tahun asal lampau dipakai greedy tanpa gerbang gabungan, seperti uji dasar baseline cabang. TK JKK: proyeksi + potensi 40,6% hampir sama dengan porsi + potensi 40,6%; proyeksi saja 46,7%.
In the code: simtarget/services/proyeksi_kanwil.py.
Pemindahan kelebihan di pemeriksaan dari bawah memakai bobot, tanpa undian; yang perlu manual adalah kantor yang baseline-nya sudah di atas potensi. Kata forecast/forecasting dipakai di seluruh narasi, bukan ramalan, atas permintaan Izza.
In the code: simtarget/services/kejadian_langka.py, simtarget/services/pindah_kanwil.py, simtarget/services/rinci_kanwil.py.
JP memang hanya PPU: data kantor mencatat BPU dan TKI untuk JP sebesar nol, jadi itu bukan segmen yang hilang. Iuran besarnya 1e14, sehingga pembulatan segmen harus sisa terbesar terhadap jumlah total (bagi_segmen), otherwise jumlah target kantor meleset satu rupiah dari target nasional. Peringatan trail check pada docs/ARSITEKTUR.md baris 106 soal "tahun lalu web" salah tangkap karena kata "tahun lalu" saja.
In the code: simtarget/services/segmen.py (PROGRAM iuran), simtarget/services/bagi_segmen.py, simtarget/services/program_kanwil.py.
trail check menandai kalimat di docs/ARSITEKTUR.md sebagai konflik palsu (kecocokan frasa umum), isinya tidak membawa balik API BPS.

In the code: simtarget/services/analisa_layer.py, docs/ANALISA_LAYER.md, scripts/bangun_provinsi.py.

## Tried and ruled out
- Mengubah User-Agent skrip agar IMF tidak menolak (403): ditolak; JSON IMF diambil sekali lewat curl biasa dan disimpan di raw/.
- API webapi.bps.go.id: butuh kunci akun; tabel diambil lewat browser dan disalin ke raw/bps_*.txt.

In the code: scripts/unduh_makro.py, scripts/petakan_provinsi.py, scripts/bangun_provinsi.py, simtarget/services/lokal.py, data/eksternal/.
- Mencari Keputusan DJSN tahun-tahun lalu di web: tidak ada teks per program yang bisa dikutip. Tabel LPP lebih lengkap dan punya halaman yang bisa dirujuk.
Kolom "Renstra Badan" (70.000.000) yang di B 1907 berada di bawah judul Usulan ICK 2026 tidak dipakai, karena termasuk PBI dan tidak sebanding dengan realisasi KPJ. Target RPJMN 2026 (46.908.064) juga tidak dipakai.
- MathTex/Tex: BasicTeX di laptop ini tidak punya standalone.cls, jadi render gagal. Semua teks memakai Text (Pango, font Avenir Next), tidak butuh LaTeX.
- Teori chaos (eksponen Lyapunov, atraktor): 13 titik tahunan nasional dan 5 titik per kantor terlalu sedikit. Jangan ditawarkan lagi tanpa data bulanan per kantor yang panjang.
- Kolam potensi Jabodetabek sebagai satu kolam bersama: cakupan tetap 211% (11,78 juta peserta lawan 5,59 juta kolam), WAPE 82,4% lawan 82,0% kolam_campuran. Kelebihan cakupan DKI datang dari pemberi kerja seluruh Indonesia yang mendaftar di kantor pusatnya, bukan dari komuter Bodetabek.
- MinT dengan kovarians penuh atau shrinkage: seri kantor hanya 4 sampai 5 titik, jadi W dibuat diagonal dari MAPE uji mundur.
Gerbang gabungan dengan p-value saja: dengan ratusan titik semua rumus ditolak dan hampir semua kantor jatuh ke naive. Sekarang gagal hanya bila p <= 0,05 dan |MPE| >= 2% atau |r| >= 0,2. Fallback bila tidak ada yang lolos adalah MAPE terendah di antara semua kandidat, bukan naive.
- Pilihan greedy murni dengan batas 15% akan memilih drift untuk TK JKK (47,69 juta); ditolak, karena yang paling akurat (arimax_covid 51,22 juta) tetap lolos.
- LOOCV, Giacomini-White, ADF/KPSS/PP, ARCH-LM: titik terlalu sedikit. Winsorizing 2020-2021: dummy pandemi sudah ada.
- Menulis semua gaya terhitung ke setiap elemen salinan: SVG per bingkai jadi terlalu besar, rekaman ~16 fps. Menulis hanya yang berbeda dari induk, menyematkan file huruf yang sama sekali saja, dan menyembunyikan elemen ber-opacity 0 menaikkan ke ~21 fps di panel tersembunyi.
- MediaRecorder + canvas.captureStream real time: gambar SVG ke kanvas butuh 40 sampai 60 ms per bingkai pada adegan padat, jadi bingkai jadi 15 fps tidak rata dan suara (dibunyikan per bingkai animasi) bergeser dari gambar. Izza melaporkan suara dan film tidak sinkron.
- HyperFrames atau GSAP: keduanya merender HTML lewat Chrome tanpa layar + FFmpeg di server (Node). Lini kita sudah bisa digeser ke detik mana pun (Web Animations API, yang juga salah satu adaptor HyperFrames), jadi keuntungannya hanya cara render bingkai demi bingkai, yang sekarang sudah ada di peramban tanpa ketergantungan baru.
Memindahkan semua kelebihan di atas potensi tanpa membedakan asalnya, because sebagian kantor baseline-nya sendiri sudah di atas potensi, jadi tidak ada gap yang bisa dipindah dan iterasi tidak pernah selesai. Sekarang hanya bagian gap yang dipindah, sisanya dilaporkan sebagai daftar tinjauan.
Skew-normal, skew-t, dan teori nilai ekstrem (GPD) tidak dipakai, because butuh puluhan kejadian ekor sedangkan hanya ada satu bencana dan satu atau dua durian runtuh. Bootstrap historis tetap jadi pembanding saja, otherwise kejadian yang belum pernah terjadi tidak pernah muncul.
Angka simulasi Gemini (43 juta aktif, plafon retensi 55 sampai 58 persen) tidak dipakai sebagai masukan, hanya dibandingkan. Rasio upah/UMP provinsi tidak berkorelasi dengan churn kantor (rho 0,09 PU, 0,13 BPU). Tabel BPS pendapatan informal dan kemiskinan per provinsi gagal dimuat, tidak diambil.
