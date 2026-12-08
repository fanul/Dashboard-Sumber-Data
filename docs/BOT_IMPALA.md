# Bot penarik data Impala (Hue)

Bot ini menggantikan langkah manual di Hue (Editor > Impala > tulis query > Export result > Excel). Ia memanggil REST API publik Hue (`/api/v1`), jadi tidak bergantung pada tata letak layar yang bisa berubah. Hue butik hanya bisa dijangkau dari jaringan kantor, jadi bot dijalankan di laptop.

## Persiapan sekali

1. Salin `.env.example` menjadi `.env` lalu isi `HUE_USER` dan `HUE_PASSWORD`. File `.env` di-gitignore dan tidak pernah ikut ke GitHub.
2. Simpan query di `queries/<indikator>.sql`, satu query per file. Nama file (huruf kecil dan garis bawah) menjadi nama indikator. Di dalam query boleh memakai `${tanggal}`, `${tahun}`, `${bulan}`, dan `${hari}`.

## Menjalankan

```bash
python3 -m bot.hue_impala contoh
python3 -m bot.hue_impala --semua --tanggal 2026-12-31
python3 -m bot.hue_impala uji --sql "select 1"
```

Hasil ditulis ke `exports/<indikator>/<tahun>/<bulan>/<indikator>_<tahun>_<bulan>_<hari>.xlsx` dan `.json` dengan nama yang sama (berisi query, waktu tarik, kolom, dan baris). Folder `exports/` di-gitignore karena hasil Impala bisa berisi data rinci yang tidak boleh terbit di repo publik. Angka agregat yang akan tampil di dasbor tetap dimasukkan ke `data/` lewat `scripts/add_record.py`.

## Alur di dalam bot

```mermaid
flowchart LR
  A[token/auth] --> B[editor/execute/impala]
  B --> C{editor/check_status}
  C -- running --> C
  C -- available --> D[editor/fetch_result_data per 1000 baris]
  D --> E[editor/close_statement]
  D --> F[xlsx + json di exports/]
```

| File | Tugas |
|---|---|
| `bot/hue_impala/config.py` | baca `.env` dan variabel lingkungan |
| `bot/hue_impala/client.py` | panggilan API Hue: login, eksekusi, tunggu, ambil hasil |
| `bot/hue_impala/xlsx.py` | tulis Excel dengan pustaka standar |
| `bot/hue_impala/storage.py` | path sesuai konvensi dan penulisan file |
| `bot/hue_impala/__main__.py` | baris perintah |
| `tests/test_hue_impala.py` | uji alur penuh terhadap server Hue tiruan |

Uji tanpa jaringan kantor: `python3 -m unittest tests.test_hue_impala tests.test_jadwal`.

## Penjadwalan

Script yang dijalankan otomatis didaftarkan di `jadwal.json`. `python3 jadwal.py daftar` menampilkannya, `python3 jadwal.py pasang` memasangnya ke launchd (macOS), cron (Linux), atau Task Scheduler (Windows), dan `python3 jadwal.py lepas` menghapusnya. Panduan lengkap ada di README repo [fanul/kantor_bot_pengambil_data_impala](https://github.com/fanul/kantor_bot_pengambil_data_impala), yang memuat kode yang sama.
