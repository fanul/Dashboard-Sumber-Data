"""Rekonsiliasi MinT untuk baseline breakdown: nasional -> kanwil -> kantor (Wickramasuriya, Athanasopoulos, Hyndman 2019).

Forecast dasar dibuat terpisah di tiga tingkat: nasional dari model uji greedy, kanwil dan kantor dari uji greedy per
kantor (naive, drift, linear, loglinear) atas seri Desember. Ketiganya lalu digabung menjadi forecast kantor yang koheren
b~ = (S' W^-1 S)^-1 S' W^-1 y^, dengan S matriks penjumlahan dan W diagonal varians deviasi-error forecast dasar (MinT diagonal
atau WLS-var). Kovarians penuh tidak ditaksir karena seri kantor hanya 4 sampai 5 titik (lihat Steinmeister dan Pauly
2024 untuk masalah MinT pada seri sangat pendek). Varians = (MAPE uji mundur x forecast)^2; MAPE dibatasi 2% sampai 60%.

uji() membandingkan tiga dasar porsi pada tahun asal 2024 dan 2025: porsi realisasi, porsi tren (bottom-up yang
disetarakan), dan MinT. Porsi dikali jumlah kantor sebenarnya di tahun berikutnya supaya yang diukur hanya ketepatan
pembagian, lalu deviasi-error-nya WAPE per kantor.
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget import config
from simtarget.infra import kantor_repo
from simtarget.services import kantor_technical, kolam, observasi, technical
from simtarget.stats import plafon
from simtarget.stats.candidates import DAFTAR

BATAS = (0.02, 0.6)


def _sd(mape, f):
    return np.clip(np.nan_to_num(np.array(mape, dtype=float), nan=BATAS[1]), *BATAS) * np.maximum(np.abs(f), 1.0)


def _dasar(rows: pd.DataFrame, years, tahun, cfg) -> tuple[np.ndarray, np.ndarray]:
    out = [kantor_technical._satu(years, r.to_numpy(dtype=float), cfg.uji_kantor, tahun) for _, r in rows.iterrows()]
    f = np.array([o["proyeksi"] for o in out])
    return f, _sd([o["mape"] for o in out], f)


def _nasional(key: str, asal: int, tahun: int) -> tuple[float, float]:
    """Forecast nasional dengan model terpilih yang dilatih sampai tahun asal, dan simpangan bakunya (RMSPE h1)."""
    pilih = next(x for x in technical.jalankan()["hasil"][key]["langkah"] if x.dipilih)
    k = next(x for x in DAFTAR if x.kode == pilih.model)
    s = observasi.seri(key)
    yr, y = np.array(s.tahun), np.array(s.nilai, dtype=float)
    m = yr <= asal
    with plafon.pakai(kolam.nasional(key)):
        f = float(k.fit(yr[m], y[m]).forecast(tahun - asal)[-1])
    e = pilih.metrik.get("rmspe_h1", pilih.metrik.get("rmspe", 0.05))
    return f, max(e, BATAS[0]) * f * np.sqrt(max(tahun - asal, 1))


def rekonsiliasi(f_n, sd_n, f_w, sd_w, f_k, sd_k, grup: np.ndarray) -> np.ndarray:
    """Forecast kantor koheren dari forecast dasar tiga tingkat; grup = indeks kanwil tiap kantor."""
    n_w, n_k = len(f_w), len(f_k)
    S = np.vstack([np.ones((1, n_k)), np.eye(n_w)[grup].T, np.eye(n_k)])
    y = np.concatenate([[f_n], f_w, f_k])
    winv = 1.0 / np.maximum(np.concatenate([[sd_n], sd_w, sd_k]) ** 2, 1.0)
    A = S.T @ (S * winv[:, None])
    return np.linalg.solve(A, S.T @ (winv * y))


@lru_cache(maxsize=32)
def _hitung(key: str, asal: int, tahun: int) -> pd.Series:
    cfg = config.load()
    p = kantor_repo.panel(key)
    p = p[[c for c in p.columns if int(c) <= asal]]
    years = np.array(p.columns, dtype=int)
    kw = kantor_repo.per_kantor().set_index("kode")["kanwil"].reindex(p.index).fillna("Belum dipetakan")
    nama, grup = np.unique(kw.to_numpy(), return_inverse=True)
    f_k, sd_k = _dasar(p, years, tahun, cfg)
    f_w, sd_w = _dasar(p.groupby(kw.to_numpy()).sum().reindex(nama), years, tahun, cfg)
    f_n, sd_n = _nasional(key, asal, tahun)
    b = np.maximum(rekonsiliasi(f_n, sd_n, f_w, sd_w, f_k, sd_k, grup), 0.0)
    return pd.Series(b, index=p.index)


def porsi(key: str, kode: pd.Series, tahun: int | None = None) -> np.ndarray:
    """Porsi MinT tiap kantor untuk tahun target, urut sesuai kode yang diminta."""
    tahun = tahun or config.load().tahun_target
    b = _hitung(key, kantor_repo.tahun_akhir(key), tahun).reindex(kode).fillna(0.0).to_numpy()
    return b / b.sum() if b.sum() > 0 else b


@lru_cache(maxsize=16)
def calon(key: str, asal: int) -> tuple[np.ndarray, dict[str, np.ndarray]]:
    """Realisasi tahun asal+1 dan bobot mentah tiga cara membagi baseline dari data sampai tahun asal (urut panel)."""
    cfg = config.load()
    p = kantor_repo.panel(key)
    sub = p[[c for c in p.columns if int(c) <= asal]]
    tren, _ = _dasar(sub, np.array(sub.columns, dtype=int), asal + 1, cfg)
    cand = {"porsi": sub[asal].to_numpy(dtype=float), "tren": tren, "mint": _hitung(key, asal, asal + 1).to_numpy()}
    return p[asal + 1].to_numpy(dtype=float), cand


@lru_cache(maxsize=16)
def uji(key: str) -> dict:
    """WAPE pembagian per kantor untuk porsi realisasi, porsi tren, dan MinT pada tahun asal 2024 dan 2025."""
    p = kantor_repo.panel(key)
    hasil = {"porsi": [], "tren": [], "mint": []}
    asal_list = [a for a in (2024, 2025) if a in p.columns and a + 1 in p.columns]
    for asal in asal_list:
        act, cand = calon(key, asal)
        for m, w in cand.items():
            pred = w / w.sum() * act.sum()
            hasil[m].append(float(np.abs(pred - act).sum() / act.sum()))
    wape = {m: float(np.mean(v)) if v else None for m, v in hasil.items()}
    ada = {m: v for m, v in wape.items() if v is not None}
    return {"asal": asal_list, "wape": wape, "per_asal": hasil, "terbaik": min(ada, key=ada.get) if ada else "tren"}
