"""Ubah tabel BPS hasil crawling (data/eksternal/raw/bps_*.txt) menjadi data/eksternal/provinsi.csv.

Tabel diambil dari bps.go.id (Tabel Statistik) lewat browser karena situsnya dirender JavaScript.
Setiap file raw memuat judul tabel, alamat, tanggal pembaruan, dan nilai "PROVINSI|angka" per tahun.
Enam provinsi Papua digabung menjadi PAPUA RAYA (jumlah untuk orang, rata-rata tertimbang penduduk
bekerja untuk laju PDRB). Jalankan: .venv/bin/python scripts/bangun_provinsi.py
"""
import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "eksternal" / "raw"
OUT = ROOT / "data" / "eksternal" / "provinsi.csv"
PAPUA = {"PAPUA", "PAPUA BARAT", "PAPUA BARAT DAYA", "PAPUA SELATAN", "PAPUA TENGAH", "PAPUA PEGUNUNGAN"}


def angka(s: str) -> float | None:
    s = s.strip()
    return None if s in ("", "-") else float(s.replace(".", "").replace(",", "."))


def baca(nama: str) -> tuple[str, dict[str, dict[str, float]]]:
    """Kembalikan (sumber, {label_tahun: {provinsi: nilai}})."""
    baris = (RAW / nama).read_text(encoding="utf-8").splitlines()
    sumber = baris[0].lstrip("# ").strip()
    data = {}
    for line in baris[1:]:
        if not line.strip():
            continue
        label, isi = line.split(":", 1) if ":" in line.split("|")[0] else ("", line)
        data[label] = {p: v for p, v in ((x.split("|")[0], angka(x.split("|")[1])) for x in isi.split(";")) if v is not None}
    return sumber, data


def gabung_papua(nilai: dict[str, float], bobot: dict[str, float] | None) -> dict[str, float]:
    out = {p: v for p, v in nilai.items() if p not in PAPUA and p != "INDONESIA"}
    ada = [p for p in PAPUA if p in nilai]
    if bobot is None:
        out["PAPUA RAYA"] = sum(nilai[p] for p in ada)
    else:
        w = sum(bobot.get(p, 0) for p in ada)
        out["PAPUA RAYA"] = sum(nilai[p] * bobot.get(p, 0) for p in ada) / w if w else float("nan")
    return out


def main() -> None:
    rows = []
    src, agu = baca("bps_bekerja_agustus.txt")
    for th, nilai in agu.items():
        for p, v in gabung_papua(nilai, None).items():
            rows.append((int(th), p, "bekerja", v, f"{src}; Agustus {th}"))
    src_f, feb = baca("bps_bekerja_2026_02.txt")
    for p, v in gabung_papua(feb[""], None).items():
        rows.append((2026, p, "bekerja", v, f"{src_f}; Februari 2026 (Agustus 2026 belum terbit)"))
    src_g, pdrb = baca("bps_pdrb_growth.txt")
    for th, nilai in pdrb.items():
        bobot = agu.get(th) or agu[max(agu)]
        for p, v in gabung_papua(nilai, bobot).items():
            note = "; PAPUA RAYA = rata-rata tertimbang penduduk bekerja" if p == "PAPUA RAYA" else ""
            rows.append((int(th), p, "pdrb_growth_pct", round(v, 4), f"{src_g}{note}"))
    # Lapisan 5 lapis (analisa cabang): tingkat provinsi, dipakai services/analisa_layer.py. Rata-rata tertimbang penduduk bekerja untuk PAPUA RAYA.
    for berkas, var in (("bps_informal_2025.txt", "informal_pct"), ("bps_tpt_2026.txt", "tpt_pct"), ("ump_2026.txt", "ump"),
                        ("bps_upah_buruh_2026_02.txt", "upah_buruh")):
        src_v, tbl = baca(berkas)
        for th, nilai in tbl.items():
            bobot = agu.get(th) or agu[max(agu)]
            for p, v in gabung_papua(nilai, bobot).items():
                note = "; PAPUA RAYA = rata-rata tertimbang penduduk bekerja" if p == "PAPUA RAYA" else ""
                rows.append((int(th), p, var, round(v, 4), f"{src_v}{note}"))
    with OUT.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["tahun", "provinsi", "variabel", "nilai", "sumber"])
        w.writerows(sorted(rows, key=lambda r: (r[2], r[0], r[1])))
    print(f"{len(rows)} baris ditulis ke {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
