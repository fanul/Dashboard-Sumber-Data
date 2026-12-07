"""Bangun ulang bank_data.sqlite dari semua PDF LPP di folder ini.

Pemakaian: python3 scripts/build_index.py
Butuh PyMuPDF (pip install pymupdf). Membuat tabel FTS5 `halaman`
(dokumen, tahun, halaman_pdf, isi) untuk pencarian teks per halaman.
Tabel `indikator` diisi terpisah dari angka yang sudah diverifikasi.
"""
import glob
import os
import re
import sqlite3

import fitz

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
db = sqlite3.connect(os.path.join(ROOT, "bank_data.sqlite"))
db.executescript(
    "DROP TABLE IF EXISTS halaman;"
    "CREATE VIRTUAL TABLE halaman USING fts5(dokumen, tahun UNINDEXED, halaman_pdf UNINDEXED, isi, tokenize='unicode61');"
)
n = 0
for path in sorted(glob.glob(os.path.join(ROOT, "LPP *.pdf"))):
    name = os.path.basename(path)
    year = int(re.search(r"(\d{4})", name).group(1))
    for i, page in enumerate(fitz.open(path), start=1):
        db.execute("INSERT INTO halaman VALUES (?,?,?,?)", (name, year, i, page.get_text()))
        n += 1
db.commit()
print(f"{n} halaman terindeks")
