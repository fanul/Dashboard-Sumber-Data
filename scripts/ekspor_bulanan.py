"""Ubah data_per_bulan_perusahaan_aktif_only.xlsx (mis.mis_rkp_perusahaan, aktif = Y, per segmen, wilayah, skala usaha) menjadi analisa/monitoring-bulanan/data.json.

Pemakaian: python3 scripts/ekspor_bulanan.py <data_per_bulan_perusahaan_aktif_only.xlsx> [detil_per_bulan_dengan_piutang.xlsx]
File kedua (opsional) menambah piutang per wilayah, skala, dan kolektibilitas; skala teks dipetakan ke kode, piutang tanpa segmen.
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
SKALA = {"0": "Kode 0 (BPU, PMI, dan tanpa kode skala)", "1": "Usaha besar", "2": "Usaha menengah", "3": "Usaha kecil",
         "4": "Usaha mikro", "5": "Non ASN", }
TEKS_SKALA = {"BESAR": "1", "MENENGAH": "2", "KECIL": "3", "MIKRO": "4", "NON ASN": "5"}
KOLEK = ["lancar", "kurang_lancar", "macet", "diragukan"]
KW = {"1": "Sumbagut", "2": "Sumbagsel", "3": "DKI Jakarta", "4": "Jawa Barat", "5": "Jateng & DIY", "6": "Jawa Timur",
      "7": "Kalimantan", "8": "Sulawesi Maluku", "9": "Sumbarriau", "10": "Banten", "11": "Banuspa"}


def wilayah_nama(kode):
    if kode in KW:
        return f"Wilayah {kode} (diduga {KW[kode]})"
    return {"0": "Wilayah 0 (kode tanpa label)", "12": "Wilayah 12 (kode tanpa label)", "NULL": "Tanpa kode wilayah"}[kode]


def piutang(path, bulan, wil, ska):
    """Piutang per bulan, wilayah, skala, kolektibilitas. Skala teks jadi kode; baris kembar (join tanpa segmen) diambil sekali."""
    ws = openpyxl.load_workbook(path, read_only=True, data_only=True).active
    peta = {}
    for r in ws.iter_rows(min_row=2, values_only=True):
        if r[4] not in KOLEK:
            continue
        sk = TEKS_SKALA.get(r[3], "0" if r[3] in (None, "", "NULL") else str(r[3]).strip())
        peta[(bulan.index(r[0][:7]), wil.index(str(r[2])), ska.index(sk), KOLEK.index(r[4]))] = [round(r[12] or 0), round(r[13] or 0)]
    baris = [[*k, *v] for k, v in sorted(peta.items()) if any(v)]
    return {"kolek": KOLEK, "bulan_ada": sorted({k[0] for k in peta}), "baris": baris}


def main(path, path_piutang=None):
    ws = openpyxl.load_workbook(path, data_only=True).active
    rows = [r for r in ws.iter_rows(min_row=2, values_only=True)]
    ada = [r for r in rows if r[0] != "NULL"]
    bulan = sorted({r[0][:7] for r in ada})
    # Skala kosong atau NULL dipetakan ke "0", sama dengan query sumber (coalesce(nullif(trim(skala_usaha), ''), '0')).
    gab = {}
    for r in ada:
        k = (r[0], r[1], r[2], "0" if r[3] in (None, "", "NULL") else str(r[3]).strip())
        gab[k] = [a + (b or 0) for a, b in zip(gab.get(k, [0] * 7), r[4:11])]
    pakai = [[*k, *v] for k, v in gab.items() if any(round(x) for x in v)]
    seg = [k for k, _ in SEGMEN if any(r[1] == k for r in pakai)]
    urut = lambda x: (x == "NULL", int(x) if x != "NULL" else 0)
    wil, ska = sorted({r[2] for r in pakai}, key=urut), sorted({r[3] for r in pakai}, key=urut)
    baris = [[bulan.index(r[0][:7]), seg.index(r[1]), wil.index(r[2]), ska.index(r[3]), *[round(x) for x in r[4:11]]] for r in pakai]
    out = {"bulan": bulan, "segmen": [{"kode": k, "nama": n} for k, n in SEGMEN if k in seg],
           "wilayah": [{"kode": w, "nama": wilayah_nama(w)} for w in wil],
           "skala": [{"kode": s, "nama": SKALA[s]} for s in ska], "kolom": KOLOM, "baris": baris,
           "dibuang": {"bulan_null": len(rows) - len(ada), "nol": len(gab) - len(baris), "asal": len(rows)}}
    if path_piutang:
        out["piutang"] = piutang(path_piutang, bulan, wil, ska)
    with open(f"{ROOT}/analisa/monitoring-bulanan/data.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(baris)} baris, {len(bulan)} bulan ({bulan[0]} sampai {bulan[-1]}), dibuang {out['dibuang']}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
