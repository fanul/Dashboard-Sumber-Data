"""Lapisan makro dan geopolitik di atas simulasi teknikal.

Seleksi variabel juga greedy: variabel ditambahkan satu per satu, dan hanya dipertahankan bila
MAPE backtest turun. Hasil akhir dibandingkan dengan model teknikal pada titik backtest yang sama,
sehingga terlihat apakah faktor makro benar-benar menambah ketepatan.
"""
from functools import lru_cache

import numpy as np

from simtarget import config
from simtarget.domain.types import Proyeksi
from simtarget.infra import external_repo
from simtarget.services import technical
from simtarget.stats import backtest, diagnostics, makro_model
from simtarget.stats.greedy import Z80


def _uji(k, years, y, cfg):
    bt = backtest.jalankan(k, years, y, cfg.asal_backtest_awal, cfg.horizon)
    return bt, backtest.metrik(bt, None)


def _satu(key: str, makro, cfg) -> dict:
    s = technical.jalankan()["hasil"][key]["seri"]
    tek = next(x for x in technical.jalankan()["hasil"][key]["langkah"] if x.dipilih)
    years, y = np.array(s.tahun), np.array(s.nilai, dtype=float)
    pilihan, langkah = (), []
    _, base = _uji(makro_model.buat(makro, ()), years, y, cfg)
    terbaik = base.get("mape", np.inf)
    for var in makro.columns:
        coba = pilihan + (var,)
        try:
            _, m = _uji(makro_model.buat(makro, coba), years, y, cfg)
        except Exception as err:  # data variabel kurang: dicatat sebagai langkah gagal
            langkah.append({"variabel": var, "diterima": False, "alasan": str(err)})
            continue
        ok = m.get("n", 0) > 0 and m["mape"] < terbaik
        langkah.append({"variabel": var, "mape": m.get("mape"), "diterima": ok,
                        "alasan": "MAPE turun" if ok else "MAPE tidak turun"})
        if ok:
            pilihan, terbaik = coba, m["mape"]
    k = makro_model.buat(makro, pilihan)
    bt, m = _uji(k, years, y, cfg)
    out = {"variabel": list(pilihan), "langkah": langkah, "metrik": m,
           "metrik_teknikal": tek.metrik, "model_teknikal": tek.model,
           "lebih_baik": bool(pilihan and m.get("mape") is not None and m["mape"] < tek.metrik.get("mape", np.inf))}
    if not pilihan:
        out["catatan"] = "Tidak ada variabel makro atau geopolitik yang menurunkan MAPE backtest; dipakai proyeksi teknikal."
    if pilihan:
        f = k.fit(years, y)
        out["uji"] = diagnostics.jalankan(f.resid, bt.pe())
        out["koefisien"] = makro_model.koefisien(makro, pilihan, years, y)
        try:
            ada = makro[list(pilihan)].dropna()
            out["tahun_data_akhir"] = int(ada.index.max())
            akhir = min(config.load().tahun_maks, out["tahun_data_akhir"])
            out["proyeksi"] = _proyeksi(k, s, m, akhir).to_dict()
        except ValueError as err:
            out["proyeksi"] = None
            out["catatan"] = f"Proyeksi makro belum bisa dibuat: {err}"
    return out


def _proyeksi(k, s, m, tahun_akhir) -> Proyeksi:
    h = tahun_akhir - s.tahun[-1]
    f = k.fit(np.array(s.tahun), np.array(s.nilai, dtype=float)).forecast(h)
    e = [m.get(f"rmspe_h{min(i, 2)}", m.get("rmspe", 0)) * np.sqrt(max(i, 2) / 2) for i in range(1, h + 1)]
    return Proyeksi(list(range(s.tahun[-1] + 1, tahun_akhir + 1)), [float(v) for v in f],
                    [float(v * (1 - Z80 * x)) for v, x in zip(f, e)],
                    [float(v * (1 + Z80 * x)) for v, x in zip(f, e)], k.kode, "makro")


@lru_cache(maxsize=1)
def jalankan() -> dict:
    makro = external_repo.makro()
    if makro.empty:
        return {"status": "menunggu_data", "sumber": [],
                "pesan": "Belum ada data makro/geopolitik di data/eksternal/makro.csv. Lapisan ini tidak mengarang angka."}
    cfg = config.load()
    return {"status": "siap", "sumber": external_repo.makro_sumber(),
            "hasil": {key: _satu(key, makro, cfg.uji) for key in config.NASIONAL}}
