"""Konvensi folder data, dipakai bersama oleh skrip manifest dan validasi.

Satu rekaman = satu file:
    data/<indikator>/<tahun>/<bulan>/<indikator>_<tahun>_<bulan>_<hari>.json
Harus sama dengan js/data/paths.js.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
KATALOG = os.path.join(DATA, "katalog.json")
MANIFEST = os.path.join(DATA, "manifest.json")
BUNDLE = os.path.join(DATA, "bundle.json")

RECORD_RE = re.compile(
    r"^(?P<id>[a-z0-9_]+)/(?P<y>\d{4})/(?P<m>\d{2})/"
    r"(?P=id)_(?P=y)_(?P=m)_(?P<d>\d{2})\.json$"
)


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_json(path, obj):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")


def record_files():
    """Semua file rekaman sebagai (path relatif terhadap data/, path absolut)."""
    for base, _dirs, files in os.walk(DATA):
        for name in files:
            full = os.path.join(base, name)
            rel = os.path.relpath(full, DATA).replace(os.sep, "/")
            if "/" in rel and name.endswith(".json"):
                yield rel, full


def parse_record_path(rel):
    """Kembalikan (indikator, 'YYYY-MM-DD') atau None bila nama tidak sesuai konvensi."""
    m = RECORD_RE.match(rel)
    if not m:
        return None
    return m.group("id"), f"{m.group('y')}-{m.group('m')}-{m.group('d')}"


def build_manifest():
    """Daftar tanggal per indikator, urut naik, sesuai katalog."""
    ids = [i["id"] for i in load_json(KATALOG)["indikator"]]
    dates = {i: [] for i in ids}
    for rel, _ in record_files():
        parsed = parse_record_path(rel)
        if parsed and parsed[0] in dates:
            dates[parsed[0]].append(parsed[1])
    return {
        "versi_skema": 1,
        "pola_path": "{indikator}/{tahun}/{bulan}/{indikator}_{tahun}_{bulan}_{hari}.json",
        "indikator": {i: sorted(dates[i]) for i in ids},
    }


def build_bundle(manifest):
    """Semua rekaman dalam satu berkas {id: {tanggal: rekaman}}, supaya situs memuat data dengan satu permintaan."""
    rekaman = {}
    for ind, tanggal_list in manifest["indikator"].items():
        rekaman[ind] = {}
        for t in tanggal_list:
            y, m, dd = t.split("-")
            rekaman[ind][t] = load_json(os.path.join(DATA, ind, y, m, f"{ind}_{y}_{m}_{dd}.json"))
    return {"versi_skema": 1, "rekaman": rekaman}


def write_bundle(bundle):
    """Tulis ringkas (tanpa indentasi): berkas ini dibaca mesin, bukan manusia."""
    with open(BUNDLE, "w", encoding="utf-8") as f:
        json.dump(bundle, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
