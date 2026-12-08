"""Sambungan kurva S jangka panjang: tidak mengubah tahun sampai `mulai`, naik terus, dan tidak melewati plafon."""
import numpy as np

from simtarget import config
from simtarget.services import technical


def test_kurva_s_menyambung_tanpa_lompatan_dan_di_bawah_plafon():
    cfg = config.load()
    h = technical.jalankan()["hasil"]["tk_jkk"]
    ks, p = h["kurva_s"], h["proyeksi"]
    assert ks and ks["mulai"] == cfg.kurva_s_mulai and ks["model"] in ("gompertz", "logistik")
    assert max(p.nilai) <= ks["plafon"] + 1
    assert (np.diff(p.nilai) >= -1).all()
    assert all(b <= v <= a + 1 for b, v, a in zip(p.bawah, p.nilai, p.atas))


def test_tahun_sebelum_mulai_tetap_model_terpilih():
    cfg = config.load()
    h = technical.jalankan()["hasil"]["tk_jkk"]
    p = h["proyeksi"]
    from simtarget.stats import greedy
    from simtarget.stats.candidates import DAFTAR
    k = next(x for x in DAFTAR if x.kode == p.model)
    s = h["seri"]
    f = k.fit(np.array(s.tahun), np.array(s.nilai, dtype=float)).forecast(cfg.kurva_s_mulai - s.tahun[-1])
    assert abs(p.at(cfg.kurva_s_mulai) - f[-1]) < 1
    assert greedy.Z80 > 0


def test_tanpa_kolam_tidak_disambung():
    assert technical.jalankan()["hasil"]["iuran"]["kurva_s"] is None
