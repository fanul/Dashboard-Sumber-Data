"""Unduh data makro dan geopolitik publik lalu tulis data/eksternal/makro.csv.

Sumber (semuanya publik, tanpa kunci API):
- World Bank WDI: pertumbuhan PDB riil dan inflasi Indonesia (realisasi).
- IMF WEO DataMapper: PDB riil, inflasi, pengangguran (realisasi dan proyeksi 2026-2027).
- FRED DCOILBRENTEU (EIA): rata-rata harga Brent tahunan (realisasi).
- EIA STEO: Brent bulanan 2026-2027 (sebagian realisasi, sisanya proyeksi EIA).
- Caldara dan Iacoviello: Geopolitical Risk Index (GPR) bulanan.
- Bank Indonesia: BI-Rate dari data/eksternal/raw/bi_rate.csv (diambil dari bi.go.id).

GPR dan BI-Rate tidak punya proyeksi resmi; 2027 diisi asumsi tetap di level terakhir dan ditulis
begitu di kolom sumber. Jalankan: .venv/bin/python scripts/unduh_makro.py
"""
import csv
import datetime as dt
import json
import sys
import urllib.request
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "eksternal" / "raw"
OUT = ROOT / "data" / "eksternal" / "makro.csv"
TAHUN = range(2014, 2028)
HARI = dt.date.today().isoformat()


def ambil(url: str, nama: str) -> Path:
    path = RAW / nama
    if not path.exists():
        req = urllib.request.Request(url, headers={"User-Agent": "simtarget/1.0"})
        with urllib.request.urlopen(req, timeout=90) as r:
            path.write_bytes(r.read())
    return path


def wdi(kode: str) -> dict[int, float]:
    url = f"https://api.worldbank.org/v2/country/IDN/indicator/{kode}?format=json&date=2010:2030&per_page=100"
    data = json.loads(ambil(url, f"wdi_{kode}.json").read_text())[1]
    return {int(r["date"]): float(r["value"]) for r in data if r["value"] is not None}


def imf(kode: str) -> dict[int, float]:
    url = f"https://www.imf.org/external/datamapper/api/v1/{kode}/IDN"
    data = json.loads(ambil(url, f"imf_{kode}.json").read_text())["values"][kode]["IDN"]
    return {int(k): float(v) for k, v in data.items()}


def brent_fred() -> dict[int, float]:
    url = "https://fred.stlouisfed.org/graph/fredgraph.csv?id=DCOILBRENTEU&fq=Annual&fam=avg"
    df = pd.read_csv(ambil(url, "fred_brent.csv"))
    df.columns = ["tanggal", "nilai"]
    df["nilai"] = pd.to_numeric(df["nilai"], errors="coerce")
    return {int(t[:4]): float(v) for t, v in df.dropna().itertuples(index=False)}


def brent_steo() -> tuple[dict[int, float], str]:
    path = ambil("https://www.eia.gov/outlooks/steo/xls/STEO_m.xlsx", "STEO_m.xlsx")
    d = pd.read_excel(path, "2tab", header=None)
    tanggal = str(d.iloc[3, 0])
    row = d[d[0] == "BREPUUS"].iloc[0]
    tahun = d.iloc[2].ffill()
    s = pd.DataFrame({"tahun": tahun, "nilai": row}).iloc[2:].dropna()
    s = s[pd.to_numeric(s["tahun"], errors="coerce").notna()]
    return {int(t): float(v) for t, v in s.groupby("tahun")["nilai"].mean().items()}, tanggal


def gpr() -> tuple[dict[int, float], dict[int, int]]:
    d = pd.read_excel(ambil("https://www.matteoiacoviello.com/gpr_files/data_gpr_export.xls", "gpr.xls"))
    d["tahun"] = pd.to_datetime(d["month"]).dt.year
    d = d.dropna(subset=["GPR"])
    g = d.groupby("tahun")["GPR"]
    return g.mean().to_dict(), g.size().to_dict()


def bi_rate() -> tuple[dict[int, float], str]:
    d = pd.read_csv(RAW / "bi_rate.csv", comment="#", parse_dates=["tanggal"]).sort_values("tanggal")
    akhir = d.groupby(d["tanggal"].dt.year).last()
    return akhir["bi_rate_pct"].to_dict(), d["tanggal"].iloc[-1].date().isoformat()


def baris() -> list[tuple]:
    out = []
    add = lambda th, var, v, jenis, src: out.append((th, var, round(float(v), 4), jenis, src))
    terakhir = max(TAHUN) - 1
    for var, kw, ki in (("pdb_riil_pct", "NY.GDP.MKTP.KD.ZG", "NGDP_RPCH"), ("inflasi_pct", "FP.CPI.TOTL.ZG", "PCPIPCH")):
        w, f = wdi(kw), imf(ki)
        for th in TAHUN:
            if th in w:
                add(th, var, w[th], "realisasi", f"World Bank WDI {kw}, diunduh {HARI}")
            elif th in f:
                add(th, var, f[th], "proyeksi", f"IMF WEO DataMapper {ki}, diunduh {HARI}")
    lur = imf("LUR")
    for th in TAHUN:
        if th in lur:
            add(th, "pengangguran_pct", lur[th], "realisasi" if th < terakhir else "proyeksi",
                f"IMF WEO DataMapper LUR (definisi BPS Sakernas), diunduh {HARI}")
    fred, (steo, tgl) = brent_fred(), brent_steo()
    for th in TAHUN:
        if th < terakhir and th in fred:
            add(th, "brent_usd", fred[th], "realisasi", f"FRED DCOILBRENTEU rata-rata tahunan, diunduh {HARI}")
        elif th in steo:
            add(th, "brent_usd", steo[th], "proyeksi", f"EIA STEO {tgl}: rata-rata bulanan (realisasi + proyeksi EIA)")
    rata, bulan = gpr()
    for th in TAHUN:
        if th in rata:
            add(th, "gpr_index", rata[th], "realisasi", f"Caldara-Iacoviello GPR, rata-rata {bulan[th]} bulan, diunduh {HARI}")
    akhir_gpr = max(rata)
    add(akhir_gpr + 1, "gpr_index", rata[akhir_gpr], "proyeksi", f"asumsi: tetap di rata-rata {akhir_gpr} (tidak ada proyeksi resmi)")
    bi, per = bi_rate()
    for th, v in bi.items():
        add(int(th), "bi_rate_pct", v, "realisasi", f"Bank Indonesia BI-Rate posisi akhir tahun (data sampai {per})")
    th_bi = int(max(bi))
    add(th_bi + 1, "bi_rate_pct", bi[th_bi], "proyeksi", f"asumsi: tetap di BI-Rate {per} (tidak ada proyeksi resmi)")
    return sorted(out, key=lambda r: (r[1], r[0]))


def main() -> int:
    RAW.mkdir(parents=True, exist_ok=True)
    rows = baris()
    with OUT.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["tahun", "variabel", "nilai", "jenis", "sumber"])
        w.writerows(rows)
    print(f"{len(rows)} baris ditulis ke {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
