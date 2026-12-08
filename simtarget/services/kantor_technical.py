"""Uji statistik greedy per kantor atas panel tahunan (posisi Desember 2022 sampai tahun terakhir).

Seri kantor hanya 4 sampai 5 titik, jadi kandidatnya dibatasi ke model sederhana dan gerbangnya hanya
akurasi backtest satu tahun ke depan (MAPE) dan nilai tambah terhadap naive. Uji residual tidak dipakai
karena titiknya terlalu sedikit. Proyeksi semua kantor lalu direkonsiliasi agar jumlahnya sama dengan
proyeksi nasional (bottom-up yang dikunci ke top-down).
"""
from dataclasses import replace
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget import config
from simtarget.infra import kantor_repo
from simtarget.stats import backtest
from simtarget.stats.candidates import DAFTAR

KANDIDAT = [replace(k, min_n=n) for k in DAFTAR for kode, n in
            (("naive", 1), ("drift", 2), ("linear", 3), ("loglinear", 3)) if k.kode == kode]


RUMUS = [k.kode for k in KANDIDAT]


def _satu(years: np.ndarray, y: np.ndarray, cfg, tahun_target: int, paksa: str | None = None) -> dict:
    aktif = y > 0
    if aktif.sum() < 2 or y[-1] <= 0:
        return {"model": "nol", "mape": None, "lolos": False, "proyeksi": float(max(y[-1], 0)), "dicoba": 0}
    yr, v = years[aktif], y[aktif]  # kantor baru atau hasil pemekaran: mulai dari tahun pertama yang terisi
    base, hasil = None, []
    for k in KANDIDAT:
        if k.kode == "loglinear" and (v <= 0).any():
            continue
        bt = backtest.jalankan(k, yr, v, cfg.asal_backtest_awal, 1)
        m = backtest.metrik(bt, base)
        if k.kode == "naive":
            base = bt
            hasil.append((k, m, False))
            continue
        ok = m.get("n", 0) > 0 and m["mape"] <= cfg.mape_maks and (m.get("relatif_naive") or 9) < 1
        hasil.append((k, m, ok))
        if ok and not paksa:
            break
    lolos = [h for h in hasil if h[2]]
    ada = [h for h in hasil if h[1].get("n", 0) > 0]
    k, m, ok = lolos[0] if lolos else (min(ada, key=lambda h: h[1]["mape"]) if ada else hasil[0])
    if paksa:  # simulasi rumus tertentu; kantor yang datanya kurang untuk rumus itu tetap memakai pilihan greedy
        k, m, ok = next((h for h in hasil if h[0].kode == paksa), (k, m, ok))
    f = k.fit(yr, v).forecast(tahun_target - int(yr[-1]))[-1]
    return {"model": k.kode, "mape": m.get("mape"), "lolos": bool(ok), "proyeksi": float(max(f, 0.0)), "dicoba": len(hasil)}


@lru_cache(maxsize=64)
def jalankan(key: str, tahun: int | None = None, paksa: str | None = None) -> pd.DataFrame:
    """Uji per kantor; paksa = salah satu RUMUS untuk simulasi selain pilihan greedy."""
    cfg = config.load()
    tahun = tahun or cfg.tahun_target
    p = kantor_repo.panel(key)
    years = np.array(p.columns, dtype=int)
    rows = {kode: _satu(years, row.to_numpy(dtype=float), cfg.uji_kantor, tahun, paksa) for kode, row in p.iterrows()}
    return pd.DataFrame.from_dict(rows, orient="index")


def porsi_tren(key: str, kode: pd.Series, tahun: int | None = None, paksa: str | None = None) -> np.ndarray:
    """Porsi tiap kantor dalam jumlah proyeksi kantor, urut sesuai kode yang diminta."""
    f = jalankan(key, tahun, paksa)["proyeksi"].reindex(kode).fillna(0.0).to_numpy()
    s = f.sum()
    return f / s if s > 0 else f


def ringkasan(key: str, tahun: int | None = None) -> dict:
    df = jalankan(key, tahun)
    aktif = df[df["model"] != "nol"]
    return {
        "kantor_diuji": int(len(aktif)),
        "lolos": int(aktif["lolos"].sum()),
        "model": aktif["model"].value_counts().to_dict(),
        "mape_median": float(aktif["mape"].median()) if aktif["mape"].notna().any() else None,
    }
