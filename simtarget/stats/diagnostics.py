"""Uji kesesuaian residual: autokorelasi (Ljung-Box), normalitas (Shapiro-Wilk), dan bias backtest (uji t)."""
import warnings

import numpy as np
from scipy import stats


def ljung_box(resid: np.ndarray, lags: int = 2) -> float | None:
    r = resid[np.isfinite(resid)]
    if r.size < lags + 4 or np.allclose(r.std(), 0):
        return None
    from statsmodels.stats.diagnostic import acorr_ljungbox
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        p = acorr_ljungbox(r, lags=[lags], return_df=True)["lb_pvalue"].iloc[0]
    return float(p)


def shapiro(resid: np.ndarray) -> float | None:
    r = resid[np.isfinite(resid)]
    if r.size < 4 or np.allclose(r.std(), 0):
        return None
    return float(stats.shapiro(r).pvalue)


def bias(pe: np.ndarray) -> float | None:
    """p-value uji t satu sampel: apakah rata-rata deviasi-error persen backtest berbeda dari nol."""
    if pe.size < 3 or np.allclose(pe.std(), 0):
        return None
    return float(stats.ttest_1samp(pe, 0.0).pvalue)


def jalankan(resid: np.ndarray, pe: np.ndarray) -> dict:
    # Residual pertama model selisih selalu nol (nilai awal), jadi dibuang sebelum diuji.
    r = resid[1:] if resid.size > 1 and resid[0] == 0 else resid
    return {"ljung_box_p": ljung_box(r), "shapiro_p": shapiro(r), "bias_p": bias(pe)}
