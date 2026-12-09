"""Proyeksi per kanwil dengan uji statistik yang sama seperti cabang (services/kantor_technical.py).

Seri tiap kanwil = jumlah kantornya, posisi Desember 2022 sampai tahun akhir (4 sampai 5 titik, sama pendeknya dengan kantor).
Kandidat: naive, drift, linear, log-linear, Theta, dan pinjam kekuatan dengan laju semua kantor (pinjam kanwil tidak berlaku).
Dua tahap seperti cabang: uji mundur satu tahun tiap rumus di tiap kanwil, lalu uji gabungan per rumus atas deviasi-error
semua kanwil (bias dan autokorelasi menjadi gerbang; stats/uji_gabungan.py, batas titik 10 karena hanya ada sebelas kanwil),
lalu greedy: rumus pertama yang lolos MAPE <= batas, lebih akurat dari naive, dan lolos gerbang gabungan; bila tidak ada yang
lolos, MAPE terendah. Pada tahun asal lampau (uji skenario) setiap kanwil memakai greedy tanpa gerbang gabungan, seperti uji
dasar baseline cabang.
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget import config
from simtarget.infra import kantor_repo
from simtarget.services import kantor_technical as kt
from simtarget.stats import kandidat_kantor, uji_gabungan

RUMUS = [k.kode for k in kt.KANDIDAT] + ["pool_nasional"]


def _seri(key: str, asal: int) -> tuple[dict, dict]:
    p = kantor_repo.panel(key)
    kw = kantor_repo.per_kantor().set_index("kode")["kanwil"].reindex(p.index).fillna("-").to_numpy()
    g = p[[t for t in p.columns if t <= asal]].groupby(kw).sum()
    return {k: row.to_numpy(float) for k, row in g.iterrows()}, {int(t): float(v) for t, v in g.sum().items()}


@lru_cache(maxsize=16)
def gabungan(key: str) -> dict:
    """Uji mundur semua rumus di semua kanwil pada data sampai tahun akhir, lalu uji gabungan; juga bahan proyeksi penuh."""
    return _penuh(key)[1]


@lru_cache(maxsize=16)
def _penuh(key: str) -> tuple[dict, dict]:
    cfg, asal = config.load(), kantor_repo.tahun_akhir(key)
    seri, nas = _seri(key, asal)
    th = np.array(sorted(nas), dtype=int)
    per, bt_all = {}, {}
    for k, y in seri.items():
        if (y > 0).sum() < 2 or y[-1] <= 0:
            continue
        yr, v = kt._aktif(th, y)
        per[k] = (yr, v, kt._uji(yr, v, kt.KANDIDAT + [kandidat_kantor.pool("pool_nasional", nas)], cfg.uji_kantor))
        bt_all[k] = {c.kode: (bt, m) for c, bt, m in per[k][2]}
    u = cfg.uji_kantor
    return per, uji_gabungan.jalankan(bt_all, RUMUS, cfg.uji.alpha, n_min=10, bias_min=u.bias_min, auto_min=u.autokorelasi_min)


@lru_cache(maxsize=64)
def proyeksi(key: str, asal: int, ke: int) -> pd.DataFrame:
    """Proyeksi tiap kanwil untuk tahun `ke` dari data sampai `asal`: kolom model, mape, lolos, proyeksi, dicoba."""
    cfg = config.load()
    if asal >= kantor_repo.tahun_akhir(key):
        per, gab = _penuh(key)
        ok = {r for r, g in gab.items() if g["lolos"]}
        seri, _ = _seri(key, asal)
        rows = {k: (kt._pilih(*per[k], cfg.uji_kantor, ke, ok) if k in per else kt._nol(y)) for k, y in seri.items()}
    else:
        seri, nas = _seri(key, asal)
        th = np.array(sorted(nas), dtype=int)
        rows = {k: kt._satu(th, y, cfg.uji_kantor, ke) for k, y in seri.items()}
    return pd.DataFrame.from_dict(rows, orient="index")
