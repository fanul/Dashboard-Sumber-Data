"""Uji statistik greedy per kantor atas panel tahunan (posisi Desember 2022 sampai tahun terakhir).

Seri kantor hanya 4 sampai 5 titik. Kandidat (stats/kandidat_kantor.py): naive, drift, linear, log-linear, Theta, dan dua
rumus pinjam kekuatan (laju kanwil, laju semua kantor). Dua tahap:
1. Uji mundur 1 tahun setiap rumus di setiap kantor (asal mulai config uji_kantor.asal_backtest_awal).
2. Uji gabungan per rumus atas deviasi-error semua kantor (stats/uji_gabungan.py): bias dan autokorelasi menjadi gerbang,
   menggantikan uji residual nasional yang tidak bisa dijalankan per kantor.
Lalu greedy per kantor: rumus pertama yang lolos MAPE <= batas, lebih akurat dari naive, dan lolos gerbang gabungan.
Proyeksi semua kantor lalu direkonsiliasi agar jumlahnya sama dengan proyeksi nasional (bottom-up dikunci top-down).
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget import config
from simtarget.infra import kantor_repo
from simtarget.stats import backtest, kandidat_kantor, uji_gabungan

KANDIDAT = kandidat_kantor.DASAR
RUMUS = kandidat_kantor.RUMUS


def _uji(yr, v, kandidat, cfg) -> list:
    """Uji mundur semua rumus satu kantor: [(Kandidat, HasilBacktest, metrik)], naive lebih dulu sebagai pembanding."""
    base, hasil = None, []
    skala = float(np.mean(np.abs(np.diff(v)))) if len(v) > 1 else None
    for k in kandidat:
        if k.kode in ("loglinear", "theta") and (v <= 0).any():
            continue
        bt = backtest.jalankan(k, yr, v, cfg.asal_backtest_awal, 1)
        m = backtest.metrik(bt, base, skala or None)
        if k.kode == "naive":
            base = bt
        hasil.append((k, bt, m))
    return hasil


def _lolos(k, m, cfg, rumus_ok) -> bool:
    return (k.kode != "naive" and m.get("n", 0) > 0 and m["mape"] <= cfg.mape_maks and (m.get("relatif_naive") or 9) < 1
            and (rumus_ok is None or k.kode in rumus_ok))


def _pilih(yr, v, hasil, cfg, tahun_target, rumus_ok=None, paksa=None) -> dict:
    cek = [(k, m, _lolos(k, m, cfg, rumus_ok)) for k, _, m in hasil]
    lolos = [h for h in cek if h[2]]
    ada = [h for h in cek if h[1].get("n", 0) > 0]  # tidak ada yang lolos: MAPE terendah, seperti nasional
    k, m, ok = lolos[0] if lolos else (min(ada, key=lambda h: h[1]["mape"]) if ada else cek[0])
    if paksa:  # simulasi rumus tertentu; kantor yang datanya kurang untuk rumus itu tetap memakai pilihan greedy
        k, m, ok = next((h for h in cek if h[0].kode == paksa), (k, m, ok))
    f = k.fit(yr, v).forecast(tahun_target - int(yr[-1]))[-1]
    urut = [h[0].kode for h in cek]
    return {"model": k.kode, "mape": m.get("mape"), "lolos": bool(ok), "proyeksi": float(max(f, 0.0)),
            "dicoba": urut.index(lolos[0][0].kode) + 1 if lolos else len(cek)}


def _nol(y) -> dict:
    return {"model": "nol", "mape": None, "lolos": False, "proyeksi": float(max(y[-1], 0)), "dicoba": 0}


def _aktif(years, y):
    a = y > 0
    return years[a], y[a]  # kantor baru atau hasil pemekaran: mulai dari tahun pertama yang terisi


def _satu(years: np.ndarray, y: np.ndarray, cfg, tahun_target: int, paksa: str | None = None) -> dict:
    """Satu kantor tanpa konteks panel (dipakai uji MinT pada asal lampau): rumus dasar, tanpa gerbang gabungan."""
    if (y > 0).sum() < 2 or y[-1] <= 0:
        return _nol(y)
    yr, v = _aktif(years, y)
    return _pilih(yr, v, _uji(yr, v, KANDIDAT, cfg), cfg, tahun_target, None, paksa)


@lru_cache(maxsize=8)
def _acuan(key: str) -> tuple[pd.Series, dict, dict]:
    p = kantor_repo.panel(key)
    kw = kantor_repo.per_kantor().set_index("kode")["kanwil"].reindex(p.index).fillna("-")
    seri = lambda s: {int(t): float(x) for t, x in s.items()}  # noqa: E731
    return kw, {w: seri(g) for w, g in p.groupby(kw.to_numpy()).sum().iterrows()}, seri(p.sum())


def kandidat(key: str, kode: str) -> list:
    """Rumus kandidat satu kantor: rumus dasar lalu dua rumus pinjam kekuatan dengan seri kanwil dan semua kantor."""
    kw, per_kw, nas = _acuan(key)
    return KANDIDAT + [kandidat_kantor.pool("pool_kanwil", per_kw.get(kw.get(kode, "-"), nas)),
                       kandidat_kantor.pool("pool_nasional", nas)]


@lru_cache(maxsize=8)
def _semua(key: str) -> tuple[dict, dict]:
    """Uji mundur semua rumus di semua kantor, lalu uji gabungan per rumus."""
    cfg = config.load()
    p = kantor_repo.panel(key)
    years, per, bt_all = np.array(p.columns, dtype=int), {}, {}
    for kode, row in p.iterrows():
        y = row.to_numpy(dtype=float)
        if (y > 0).sum() < 2 or y[-1] <= 0:
            continue
        yr, v = _aktif(years, y)
        per[kode] = (yr, v, _uji(yr, v, kandidat(key, kode), cfg.uji_kantor))
        bt_all[kode] = {k.kode: (bt, m) for k, bt, m in per[kode][2]}
    u = cfg.uji_kantor
    return per, uji_gabungan.jalankan(bt_all, RUMUS, cfg.uji.alpha, bias_min=u.bias_min, auto_min=u.autokorelasi_min)


def gabungan(key: str) -> dict:
    return _semua(key)[1]


@lru_cache(maxsize=64)
def jalankan(key: str, tahun: int | None = None, paksa: str | None = None) -> pd.DataFrame:
    """Uji per kantor; paksa = salah satu RUMUS untuk simulasi selain pilihan greedy."""
    cfg = config.load()
    tahun = tahun or cfg.tahun_target
    p = kantor_repo.panel(key)
    per, gab = _semua(key)
    ok = {r for r, g in gab.items() if g["lolos"]}
    rows = {kode: (_pilih(*per[kode], cfg.uji_kantor, tahun, ok, paksa) if kode in per else _nol(row.to_numpy(dtype=float)))
            for kode, row in p.iterrows()}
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
        "gabungan": gabungan(key),
    }
