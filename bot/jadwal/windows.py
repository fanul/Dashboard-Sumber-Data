"""Windows: satu tugas Task Scheduler per tugas, di folder \\BotImpala\\ (lewat schtasks)."""
import csv
import io
import subprocess

from .model import ENTRY

FOLDER = "\\BotImpala\\"
HARI_WIN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]


def args_buat(tugas, python):
    tr = f'"{python}" "{ENTRY}" jalankan {tugas.nama}'
    args = ["schtasks", "/Create", "/F", "/TN", FOLDER + tugas.nama, "/TR", tr,
            "/ST", tugas.jam_teks]
    if tugas.setiap == "minggu":
        args += ["/SC", "WEEKLY", "/D", ",".join(HARI_WIN[h] for h in tugas.hari)]
    elif tugas.setiap == "bulan":
        args += ["/SC", "MONTHLY", "/D", ",".join(map(str, tugas.tanggal))]
    else:
        args += ["/SC", "DAILY"]
    return args


def render(daftar, python):
    return "\n".join(subprocess.list2cmdline(args_buat(t, python)) for t in daftar)


def terpasang():
    hasil = subprocess.run(["schtasks", "/Query", "/FO", "CSV", "/NH"],
                           capture_output=True, text=True)
    nama = set()
    for row in csv.reader(io.StringIO(hasil.stdout)):
        if row and row[0].startswith(FOLDER):
            nama.add(row[0][len(FOLDER):])
    return sorted(nama)


def lepas():
    for nama in terpasang():
        subprocess.run(["schtasks", "/Delete", "/F", "/TN", FOLDER + nama],
                       capture_output=True)
        print(f"- {nama} dilepas")


def pasang(daftar, python):
    lepas()
    for t in daftar:
        subprocess.run(args_buat(t, python), check=True, capture_output=True)
        print(f"+ {t.nama}: {t.ringkas()}")
