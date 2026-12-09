"""Rumus kandidat untuk seri kantor (4 sampai 5 titik Desember), diurutkan dari yang paling sederhana.

Holt, ARIMA, kombinasi, dan kurva S butuh 6 sampai 8 titik, jadi tidak bisa dicocokkan per kantor. Sebagai gantinya ada
dua rumus pinjam kekuatan (partial pooling): laju tumbuh kantor dirata-rata dengan laju kanwilnya atau laju semua kantor,
seperti model global yang unggul di kompetisi M4 dan M5 untuk seri pendek. Theta tetap bisa dari tiga titik.
"""
from dataclasses import replace

import numpy as np

from simtarget.stats.candidates import DAFTAR, Fit, Kandidat

DASAR = [replace(k, min_n=n) for kode, n in (("naive", 1), ("drift", 2), ("linear", 3), ("loglinear", 3), ("theta", 3))
         for k in DAFTAR if k.kode == kode]
POOL = {"pool_kanwil": "kanwil", "pool_nasional": "semua kantor"}


def _laju(years: np.ndarray, y: np.ndarray) -> float:
    z = np.log(np.maximum(y, 1e-9))
    return float(np.mean(np.diff(z))) if len(z) > 1 else 0.0


def _pool(years, y, acuan: dict[int, float]):
    """Laju log kantor dan laju log acuan pada jendela tahun yang sama, dirata-rata sama berat (penyusutan separuh)."""
    th = [t for t in years if t in acuan]
    g_ref = _laju(np.array(th), np.array([acuan[t] for t in th])) if len(th) > 1 else 0.0
    g = (_laju(years, y) + g_ref) / 2
    fitted = np.concatenate([[y[0]], y[:-1] * np.exp(g)])
    return Fit(fitted, y - fitted, lambda h: y[-1] * np.exp(g * np.arange(1, h + 1)))


def pool(kode: str, acuan: dict[int, float]) -> Kandidat:
    return Kandidat(kode, "Pinjam kekuatan", f"Laju tumbuh kantor dirata-rata dengan laju {POOL[kode]} (partial pooling)",
                    lambda yr, y: _pool(yr, y, acuan), 2)


RUMUS = [k.kode for k in DASAR] + list(POOL)
