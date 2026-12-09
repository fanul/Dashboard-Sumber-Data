"""Model ekonometrika makro: pertumbuhan log tahunan indikator dijelaskan oleh variabel makro/geopolitik.

    dlog(y_t) = b0 + b1 * x1_t + ... + bk * xk_t + e_t

Dibungkus sebagai Kandidat agar bisa diuji dengan backtest rolling origin yang sama dengan model
teknikal. Saat backtest, x tahun proyeksi memakai realisasi (uji kondisional); untuk 2026-2027
x diambil dari baris berjenis proyeksi di makro.csv (misalnya IMF WEO).
"""
import numpy as np
import pandas as pd

from simtarget.stats.candidates import Fit, Kandidat


def _x(makro: pd.DataFrame, years, variabel) -> np.ndarray:
    sub = makro.reindex(index=list(years), columns=list(variabel))
    return sub.to_numpy(dtype=float)


def buat(makro: pd.DataFrame, variabel: tuple[str, ...]) -> Kandidat:
    def fit(years: np.ndarray, y: np.ndarray) -> Fit:
        g = np.diff(np.log(y))
        yr = years[1:]
        X = np.column_stack([np.ones(len(yr)), _x(makro, yr, variabel)]) if variabel else np.ones((len(yr), 1))
        ok = np.isfinite(X).all(axis=1)
        if ok.sum() < X.shape[1] + 2:
            raise ValueError("data makro terlalu sedikit untuk jendela ini")
        beta, *_ = np.linalg.lstsq(X[ok], g[ok], rcond=None)
        gh = X @ beta
        fitted = np.concatenate([[y[0]], y[:-1] * np.exp(np.where(ok, gh, g))])

        def fc(h):
            fy = years[-1] + np.arange(1, h + 1)
            Xf = np.column_stack([np.ones(h), _x(makro, fy, variabel)]) if variabel else np.ones((h, 1))
            if not np.isfinite(Xf).all():
                raise ValueError("nilai makro tahun proyeksi belum ada")
            return y[-1] * np.exp(np.cumsum(Xf @ beta))
        return Fit(fitted, y - fitted, fc)

    nama = " + ".join(variabel) if variabel else "konstanta"
    return Kandidat(f"makro[{nama}]", "Ekonometrika makro", f"dlog(y) ~ {nama}", fit, len(variabel) + 4)


def koefisien(makro: pd.DataFrame, variabel: tuple[str, ...], years, y) -> dict:
    g = np.diff(np.log(np.asarray(y, dtype=float)))
    yr = np.asarray(years)[1:]
    X = np.column_stack([np.ones(len(yr)), _x(makro, yr, variabel)])
    ok = np.isfinite(X).all(axis=1)
    beta, *_ = np.linalg.lstsq(X[ok], g[ok], rcond=None)
    return dict(zip(("konstanta", *variabel), map(float, beta)))
