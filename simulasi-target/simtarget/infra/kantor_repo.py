"""Baca data per kantor (Excel blth_proses, posisi Desember tiap tahun) menjadi panel kantor x tahun.

Data per kantor tidak memuat Jasa Konstruksi, jadi TK JKK kantor = PU + BPU + PMI (non-Jakon).
"""
import hashlib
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
# Peserta keluar selama tahun berjalan sampai Desember (hanya ada di tarikan query-impala, 9 Des 2026).
KELUAR = {"tk_jkk": "sum(tk_keluar_jkk)", "tk_jht": "sum(tk_keluar_jht)", "tk_jp": "sum(tk_keluar_jpn)"}
DTYPE = {"kode_kantor": str, "kode_segmen": str, "kode_paket": str, "blth_proses": str}


def _cache_path():
    src = config.load().kantor_xlsx
    tag = hashlib.md5(f"{src.name}{src.stat().st_mtime}".encode()).hexdigest()[:10]
    return config.CACHE / f"kantor_{tag}.pkl"


@lru_cache(maxsize=1)
def raw() -> pd.DataFrame:
    """Baris asli Excel, disimpan sebagai pickle agar start berikutnya cepat."""
    path = _cache_path()
    if path.exists():
        return pd.read_pickle(path)
    df = pd.read_excel(config.load().kantor_xlsx, dtype=DTYPE)
    if "blth_proses" not in df.columns:
        raise ValueError(f"{config.load().kantor_xlsx.name} tidak punya kolom blth_proses")
    df["tahun"] = df["blth_proses"].str[:4].astype(int)
    config.CACHE.mkdir(parents=True, exist_ok=True)
    df.to_pickle(path)
    return df


def master() -> pd.DataFrame:
    m = seed_repo.kantor_master()
    kw = {w["kode"]: w["nama"] for w in m["kanwil"]}
    df = pd.DataFrame(m["kantor"]).rename(columns={"k": "kode", "n": "nama", "w": "kw", "c": "induk", "kl": "kelas"})
    df["kanwil"] = df["kw"].map(kw)
    return df[["kode", "nama", "kanwil", "kelas", "induk"]]


@lru_cache(maxsize=8)
def panel(key: str) -> pd.DataFrame:
    """Index kode kantor, kolom tahun, isi nilai indikator (0 bila kantor belum/tidak ada)."""
    df = raw()
    p = df.pivot_table(index="kode_kantor", columns="tahun", values=KOLOM[key], aggfunc="sum").fillna(0.0)
    if key == "iuran":  # iuran adalah arus: tahun yang belum genap 12 bulan disetahunkan (x 12 / bulan)
        for th, bln in config.load().iuran_bulan.items():
            if th in p.columns:
                p[th] = p[th] * 12 / bln
    return p.sort_index()


@lru_cache(maxsize=8)
def panel_segmen(key: str, kolom: str) -> pd.DataFrame:
    """Index (kode kantor, segmen), kolom tahun; kolom = "aktif" atau "keluar". Kosong bila kolom keluar tidak ada."""
    sumber = KOLOM[key] if kolom == "aktif" else KELUAR.get(key)
    df = raw()
    if sumber not in df.columns:
        return pd.DataFrame()
    return df.pivot_table(index=["kode_kantor", "kode_segmen"], columns="tahun", values=sumber, aggfunc="sum").fillna(0.0)


def tahun_akhir(key: str) -> int:
    return int(panel(key).columns.max())


def nasional(key: str) -> dict[int, float]:
    """Jumlah seluruh kantor per tahun, untuk melengkapi seri LPP pada tahun yang belum ada LPP-nya."""
    return {int(k): float(v) for k, v in panel(key).sum().items()}


@lru_cache(maxsize=1)
def per_kantor() -> pd.DataFrame:
    """Realisasi tahun terakhir per kantor untuk keempat indikator, plus TK PU ber-JHT (ruang JP)."""
    out = pd.DataFrame({key: panel(key)[tahun_akhir(key)] for key in KOLOM})
    df = raw()
    last = tahun_akhir("tk_jht")
    pu = df[(df["kode_segmen"] == "PU") & (df["tahun"] == last)].groupby("kode_kantor")[KOLOM["tk_jht"]].sum()
    out["tk_jht_pu"] = pu.reindex(out.index).fillna(0.0)
    out = out.reset_index().rename(columns={"kode_kantor": "kode", "index": "kode"})
    out = out.merge(master(), on="kode", how="left")
    out["nama"] = out["nama"].fillna("(belum ada di daftar kantor)")
    out["kanwil"] = out["kanwil"].fillna("Belum dipetakan")
    return out


def ringkasan() -> dict:
    df = raw()
    return {
        "file": config.load().kantor_xlsx.name,
        "baris": int(len(df)),
        "kantor": int(df["kode_kantor"].nunique()),
        "tahun": sorted(int(t) for t in df["tahun"].unique()),
        "iuran_bulan": {str(k): v for k, v in config.load().iuran_bulan.items()},
        "total": {k: nasional(k) for k in KOLOM},
    }
