"""Catatan FYI: forecast program langsung dibandingkan dengan jumlah forecast per skala usaha, diuji mundur di tingkat kantor.

Bukan model resmi. Rumus sederhana yang sama dipakai di kedua cara (naive, laju tahun terakhir, rata-rata laju 3 tahun, garis
tren 4 titik) supaya yang diuji hanya urutannya: total dulu, atau per skala (PU-1 sampai PU-5, BPU, TKI) dulu lalu dijumlah.
Ukuran WAPE = jumlah selisih mutlak kantor dibagi jumlah realisasi, memakai kantor yang ada di semua tahun.
"""
from functools import lru_cache

import numpy as np

from simtarget.services import kantor_rinci as kr

RUMUS = {"naive": "Sama dengan tahun terakhir", "g1": "Laju tahun terakhir", "g3": "Rata-rata laju 3 tahun", "trend": "Garis tren 4 titik"}


def _f(s: np.ndarray, m: str) -> float:
    if m == "naive":
        return s[-1]
    if m == "trend":
        k = s[-4:]
        b, a = np.polyfit(np.arange(len(k)), k, 1)
        return max(a + b * len(k), 0.0)
    g = np.divide(s[1:], s[:-1], out=np.ones(len(s) - 1), where=s[:-1] > 0)
    return s[-1] * (g[-1] if m == "g1" else g[-3:].mean())


@lru_cache(maxsize=8)
def uji(key: str) -> dict:
    ys = kr._tahun(key)
    h = {y: kr._grup(key, y) for y in ys}
    kodes = sorted(set.intersection(*[set(h[y].index) for y in ys]))
    grp = sorted(set().union(*[set(h[y].columns) for y in ys]))
    t = np.stack([h[y].reindex(index=kodes, columns=grp).fillna(0.0).to_numpy() for y in ys])  # tahun x kantor x grup
    out = []
    for m, nama in RUMUS.items():
        for i in range(3, len(ys) - 1):
            real = t[i + 1].sum(1)
            a = np.array([_f(t[: i + 1, k].sum(1), m) for k in range(len(kodes))])
            b = np.array([sum(_f(t[: i + 1, k, g], m) for g in range(len(grp))) for k in range(len(kodes))])
            out.append({"rumus": nama, "asal": ys[i], "ke": ys[i + 1], "langsung": float(np.abs(a - real).sum() / real.sum()),
                        "skala_dulu": float(np.abs(b - real).sum() / real.sum())})
    return {"n_kantor": len(kodes), "skala": grp, "hasil": out}
