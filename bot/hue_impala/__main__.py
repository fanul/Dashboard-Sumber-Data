"""Bot penarik data Impala lewat Hue.

Pemakaian (dari akar repo):
    python3 -m bot.hue_impala <indikator>             # jalankan queries/<indikator>.sql
    python3 -m bot.hue_impala --semua                 # jalankan semua queries/*.sql
    python3 -m bot.hue_impala uji --sql "select 1"    # query langsung
Opsi: --tanggal YYYY-MM-DD (bawaan hari ini), --database nama_db.

Di dalam file .sql boleh memakai ${tanggal}, ${tahun}, ${bulan}, ${hari}.
"""
import argparse
import datetime as dt
import glob
import os
import sys

from .client import HueClient, HueError
from .config import ROOT, load_settings
from .storage import save_result

QUERY_DIR = os.path.join(ROOT, "queries")


def render(sql, tanggal):
    for key, val in {"tanggal": tanggal.isoformat(), "tahun": f"{tanggal.year:04d}",
                     "bulan": f"{tanggal.month:02d}", "hari": f"{tanggal.day:02d}"}.items():
        sql = sql.replace("${" + key + "}", val)
    return sql


def read_query(indikator):
    path = os.path.join(QUERY_DIR, f"{indikator}.sql")
    if not os.path.exists(path):
        raise SystemExit(f"Tidak ada {path}; buat file query atau pakai --sql")
    with open(path, encoding="utf-8") as f:
        return f.read()


def parse_args(argv):
    p = argparse.ArgumentParser(prog="python3 -m bot.hue_impala", description=__doc__,
                                formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("indikator", nargs="?", help="nama query/indikator, huruf kecil_garis_bawah")
    p.add_argument("--sql", help="teks query langsung, menggantikan file .sql")
    p.add_argument("--semua", action="store_true", help="jalankan semua queries/*.sql")
    p.add_argument("--tanggal", type=dt.date.fromisoformat, default=dt.date.today())
    p.add_argument("--database", help="database Impala, bila query tidak menulis nama db")
    args = p.parse_args(argv)
    if not args.semua and not args.indikator:
        p.error("sebutkan indikator atau --semua")
    return args


def jobs(args):
    if args.semua:
        for path in sorted(glob.glob(os.path.join(QUERY_DIR, "*.sql"))):
            name = os.path.splitext(os.path.basename(path))[0]
            yield name, read_query(name)
    else:
        yield args.indikator, args.sql or read_query(args.indikator)


def main(argv=None):
    args = parse_args(argv if argv is not None else sys.argv[1:])
    settings = load_settings()
    client = HueClient(settings)
    failed = 0
    for name, sql in jobs(args):
        sql = render(sql, args.tanggal)
        print(f"> {name}: menjalankan query di Impala ...", flush=True)
        try:
            columns, rows = client.run(sql, args.database)
        except HueError as e:
            failed += 1
            print(f"x {name}: {e}", file=sys.stderr)
            continue
        xlsx, js = save_result(settings.export_dir, name, args.tanggal, sql, columns, rows)
        print(f"v {name}: {len(rows)} baris -> {os.path.relpath(xlsx, ROOT)} dan .json")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
