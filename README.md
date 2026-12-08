# Simulasi Target BPJS Ketenagakerjaan

Aplikasi lokal untuk menyimulasikan target 2027 (TK aktif, TK per program, iuran), menguji model statistik secara greedy, mengukur gap terhadap target ICK dari DJSN, lalu membagi habis gap itu ke seluruh kantor cabang. Tampilan mengikuti [Dashboard-Sumber-Data](https://github.com/fanul/Dashboard-Sumber-Data). Bukan publikasi resmi BPJS Ketenagakerjaan.

## Menjalankan

macOS atau Linux:

```bash
./start.sh
```

Windows: klik ganda `start.bat`.

Skrip membuat `.venv`, memasang paket dari `requirements.txt`, lalu membuka http://localhost:8765. Butuh Python 3.11 atau lebih baru.

## Halaman

1. **Target Nasional** (`/`): riwayat LPP 2014 sampai 2025, proyeksi teknikal 2026 sampai 2027, tabel uji statistik greedy, gap terhadap ICK 2027, komposisi program (JKK >= JHT >= JP), dan lapisan makro/geopolitik.
2. **Breakdown Target** (`/breakdown.html`): target nasional dibagi ke 331 kode kantor; jumlah target kantor selalu sama persis dengan target nasional.

Tahun simulasi bisa dipilih dari 2027 sampai 2050 (atur `tahun_maks` di `config/app.json`). Target ICK hanya untuk 2027; untuk tahun lain isi target per indikator di halaman Target Nasional.

### Animasi (opsional)

Tombol "Putar animasi" di pop up naskah membuat video penjelasan dengan [Manim](https://www.manim.community/). Pasang sekali:

```bash
brew install ffmpeg cairo pango pkg-config   # macOS
scripts/pasang_manim.sh
```

Manim dipasang di `.venv-manim`, terpisah dari `.venv`. LaTeX tidak perlu. Video pertama untuk setiap kombinasi angka dirender sekitar 10 sampai 15 detik, lalu disimpan di `data/cache/animasi`.

## Data

| File | Isi | Ikut git |
|---|---|---|
| `data/seed/nasional_lpp.json` | Seri nasional TK JKK non-Jakon, Jakon, JHT, JP, dan iuran, dengan halaman LPP sumbernya | ya |
| `data/seed/ick_2027.json` | Target ICK 2027 (Keputusan DJSN 06/2026), basis KPJ | ya |
| `data/seed/target_riwayat.json` | Target/RKAT tahunan 2014 sampai 2025 dari LPP, untuk grafik | ya |
| `data/seed/ick_riwayat.json` | Target ICK penetapan DJSN 2018 sampai 2026 dari folder ICK BADAN, untuk grafik | ya |
| `data/seed/kantor_master.json` | Daftar kantor, kanwil, kelas (dari Dashboard-Sumber-Data) | ya |
| `sumbar_data#2.xlsx` | Realisasi per kantor per `blth_proses` (posisi Desember 2022 sampai 2026), tanpa Jakon | tidak (data internal) |
| `data/eksternal/makro.csv` | Makro dan geopolitik: PDB, inflasi, pengangguran, Brent, GPR, BI-Rate (`scripts/unduh_makro.py`) | ya |
| `data/eksternal/provinsi.csv`, `kantor_provinsi.csv` | Data provinsi BPS (penduduk bekerja, laju PDRB) dan peta kantor ke provinsi | ya |

Taruh `sumbar_data#2.xlsx` (atau `sumber_data#2.xlsx`, lihat `config/app.json`) di akar folder. Setelah mengganti data, tekan muat ulang di halaman atau kirim `POST /api/muat-ulang`.

## Pengembangan

- Arsitektur dan aturan: [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md).
- Tes: `.venv/bin/python -m pytest -q`
- Batas 200 baris per file kode: `python3 scripts/check_loc.py` (setelah `git add`).
- Trail: `trail ask`, `trail check` sebelum commit, `trail note` untuk keputusan baru.
