"""Pembulatan sisa terbesar harus selalu habis tepat ke total."""
import numpy as np

from simtarget.services import allocation


def test_bulatkan_jumlah_tepat():
    rng = np.random.default_rng(7)
    for _ in range(200):
        n = rng.integers(2, 400)
        w = allocation.bobot_normal(rng.random(n))
        total = int(rng.integers(0, 10**9))
        out = allocation.bulatkan(w * total, total)
        assert out.sum() == total
        assert np.abs(out - w * total).max() < 1.0 + 1e-9


def test_bulatkan_total_lebih_kecil():
    out = allocation.bulatkan(np.array([1.6, 1.6, 1.6]), 4)
    assert out.sum() == 4


def test_bobot_nol_dibagi_rata():
    w = allocation.bobot_normal(np.zeros(4))
    assert np.allclose(w, 0.25)
