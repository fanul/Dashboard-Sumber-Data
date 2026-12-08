# Sumber Data

Dasbor kepesertaan dan layanan jaminan BPJS Ketenagakerjaan 2014 sampai 2025, disusun hanya dari Laporan Pengelolaan Program (LPP) di folder sumber data. Bukan publikasi resmi BPJS Ketenagakerjaan.

- Situs: https://fanul.github.io/Dashboard-Sumber-Data/
- Arsitektur, kontrak data, dan cara menambah data: [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md)
- Asisten Data: tombol Asisten di kanan bawah, chatbot dengan tool calling yang membaca data dasbor (API key dari secret ASISTEN_API_KEY saat deploy, lihat docs/ARSITEKTUR.md)
- Analisa TK Grace BPU (data internal MIS, bukan LPP): https://fanul.github.io/Dashboard-Sumber-Data/analisa/tk-grace/

## Isi dasbor

Delapan indikator per tahun: tenaga kerja terdaftar, tenaga kerja aktif, pemberi kerja aktif, pembayaran manfaat, jumlah kasus klaim, dana kelolaan, pengguna JMO, dan proporsi klaim JHT via JMO. Dasbor memakai angka ringkas (misalnya 69,31 juta atau Rp68,25 T); setiap angka bisa diklik untuk melihat nilai lengkap, rincian, dan halaman sumber di LPP. Angka yang tidak ada di dokumen ditulis "Tidak ada data". Tabel bisa difilter per rentang tahun dan diekspor ke CSV dengan angka lengkap.

## Menjalankan di komputer

```bash
python3 -m http.server 8000
```

Lalu buka http://localhost:8000. Halaman tidak bisa dibuka langsung dari file karena memuat data lewat `fetch`.

## Data

Angka ada di `data/<indikator>/<tahun>/<bulan>/<indikator>_<tahun>_<bulan>_<hari>.json`. Tambah data baru dengan:

```bash
python3 scripts/add_record.py <indikator> <YYYY-MM-DD> <nilai> --sumber "<dokumen, halaman>"
python3 scripts/validate_data.py
```

File PDF LPP dan `bank_data.sqlite` tidak ikut di repo. Untuk membangun ulang indeks teks per halaman (RAG), taruh PDF di folder akar lalu jalankan `python3 scripts/build_index.py`.
