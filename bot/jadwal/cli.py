"""Baris perintah penjadwal.

    python3 jadwal.py daftar            # script apa saja yang dijadwalkan, dan apakah sudah terpasang
    python3 jadwal.py pasang [--coba]   # pasang semua tugas aktif ke penjadwal sistem
    python3 jadwal.py lepas  [--coba]   # hapus semua jadwal bot dari sistem
    python3 jadwal.py jalankan <nama>   # jalankan satu tugas sekarang (dipakai penjadwal)
    python3 jadwal.py jalankan --semua  # jalankan semua tugas aktif sekarang

Penjadwal dipilih otomatis: launchd di macOS, cron di Linux, Task Scheduler di Windows.
--sistem macos|linux|windows memaksa pilihan (berguna dengan --coba).
"""
import argparse
import platform
import sys

from . import cron, launchd, windows
from .model import cari, muat
from .runner import jalankan, perintah_nyata

SISTEM = {"macos": launchd, "linux": cron, "windows": windows}


def sistem_ini():
    return {"Darwin": "macos", "Windows": "windows"}.get(platform.system(), "linux")


def parse(argv):
    p = argparse.ArgumentParser(prog="python3 jadwal.py", description=__doc__,
                                formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("aksi", choices=["daftar", "pasang", "lepas", "jalankan"])
    p.add_argument("nama", nargs="?", help="nama tugas untuk 'jalankan'")
    p.add_argument("--semua", action="store_true", help="jalankan semua tugas aktif")
    p.add_argument("--coba", action="store_true", help="tampilkan saja, jangan ubah sistem")
    p.add_argument("--sistem", choices=sorted(SISTEM), default=sistem_ini())
    return p.parse_args(argv)


def daftar_cmd(semua, mod):
    try:
        ada = set(mod.terpasang())
    except (OSError, FileNotFoundError):
        ada = set()
    print(f"{'Nama':<24} {'Aktif':<6} {'Terpasang':<10} Jadwal")
    for t in semua:
        print(f"{t.nama:<24} {'ya' if t.aktif else 'tidak':<6} "
              f"{'ya' if t.nama in ada else 'tidak':<10} {t.ringkas()}")
        print(f"{'':<24} script: {' '.join(t.perintah)}")
        if t.keterangan:
            print(f"{'':<24} {t.keterangan}")
    asing = ada - {t.nama for t in semua}
    if asing:
        print(f"\nTerpasang tetapi tidak ada di jadwal.json: {', '.join(sorted(asing))}")


def main(argv=None):
    args = parse(sys.argv[1:] if argv is None else argv)
    semua = muat()
    aktif = [t for t in semua if t.aktif]
    mod = SISTEM[args.sistem]
    python = perintah_nyata(["python"])[0]
    if args.aksi == "daftar":
        daftar_cmd(semua, mod)
        return 0
    if args.aksi == "jalankan":
        if args.semua:
            return max([jalankan(t) for t in aktif], default=0)
        if not args.nama:
            raise SystemExit("sebutkan nama tugas atau --semua")
        return jalankan(cari(semua, args.nama))
    if args.coba:
        print(mod.render(aktif, python) if args.aksi == "pasang"
              else f"akan melepas: {', '.join(mod.terpasang()) or '(tidak ada)'}")
        return 0
    if args.sistem != sistem_ini():
        raise SystemExit(f"Komputer ini {sistem_ini()}; --sistem {args.sistem} hanya untuk --coba")
    mod.pasang(aktif, python) if args.aksi == "pasang" else mod.lepas()
    return 0
