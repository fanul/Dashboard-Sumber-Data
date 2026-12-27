"""Ubah data_per_bulan.xlsx (monitoring bulanan per segmen, wilayah, skala usaha) menjadi analisa/monitoring-bulanan/data.json.

Pemakaian: python3 scripts/ekspor_bulanan.py <data_per_bulan.xlsx>
Perlu openpyxl (hanya untuk skrip ini, bukan untuk situs). Baris dengan bulan NULL dan baris yang semua nilainya nol dibuang; kode wilayah atau skala yang hanya punya baris nol ikut tidak dimuat.
Penerimaan iuran dibulatkan ke rupiah penuh; kolom lain apa adanya.
"""
import json
import sys

import openpyxl

from datalib import ROOT

KOLOM = ["tk_aktif_jkk", "tk_aktif_jht", "tk_aktif_jpn", "tk_keluar_jkk", "tk_keluar_jht", "tk_keluar_jpn", "penerimaan_iuran"]
SEGMEN = [("PU", "Penerima Upah (PU)"), ("BPU", "Bukan Penerima Upah (BPU)"),
          ("TKI", "Pekerja Migran Indonesia (PMI)"), ("JAKON", "Jasa Konstruksi (Jakon)")]
SKALA = {"0": "Bukan pemberi kerja", "1": "Usaha besar", "2": "Usaha menengah", "3": "Usaha kecil",
         "4": "Usaha mikro", "5": "Non ASN", "NULL": "Tanpa kode skala"}
KW = {"1": "Sumbagut", "2": "Sumbagsel", "3": "DKI Jakarta", "4": "Jawa Barat", "5": "Jateng & DIY", "6": "Jawa Timur",
      "7": "Kalimantan", "8": "Sulawesi Maluku", "9": "Sumbarriau", "10": "Banten", "11": "Banuspa"}


def wilayah_nama(kode):
    if kode in KW:
        return f"Wilayah {kode} (diduga {KW[kode]})"
    return {"0": "Wilayah 0 (kode tanpa label)", "12": "Wilayah 12 (kode tanpa label)", "NULL": "Tanpa kode wilayah"}[kode]


def main(path):
    ws = openpyxl.load_workbook(path, data_only=True).active
    rows = [r for r in ws.iter_rows(min_row=2, values_only=True)]
    ada = [r for r in rows if r[0] != "NULL"]
    bulan = sorted({r[0][:7] for r in ada})
    seg = [k for k, _ in SEGMEN]
    pakai = [r for r in ada if any(round(x) for x in r[4:11])]
    urut = lambda x: (x == "NULL", int(x) if x != "NULL" else 0)
    wil, ska = sorted({r[2] for r in pakai}, key=urut), sorted({r[3] for r in pakai}, key=urut)
    baris = [[bulan.index(r[0][:7]), seg.index(r[1]), wil.index(r[2]), ska.index(r[3]), *[round(x) for x in r[4:11]]] for r in pakai]
    out = {"bulan": bulan, "segmen": [{"kode": k, "nama": n} for k, n in SEGMEN],
           "wilayah": [{"kode": w, "nama": wilayah_nama(w)} for w in wil],
           "skala": [{"kode": s, "nama": SKALA[s]} for s in ska], "kolom": KOLOM, "baris": baris,
           "dibuang": {"bulan_null": len(rows) - len(ada), "nol": len(ada) - len(baris), "asal": len(rows)}}
    with open(f"{ROOT}/analisa/monitoring-bulanan/data.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(baris)} baris, {len(bulan)} bulan ({bulan[0]} sampai {bulan[-1]}), dibuang {out['dibuang']}")


if __name__ == "__main__":
    main(sys.argv[1])
