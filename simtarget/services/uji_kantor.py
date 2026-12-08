"""Rincian uji greedy satu kantor untuk animasi: setiap rumus kandidat yang dicoba, titik uji mundurnya, dan ramalannya.

Mengikuti kantor_technical._satu langkah demi langkah (kandidat, gerbang MAPE dan relatif naive, berhenti di rumus
pertama yang lolos), sehingga rumus yang ditandai dipakai sama dengan kolom rumus di tabel kantor.
"""
import numpy as np

from simtarget import config
from simtarget.infra import kantor_repo
from simtarget.services import kantor_technical
from simtarget.stats import backtest


def rincian(key: str, kode: str, tahun: int) -> dict:
    cfg = config.load().uji_kantor
    p = kantor_repo.panel(key)
    if kode not in p.index:
        raise KeyError(kode)
    years, y = np.array(p.columns, dtype=int), p.loc[kode].to_numpy(dtype=float)
    aktif = y > 0
    yr, v = years[aktif], y[aktif]
    kandidat, base = [], None
    if aktif.sum() >= 2 and y[-1] > 0:
        for k in kantor_technical.KANDIDAT:
            if k.kode == "loglinear" and (v <= 0).any():
                continue
            bt = backtest.jalankan(k, yr, v, cfg.asal_backtest_awal, 1)
            m = backtest.metrik(bt, base)
            ok = k.kode != "naive" and m.get("n", 0) > 0 and m["mape"] <= cfg.mape_maks and (m.get("relatif_naive") or 9) < 1
            if k.kode == "naive":
                base = bt
            f = k.fit(yr, v).forecast(tahun - int(yr[-1]))
            kandidat.append({
                "model": k.kode, "deskripsi": k.deskripsi, "lolos": bool(ok), "mape": m.get("mape"),
                "relatif_naive": m.get("relatif_naive"),
                "bt": [{"asal": a, "aktual": ak, "prediksi": pr} for a, ak, pr in zip(bt.asal, bt.aktual, bt.prediksi)],
                "ramalan": [float(max(x, 0.0)) for x in f],
            })
            if ok:
                break
    pilih = kantor_technical.jalankan(key, tahun).loc[kode]
    return {
        "kode": kode, "tahun": [int(t) for t in yr], "nilai": [float(x) for x in v], "tahun_target": tahun,
        "kandidat": kandidat, "dipilih": pilih["model"], "mape_maks": cfg.mape_maks, "asal_awal": cfg.asal_backtest_awal,
    }
