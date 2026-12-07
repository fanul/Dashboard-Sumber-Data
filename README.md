# Dasboard Bank Data

Dasbor interaktif "Kepesertaan dan Layanan Jaminan" BPJS Ketenagakerjaan, disusun hanya dari Laporan Pengelolaan Program (LPP) di folder sumber data.

- `website/index.html`: dasbor satu file (tanpa build). Buka langsung di browser.
- `scripts/build_index.py`: membangun ulang `bank_data.sqlite` (indeks teks per halaman semua LPP) untuk pencarian RAG.

## Isi dasbor

Delapan indikator untuk 2023, 2024, 2025, dan posisi 30/06/2026: tenaga kerja terdaftar, tenaga kerja aktif, pemberi kerja aktif, pembayaran manfaat, jumlah kasus klaim, dana kelolaan, pengguna JMO, dan proporsi klaim JHT via JMO. Setiap angka bisa diklik untuk melihat nilai lengkap, rincian, dan halaman sumber di LPP. Angka yang tidak ada di dokumen ditulis "Tidak ada data".

Pencarian di bar atas memakai pembobotan vektor TF-IDF (kata dan trigram huruf) atas nama, kata kunci, dan deskripsi indikator, sehingga tetap menemukan indikator walau ejaannya keliru. Setiap indikator tercatat di dashboard tempatnya berada, supaya dashboard baru bisa ditambahkan ke daftar `DASH`.

## Data

File PDF LPP dan `bank_data.sqlite` tidak ikut di repo ini. Taruh PDF di folder akar, lalu jalankan:

```bash
python3 scripts/build_index.py
```

Bukan publikasi resmi BPJS Ketenagakerjaan.
