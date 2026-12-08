"""Kandidat tambahan 8 Des 2026: kombinasi berbobot deviasi-error dan kurva S (Gompertz, logistik) dengan plafon.

Diletakkan di akhir urutan greedy supaya pilihan yang sudah lolos tidak berubah; kandidat ini menentukan hasil
hanya bila kandidat sebelumnya tidak ada yang lolos, atau bila dipaksa lewat pemilih model.
"""
import numpy as np

from simtarget.stats import plafon
from simtarget.stats.candidates import Fit, Kandidat, _arima, _ets, _theta

KOMPONEN = (("holt_damped", lambda yr, y: _ets(yr, y, True)),
            ("arima011", lambda yr, y: _arima(yr, y, (0, 1, 1), False)),
            ("theta", _theta))


def _galat_dalam(f, years, y, m: int = 3, min_n: int = 6) -> np.ndarray:
    """Deviasi-error log satu langkah komponen pada m titik terakhir data latih (asal bergulir di dalam data latih)."""
    e = []
    for j in range(max(min_n, len(y) - m), len(y)):
        try:
            e.append(np.log(f(years[:j], y[:j]).forecast(1)[0]) - np.log(y[j]))
        except Exception:
            continue
    return np.array(e)


def _kombinasi_bobot(years, y):
    """Rata-rata log tertimbang Holt teredam, ARIMA(0,1,1), dan Theta. Bobot = 1/MSE deviasi-error satu langkah di tiga titik
    terakhir data latih (Bates dan Granger 1969); komponen tanpa deviasi-error dalam memakai bobot rata-rata yang lain."""
    fits, mse = [], []
    for _, f in KOMPONEN:
        try:
            fit = f(years, y)
        except Exception:
            continue
        e = _galat_dalam(f, years, y)
        fits.append(fit)
        mse.append(float(np.mean(e ** 2)) if e.size and np.all(np.isfinite(e)) else np.nan)
    if len(fits) < 2:
        raise ValueError("kombinasi berbobot butuh minimal dua model yang konvergen")
    w = 1 / np.maximum(np.array(mse), 1e-12)
    w = np.where(np.isfinite(w), w, np.nanmean(w) if np.isfinite(w).any() else 1.0)
    w = w / w.sum()
    rata = lambda arr: np.exp(np.tensordot(w, np.log(np.maximum(np.array(arr), 1e-9)), axes=1))
    fitted = rata([x.fitted for x in fits])
    return Fit(fitted, y - fitted, lambda h: rata([x.forecast(h) for x in fits]))


def _linearisasi(z_y, bentuk: str):
    """Ubah y/K menjadi garis: logistik ln(K/y - 1) = a - r t; Gompertz ln(-ln(y/K)) = ln b - c t."""
    return np.log(1 / z_y - 1) if bentuk == "logistik" else np.log(-np.log(z_y))


def _balik(g, bentuk: str):
    return 1 / (1 + np.exp(g)) if bentuk == "logistik" else np.exp(-np.exp(g))


def _cocok_k(years, y, k: float, bentuk: str):
    t = (years - years[0]).astype(float)
    beta = np.polyfit(t, _linearisasi(y / k, bentuk), 1)
    fitted = k * _balik(np.polyval(beta, t), bentuk)
    return beta, fitted, float(np.sum(((fitted - y) / y) ** 2))


def _kurva_s(years, y, bentuk: str):
    """Kurva S dengan plafon K. K dari kolam potensi nasional bila ada (plafon.aktif); bila tidak, K dipilih dari kisi
    1,05 sampai 5 kali nilai tertinggi yang meminimalkan deviasi-error persen kuadrat (profil likelihood sederhana)."""
    k = plafon.aktif()
    if k is not None:
        if y.max() >= 0.98 * k:
            raise ValueError("realisasi sudah menyentuh atau melewati plafon potensi, kurva S tidak bisa dicocokkan")
        kisi = [k]
    else:
        kisi = list(y.max() * np.geomspace(1.05, 5, 40))
    k, (beta, fitted, _) = min(((kk, _cocok_k(years, y, kk, bentuk)) for kk in kisi), key=lambda x: x[1][2])
    t_akhir = float(years[-1] - years[0])
    return Fit(fitted, y - fitted, lambda h: k * _balik(np.polyval(beta, t_akhir + np.arange(1, h + 1)), bentuk))


TAMBAHAN = [
    Kandidat("kombinasi_bobot", "Kombinasi", "Kombinasi Holt teredam, ARIMA(0,1,1), dan Theta dengan bobot 1/deviasi-error",
             _kombinasi_bobot, 8),
    Kandidat("gompertz", "Kurva S (jenuh)", "Kurva Gompertz dengan plafon kolam potensi: tumbuh lalu melandai",
             lambda yr, y: _kurva_s(yr, y, "gompertz"), 5),
    Kandidat("logistik", "Kurva S (jenuh)", "Kurva logistik dengan plafon kolam potensi: simetris di titik belok",
             lambda yr, y: _kurva_s(yr, y, "logistik"), 5),
]
