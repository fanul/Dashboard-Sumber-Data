# Data eksternal

Aplikasi tidak mengarang angka makro, geopolitik, atau lokal. Lapisan terkait aktif setelah file di bawah diisi dari sumber resmi.

## makro.csv (lapisan makro dan geopolitik nasional)

| kolom | isi |
|---|---|
| tahun | 2014, 2015, ... sampai 2027 |
| variabel | nama pendek tanpa spasi, misalnya `pdb_riil_pct`, `inflasi_pct`, `bekerja_growth_pct`, `gpr_index`, `brent_usd` |
| nilai | angka, titik atau koma desimal |
| jenis | `realisasi` atau `proyeksi` (tahun 2026 sampai 2027 harus proyeksi, misalnya IMF WEO) |
| sumber | nama dokumen atau tabel dan tanggal unduh |

Variabel diuji satu per satu (greedy) dan hanya dipakai bila MAPE backtest turun.

## lokal.csv (ekonometrika lokal per kantor)

| kolom | isi |
|---|---|
| kode_kantor | kode kantor seperti di sumber_data.xlsx |
| variabel | misalnya `potensi` atau `potensi_tk_jkk` (pekerja belum terlindungi di wilayah kantor), `pdrb_growth_pct`, `umk` |
| nilai | angka |
| sumber | sumber data |

Variabel `potensi` atau `potensi_<indikator>` dipakai oleh metode alokasi "Potensi lokal".

## raw/potensi_kabupaten.txt (kolam potensi, data internal)

Salinan sheet "potensi" dari spreadsheet Pak Pram Cascading 2025 (ditempel pengguna 2026-12-08; tahun data tidak tertulis, Izza menetapkan dipakai sebagai posisi terkini 2026), pemisah ";". Satu baris per
kabupaten/kota dan kantor yang melayaninya, dengan potensi PU, BPU, Jakon, total. Kabupaten yang dilayani beberapa kantor dibagi
rata menurut kolom N_SHARE. Dipakai simtarget/services/kolam.py. Data internal, jadi tidak ikut git (seperti file xlsx kantor).

## Cara mengisi ulang

| file | dibuat oleh | sumber |
|---|---|---|
| makro.csv | `scripts/unduh_makro.py` | World Bank WDI, IMF WEO DataMapper, FRED (Brent), EIA STEO, Caldara-Iacoviello GPR, `raw/bi_rate.csv` (bi.go.id) |
| provinsi.csv | `scripts/bangun_provinsi.py` | `raw/bps_*.txt`, tabel BPS yang diambil lewat browser (situs BPS dirender JavaScript) |
| kantor_provinsi.csv | `scripts/petakan_provinsi.py` | kode dan nama kantor di `data/seed/kantor_master.json` |

Unduhan mentah disimpan di `raw/` dan tidak ikut git, kecuali `bi_rate.csv` dan `bps_*.txt` yang diambil dari halaman web.
GPR dan BI-Rate 2027 tidak punya proyeksi resmi: diisi asumsi tetap di level terakhir, dan ditulis begitu di kolom sumber.
IMF DataMapper bisa menolak unduhan skrip (HTTP 403); bila terjadi, simpan JSON-nya lewat browser ke `raw/imf_<kode>.json`.

## provinsi.csv (ekonometrika lokal)

| kolom | isi |
|---|---|
| tahun | tahun data |
| provinsi | nama provinsi BPS; enam provinsi Papua digabung menjadi PAPUA RAYA |
| variabel | `bekerja` (penduduk 15+ bekerja, Agustus; 2026 memakai Februari), `pdrb_growth_pct` |
| nilai, sumber | angka dan judul tabel BPS, alamat, tanggal |
