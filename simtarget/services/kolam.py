"""Bobot gap dari kolam potensi pekerja per kabupaten/kota (sheet potensi, Pak Pram Cascading 2025).

Kolam kantor = jumlah potensi kabupaten/kota yang dilayaninya (dibagi rata bila satu kabupaten dilayani beberapa
kantor). Sisa kolam = kolam - realisasi, tidak boleh negatif. Empat calon bobot yang diuji di lokal.uji:
- kolam: gap dibagi menurut sisa kolam kantor.
- kolam_kanwil: gap dibagi dulu ke kanwil menurut sisa kolam kanwil, lalu di dalam kanwil menurut porsi realisasi.
- kolam_campuran: rata-rata porsi realisasi dan bobot kolam.
- kolam_jabo: seperti kolam_campuran, tetapi kantor Jabodetabek berbagi satu kolam (peserta DKI tercatat di alamat
  pemberi kerja, pekerjanya tinggal di Bodetabek). Sisa kolam bersama dibagi ke kantor di dalamnya menurut porsi.
Kolam TK JKK dan JHT = potensi PU + BPU; JP = potensi PU (JP hanya untuk penerima upah). Iuran tidak punya kolam.
"""
import numpy as np
import pandas as pd

from simtarget.infra import external_repo, kantor_repo
from simtarget.services import allocation

KOLOM = {"tk_jkk": ["pu", "bpu"], "tk_jht": ["pu", "bpu"], "tk_jp": ["pu"]}
LABEL = {
    "kolam": "Sisa kolam potensi per kantor (kabupaten/kota)",
    "kolam_kanwil": "Sisa kolam per kanwil, lalu porsi realisasi di dalam kanwil",
    "kolam_campuran": "Rata-rata porsi dan sisa kolam",
    "kolam_jabo": "Rata-rata porsi dan sisa kolam, Jabodetabek satu kolam bersama",
}


def ukuran(key: str, kode: pd.Index) -> pd.Series:
    """Kolam potensi per kantor untuk indikator ini; ValueError bila indikator tidak punya kolam."""
    k = external_repo.kolam()
    if key not in KOLOM or k.empty:
        raise ValueError(f"kolam potensi tidak ada untuk {key}")
    return k[KOLOM[key]].sum(axis=1).reindex(kode).fillna(0.0)


NASIONAL = {**KOLOM, "jakon": ["jakon"]}


def nasional(key: str) -> float | None:
    """Kolam potensi nasional untuk plafon kurva S: jumlah kolom potensi indikator itu; None bila tidak ada."""
    k = external_repo.kolam()
    if key not in NASIONAL or k.empty:
        return None
    v = float(k[NASIONAL[key]].sum().sum())
    return v if v > 0 else None


def bobot(key: str, tahun: int, metode: str, kode: pd.Index) -> np.ndarray:
    real = kantor_repo.panel(key).reindex(kode).fillna(0.0)[tahun]
    sisa = (ukuran(key, kode) - real).clip(lower=0)
    if metode == "kolam":
        return allocation.bobot_normal(sisa.to_numpy())
    if metode == "kolam_jabo":
        jabo = external_repo.kolam()["jabo"].reindex(kode).fillna(0).to_numpy() > 0
        bersama = max(ukuran(key, kode)[jabo].sum() - real[jabo].sum(), 0.0)
        sisa = sisa.where(~jabo, bersama * real / real[jabo].sum())
        metode = "kolam_campuran"
    if metode == "kolam_campuran":
        return allocation.bobot_normal(allocation.bobot_normal(real.to_numpy()) + allocation.bobot_normal(sisa.to_numpy()))
    kanwil = kantor_repo.per_kantor().set_index("kode")["kanwil"].reindex(kode).fillna("-")
    jatah = allocation.bobot_normal(sisa.groupby(kanwil.to_numpy()).sum().to_numpy())
    jatah = pd.Series(jatah, index=sorted(set(kanwil)))
    dalam = real.groupby(kanwil.to_numpy()).transform(lambda s: s / s.sum() if s.sum() else 1 / len(s))
    return allocation.bobot_normal((kanwil.map(jatah) * dalam).to_numpy(dtype=float))


def ringkas(key: str, kode: pd.Index, real: pd.Series) -> pd.DataFrame | None:
    """Kolam, sisa, dan cakupan per kantor untuk ditampilkan; None bila indikator tidak punya kolam."""
    try:
        k = ukuran(key, kode)
    except ValueError:
        return None
    return pd.DataFrame({"kolam": k.to_numpy(), "sisa_kolam": (k - real.to_numpy()).clip(lower=0).to_numpy()})
