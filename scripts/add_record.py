"""Tambah atau perbarui satu rekaman di folder data/, lalu perbarui manifest.

Contoh (pembaruan harian):
    python3 scripts/add_record.py tenaga_kerja_aktif 2026-12-07 49012345 \
        --sumber "Dashboard internal, 7 Desember 2026" --keterangan "Angka sementara."

Rincian per komponen bisa diberikan berulang: --rincian "Penerima Upah (PU)=27000000".
Nilai kosong: pakai "null" sebagai nilai dan wajib isi --keterangan.
"""
import argparse
import datetime
import os
import sys

from datalib import DATA, KATALOG, MANIFEST, build_manifest, load_json, write_json


def parse_parts(items):
    rows = []
    for item in items or []:
        nama, _, nilai = item.rpartition("=")
        if not nama:
            sys.exit(f"Format komponen salah: {item!r}, harus Nama=angka")
        rows.append({"nama": nama, "nilai": float(nilai) if "." in nilai else int(nilai)})
    return rows


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("indikator")
    ap.add_argument("tanggal", help="YYYY-MM-DD")
    ap.add_argument("nilai", help='angka dalam satuan dasar (rupiah penuh), atau "null"')
    ap.add_argument("--sumber")
    ap.add_argument("--keterangan")
    ap.add_argument("--info")
    ap.add_argument("--ditulis-dalam", choices=["juta", "miliar"])
    ap.add_argument("--rincian", action="append")
    ap.add_argument("--proporsi", action="append")
    a = ap.parse_args()

    ids = {i["id"] for i in load_json(KATALOG)["indikator"]}
    if a.indikator not in ids:
        sys.exit(f"Indikator tidak dikenal. Pilihan: {', '.join(sorted(ids))}")
    tanggal = datetime.date.fromisoformat(a.tanggal).isoformat()
    nilai = None if a.nilai == "null" else (float(a.nilai) if "." in a.nilai else int(a.nilai))

    rec = {"indikator": a.indikator, "tanggal": tanggal, "nilai": nilai}
    for key, val in (("ditulis_dalam", a.ditulis_dalam), ("rincian", parse_parts(a.rincian)),
                     ("proporsi", parse_parts(a.proporsi)), ("info", a.info),
                     ("sumber", a.sumber), ("keterangan", a.keterangan)):
        if val:
            rec[key] = val

    y, m, d = tanggal.split("-")
    folder = os.path.join(DATA, a.indikator, y, m)
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, f"{a.indikator}_{y}_{m}_{d}.json")
    write_json(path, rec)
    write_json(MANIFEST, build_manifest())
    print(f"Ditulis {os.path.relpath(path)}; jalankan scripts/validate_data.py sebelum commit")


if __name__ == "__main__":
    main()
