"""Data eksternal: makro/geopolitik (per tahun) dan ekonometrika lokal (per kantor).

Format file ada di data/eksternal/README.md. Bila file kosong atau tidak ada, lapisan terkait
dilaporkan "menunggu data" dan aplikasi tidak mengarang angka.
"""
import pandas as pd

from simtarget.config import EKSTERNAL

MAKRO = EKSTERNAL / "makro.csv"
LOKAL = EKSTERNAL / "lokal.csv"
KATALOG = EKSTERNAL / "variabel.csv"
PROVINSI = EKSTERNAL / "provinsi.csv"
KANTOR_PROVINSI = EKSTERNAL / "kantor_provinsi.csv"


def _read(path, kolom):
    if not path.exists():
        return pd.DataFrame(columns=kolom)
    df = pd.read_csv(path, dtype=str, comment="#").dropna(how="all")
    missing = [k for k in kolom if k not in df.columns]
    if missing:
        raise ValueError(f"{path.name} tidak punya kolom {missing}")
    df["nilai"] = pd.to_numeric(df["nilai"].str.replace(",", "."), errors="coerce")
    return df.dropna(subset=["nilai"])


def makro() -> pd.DataFrame:
    """Tabel lebar: index tahun, kolom variabel. Baris proyeksi ikut, ditandai di makro_jenis()."""
    df = _read(MAKRO, ["tahun", "variabel", "nilai", "jenis", "sumber"])
    if df.empty:
        return pd.DataFrame()
    df["tahun"] = df["tahun"].astype(int)
    return df.pivot_table(index="tahun", columns="variabel", values="nilai", aggfunc="last").sort_index()


def makro_sumber() -> list[dict]:
    df = _read(MAKRO, ["tahun", "variabel", "nilai", "jenis", "sumber"])
    if df.empty:
        return []
    g = df.groupby("variabel").agg(sumber=("sumber", lambda s: "; ".join(dict.fromkeys(s))), awal=("tahun", "min"), akhir=("tahun", "max"))
    return [{"variabel": k, **v} for k, v in g.to_dict("index").items()]


def lokal() -> pd.DataFrame:
    """Tabel lebar: index kode_kantor, kolom variabel lokal (misalnya pertumbuhan PDRB, UMK)."""
    df = _read(LOKAL, ["kode_kantor", "variabel", "nilai", "sumber"])
    if df.empty:
        return pd.DataFrame()
    return df.pivot_table(index="kode_kantor", columns="variabel", values="nilai", aggfunc="last")


def provinsi() -> pd.DataFrame:
    """Data provinsi panjang (tahun, provinsi, variabel, nilai, sumber) dari BPS; lihat scripts/bangun_provinsi.py."""
    df = _read(PROVINSI, ["tahun", "provinsi", "variabel", "nilai", "sumber"])
    if not df.empty:
        df["tahun"] = df["tahun"].astype(int)
    return df


def provinsi_sumber() -> list[dict]:
    df = provinsi()
    if df.empty:
        return []
    g = df.groupby("variabel").agg(sumber=("sumber", "first"), tahun=("tahun", lambda s: sorted(set(s))))
    return [{"variabel": k, **v} for k, v in g.to_dict("index").items()]


def kantor_provinsi() -> pd.Series:
    """kode_kantor -> provinsi (scripts/petakan_provinsi.py)."""
    if not KANTOR_PROVINSI.exists():
        return pd.Series(dtype=str)
    df = pd.read_csv(KANTOR_PROVINSI, dtype=str)
    return df.set_index("kode_kantor")["provinsi"]


POTENSI_KAB = EKSTERNAL / "raw" / "potensi_kabupaten.txt"
# Kabupaten/kota penyangga Jakarta (Bogor, Depok, Tangerang, Tangerang Selatan, Bekasi); DKI semua kode 31xx.
JABODETABEK = {"3201", "3271", "3276", "3216", "3275", "3603", "3671", "3674"}
SUMBER_KOLAM = 'Sheet "potensi" di spreadsheet Pak Pram Cascading 2025 (data internal, ditempel pengguna 2026-12-08; dianggap posisi terkini 2026 atas arahan Izza)'


def kolam() -> pd.DataFrame:
    """Kolam potensi pekerja per kantor (pu, bpu, jakon, total). Kabupaten yang dilayani beberapa kantor dibagi rata
    sesuai kolom "Banyak Tershare Kabupaten". Kode kantor angka (Maluku, Papua) ditulis tiga digit."""
    if not POTENSI_KAB.exists():
        return pd.DataFrame(columns=["pu", "bpu", "jakon", "total"])
    df = pd.read_csv(POTENSI_KAB, sep=";", comment="#", dtype=str)
    angka = lambda s: pd.to_numeric(s.str.replace(",", "").replace("-", "0"), errors="coerce").fillna(0.0)
    n = angka(df["N_SHARE"]).clip(lower=1)
    out = pd.DataFrame({
        "kode": df["KODE_KANTOR"].str.strip().map(lambda k: k.zfill(3) if k.isdigit() else k),
        "pu": angka(df["POT_PU"]) / n, "bpu": angka(df["POT_BPU"]) / n,
        "jakon": angka(df["POT_JAKON"]) / n, "total": angka(df["POT_TOTAL"]) / n,
    })
    kab = df["KODE_KABUPATEN"].str.replace(",", "").str.strip()
    out["jabo"] = (kab.str.startswith("31") | kab.isin(JABODETABEK)).astype(float)
    return out.groupby("kode").agg({"pu": "sum", "bpu": "sum", "jakon": "sum", "total": "sum", "jabo": "max"})
