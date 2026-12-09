"""Peserta masuk dan keluar (data kantor query-impala): urai, proyeksi komponen, kebutuhan peserta baru untuk target.

Nasional = jumlah semua kantor (TK non-Jakon, cocok dengan LPP 2023-2025). Kantor = baris kantor itu. Iuran dan Jakon
tidak punya data keluar. Lihat stats/komponen.py untuk rumusnya.
"""
from functools import lru_cache

import numpy as np

from simtarget.infra import kantor_repo
from simtarget.services import kolam, observasi, technical
from simtarget.stats import backtest, komponen, plafon
from simtarget.stats.candidates import DAFTAR

SEGMEN = {"PU": "PU", "BPU": "BPU", "TKI": "PMI"}


def _seri(key: str, kode: str | None = None, segmen: str | None = None):
    a, k = kantor_repo.panel_segmen(key, "aktif"), kantor_repo.panel_segmen(key, "keluar")
    if k.empty:
        return None
    if kode is not None:
        a, k = a.loc[[kode]] if kode in a.index.get_level_values(0) else a.iloc[:0], k.loc[[kode]] if kode in k.index.get_level_values(0) else k.iloc[:0]
    if segmen is not None:
        a, k = a.xs(segmen, level=1, drop_level=False) if segmen in a.index.get_level_values(1) else a.iloc[:0], \
            k.xs(segmen, level=1, drop_level=False) if segmen in k.index.get_level_values(1) else k.iloc[:0]
    th = [int(t) for t in a.columns]
    return th, a.sum().to_numpy(float), k.reindex(columns=a.columns).fillna(0).sum().to_numpy(float)


def ringkas(key: str, target: float | None, tahun: int, kode: str | None = None) -> dict | None:
    """Riwayat masuk-keluar, proyeksi komponen untuk `tahun`, uji mundur, kebutuhan peserta baru, dan per segmen."""
    s = _seri(key, kode)
    if s is None or s[1][-1] <= 0:
        return None
    th, a, k = s
    u = komponen.urai(th, a, k)
    pl = komponen.pilih(th, a, k)
    cara = tuple(pl["cara"])
    p = komponen.proyeksi(th, a, k, tahun, cara)
    if p is None:
        return None
    seg = []
    for kd, nama in SEGMEN.items():
        x = _seri(key, kode, kd)
        if x is None or x[1][-1] <= 0:
            continue
        ux = komponen.urai(*x)
        seg.append({"kode": nama, "aktif": ux["aktif"][-1], "baru": ux["baru"][-1], "keluar": ux["keluar"][-1],
                    "laju": ux["laju"][-1], "laju_lalu": ux["laju"][-2] if len(ux["laju"]) > 1 else None})
    h = tahun - th[-1]
    perlu = komponen.butuh(float(a[-1]), p["laju"], target, h, u["baru"][-1]) if target else None
    jalur = [komponen.proyeksi(th, a, k, y, cara) for y in range(th[-1] + 1, tahun + 1)]
    return {"riwayat": u, "proyeksi": p, "jalur": [{"tahun": th[-1] + j + 1, **x} for j, x in enumerate(jalur)], "uji": {**komponen.backtest(th, a, k, 2, cara), "kandidat": pl["kandidat"]}, "perlu": perlu, "segmen": seg,
            "baru_tertinggi": max(u["baru"]), "laju_terendah": min(u["laju"]), "target": target, "tahun": tahun}


def _model_sama(key: str, pasang: list) -> dict | None:
    """MAPE model nasional terpilih pada pasangan (asal, tahun) yang sama dengan uji komponen, supaya adil."""
    if not pasang:
        return None
    s, m = observasi.seri(key), technical.proyeksi(key)
    k = next((c for c in DAFTAR if c.kode == m.model), None)
    if k is None:
        return None
    with plafon.pakai(kolam.nasional(key)):
        bt = backtest.jalankan(k, np.array(s.tahun), np.array(s.nilai, float), min(a for a, _ in pasang), 2)
    want = {tuple(x) for x in pasang}
    pe = [abs(p / a - 1) for asal, h, a, p in zip(bt.asal, bt.horizon, bt.aktual, bt.prediksi) if (asal, asal + h) in want]
    return {"model": m.model, "mape": float(np.mean(pe)) if pe else None, "n": len(pe)}


@lru_cache(maxsize=16)
def nasional(key: str, target: float | None, tahun: int) -> dict | None:
    r = ringkas(key, target, tahun)
    if r:
        m = technical.proyeksi(key)
        r["model"] = {**(_model_sama(key, r["uji"]["pasang"]) or {}), "proyeksi": m.at(tahun)}
    return r


def ada(key: str) -> bool:
    return key in kantor_repo.KELUAR and not kantor_repo.panel_segmen(key, "keluar").empty and bool(np.any(kantor_repo.panel_segmen(key, "keluar").to_numpy()))
