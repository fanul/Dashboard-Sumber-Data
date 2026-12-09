"""Uji gabungan kantor: rumus yang bias atau deviasi-error-nya berautokorelasi di banyak kantor tidak lolos."""
import numpy as np

from simtarget.stats import kandidat_kantor, uji_gabungan
from simtarget.stats.backtest import HasilBacktest


def _bt(galat):
    asal = [2023, 2024, 2025][: len(galat)]
    return HasilBacktest(asal, [1] * len(asal), [100.0] * len(asal), [100.0 * (1 + g) for g in galat], 0)


def test_bias_gabungan_menggagalkan_rumus():
    rng = np.random.default_rng(0)
    per = {}
    for i in range(80):
        per[str(i)] = {"naive": (_bt(rng.normal(0, 0.03, 3)), {}),
                       "drift": (_bt(rng.normal(0.05, 0.03, 3)), {}),
                       "theta": (_bt(rng.normal(0, 0.03, 3)), {})}
    g = uji_gabungan.jalankan(per, ["naive", "drift", "theta"])
    assert g["naive"]["lolos"] and g["theta"]["lolos"]
    assert not g["drift"]["lolos"] and "bias" in " ".join(g["drift"]["alasan"])


def test_bias_kecil_tidak_menggagalkan():
    rng = np.random.default_rng(1)
    per = {str(i): {"naive": (_bt(rng.normal(0, 0.03, 3)), {}), "drift": (_bt(rng.normal(0.008, 0.03, 3)), {})}
           for i in range(400)}
    assert uji_gabungan.jalankan(per, ["naive", "drift"])["drift"]["lolos"]


def test_pool_meminjam_laju_acuan():
    yr, y = np.array([2022, 2023, 2024]), np.array([100.0, 100.0, 100.0])
    acuan = {2022: 1000.0, 2023: 1100.0, 2024: 1210.0}
    f = kandidat_kantor.pool("pool_kanwil", acuan).fit(yr, y)
    assert abs(f.forecast(1)[0] - 100 * np.exp(np.log(1.1) / 2)) < 1e-6
