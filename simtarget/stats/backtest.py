"""Backtest rolling origin: latih sampai tahun asal, proyeksikan h tahun, bandingkan dengan realisasi."""
from dataclasses import dataclass

import numpy as np

from simtarget.stats.candidates import Kandidat


@dataclass
class HasilBacktest:
    asal: list[int]
    horizon: list[int]
    aktual: list[float]
    prediksi: list[float]
    gagal: int

    def pe(self) -> np.ndarray:
        """Galat persen bertanda: (prediksi - aktual) / aktual."""
        a, p = np.array(self.aktual), np.array(self.prediksi)
        return (p - a) / a if len(a) else np.array([])

    def ae(self) -> np.ndarray:
        return np.abs(np.array(self.prediksi) - np.array(self.aktual))


def jalankan(k: Kandidat, years: np.ndarray, y: np.ndarray, asal_awal: int, horizon: int) -> HasilBacktest:
    out = HasilBacktest([], [], [], [], 0)
    for asal in range(asal_awal, int(years[-1])):
        mask = years <= asal
        if mask.sum() < k.min_n:
            continue
        try:
            f = k.fit(years[mask], y[mask]).forecast(horizon)
        except Exception:  # model tidak konvergen pada jendela pendek: dicatat, bukan disembunyikan
            out.gagal += 1
            continue
        for h in range(1, horizon + 1):
            target = asal + h
            idx = np.where(years == target)[0]
            if idx.size == 0 or not np.isfinite(f[h - 1]):
                continue
            out.asal.append(asal)
            out.horizon.append(h)
            out.aktual.append(float(y[idx[0]]))
            out.prediksi.append(float(f[h - 1]))
    return out


def metrik(bt: HasilBacktest, pembanding: HasilBacktest | None) -> dict:
    pe = bt.pe()
    if pe.size == 0:
        return {"n": 0}
    hz = np.array(bt.horizon)
    m = {
        "n": int(pe.size),
        "gagal_fit": bt.gagal,
        "mape": float(np.mean(np.abs(pe))),
        "rmspe": float(np.sqrt(np.mean(pe ** 2))),
        "mpe": float(np.mean(pe)),
    }
    for h in sorted(set(bt.horizon)):
        m[f"mape_h{h}"] = float(np.mean(np.abs(pe[hz == h])))
        m[f"rmspe_h{h}"] = float(np.sqrt(np.mean(pe[hz == h] ** 2)))
    if pembanding is not None:
        key = {(a, h): e for a, h, e in zip(pembanding.asal, pembanding.horizon, pembanding.ae())}
        pairs = [(e, key[(a, h)]) for a, h, e in zip(bt.asal, bt.horizon, bt.ae()) if (a, h) in key]
        if pairs:
            mine, base = map(np.array, zip(*pairs))
            m["relatif_naive"] = float(mine.mean() / base.mean()) if base.mean() > 0 else None
    return m
