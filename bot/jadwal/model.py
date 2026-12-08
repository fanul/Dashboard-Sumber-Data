"""Baca dan periksa jadwal.json menjadi daftar Tugas.

Bentuk jadwal satu tugas:
    {"setiap": "hari",   "jam": "07:00"}
    {"setiap": "minggu", "hari": ["senin", "kamis"], "jam": "07:00"}
    {"setiap": "bulan",  "tanggal": [1, 15], "jam": "08:00"}
"""
import json
import os
import re
from dataclasses import dataclass

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
JADWAL_FILE = os.path.join(ROOT, "jadwal.json")
ENTRY = os.path.join(ROOT, "jadwal.py")

# Urutan mengikuti cron dan launchd: 0 = Minggu.
HARI = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"]
NAMA_RE = re.compile(r"^[a-z0-9_]+$")
JAM_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")


@dataclass(frozen=True)
class Tugas:
    nama: str
    keterangan: str
    perintah: tuple
    setiap: str          # hari | minggu | bulan
    jam: int
    menit: int
    hari: tuple = ()     # indeks 0..6, hanya untuk minggu
    tanggal: tuple = ()  # 1..31, hanya untuk bulan
    aktif: bool = True

    @property
    def jam_teks(self):
        return f"{self.jam:02d}:{self.menit:02d}"

    def ringkas(self):
        if self.setiap == "hari":
            return f"setiap hari {self.jam_teks}"
        if self.setiap == "minggu":
            return f"setiap {', '.join(HARI[h] for h in self.hari)} {self.jam_teks}"
        return f"tanggal {', '.join(map(str, self.tanggal))} tiap bulan {self.jam_teks}"


def _tugas(raw):
    nama = raw.get("nama", "")
    if not NAMA_RE.match(nama):
        raise ValueError(f"nama tugas '{nama}' harus huruf kecil, angka, garis bawah")
    j = raw.get("jadwal", {})
    m = JAM_RE.match(str(j.get("jam", "")))
    if not m:
        raise ValueError(f"{nama}: jam harus HH:MM, misalnya 07:00")
    setiap = j.get("setiap")
    hari, tanggal = (), ()
    if setiap == "minggu":
        try:
            hari = tuple(sorted(HARI.index(h.lower()) for h in j.get("hari", [])))
        except ValueError:
            raise ValueError(f"{nama}: hari dipilih dari {', '.join(HARI)}") from None
        if not hari:
            raise ValueError(f"{nama}: isi daftar hari untuk jadwal mingguan")
    elif setiap == "bulan":
        tanggal = tuple(sorted(int(t) for t in j.get("tanggal", [])))
        if not tanggal or not all(1 <= t <= 31 for t in tanggal):
            raise ValueError(f"{nama}: tanggal bulanan antara 1 dan 31")
    elif setiap != "hari":
        raise ValueError(f"{nama}: 'setiap' harus hari, minggu, atau bulan")
    perintah = raw.get("perintah")
    if not perintah or not isinstance(perintah, list):
        raise ValueError(f"{nama}: perintah harus daftar, misalnya [\"python\", \"-m\", ...]")
    return Tugas(nama, raw.get("keterangan", ""), tuple(map(str, perintah)), setiap,
                 int(m.group(1)), int(m.group(2)), hari, tanggal, bool(raw.get("aktif", True)))


def muat(path=JADWAL_FILE):
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    daftar = [_tugas(t) for t in data.get("tugas", [])]
    nama = [t.nama for t in daftar]
    dobel = {n for n in nama if nama.count(n) > 1}
    if dobel:
        raise ValueError(f"nama tugas dobel: {', '.join(sorted(dobel))}")
    return daftar


def cari(daftar, nama):
    for t in daftar:
        if t.nama == nama:
            return t
    raise SystemExit(f"Tidak ada tugas '{nama}' di jadwal.json")
