"""Petakan setiap kode kantor ke provinsi BPS, lalu tulis data/eksternal/kantor_provinsi.csv.

Aturan: huruf awal kode kantor menandai wilayah (A Aceh, B Sumut, ...). Kantor di wilayah yang
mencakup lebih dari satu provinsi dipetakan lewat nama kotanya (daftar PENGECUALIAN di bawah).
Enam provinsi Papua digabung menjadi PAPUA RAYA karena BPS baru memecahnya pada 2023 dan wilayah
kerja kantor di sana melintasi provinsi baru. Kantor berlabel "Kode ..." mengikuti huruf awalnya
dan ditandai "perlu dicek". Jalankan: .venv/bin/python scripts/petakan_provinsi.py
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "eksternal" / "kantor_provinsi.csv"

AWALAN = {
    "A": "ACEH", "B": "SUMATERA UTARA", "C": "SUMATERA BARAT", "D": "RIAU", "E": "JAMBI",
    "G": "SUMATERA SELATAN", "H": "LAMPUNG", "J": "DKI JAKARTA", "L": "JAWA TENGAH", "N": "JAWA TIMUR",
    "P": "KALIMANTAN BARAT", "R": "KALIMANTAN SELATAN", "S": "KALIMANTAN TIMUR", "T": "SULAWESI TENGAH",
    "W": "SULAWESI SELATAN", "0": "MALUKU", "1": "PAPUA RAYA", "X": "BALI",
}
# Kanwil satu provinsi menimpa awalan (huruf K dipakai Jawa Barat dan Banten).
KANWIL = {904: "JAWA BARAT", 910: "BANTEN", 903: "DKI JAKARTA", 906: "JAWA TIMUR"}
PENGECUALIAN = {
    "KEP. RIAU": "D01 D02 D07 D09 D16",
    "BENGKULU": "G01 G10 G11",
    "KEP. BANGKA BELITUNG": "G02 G05",
    "DI YOGYAKARTA": "L03 L13 L16 L17 L18",
    "KALIMANTAN TENGAH": "R01 R03 R04 R07 R10 R11 R12",
    "KALIMANTAN UTARA": "S02 S09 S10",
    "SULAWESI UTARA": "T00 T10 T11 T12",
    "GORONTALO": "T02 T13",
    "SULAWESI TENGGARA": "W01 W09 W24 W25",
    "SULAWESI BARAT": "W11 W12 W13 W26",
    "MALUKU UTARA": "001 004 005",
    "NUSA TENGGARA BARAT": "X03 X07 X11 X12 X13",
    "NUSA TENGGARA TIMUR": "X01 X06 X14 X15 X16 X17",
}


def provinsi(kode: str, kanwil: int) -> str:
    for prov, daftar in PENGECUALIAN.items():
        if kode in daftar.split():
            return prov
    return KANWIL.get(kanwil) or AWALAN[kode[0]]


def main() -> None:
    master = json.loads((ROOT / "data" / "seed" / "kantor_master.json").read_text(encoding="utf-8"))
    with OUT.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["kode_kantor", "nama_kantor", "provinsi", "catatan"])
        for k in sorted(master["kantor"], key=lambda r: r["k"]):
            cat = "perlu dicek: nama kantor belum ada" if k["n"].startswith("Kode ") else ""
            w.writerow([k["k"], k["n"], provinsi(k["k"], k["w"]), cat])
    print(f"{len(master['kantor'])} kantor dipetakan ke {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
