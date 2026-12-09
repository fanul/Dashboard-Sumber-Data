"""Rincian uji greedy satu kantor untuk animasi: setiap rumus kandidat yang dicoba, titik uji mundurnya, dan forecast-nya.

Mengikuti kantor_technical langkah demi langkah (kandidat termasuk rumus pinjam kekuatan, gerbang MAPE, relatif naive,
dan gerbang gabungan semua kantor, berhenti di rumus pertama yang lolos), sehingga rumus yang ditandai dipakai sama
dengan kolom rumus di tabel kantor.
"""
import numpy as np

from simtarget import config
from simtarget.infra import kantor_repo
from simtarget.services import ilustrasi, kantor_technical, peserta


def rincian(key: str, kode: str, tahun: int, target: float | None = None) -> dict:
    cfg = config.load().uji_kantor
    p = kantor_repo.panel(key)
    if kode not in p.index:
        raise KeyError(kode)
    years, y = np.array(p.columns, dtype=int), p.loc[kode].to_numpy(dtype=float)
    aktif = y > 0
    yr, v = years[aktif], y[aktif]
    gab = kantor_technical.gabungan(key)
    ok_gab = {r for r, g in gab.items() if g["lolos"]}
    kandidat = []
    if aktif.sum() >= 2 and y[-1] > 0:
        for k, bt, m in kantor_technical._uji(yr, v, kantor_technical.kandidat(key, kode), cfg):
            ok = kantor_technical._lolos(k, m, cfg, ok_gab)
            f = k.fit(yr, v).forecast(tahun - int(yr[-1]))
            kandidat.append({
                "model": k.kode, "deskripsi": k.deskripsi, "lolos": bool(ok), "mape": m.get("mape"),
                "relatif_naive": m.get("relatif_naive"), "gabungan": gab.get(k.kode, {}).get("alasan", []),
                "bt": [{"asal": a, "aktual": ak, "prediksi": pr} for a, ak, pr in zip(bt.asal, bt.aktual, bt.prediksi)],
                "ramalan": [float(max(x, 0.0)) for x in f],
            })
            if ok:
                break
    pilih = kantor_technical.jalankan(key, tahun).loc[kode]
    return {
        "kode": kode, "tahun": [int(t) for t in yr], "nilai": [float(x) for x in v], "tahun_target": tahun,
        "kandidat": kandidat, "dipilih": pilih["model"], "mape_maks": cfg.mape_maks, "asal_awal": cfg.asal_backtest_awal,
        "dasar": ilustrasi.dasar(key, kode), "bobot": ilustrasi.bobot(key, kode) if config.load().lapisan_lokal else None,
        "peserta": peserta.ringkas(key, target, tahun, kode) if peserta.ada(key) else None,
    }
