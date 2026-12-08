"""Jalankan satu tugas dan catat keluarannya ke logs/<nama>/<nama>_<tahun>_<bulan>_<hari>.log.

Inilah yang dipanggil oleh launchd, cron, atau Task Scheduler, jadi semua jalur
dibuat mutlak dan folder kerja selalu akar repo.
"""
import datetime as dt
import os
import subprocess
import sys

from .model import ROOT

LOG_DIR = os.path.join(ROOT, "logs")


def perintah_nyata(perintah):
    """Ganti 'python' dengan interpreter yang sedang dipakai."""
    args = list(perintah)
    if args and args[0] in ("python", "python3", "py"):
        args[0] = sys.executable
    return args


def log_path(nama, waktu):
    folder = os.path.join(LOG_DIR, nama)
    os.makedirs(folder, exist_ok=True)
    return os.path.join(folder, f"{nama}_{waktu:%Y_%m_%d}.log")


def jalankan(tugas, timeout=4 * 3600):
    mulai = dt.datetime.now().astimezone()
    path = log_path(tugas.nama, mulai)
    args = perintah_nyata(tugas.perintah)
    with open(path, "a", encoding="utf-8") as log:
        log.write(f"\n=== {mulai:%Y-%m-%d %H:%M:%S %z} mulai: {' '.join(args)}\n")
        log.flush()
        try:
            hasil = subprocess.run(args, cwd=ROOT, stdout=log, stderr=subprocess.STDOUT,
                                   timeout=timeout)
            kode = hasil.returncode
        except subprocess.TimeoutExpired:
            kode = 124
            log.write(f"x dihentikan setelah {timeout} detik\n")
        except OSError as e:
            kode = 127
            log.write(f"x gagal menjalankan perintah: {e}\n")
        selesai = dt.datetime.now().astimezone()
        detik = int((selesai - mulai).total_seconds())
        log.write(f"=== {selesai:%H:%M:%S} selesai, kode {kode}, {detik} detik\n")
    print(f"{'v' if kode == 0 else 'x'} {tugas.nama}: kode {kode}, log {os.path.relpath(path, ROOT)}")
    return kode
