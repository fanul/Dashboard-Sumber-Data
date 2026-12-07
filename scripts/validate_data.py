"""Periksa katalog dan setiap file rekaman sebelum data dipakai dasbor.

Pemakaian: python3 scripts/validate_data.py
Keluar dengan kode 1 dan daftar masalah bila ada yang tidak sesuai kontrak
(lihat docs/ARSITEKTUR.md, bagian Kontrak data).
"""
import datetime
import re
import sys

from datalib import KATALOG, load_json, parse_record_path, record_files

SATUAN = {"orang", "perusahaan", "rupiah", "kasus", "persen"}
IKON = {"users", "act", "bld", "wal", "clip", "grow", "ph", "pct"}
HEX = re.compile(r"^#[0-9a-f]{6}$")
KUNCI_IND = {"id", "nama", "satuan", "deskripsi", "ikon", "warna", "kata_kunci"}
KUNCI_REKAMAN = {"indikator", "tanggal", "nilai", "ditulis_dalam", "rincian",
                 "proporsi", "tabel", "asumsi", "perbedaan", "catatan_rincian", "info", "sumber", "keterangan",
                 "tidak_sebanding"}
KUNCI_TEKS = ("asumsi", "catatan_rincian", "info", "sumber", "keterangan", "tidak_sebanding")


def is_num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check_katalog(kat, err):
    ids = set()
    for ind in kat.get("indikator", []):
        where = f"katalog: {ind.get('id', '?')}"
        if set(ind) != KUNCI_IND:
            err(f"{where}: kunci harus {sorted(KUNCI_IND)}")
        if ind.get("id") in ids:
            err(f"{where}: id ganda")
        ids.add(ind.get("id"))
        if ind.get("satuan") not in SATUAN:
            err(f"{where}: satuan tidak dikenal")
        if ind.get("ikon") not in IKON:
            err(f"{where}: ikon tidak dikenal")
        warna = ind.get("warna", {})
        if not all(HEX.match(warna.get(k, "")) for k in ("aksen", "latar")):
            err(f"{where}: warna aksen dan latar harus #rrggbb")
    return {i["id"]: i for i in kat.get("indikator", [])}


def check_parts(rows, where, err):
    if not isinstance(rows, list) or not rows:
        err(f"{where}: harus daftar berisi minimal satu komponen")
        return
    for r in rows:
        if set(r) != {"nama", "nilai"} or not isinstance(r["nama"], str) or not is_num(r["nilai"]):
            err(f"{where}: setiap komponen harus {{nama: teks, nilai: angka}}")


def check_tables(tables, where, err):
    if not isinstance(tables, list) or not tables:
        return err(f"{where}: harus daftar berisi minimal satu tabel")
    for t in tables:
        if set(t) != {"judul", "kolom", "baris", "sumber"} or not t["kolom"]:
            err(f"{where}: setiap tabel harus {{judul, kolom, baris, sumber}}")
            continue
        for r in t["baris"]:
            ok = isinstance(r.get("nilai"), list) and len(r["nilai"]) == len(t["kolom"])
            if not ok or not all(is_num(v) for v in r["nilai"]):
                err(f"{where}: baris {r.get('nama')} harus berisi satu angka per kolom")


def check_record(rel, rec, katalog, err):
    parsed = parse_record_path(rel)
    if not parsed:
        return err(f"{rel}: nama atau folder tidak sesuai pola")
    ind_id, tanggal = parsed
    if ind_id not in katalog:
        return err(f"{rel}: indikator tidak ada di katalog")
    if rec.get("indikator") != ind_id or rec.get("tanggal") != tanggal:
        err(f"{rel}: isi indikator/tanggal tidak sama dengan path")
    try:
        datetime.date.fromisoformat(tanggal)
    except ValueError:
        err(f"{rel}: tanggal tidak valid")
    extra = set(rec) - KUNCI_REKAMAN
    if extra:
        err(f"{rel}: kunci tidak dikenal {sorted(extra)}")
    nilai = rec.get("nilai", "hilang")
    if nilai is None:
        if not rec.get("keterangan"):
            err(f"{rel}: nilai kosong wajib disertai keterangan")
    elif not is_num(nilai):
        err(f"{rel}: nilai harus angka atau null")
    elif not rec.get("sumber"):
        err(f"{rel}: nilai wajib disertai sumber")
    if "ditulis_dalam" in rec and (rec["ditulis_dalam"] not in {"juta", "miliar"}
                                   or katalog[ind_id]["satuan"] != "rupiah"):
        err(f"{rel}: ditulis_dalam hanya juta/miliar untuk satuan rupiah")
    for key in KUNCI_TEKS:
        if key in rec and (not isinstance(rec[key], str) or not rec[key].strip()):
            err(f"{rel}: {key} harus teks yang tidak kosong")
    for key in ("rincian", "proporsi"):
        if key in rec:
            check_parts(rec[key], f"{rel}: {key}", err)
    beda = rec.get("perbedaan", ["x"])
    if not isinstance(beda, list) or not beda or not all(isinstance(t, str) and t.strip() for t in beda):
        err(f"{rel}: perbedaan harus daftar teks yang tidak kosong")
    if "tabel" in rec:
        check_tables(rec["tabel"], f"{rel}: tabel", err)


def main():
    problems = []
    err = problems.append
    katalog = check_katalog(load_json(KATALOG), err)
    n = 0
    for rel, full in record_files():
        n += 1
        try:
            rec = load_json(full)
        except ValueError as e:
            err(f"{rel}: JSON tidak valid ({e})")
            continue
        check_record(rel, rec, katalog, err)
    for p in problems:
        print("x", p)
    print(f"{n} rekaman diperiksa, {len(problems)} masalah")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
