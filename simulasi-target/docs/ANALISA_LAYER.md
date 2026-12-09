# Analisa cabang dengan kerangka lima lapis (dari chat Gemini)

Diolah 2026-12-09 dari data kantor posisi Desember 2026 (TK JKK, segmen PU dan BPU) dan target 2027 dari breakdown aplikasi.
Kode: `simtarget/services/analisa_layer.py`, endpoint `/api/analisa-layer`, tes `tests/test_analisa_layer.py`. Tampilan: panel "Analisa cabang lima lapis" dan animasi bab 10 di halaman Kanwil.

## Yang dipakai dari chat Gemini

Lima lapis dari kiri ke kanan: L1 demografi dan makro, L2 regulasi dan penegakan, L3 kanal dan sistem, L4 literasi dan
kemauan bayar, L5 kepesertaan aktif dan retensi. Hasil nyata dibatasi lapis terlemah (hukum minimum Liebig), bukan rata-rata.
Angka simulasi di chat itu (43 juta aktif, 12 sampai 15 tahun menuju universal, plafon retensi 55 sampai 58 persen)
adalah asumsi di chat tersebut, tidak diverifikasi, dan tidak dipakai sebagai masukan.

## Data yang berhasil dikumpulkan (data/eksternal/provinsi.csv, kolom sumber terisi)

| Variabel | Tahun | Sumber |
|---|---|---|
| Proporsi pekerja informal (persen) | 2025 | BPS Tabel Statistik, Sakernas Agustus 2025 |
| Tingkat pengangguran terbuka (persen) | Agustus 2026 | BPS Tabel Statistik, diperbarui 6 November 2026 |
| Upah bersih buruh/karyawan rata-rata (rupiah per bulan) | Februari 2026 | BPS Tabel Statistik, diperbarui 15 Juli 2026 |
| UMP 2026 (rupiah per bulan) | 2026 | Daftar Kemnaker, dimuat Bisnis.com 8 Januari 2026 (media, bukan SK) |

Enam provinsi Papua digabung menjadi PAPUA RAYA dengan rata-rata tertimbang penduduk bekerja. Semua dibangun ulang oleh
`scripts/bangun_provinsi.py` dari file mentah di `data/eksternal/raw/`.

## Yang tidak bisa saya dapat

- L2: tidak ada data penegakan (inspeksi, sanksi, Perda, subsidi iuran Pemda) per kantor atau provinsi.
- L3: jumlah agen Perisai, pengguna JMO, dan kepesertaan auto-debit per kantor. Perlu data internal.
- L4: survei literasi dan kemauan bayar per daerah tidak ada. Hanya terlihat tidak langsung lewat peserta baru dan churn.
- Alasan keluar (PHK, pindah, tidak mampu, lupa bayar): kolom keluar tidak memuat sebab.
- Pendapatan pekerja informal per provinsi, kemiskinan per provinsi, PHK per provinsi: tabel BPS gagal dimuat atau hanya ada
  di media. Tidak diambil supaya tidak mengarang.

Akibatnya hanya L1 dan L5 yang diukur langsung per kantor. L3 dan L4 digabung (laju peserta baru), dan L2 tidak diukur.

## Cara diagnosis per kantor dan segmen

- cakupan = aktif / kolam potensi; churn = keluar / aktif tahun sebelumnya; akuisisi = peserta baru / kolam, dengan
  peserta baru = aktif - aktif tahun lalu + keluar.
- Lapis terikat, berurutan: L1 bila kenaikan yang dituntut target 2027 melebihi ruang (kolam - aktif); L5 bila churn di atas
  persentil 75 segmen; L3/L4 bila akuisisi di bawah persentil 25; selain itu tidak ada yang mengikat. Ambang berasal dari
  data sendiri: PU churn tinggi di atas 30,7 persen (median 24,1), akuisisi rendah di bawah 7,6 persen kolam (median 12,0);
  BPU churn tinggi di atas 91,2 persen (median 71,3), akuisisi rendah di bawah 10,6 persen (median 19,3).
- Kantor yang aktifnya melebihi kolam (cakupan di atas 100 persen) ditandai "data kolam perlu dikoreksi", tidak didiagnosis.
  Jumlahnya 57 kantor PU dan 58 kantor BPU (18 persen), termasuk 18 dari 20 kantor DKI Jakarta dan 6 dari 14 kantor Banten.
  Penyebab di DKI: pemberi kerja seluruh Indonesia mendaftar di kantor pusatnya, sehingga aktif DKI melebihi kolam kabupatennya (bukan komuter Bodetabek; kolam bersama Jabodetabek sudah diuji dan ditolak).

## Temuan

| | PU | BPU |
|---|---|---|
| Aktif 2026 / kolam | 27,98 juta / 39,33 juta | 16,44 juta / 42,34 juta |
| Kenaikan bersih yang dituntut target 2027 (jumlah per kantor) | 1,98 juta | 6,83 juta |
| Kenaikan bersih nyata 2026 / 2025 | 1,28 juta / -1,96 juta | 2,24 juta / 4,30 juta |
| Peserta baru kotor 2026 | 9,19 juta | 12,10 juta |
| Peserta baru kotor yang dituntut 2027 (dengan churn sekarang) | 10,19 juta (x1,11) | 18,61 juta (x1,54) |
| Kantor: tidak mengikat / L5 retensi / L3-L4 akuisisi / L1 / data | 137 / 62 / 56 / 4 / 57 | 124 / 64 / 49 / 21 / 58 |
| Peserta tambahan bila kantor L5 turun ke churn median | 0,46 juta | 0,76 juta |
| Peserta tambahan bila kantor L3-L4 naik ke akuisisi median | 0,51 juta | 1,22 juta |

1. Target BPU 2027 adalah masalah terbesar. Dibutuhkan kenaikan bersih 6,83 juta, tiga kali kenaikan 2026 dan 1,6 kali tahun
   terbaik (2025). Kolam BPU memadai (ruang sekitar 26 juta), jadi substrat bukan pembatas nasional. Namun menyamakan semua
   kantor lemah ke median hanya memberi sekitar 1,99 juta, 29 persen dari yang dituntut. Sisanya butuh perubahan struktural
   di L2 atau L3 yang datanya tidak ada pada saya.
2. L1 hanya mengikat di 4 kantor PU dan 21 kantor BPU, terutama Sulawesi Maluku (Palu, Palopo, Ternate, Tana Toraja Makale),
   Bandar Lampung, Purwakarta, Tanjung Pinang, Medan Utara. Di sana target menuntut lebih dari ruang yang tersisa menurut
   kolam, sehingga yang perlu dicek adalah target atau kolam, bukan upaya kantor.
3. Retensi BPU di Jawa: 19 kantor Jawa Timur dan 18 kantor Jateng-DIY terikat L5. Terbesar: Jember (N03), Malang (N02),
   Surakarta (L01), Bekasi Kota (K01), Kediri (N01); churn 100 sampai 120 persen dari aktif awal tahun.
4. Akuisisi BPU: Jawa Barat potensi terbesar (+461 ribu bila semua kantor di bawah median naik ke median), dipimpin
   Tasikmalaya (K07, akuisisi 5,4 persen dari kolam 806 ribu, +112 ribu), Garut (K23), Indramayu (K20), Sukabumi (K37);
   Sumbagsel (+366 ribu), Lampung Utara (H03).
5. PU: retensi di Kalimantan (10 kantor, +125 ribu), Jateng-DIY (+105 ribu), Sumbarriau (+91 ribu, Batam Sekupang churn 75,8
   persen); akuisisi di Jawa Timur (+180 ribu, Malang Kepanjen N24 dan Pasuruan Pandaan N18) dan Sumbagsel (13 kantor L3-L4).
6. DKI Jakarta nyaris tidak bisa didiagnosis lewat kolam (18 dari 20 kantor).

## Apa yang diuji dari klaim Gemini

Korelasi peringkat Spearman antar kantor (kantor di provinsi sama berbagi nilai provinsi, jadi bukti lemah):

- Cakupan BPU vs porsi informal provinsi: -0,24. Searah teori (informal tinggi, cakupan rendah), tetapi lemah; untuk PU nol.
- Churn BPU vs porsi informal: +0,11; churn PU vs informal: -0,27 (berlawanan arah dengan dugaan).
- Rasio upah/UMP vs churn: 0,09 (PU) dan 0,13 (BPU). Data tidak mendukung dugaan bahwa kemampuan bayar provinsi menentukan churn.
- Churn BPU turun sendiri dari 123 persen (2023) ke 69 persen (2026). Ceruk retensi sudah bergerak tanpa saya melihat sebabnya.
- Aktif TK JKK PU + BPU + PMI = 45,18 juta, dekat angka 43 juta dari Gemini.

## Rekomendasi langkah berikut

1. Putuskan sikap atas target BPU 2027 (kenaikan 6,83 juta): turunkan, atau tetapkan bahwa selisihnya dipikul program
   struktural yang harus dirinci (kanal, subsidi Pemda).
2. Perbaiki kolam untuk kantor yang cakupannya di atas 100 persen, mulai DKI dan Banten, supaya 18 persen kantor yang kini tidak
   terdiagnosis ikut masuk.
3. Jalankan retensi dulu di Jawa Timur dan Jateng-DIY untuk BPU, akuisisi dulu di Jawa Barat dan Sumbagsel.
4. Berikan data internal: agen Perisai, pengguna JMO dan auto-debit per kantor, alasan keluar. Dengan itu L3 dan L4 bisa
   dipisah dan prakiraan peserta tambahan menjadi lebih tajam.

## Analisa unik per kantor dan peluang tercapai

Tiap kantor punya tuas dari angkanya sendiri: churn segmen dinaikkan ke median segmen (retensi) dan peserta baru dinaikkan
ke median segmen (akuisisi). Tuas utama adalah tuas lapis yang mengikat kantor itu. Monte Carlo (2.000 putaran, seed tetap)
menambahkan tuas ke hasil alami kantor lalu menghitung ulang peluang menyentuh target resmi 2027 (TK total KPJ tanpa Jakon).

| Jumlah kantor yang diharapkan mencapai target resminya (dari 316) | |
|---|---|
| Tanpa tuas (mengikuti tren) | 105 |
| Separuh tuas utama | 133 |
| Tuas utama penuh | 157 |
| Semua tuas ke median | 181 |

Contoh Tasikmalaya (K07): peluang 26 persen tanpa tuas, 62 persen dengan separuh tuas utama, 91 persen dengan tuas penuh
(peserta baru BPU 5,4 persen kolam, median segmen 19,3 persen). Tuas penuh berarti menaikkan peserta baru sampai tiga kali
lipat dalam setahun, jadi angka separuh tuas lebih layak dipegang. Angka ini skenario: ia menjawab "bila kantor mencapai
median", bukan "pasti berhasil". Kantor yang kolamnya perlu dikoreksi tidak punya tuas. Kantor dianggap saling bebas, sehingga
jumlah di atas hanya jumlah peluang tiap kantor, bukan peluang nasional (peluang nasional tetap dari Monte Carlo nasional).
Tampilan: pemilih kantor di panel Kanwil, pop up kantor di Breakdown, dan bab animasi kantor "Tuas peluang".
