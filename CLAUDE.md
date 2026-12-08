# Sumber Data

Dasbor statis tanpa build step. Baca `docs/ARSITEKTUR.md` sebelum mengubah apa pun, terutama bagian "Aturan pengembangan tampilan (wajib)".

- Pakai trail-code di setiap sesi: baca `.trail/learnings/`, cari kode dengan `trail ask` atau `trail grep`, jalankan `trail check` sebelum commit, dan simpan keputusan baru dengan `trail note`.
- Warna, animasi, filter, dropdown (pemilih roda `js/ui/wheelpick.js`, bukan `<select>`), dan komponen halaman baru harus sama dengan dasbor utama.
- Setiap file `.html`, `.css`, `.js`, `.py`, `.yml` paling banyak 200 baris (`python3 scripts/check_loc.py`). Data divalidasi dengan `python3 scripts/validate_data.py`.
- Jalankan lokal dengan `python3 -m http.server` di akar repo.
