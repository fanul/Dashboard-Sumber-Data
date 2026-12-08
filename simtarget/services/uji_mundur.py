"""Data animasi uji mundur di naskah nasional: seri, titik backtest satu rumus, dan proyeksinya.

Memakai fungsi yang sama dengan tabel uji greedy (observasi, backtest, technical), jadi angka di animasi browser
sama dengan angka di halaman. Rentang 80% hanya ada untuk rumus yang dipakai server.
"""
import numpy as np

from simtarget import config
from simtarget.services import observasi, technical
from simtarget.stats import backtest
from simtarget.stats.candidates import DAFTAR


def data(key: str, model: str | None, tahun: int) -> dict:
    """Seri nasional, titik uji mundur rumus yang diminta (atau yang dipakai), dan proyeksinya."""
    cfg = config.load()
    s = observasi.seri(key)
    years, y = np.array(s.tahun), np.array(s.nilai, dtype=float)
    proy = technical.proyeksi(key)
    model = model if model in {k.kode for k in DAFTAR} else proy.model
    k = next(x for x in DAFTAR if x.kode == model)
    bt = backtest.jalankan(k, years, y, cfg.uji.asal_backtest_awal, cfg.uji.horizon)
    if model == proy.model:
        pr = proy.to_dict(sampai=tahun)
        pr = {c: pr[c] for c in ("tahun", "nilai", "bawah", "atas")}
    else:
        h = tahun - int(years[-1])
        f = k.fit(years, y).forecast(h) if h > 0 else np.array([])
        pr = {"tahun": list(range(int(years[-1]) + 1, tahun + 1)), "nilai": [float(v) for v in f], "bawah": None, "atas": None}
    pe = np.abs((np.array(bt.prediksi) - np.array(bt.aktual)) / np.array(bt.aktual)) if bt.aktual else np.array([])
    return {
        "nama": s.nama, "satuan": s.satuan, "model": model, "dipilih": model == proy.model,
        "tahun": [int(t) for t in years], "nilai": [float(v) for v in y],
        "bt": [{"asal": a, "h": hh, "aktual": ak, "prediksi": p} for a, hh, ak, p in zip(bt.asal, bt.horizon, bt.aktual, bt.prediksi)],
        "mape": float(pe.mean()) if pe.size else None, "mape_maks": cfg.uji.mape_maks, "proyeksi": pr,
    }
