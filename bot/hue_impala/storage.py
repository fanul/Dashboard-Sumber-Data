"""Simpan hasil query mengikuti konvensi folder proyek.

    <export_dir>/<indikator>/<tahun>/<bulan>/<indikator>_<tahun>_<bulan>_<hari>.xlsx
    <export_dir>/<indikator>/<tahun>/<bulan>/<indikator>_<tahun>_<bulan>_<hari>.json

Bawaan export_dir adalah exports/ (di-gitignore), karena hasil Impala bisa berisi
data rinci yang tidak boleh terbit di repo publik.
"""
import datetime as dt
import json
import os
import re

from .xlsx import write_xlsx

NAME_RE = re.compile(r"^[a-z0-9_]+$")


def record_paths(export_dir, indikator, tanggal):
    if not NAME_RE.match(indikator):
        raise ValueError("Nama indikator hanya huruf kecil, angka, dan garis bawah")
    y, m, d = f"{tanggal.year:04d}", f"{tanggal.month:02d}", f"{tanggal.day:02d}"
    folder = os.path.join(export_dir, indikator, y, m)
    stem = os.path.join(folder, f"{indikator}_{y}_{m}_{d}")
    return folder, stem + ".xlsx", stem + ".json"


def save_result(export_dir, indikator, tanggal, sql, columns, rows):
    """Tulis .xlsx dan .json; kembalikan path keduanya."""
    folder, xlsx_path, json_path = record_paths(export_dir, indikator, tanggal)
    os.makedirs(folder, exist_ok=True)
    write_xlsx(xlsx_path, columns, rows, sheet_name=indikator)
    meta = {
        "indikator": indikator,
        "tanggal": tanggal.isoformat(),
        "ditarik_pada": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "sumber": "Hue Impala (butik)",
        "query": sql.strip(),
        "jumlah_baris": len(rows),
        "kolom": columns,
        "baris": rows,
    }
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2, default=str)
        f.write("\n")
    return xlsx_path, json_path
