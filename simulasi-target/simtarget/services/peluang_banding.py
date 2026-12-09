"""Tiga pembanding peluang tercapai per kantor, di samping Monte Carlo normal (services/monte_carlo.py):

1. Rumus z (analitik, tanpa undian): P = 1 - Phi((target - P50) / (sd x P50)), sd = akar(sd_nasional^2 + sd_kantor^2).
2. Bootstrap deviasi-error historis (Efron 1979): undian tidak dari kurva normal, tetapi dari deviasi-error uji mundur
   yang benar-benar pernah terjadi: rumus nasional terpilih (horizon yang sama) dan rumus kantor yang sama di semua
   kantor. Realisasi = forecast / (1 + deviasi-error), karena deviasi-error = (forecast - realisasi) / realisasi.
3. Ekonometrika panel laju tumbuh (stats/ekonometrika_kantor.py): peluang laju kantor menyamai laju yang dibutuhkan.
"""
from functools import lru_cache

import numpy as np
import pandas as pd
from scipy import stats

from simtarget import config
from simtarget.infra import kantor_repo
from simtarget.services import kantor_technical, kolam, observasi
from simtarget.stats import backtest, ekonometrika_kantor, plafon
from simtarget.stats.candidates import DAFTAR


@lru_cache(maxsize=32)
def _galat_nasional(key: str, model: str, h: int) -> tuple:
    cfg = config.load().uji
    s = observasi.seri(key)
    k = next((x for x in DAFTAR if x.kode == model), DAFTAR[0])
    with plafon.pakai(kolam.nasional(key)):
        bt = backtest.jalankan(k, np.array(s.tahun), np.array(s.nilai, dtype=float), cfg.asal_backtest_awal, cfg.horizon)
    pe, hz = bt.pe(), np.array(bt.horizon)
    pilih = pe[hz == min(h, int(hz.max()))] if len(hz) else pe
    return tuple(pilih) if len(pilih) else (0.0,)


@lru_cache(maxsize=8)
def _galat_kantor(key: str) -> dict:
    pool: dict[str, list] = {}
    for _yr, _v, res in kantor_technical._semua(key)[0].values():
        for k, bt, _m in res:
            pool.setdefault(k.kode, []).extend(bt.pe().tolist())
    return {r: np.clip(np.array(v), -0.6, 1.5) for r, v in pool.items() if v}


def hitung(d: dict, k: pd.DataFrame, pk: np.ndarray, sd_n: float, sd_k: np.ndarray, model_n: str,
           p50: np.ndarray, n: int, rng: np.random.Generator) -> list[dict]:
    key, resmi = d["indikator"], k["target"].to_numpy(float)
    h = max(int(d["tahun"]) - int(d["tahun_realisasi"]), 1)
    sd_tot = np.sqrt(sd_n ** 2 + sd_k ** 2)
    pz = 1 - stats.norm.cdf((resmi - p50) / np.maximum(sd_tot * p50, 1e-9))
    en = np.array(_galat_nasional(key, model_n, h))
    pool = _galat_kantor(key)
    semua = np.concatenate(list(pool.values())) if pool else np.zeros(1)
    N = d["nasional"]["baseline"] / (1 + rng.choice(en, n))
    E = np.zeros((n, len(k)))
    for m, idx in k.groupby(k["model"].fillna("nol")).indices.items():
        E[:, idx] = rng.choice(pool.get(m, semua), size=(n, len(idx)))
    P = np.clip(pk / (1 + E), 0, None)
    alami = N[:, None] * P / P.sum(axis=1, keepdims=True)
    pb = (alami >= resmi).mean(axis=0)
    panel = kantor_repo.panel(key).reindex(k["kode"]).fillna(0.0).to_numpy(float)
    real = k["realisasi"].to_numpy(float)
    kl = pd.to_numeric(k["kolam"], errors="coerce").fillna(0).to_numpy(float) if "kolam" in k else np.zeros(len(k))
    rasio = np.log1p(np.where(real > 0, np.clip(kl - real, 0, None) / np.maximum(real, 1), 0))
    m = ekonometrika_kantor.cocokkan(panel, rasio)
    return [{"peluang_z": float(pz[j]), "peluang_bootstrap": float(pb[j]),
             "eko": ekonometrika_kantor.nilai(m, panel[j, -1], panel[j, -2], float(rasio[j]), resmi[j], h)}
            for j in range(len(k))]
