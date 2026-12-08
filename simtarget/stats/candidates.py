"""Model kandidat untuk uji greedy, diurutkan dari yang paling sederhana.

Setiap kandidat menerima tahun dan nilai, lalu mengembalikan Fit: nilai cocokan, residual,
dan fungsi proyeksi h langkah. Model log bekerja pada log(nilai) agar pertumbuhan konstan.
"""
import warnings
from dataclasses import dataclass
from typing import Callable

import numpy as np

COVID = (2020, 2021)


@dataclass
class Fit:
    fitted: np.ndarray
    resid: np.ndarray
    forecast: Callable[[int], np.ndarray]


@dataclass(frozen=True)
class Kandidat:
    kode: str
    keluarga: str
    deskripsi: str
    fit: Callable[[np.ndarray, np.ndarray], Fit]
    min_n: int = 5


def _ols(years, y, covid, log):
    z = np.log(y) if log else y
    t = years - years[0]
    cols = [np.ones_like(t, dtype=float), t.astype(float)]
    if covid:
        cols += [(years == c).astype(float) for c in COVID if (years == c).any()]
    X = np.column_stack(cols)
    beta, *_ = np.linalg.lstsq(X, z, rcond=None)
    fz = X @ beta
    fitted = np.exp(fz) if log else fz

    def fc(h):
        tf = t[-1] + np.arange(1, h + 1)
        zf = beta[0] + beta[1] * tf
        return np.exp(zf) if log else zf
    return Fit(fitted, y - fitted, fc)


def _naive(years, y, drift):
    d = np.diff(y)
    slope = d.mean() if drift else 0.0
    fitted = np.concatenate([[y[0]], y[:-1] + slope])
    return Fit(fitted, y - fitted, lambda h: y[-1] + slope * np.arange(1, h + 1))


def _ets(years, y, damped):
    from statsmodels.tsa.holtwinters import ExponentialSmoothing
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        m = ExponentialSmoothing(np.log(y), trend="add", damped_trend=damped,
                                 initialization_method="estimated").fit()
    fitted = np.exp(m.fittedvalues)
    return Fit(fitted, y - fitted, lambda h: np.exp(m.forecast(h)))


def _arima(years, y, order, covid):
    from statsmodels.tsa.arima.model import ARIMA
    exog = None
    if covid:
        cols = [(years == c).astype(float) for c in COVID if (years == c).any()]
        exog = np.column_stack(cols) if cols else None
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        m = ARIMA(np.log(y), order=order, trend="t", exog=exog).fit()
    fitted = np.exp(m.fittedvalues)
    fitted[0] = y[0]

    def fc(h):
        ex = np.zeros((h, exog.shape[1])) if exog is not None else None
        return np.exp(m.forecast(h, exog=ex))
    return Fit(fitted, y - fitted, fc)


DAFTAR: list[Kandidat] = [
    Kandidat("naive", "Pembanding", "Random walk: tahun depan sama dengan tahun terakhir",
             lambda yr, y: _naive(yr, y, False), 2),
    Kandidat("drift", "Random walk", "Random walk dengan drift: tambahan rata-rata per tahun",
             lambda yr, y: _naive(yr, y, True), 3),
    Kandidat("linear", "Tren deterministik", "Tren linear (OLS): tambahan tetap per tahun",
             lambda yr, y: _ols(yr, y, False, False)),
    Kandidat("loglinear", "Tren deterministik", "Tren log-linear (OLS): pertumbuhan persen tetap per tahun",
             lambda yr, y: _ols(yr, y, False, True)),
    Kandidat("linear_covid", "Tren + intervensi", "Tren linear dengan dummy 2020 dan 2021 (pandemi)",
             lambda yr, y: _ols(yr, y, True, False), 6),
    Kandidat("loglinear_covid", "Tren + intervensi", "Tren log-linear dengan dummy 2020 dan 2021 (pandemi)",
             lambda yr, y: _ols(yr, y, True, True), 6),
    Kandidat("holt", "Pemulusan eksponensial", "ETS(A,A,N) Holt pada log: level dan tren adaptif",
             lambda yr, y: _ets(yr, y, False), 6),
    Kandidat("holt_damped", "Pemulusan eksponensial", "ETS(A,Ad,N) Holt teredam pada log: tren melandai",
             lambda yr, y: _ets(yr, y, True), 7),
    Kandidat("arima110", "ARIMA", "ARIMA(1,1,0) dengan drift pada log",
             lambda yr, y: _arima(yr, y, (1, 1, 0), False), 6),
    Kandidat("arima011", "ARIMA", "ARIMA(0,1,1) dengan drift pada log",
             lambda yr, y: _arima(yr, y, (0, 1, 1), False), 6),
    Kandidat("arimax_covid", "ARIMA + intervensi", "ARIMA(0,1,1) drift pada log dengan dummy 2020 dan 2021",
             lambda yr, y: _arima(yr, y, (0, 1, 1), True), 7),
]
