# Arsitektur dasbor Sumber Data

Dasbor statis (HTML, CSS, dan modul ES tanpa build) yang membaca angka dari file JSON di folder `data/`. Data dan tampilan terpisah, jadi angka baru cukup ditambahkan sebagai file baru lewat commit ke GitHub, tanpa menyentuh kode.

## Prinsip

1. **Data terpisah dari kode.** Semua angka, teks catatan, warna, dan kata kunci pencarian ada di `data/`. Kode tidak menyimpan angka.
2. **Satu file, satu tanggung jawab.** Setiap modul JS dan file CSS mengurus satu bagian layar atau satu lapisan, dan tidak lebih dari 200 baris (dicek otomatis).
3. **Lapisan satu arah.** `data` (ambil dan susun) → `state` (keadaan) → `ui` (tampilan). Komponen UI tidak memanggil `fetch`; hanya `js/data/repository.js` yang melakukannya.
4. **Kontrak data dicek mesin.** Setiap perubahan data divalidasi di GitHub Actions sebelum dipakai.
5. **Siap harian.** Satu file per tanggal posisi. Dasbor memakai tanggal terbaru tiap tahun, jadi file harian baru langsung tampil.
6. **Tanpa ketergantungan.** Tidak ada npm, bundler, atau pustaka JS. Skrip memakai Python standar.

## Struktur folder

```
index.html                 markup saja, memuat css/ dan js/main.js
css/                       11 file: tokens, sidebar, picker, wheel, search, cards,
                           chart, table, dialog, layout (breakpoint), motion
js/
  main.js                  titik masuk: muat data, pasang komponen, render
  config.js                konstanta (folder data, warna donat, nama bulan)
  format.js                format angka dan tanggal (fungsi murni)
  state.js                 keadaan UI dan langganan perubahan
  data/paths.js            konvensi path file data
  data/repository.js       fetch katalog, manifest, dan rekaman
  data/model.js            susun periode dan seri per indikator
  search/engine.js         indeks TF-IDF kata dan trigram huruf
  ui/*.js                  satu komponen per file
data/
  katalog.json             metadata indikator, periode, catatan data
  manifest.json            daftar tanggal per indikator (dibuat skrip)
  <indikator>/<tahun>/<bulan>/<indikator>_<tahun>_<bulan>_<hari>.json
scripts/
  datalib.py               konvensi folder, dipakai skrip lain
  build_manifest.py        tulis atau cek manifest
  validate_data.py         validasi katalog dan rekaman
  add_record.py            tambah satu rekaman dari baris perintah
  check_loc.py             batas 200 baris per file kode
  build_index.py           bangun bank_data.sqlite dari PDF (lokal)
.github/workflows/data.yml validasi, cek baris, manifest otomatis
website/index.html         pengalih untuk tautan lama
```

## Alur data

```mermaid
flowchart LR
  K[katalog.json] --> R[repository.js]
  M[manifest.json] --> R
  F["data/&lt;indikator&gt;/&lt;tahun&gt;/&lt;bulan&gt;/*.json"] --> R
  R --> MD[model.js]
  MD --> S[state.js]
  S --> UI[ui/*.js]
  UI -- "pilih indikator atau tahun" --> S
```

1. `repository.js` memuat `katalog.json` dan `manifest.json`.
2. Untuk setiap indikator dan tahun, diambil tanggal terbaru di manifest, lalu file rekaman tanggal itu dimuat. Semua permintaan berjalan paralel dengan `cache: "no-cache"`, jadi browser selalu memeriksa versi terbaru.
3. `model.js` membentuk satu periode per tahun, dari `periode.tahun_awal` sampai tahun data terakhir. Tahun yang belum punya file tetapi tercantum di `periode.tambahan` (misalnya 30/06/2026) tampil sebagai kolom kosong. Label periode adalah tahunnya bila tanggalnya 31 Desember, atau `dd/mm/yyyy` bila belum akhir tahun.
4. `state.js` menyimpan model, indikator terpilih, dan periode terpilih. Komponen menggambar ulang saat keadaan berubah.

## Kontrak data

**Rekaman** (`data/<indikator>/<tahun>/<bulan>/<indikator>_<tahun>_<bulan>_<hari>.json`):

| Kunci | Wajib | Isi |
|---|---|---|
| `indikator` | ya | sama dengan nama folder dan `id` di katalog |
| `tanggal` | ya | `YYYY-MM-DD`, sama dengan nama file |
| `nilai` | ya | angka dalam satuan dasar (rupiah penuh, orang, persen), atau `null` |
| `sumber` | bila `nilai` angka | dokumen dan halaman PDF |
| `keterangan` | bila `nilai` null | alasan tidak ada data, atau catatan tambahan |
| `ditulis_dalam` | tidak | `juta` atau `miliar`, hanya untuk satuan rupiah |
| `rincian` | tidak | daftar `{nama, nilai}` untuk donat dan tabel rincian |
| `proporsi` | tidak | daftar `{nama, nilai}` dalam persen |
| `tabel` | tidak | tabel LPP yang disajikan dalam dua ukuran, misalnya per tenaga kerja dan per transaksi: daftar `{judul, kolom, baris: [{nama, nilai: [angka per kolom]}], sumber}`; pop up menampilkannya berdampingan, baris bernama `Jumlah` dicetak tebal |
| `info` | tidak | satu kalimat tambahan di pop up |
| `catatan_rincian` | tidak | peringatan di bawah donat, misalnya bila komponen memakai satuan berbeda |
| `perbedaan` | tidak | daftar kalimat tentang apa yang beda dari tahun lain (definisi, satuan, komponen rincian, sumber, pembulatan); pop up menampilkannya di kotak "Beda dengan tahun lain" |
| `asumsi` | tidak | angka utama yang disusun dengan asumsi; kartu, tabel, grafik, dan pop up memberi tanda `*`, kenaikan tetap dihitung, dan pop up menuliskan asumsinya |
| `tidak_sebanding` | tidak | alasan angka ini tidak boleh dibandingkan dengan periode sebelumnya; kartu dan pop up tidak menghitung naik atau turun, dan batangnya diberi arsir |

**Katalog** (`data/katalog.json`): `judul`, `subjudul`, `periode` (`tahun_awal`, `tambahan`), `indikator` (`id`, `nama`, `satuan`, `deskripsi`, `ikon`, `warna.aksen`, `warna.latar`, `kata_kunci`), `catatan` (`kosong`, `daftar`), `sumber`, dan `jumlah_halaman_terindeks`.

Angka utama setiap indikator harus setara dari tahun ke tahun (definisi dan satuan sama). Bila LPP suatu tahun hanya memuat ukuran lain, `nilai` diisi `null` dengan `keterangan`, dan angka ukuran lain itu disimpan di `rincian` atau `proporsi`; pop up menampilkannya tanpa baris jumlah.

Aturan pengisian tetap sama: hanya angka dari dokumen di folder sumber data, yang tidak ada ditulis `null` dengan keterangan, dan setiap tahun memakai LPP tahun itu sendiri.

## Menambah data harian

```bash
python3 scripts/add_record.py tenaga_kerja_aktif 2026-12-07 49012345 --sumber "Nama dokumen, halaman 3"
python3 scripts/validate_data.py
git add data && git commit -m "Data tenaga kerja aktif 7 Desember 2026" && git push
```

Bisa juga membuat file JSON langsung di GitHub (Add file). Bila manifest lupa diperbarui, workflow di `main` membuatnya ulang dan meng-commit sendiri. Indikator baru cukup ditambahkan ke `katalog.json` lalu diberi folder datanya.

## Penjagaan otomatis

Workflow `.github/workflows/data.yml` berjalan pada setiap push dan pull request:

- `validate_data.py`: nama file sesuai pola, isi sesuai path, kunci dikenal, nilai kosong wajib berketerangan, nilai angka wajib bersumber.
- `check_loc.py`: tidak ada file `.html`, `.css`, `.js`, `.py`, atau `.yml` lebih dari 200 baris.
- `build_manifest.py --check` (pull request) atau tulis ulang dan commit (main).

## Penerbitan

- **GitHub Pages** lewat workflow `pages.yml` (sumber Pages = GitHub Actions, isi repo dari `main`): https://fanul.github.io/Dashboard-Sumber-Data/. File `.nojekyll` membuat semua file disajikan apa adanya. Export CSV langsung mengunduh.
- **Artifact claude.ai**: file yang sama diterbitkan sebagai artifact multi-file. Di sana unduhan dari halaman dibatasi, jadi Export CSV menampilkan kotak salin.
- **Lokal**: modul ES dan `fetch` tidak jalan dari `file://`. Jalankan `python3 -m http.server` di akar repo lalu buka `http://localhost:8000`.

## Halaman analisa

Halaman analisa berdiri sendiri di `analisa/<nama>/` dengan `index.html`, `css/`, `js/`, dan satu `data.json`. Halaman ini memuat CSS dasbor utama (token, sidebar, kartu, grafik, tabel, dialog, layout, dan motion) serta ikon `js/ui/icons.js` dari akar supaya tampilan dan animasinya sama; `css/` milik halaman hanya berisi tambahan, tetapi datanya tidak ikut kontrak `data/` (tidak divalidasi `validate_data.py` dan tidak masuk manifest). Batas 200 baris per file kode tetap berlaku.

- `analisa/tk-grace/`: TK aktif dan TK grace BPU per kantor untuk blth 2024-12, 2025-12, dan 2026-12, dari `mis.mis_detil_engine_bpu`. Sumbernya data internal MIS, bukan LPP. Query, definisi, catatan, temuan, dan rekonsiliasi dengan rekap MIS ada di `data.json`. Untuk memperbarui, ganti larik `a` (TK aktif) dan `g` (TK grace) per kantor, atau tambah periode baru di `periode` beserta satu angka tambahan di setiap larik.
- `analisa/komposisi-tk/`: realisasi TK aktif posisi Desember 2022 sampai 2026 per segmen (PU, BPU, PMI), program (JKK/JKM, JHT, JP), paket program bersarang, dan skala usaha, untuk nasional, kanwil, dan kantor cabang. Sumbernya file TK aktif per kantor (data internal, bukan LPP, tanpa Jakon). Label kode skala usaha 1 sampai 5 dicocokkan dengan LPP 2025 Tabel III.8 (PU Desember 2025 per kode selisih di bawah 0,1%); kode 0 adalah BPU dan PMI. Setiap kantor punya larik `v[periode][25]` dengan urutan di kunci `kolom`. `data.json` dibuat oleh `scripts/ekspor_komposisi.py` di repo simulasi target (app_breakdown), bukan diedit tangan.
- `analisa/monitoring-bulanan/`: grafik garis per bulan (Januari sampai Desember), satu garis per tahun, untuk TK aktif JKK/JHT/JP, TK keluar JKK/JHT/JP, dan penerimaan iuran, dengan filter indikator, penyajian (kumulatif atau per bulan), segmen, wilayah, skala usaha, bulan acuan, dan pilihan tahun. Sumbernya `data_per_bulan_perusahaan_aktif_only.xlsx` (query mis.mis_rkp_perusahaan, aktif = Y; data internal, bukan LPP; skala kosong dijadikan kode 0; tanpa Jakon). Piutang dari `detil_per_bulan_dengan_piutang.xlsx` dimuat di kunci `piutang` (baris `[bulan, wilayah, skala, kolektibilitas, piutang, denda]`): skala teks dipetakan BESAR=1 sampai NON ASN=5, tanpa segmen, hanya 51 bulan yang ada datanya (bulan lain null, bukan nol), diubah oleh `scripts/ekspor_bulanan.py` menjadi `data.json` berformat `baris[[bulan, segmen, wilayah, skala, 7 nilai]]` menurut larik `kolom`; baris NULL dan baris nol dibuang. TK keluar dan iuran di data kumulatif dari Januari (kesimpulan dari polanya); "Per bulan" menghitung selisihnya. Kode wilayah 1 sampai 11 tidak berlabel di file; nama kanwil hanya dugaan (lihat catatan di halaman).

## Aturan pengembangan tampilan (wajib)

Semua halaman, termasuk halaman analisa di `analisa/`, harus terlihat dan terasa sama dengan dasbor utama. Aturan ini juga tersimpan sebagai learning trail dengan tanda *always follow*.

1. **trail-code dipakai di setiap sesi.** Pasang sekali: `npm install -g @trailhq/trail-code` lalu `trail init --no-agents` di akar repo. Sebelum menjelajah kode, baca `.trail/learnings/` dan pakai `trail ask "<pertanyaan>"` atau `trail grep <pola>`. Sebelum commit, jalankan `trail check`. Keputusan baru disimpan dengan `trail note` dan di-commit bersama perubahannya.
2. **Warna hanya dari dasbor.** Token di `css/tokens.css` dan delapan pasangan aksen/latar di `data/katalog.json`: ungu `#8b74e8/#ece6ff`, pink `#ee6f92/#ffe3ea`, kuning `#eaa92a/#fff1cf`, biru `#5b8def/#e1ecff`, hijau `#3fb27a/#dcf5e6`, oranye `#f0874a/#ffe6d6`, cyan `#2fb0d6/#dbf3fb`, violet `#b56ee0/#f5e3ff`. Perubahan baik memakai hijau `#257a4c`, buruk merah `#b23a56` (seperti `.ch` dan `.ch.dn`). Tombol aktif memakai gradasi ungu `#9a85ec` ke `#6f59d4`. Tema terang tetap. Warna baru harus ditambahkan ke token dulu.
3. **Animasi hanya dari `css/motion.css`.** Kartu memakai `.tile` (melayang), ikon `.ico` (bergoyang), panel `.main>.clay` dan `.row>.clay` (berpendar), popover `pop`. Animasi tambahan halaman ditulis di `css/motion.css` milik halaman, dimuat paling akhir, dan wajib mati pada `prefers-reduced-motion`.
4. **Dropdown dan spinner memakai pemilih roda.** Jangan memakai `<select>` bawaan di halaman baru. Semua pilihan memakai `js/ui/wheelpick.js` dengan `css/picker.css`, `css/wheel.css`, dan `css/wheelpick.css`: tombol pil, popover, kotak cari, roda vertikal dengan lensa, Enter untuk memilih, Escape untuk menutup, sama dengan pemilih Tahun. Varian `pill` (ungu) untuk filter halaman di bar atas dan bar filter; varian `inline` (putih) di dalam grup `.rg` pada kepala panel tabel. Halaman utama juga memakainya untuk filter rentang tahun tabel "Semua indikator"; tidak ada lagi `<select>` bawaan di repo.
5. **Filter.** Filter yang berlaku untuk seluruh halaman ada di bar atas dan satu baris `.fbar` di bawah judul, dengan tombol `.nb` "Atur ulang". Filter khusus tabel ada di kepala panelnya dalam grup `.rg` (ikon garis, label, pemilih), seperti tabel "Semua indikator". Setiap tabel yang difilter menampilkan kalimat "Menampilkan X dari Y". Tombol aksi (Export CSV, Catatan data, Definisi) memakai `.nb`.
6. **Komponen lain dipakai ulang, bukan ditiru.** Menu samping `.side`, kotak cari `.search` dan `.res`, kartu `.tile`, dialog `#dlg` dengan `.dh .ico`, tabel `css/table.css`, batang clay bergradasi. Halaman baru memuat CSS akar dengan urutan yang sama seperti `index.html` (layout setelah cards, `motion.css` terakhir), lalu CSS tambahan halaman.

## Asisten Data (chatbot dengan tool calling)

Tombol "Asisten" di kanan bawah setiap halaman (`js/chat/`, `css/chat.css`) membuka panel chat yang memanggil API chat completions yang kompatibel dengan OpenAI (`BASE_URL` dan `MODEL` di `js/chat/config.js`). Model mengumpulkan informasi lewat tool yang berjalan di browser (`js/chat/tools.js`): `daftar_indikator`, `ambil_indikator`, `cari_catatan` untuk angka LPP; `ringkasan_grace`, `bandingkan_kanwil_grace`, `peringkat_kantor_grace`, `detail_kantor_grace` untuk data internal TK grace; `komposisi_tk` untuk halaman Komposisi TK Aktif; `monitoring_bulanan` untuk halaman Monitoring Bulanan (TK aktif, TK keluar, iuran, piutang per bulan dengan filter segmen, wilayah, skala, kolektibilitas, dan uraian per anggota). Tool tambahan ada di `js/chat/tools-extra.js`; dan `hitung` untuk aritmetika. Satu pertanyaan paling banyak `MAX_PUTARAN` kali pemanggilan tool.

- **API key dari environment, bukan dari repo.** `js/chat/env.js` di repo berisi key kosong. Workflow `.github/workflows/pages.yml` berjalan setelah "Data dan kode" lulus di `main`, mengisi `env.js` dari secret `ASISTEN_API_KEY` (secret repo atau environment `github-pages`), lalu menerbitkan situs ke GitHub Pages. Key tidak pernah masuk riwayat git.
- **Key tetap terbaca di situs yang terbit.** Situs statis memanggil layanan AI langsung dari browser, jadi pengunjung yang membuka tab Network bisa melihat key. Pemilik sudah membatasi pemakaian wajar di sisi server LLM; kalau key harus tersembunyi sepenuhnya, pakai proxy server (misalnya Cloudflare Worker) dan arahkan `BASE_URL` ke sana.
- **Syarat sekali atur di GitHub:** Settings > Secrets and variables > Actions > `ASISTEN_API_KEY`, dan Settings > Pages > Source = GitHub Actions. Selama Pages masih menerbitkan langsung dari branch, `env.js` kosong dan panel menampilkan pesan "API key asisten belum terpasang".
- **Mengganti key:** ubah nilai secret, lalu jalankan workflow "Terbitkan situs" (Run workflow) atau push apa pun ke `main`.
- **Lokal:** `env.js` kosong, jadi asisten tidak memanggil layanan. Untuk mencoba, isi key sementara di `env.js` dan jangan commit perubahannya.
- **Kalau layanan AI menolak permintaan dari browser (CORS),** panel menampilkan pesan galat; jalan keluarnya juga proxy server.
- Jawaban dirender dari markdown terbatas yang di-escape dulu (`js/chat/render.js`), jadi teks model tidak bisa menyisipkan HTML.

## Keputusan dan pertimbangan

- **Satu file per tanggal, bukan satu file besar.** Memudahkan pembaruan harian, riwayat git per angka, dan review. Biayanya sekitar 100 permintaan kecil saat halaman dibuka; masih ringan karena paralel dan di-cache. Bila jumlah file tumbuh besar, manifest bisa menunjuk file ringkasan per tahun tanpa mengubah komponen UI.
- **Manifest, bukan daftar folder.** Hosting statis tidak bisa mendaftar isi folder, jadi manifest menjadi indeks yang dibuat otomatis.
- **Tanpa build step.** Repo bisa disajikan langsung oleh GitHub Pages dan artifact, dan siapa pun bisa mengedit tanpa memasang alat.
