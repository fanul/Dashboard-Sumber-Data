"""Simulasi dengan model selain yang terpilih: proyeksi nasional dari rumus mana pun di daftar kandidat.

Rumus yang dipaksa tetap diuji mundur dengan cara yang sama (greedy.uji_satu), jadi rentang 80%-nya memakai
RMSPE backtest rumus itu sendiri dan hasil ujinya ikut dilaporkan (lolos atau alasan gagal). Rekonsiliasi
JKK >= JHT >= JP hanya berlaku untuk proyeksi terpilih.
"""
from functools import lru_cache

import numpy as np

from simtarget import config
from simtarget.domain.types import Proyeksi
from simtarget.services import kolam, observasi, sambung, technical
from simtarget.stats import backtest, greedy, plafon
from simtarget.stats.candidates import DAFTAR

KODE = [k.kode for k in DAFTAR]


@lru_cache(maxsize=64)
def _paksa(key: str, model: str) -> tuple[Proyeksi, dict]:
    cfg = config.load()
    s = observasi.seri(key)
    years, y = np.array(s.tahun), np.array(s.nilai, dtype=float)
    urut, k = next((i, x) for i, x in enumerate(DAFTAR, start=1) if x.kode == model)
    bt_n = backtest.jalankan(DAFTAR[0], years, y, cfg.uji.asal_backtest_awal, cfg.uji.horizon)
    with plafon.pakai(kolam.nasional(key)):
        u, _ = greedy.uji_satu(urut, k, years, y, cfg.uji, None if model == "naive" else bt_n)
        p = greedy.proyeksi(s, u, cfg.tahun_maks, [f"Simulasi memakai {model} (bukan pilihan uji greedy)."])
        sambung.sambung(s, p, cfg)
    return p, {"model": model, "lolos": u.lolos, "alasan": u.alasan, "mape": u.metrik.get("mape")}


def proyeksi(key: str, model: str | None = None) -> tuple[Proyeksi, dict]:
    """Proyeksi nasional dan ringkasan ujinya; model None berarti pilihan uji greedy."""
    terpilih = technical.proyeksi(key)
    if not model or model == terpilih.model:
        return terpilih, {"model": terpilih.model, "lolos": None, "alasan": [], "mape": None, "terpilih": True}
    if model not in KODE:
        raise ValueError(f"model nasional tidak dikenal: {model}")
    p, info = _paksa(key, model)
    return p, {**info, "terpilih": False}


def sd_relatif(p: Proyeksi, tahun: int) -> float:
    """Simpangan baku relatif proyeksi tahun itu, diturunkan dari rentang 80%: (atas - nilai) / (z80 x nilai)."""
    i = p.tahun.index(tahun)
    return float((p.atas[i] - p.nilai[i]) / (greedy.Z80 * p.nilai[i])) if p.nilai[i] else 0.0
