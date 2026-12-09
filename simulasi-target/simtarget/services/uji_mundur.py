"""Data animasi uji mundur di naskah nasional: seri, titik backtest satu rumus, dan proyeksinya.

Memakai fungsi yang sama dengan tabel uji greedy (observasi, backtest, technical), jadi angka di animasi browser
sama dengan angka di halaman. Rentang 80% hanya ada untuk rumus yang dipakai server.
"""
import numpy as np

from simtarget import config
from simtarget.services import kolam, observasi, technical
from simtarget.stats import backtest, greedy, plafon
from simtarget.stats.candidates import DAFTAR


def _titik(bt) -> list[dict]:
    return [{"asal": a, "h": h, "aktual": ak, "prediksi": p} for a, h, ak, p in zip(bt.asal, bt.horizon, bt.aktual, bt.prediksi)]


def data(key: str, model: str | None, tahun: int) -> dict:
    with plafon.pakai(kolam.nasional(key)):
        return _data(key, model, tahun)


def _data(key: str, model: str | None, tahun: int) -> dict:
    """Seri nasional, cocokan rumus, titik uji mundur rumus dan naive, hasil uji residual, langkah greedy, proyeksi."""
    cfg = config.load()
    s = observasi.seri(key)
    years, y = np.array(s.tahun), np.array(s.nilai, dtype=float)
    hasil = technical.jalankan()["hasil"][key]
    proy = hasil["proyeksi"]
    model = model if model in {k.kode for k in DAFTAR} else proy.model
    urut, k = next((i, x) for i, x in enumerate(DAFTAR, start=1) if x.kode == model)
    bt_n = backtest.jalankan(DAFTAR[0], years, y, cfg.uji.asal_backtest_awal, cfg.uji.horizon)
    u, bt = greedy.uji_satu(urut, k, years, y, cfg.uji, None if model == "naive" else bt_n)
    try:
        cocok = [float(v) for v in k.fit(years, y).fitted]
    except Exception:  # rumus tidak konvergen pada seri penuh: animasi melewati bab cocokan
        cocok = []
    if model == proy.model:
        pr = proy.to_dict(sampai=tahun)
        pr = {c: pr[c] for c in ("tahun", "nilai", "bawah", "atas")}
    else:
        h = tahun - int(years[-1])
        f = k.fit(years, y).forecast(h) if h > 0 else np.array([])
        pr = {"tahun": list(range(int(years[-1]) + 1, tahun + 1)), "nilai": [float(v) for v in f], "bawah": None, "atas": None}
    return {
        "nama": s.nama, "satuan": s.satuan, "model": model, "deskripsi": k.deskripsi, "keluarga": k.keluarga,
        "dipilih": model == proy.model, "tahun": [int(t) for t in years], "nilai": [float(v) for v in y], "cocok": cocok,
        "bt": _titik(bt), "bt_naive": _titik(bt_n), "metrik": u.metrik, "uji": u.uji, "lolos": u.lolos, "alasan": u.alasan,
        "mape": u.metrik.get("mape"), "mape_maks": cfg.uji.mape_maks, "alpha": cfg.uji.alpha, "z80": greedy.Z80,
        "langkah": [{"model": x.model, "lolos": x.lolos, "dipilih": x.dipilih, "alasan": x.alasan[:1]} for x in hasil["langkah"]],
        "proyeksi": pr,
    }
