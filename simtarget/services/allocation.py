"""Pembulatan alokasi tanpa sisa: metode sisa terbesar (Hamilton).

Jumlah hasil selalu tepat sama dengan total yang diminta, sehingga gap nasional habis terbagi.
"""
import numpy as np


def bobot_normal(w: np.ndarray) -> np.ndarray:
    w = np.clip(np.nan_to_num(np.asarray(w, dtype=float)), 0, None)
    s = w.sum()
    return w / s if s > 0 else np.full(len(w), 1.0 / len(w))


def bulatkan(nilai: np.ndarray, total: int) -> np.ndarray:
    """Bulatkan setiap nilai ke bilangan bulat dengan jumlah tepat = total."""
    nilai = np.asarray(nilai, dtype=float)
    dasar = np.floor(nilai).astype(np.int64)
    sisa = int(total - dasar.sum())
    if sisa == 0:
        return dasar
    pecahan = nilai - dasar
    if sisa > 0:
        idx = np.argsort(-pecahan, kind="stable")[:sisa]
        dasar[idx] += 1
    else:
        idx = np.argsort(pecahan, kind="stable")[: -sisa]
        dasar[idx] -= 1
    return dasar
