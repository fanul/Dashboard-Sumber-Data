"""Baca sumber_data.xlsx (snapshot per kantor) menjadi realisasi per kantor, dengan cache CSV."""
from functools import lru_cache

import pandas as pd

from simtarget import config
from simtarget.infra import seed_repo

KOLOM = {
    "tk_jkk": "sum(tk_aktif_jkk)",
    "tk_jht": "sum(tk_aktif_jht)",
    "tk_jp": "sum(tk_aktif_jpn)",
    "iuran": "sum(nom_pendapatan_iuran)",
}


def _cache_path():
    src = config.load().kantor_xlsx
    stamp = int(src.stat().st_mtime)
    return config.CACHE / f"kantor_{stamp}.csv"


@lru_cache(maxsize=1)
def raw() -> pd.DataFrame:
    """Baris asli Excel. Dibaca sekali lalu disimpan sebagai CSV agar start berikutnya cepat."""
    path = _cache_path()
    if path.exists():
        return pd.read_csv(path, dtype={"kode_kantor": str, "kode_segmen": str, "kode_paket": str})
    df = pd.read_excel(config.load().kantor_xlsx, dtype={"kode_kantor": str, "kode_segmen": str, "kode_paket": str})
    config.CACHE.mkdir(parents=True, exist_ok=True)
    df.to_csv(path, index=False)
    return df


def master() -> pd.DataFrame:
    m = seed_repo.kantor_master()
    kw = {w["kode"]: w["nama"] for w in m["kanwil"]}
    df = pd.DataFrame(m["kantor"]).rename(columns={"k": "kode", "n": "nama", "w": "kw", "c": "induk", "kl": "kelas"})
    df["kanwil"] = df["kw"].map(kw)
    return df[["kode", "nama", "kanwil", "kelas", "induk"]]


@lru_cache(maxsize=1)
def per_kantor() -> pd.DataFrame:
    """Realisasi per kantor untuk keempat indikator, plus TK PU (untuk ruang JP) dan nama kantor."""
    df = raw()
    agg = df.groupby("kode_kantor")[list(KOLOM.values())].sum()
    agg.columns = list(KOLOM.keys())
    pu = df[df["kode_segmen"] == "PU"].groupby("kode_kantor")[KOLOM["tk_jht"]].sum()
    agg["tk_jht_pu"] = pu.reindex(agg.index).fillna(0.0)
    out = agg.reset_index().rename(columns={"kode_kantor": "kode"})
    out = out.merge(master(), on="kode", how="left")
    out["nama"] = out["nama"].fillna("(belum ada di daftar kantor)")
    out["kanwil"] = out["kanwil"].fillna("Belum dipetakan")
    return out


def ringkasan() -> dict:
    df = raw()
    return {
        "baris": int(len(df)),
        "kantor": int(df["kode_kantor"].nunique()),
        "periode_terisi": int(df["blth_itrf"].notna().sum()),
        "total": {k: float(df[c].sum()) for k, c in KOLOM.items()},
        "segmen": df.groupby("kode_segmen")[KOLOM["tk_jkk"]].sum().to_dict(),
        "paket": df.groupby("kode_paket")[KOLOM["tk_jkk"]].sum().to_dict(),
    }
