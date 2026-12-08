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
