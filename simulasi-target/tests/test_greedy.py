"""Uji seleksi: semua model diuji, dipakai MAPE terendah di antara yang lolos, dan terbaik bila tak ada yang lolos."""
import numpy as np

from simtarget.config import UjiConfig
from simtarget.domain.types import Series
from simtarget.stats import greedy

CFG = UjiConfig(mape_maks=0.05, alpha=0.05, asal_backtest_awal=2017, horizon=2)


def _series(vals):
    years = list(range(2014, 2014 + len(vals)))
    return Series("x", "x", "orang", years, [float(v) for v in vals], ["uji"] * len(vals))


def test_tren_linear_bersih_berhenti_lebih_awal():
    rng = np.random.default_rng(1)
    vals = 1000 + 50 * np.arange(12) + rng.normal(0, 5, 12)
    langkah, proy = greedy.pilih(_series(vals), CFG, 2027)
    pilih = [x for x in langkah if x.dipilih]
    assert len(pilih) == 1 and pilih[0].lolos
    assert len(langkah) == len(greedy.DAFTAR)  # semua kandidat diuji
    assert pilih[0].metrik["mape"] == min(x.metrik["mape"] for x in langkah if x.lolos)
    assert proy.tahun == [2026, 2027]
    assert abs(proy.nilai[-1] - (1000 + 50 * 13)) < 60


def test_selalu_ada_model_terpilih():
    vals = [10, 30, 12, 40, 9, 50, 11, 45, 8, 60, 13, 70]
    langkah, proy = greedy.pilih(_series(vals), CFG, 2027)
    assert sum(x.dipilih for x in langkah) == 1
    assert len(proy.nilai) == 2


def test_pita_conformal_dan_info():
    rng = np.random.default_rng(1)
    vals = 1000 + 50 * np.arange(12) + rng.normal(0, 5, 12)
    langkah, proy = greedy.pilih(_series(vals), CFG, 2027)
    m = next(x for x in langkah if x.dipilih).metrik
    assert m["conformal_h1"] > 0 and 0 <= m["cakupan80"] <= 1 and m["wape"] > 0
    assert abs(proy.atas[0] / proy.nilai[0] - 1 - m["conformal_h1"] * 1.0) < 1e-9
