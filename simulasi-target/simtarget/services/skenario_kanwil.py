"""Breakdown dua tingkat: gap nasional dibagi ke kanwil menurut satu skenario, lalu ke kantor di dalam kanwil.

Skenario kanwil (porsi kanwil dari gap nasional):
- porsi: porsi realisasi Desember terakhir.
- naik_lalu: porsi kenaikan tahun sebelumnya (tren kenaikan).
- potensi: sisa potensi domisili (potensi kabupaten/kota dikurangi realisasi, tidak boleh negatif).
- campuran: rata-rata porsi dan potensi.
- potensi_jabo: seperti potensi, tetapi kantor Jabodetabek berbagi satu potensi (peserta DKI tercatat di alamat pemberi kerja).
- campuran_jabo: rata-rata porsi dan potensi_jabo.
Setiap skenario diuji mundur: kenaikan nasional tahun t ke t+1 dibagi menurut skenario dari data tahun t, dibandingkan
dengan kenaikan nyata tiap kanwil (WAPE). Terbaik dipilih otomatis ("uji") atau dipilih manual. Di dalam kanwil, gap
dibagi menurut porsi realisasi kantor. Lalu pemeriksaan dari bawah: kantor yang targetnya melewati potensinya
(kolam) ditahan di batas itu, kelebihannya dipindah ke kantor lain di kanwil yang sama, atau ke kanwil lain bila
seluruh kanwil penuh, dan diulang sampai tidak ada yang terlampaui.
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget.infra import external_repo, kantor_repo
from simtarget.services import allocation, kolam, proyeksi_kanwil

LABEL = {
    "porsi": "Porsi realisasi kanwil",
    "naik_lalu": "Porsi kenaikan tahun lalu",
    "potensi": "Sisa potensi domisili",
    "campuran": "Rata-rata porsi dan sisa potensi",
    "potensi_jabo": "Sisa potensi, Jabodetabek satu potensi bersama",
    "campuran_jabo": "Rata-rata porsi dan potensi Jabodetabek bersama",
    "proyeksi": "Porsi proyeksi kanwil (rumus diuji seperti cabang)",
    "naik_proyeksi": "Porsi kenaikan menurut proyeksi kanwil",
    "campuran_proyeksi": "Rata-rata proyeksi kanwil dan sisa potensi",
}
PERLU_POTENSI = {"potensi", "campuran", "potensi_jabo", "campuran_jabo", "campuran_proyeksi"}


def _kanwil(kode: pd.Index) -> pd.Series:
    return kantor_repo.per_kantor().set_index("kode")["kanwil"].reindex(kode).fillna("-")


def _sisa(key: str, tahun: int, kode: pd.Index, jabo: bool) -> np.ndarray:
    real = kantor_repo.panel(key).reindex(kode).fillna(0.0)[tahun]
    sisa = (kolam.ukuran(key, kode) - real).clip(lower=0)
    if jabo:
        j = external_repo.kolam()["jabo"].reindex(kode).fillna(0).to_numpy() > 0
        bersama = max(kolam.ukuran(key, kode)[j].sum() - real[j].sum(), 0.0)
        sisa = sisa.where(~j, bersama * real / real[j].sum() if real[j].sum() else 0.0)
    return sisa.to_numpy()


def porsi_kanwil(key: str, tahun: int, skenario: str, kode: pd.Index | None = None, ke: int | None = None) -> pd.Series:
    """Porsi tiap kanwil (jumlah 1) menurut skenario, dari data sampai tahun itu; ke = tahun yang diproyeksikan (bawaan tahun + 1)."""
    p = kantor_repo.panel(key)
    kode = p.index if kode is None else kode
    kw, real = _kanwil(kode), p.reindex(kode).fillna(0.0)
    grup = lambda v: pd.Series(v, index=kode).groupby(kw.to_numpy()).sum()
    ada = sorted(set(kw))
    norm = lambda s: pd.Series(allocation.bobot_normal(s.reindex(ada).fillna(0.0).to_numpy()), index=ada)
    porsi = norm(grup(real[tahun].to_numpy()))
    if skenario == "porsi":
        return porsi
    if skenario == "naik_lalu":
        return norm(grup((real[tahun] - real[tahun - 1]).clip(lower=0).to_numpy()))
    if skenario in ("proyeksi", "naik_proyeksi", "campuran_proyeksi"):
        f = proyeksi_kanwil.proyeksi(key, tahun, ke or tahun + 1)["proyeksi"].reindex(ada).fillna(0.0)
        if skenario == "proyeksi":
            return norm(f)
        if skenario == "naik_proyeksi":
            return norm((f - grup(real[tahun].to_numpy()).reindex(ada).fillna(0.0)).clip(lower=0))
        return norm(norm(f) + norm(grup(_sisa(key, tahun, kode, False))))
    pot = norm(grup(_sisa(key, tahun, kode, skenario.endswith("jabo"))))
    return pot if skenario.startswith("potensi") else norm(porsi + pot)


def _wape(key: str, asal: int, skenario: str) -> float | None:
    p = kantor_repo.panel(key)
    if asal + 1 not in p.columns or (skenario == "naik_lalu" and asal - 1 not in p.columns):
        return None
    try:
        s = porsi_kanwil(key, asal, skenario)
    except ValueError:
        return None
    kw = _kanwil(p.index)
    naik = (p[asal + 1] - p[asal]).groupby(kw.to_numpy()).sum().reindex(s.index).fillna(0.0)
    return float(np.abs(naik.sum() * s - naik).sum() / np.abs(naik).sum())


@lru_cache(maxsize=8)
def uji(key: str) -> dict:
    """Backtest tiap skenario kanwil pada tahun asal 2023 dan seterusnya; terbaik = WAPE rata-rata terendah."""
    p = kantor_repo.panel(key)
    asal = [int(t) for t in p.columns if t + 1 in p.columns and t >= 2023]
    langkah = []
    for k, lb in LABEL.items():
        per = {t: _wape(key, t, k) for t in asal}
        ada = [v for v in per.values() if v is not None]
        langkah.append({"skenario": k, "label": lb, "per_asal": per, "wape": float(np.mean(ada)) if ada else None})
    layak = [x for x in langkah if x["wape"] is not None]
    terbaik = min(layak, key=lambda x: (x["wape"], x["skenario"] != "porsi"))["skenario"] if layak else "porsi"
    for x in langkah:
        x["terbaik"] = x["skenario"] == terbaik
    return {"asal": asal, "langkah": langkah, "terbaik": terbaik}


def pilih(key: str, skenario: str | None) -> str:
    """Skenario yang dipakai: pilihan manual bila sah, selain itu yang terbaik menurut uji."""
    if skenario and skenario in LABEL and (skenario not in PERLU_POTENSI or key in kolam.KOLOM):
        return skenario
    return uji(key)["terbaik"]


def bobot_kantor(key: str, tahun: int, skenario: str, kode: pd.Index, ke: int | None = None) -> np.ndarray:
    """Bobot gap per kantor: porsi kanwil menurut skenario x porsi realisasi kantor di dalam kanwil."""
    kw, real = _kanwil(kode), kantor_repo.panel(key).reindex(kode).fillna(0.0)[tahun]
    s = porsi_kanwil(key, tahun, skenario, kode, ke)
    dalam = real.groupby(kw.to_numpy()).transform(lambda v: v / v.sum() if v.sum() else 0.0)
    return allocation.bobot_normal((kw.map(s) * dalam).to_numpy(dtype=float))
