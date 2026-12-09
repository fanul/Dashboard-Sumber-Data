# Simulasi Target

Aplikasi lokal (FastAPI + halaman statis) untuk simulasi target nasional dan breakdown ke kantor cabang. Baca `docs/ARSITEKTUR.md` sebelum mengubah apa pun.

- Pakai trail-code di setiap sesi: baca `.trail/learnings/`, cari kode dengan `trail ask` atau `trail grep`, jalankan `trail check` sebelum commit, simpan keputusan baru dengan `trail note`.
- Setiap file `.html`, `.css`, `.js`, `.py`, `.yml` paling banyak 200 baris (`python3 scripts/check_loc.py`).
- Tampilan harus sama dengan Dashboard-Sumber-Data: CSS akar di `web/css/` disalin apa adanya dari repo itu; dropdown memakai `web/js/ui/wheelpick.js`, bukan `<select>`; warna hanya dari token dan delapan pasangan aksen.
- Jangan mengarang angka. Angka makro, geopolitik, dan lokal hanya dari `data/eksternal/` dengan kolom sumber.
- Commit setiap selesai satu perubahan. Tanyakan pengguna remote GitHub mana sebelum push.
- Jalankan lokal dengan `./start.sh` (atau `start.bat`), tes dengan `.venv/bin/python -m pytest -q`.
