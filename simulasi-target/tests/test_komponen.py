"""Uji rumus proyeksi komponen peserta (stats/komponen.py)."""
import numpy as np

from simtarget.stats import komponen


def test_urai_identitas():
    u = komponen.urai([2022, 2023], np.array([100.0, 110.0]), np.array([0.0, 30.0]))
    assert u["baru"] == [40.0]
    assert abs(u["laju"][0] - 30 / 140) < 1e-12


def test_butuh_tepat_target():
    a0, laju, target, h = 100.0, 0.2, 130.0, 2
    b = komponen.butuh(a0, laju, target, h, 40.0)["baru_perlu"]
    a = a0
    for _ in range(h):
        a = (a + b) * (1 - laju)
    assert abs(a - target) < 1e-9


def test_proyeksi_seri_stabil():
    th = [2022, 2023, 2024, 2025]
    a = np.array([100.0, 100.0, 100.0, 100.0])
    k = np.array([0.0, 25.0, 25.0, 25.0])
    p = komponen.proyeksi(th, a, k, 2026)
    assert abs(p["aktif"] - 100.0) < 1e-9


def test_pilih_menguji_semua_kombinasi_dan_memakai_mape_terkecil():
    th = [2020, 2021, 2022, 2023, 2024, 2025]
    a = np.array([100.0, 108, 115, 124, 131, 140])
    k = np.array([20.0, 22, 23, 25, 26, 28])
    pl = komponen.pilih(th, a, k)
    assert len(pl["kandidat"]) == len(komponen.CARA_LAJU) * len(komponen.CARA_BARU)
    assert pl["cara"] == pl["kandidat"][0]["cara"]
    assert pl["kandidat"][0]["mape"] == min(x["mape"] for x in pl["kandidat"])
    p = komponen.proyeksi(th, a, k, 2028, tuple(pl["cara"]))
    assert p["h"] == 3 and p["aktif"] > 0
