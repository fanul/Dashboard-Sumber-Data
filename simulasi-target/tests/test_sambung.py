"""Perlambatan sisa ruang kolam sejak tahun proyeksi pertama, lalu sambungan kurva S: naik terus, tidak melewati plafon."""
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


def test_perlambatan_tahun_pertama_tetap_lalu_laju_mengecil():
    """Diminishing return: tahun proyeksi pertama sama dengan model terpilih, setelah itu laju di bawah laju model."""
    cfg = config.load()
    h = technical.jalankan()["hasil"]["tk_jkk"]
    p, s = h["proyeksi"], h["seri"]
    from simtarget.stats.candidates import DAFTAR
    k = next(x for x in DAFTAR if x.kode == p.model)
    f = k.fit(np.array(s.tahun), np.array(s.nilai, dtype=float)).forecast(cfg.kurva_s_mulai - s.tahun[-1])
    t0 = s.tahun[-1] + 1
    assert abs(p.at(t0) - f[0]) < 1
    assert p.at(cfg.kurva_s_mulai) < f[-1]
    laju = [p.at(t + 1) / p.at(t) - 1 for t in range(t0, 2045)]
    assert laju[-1] < laju[0] and h["kurva_s"]["redam"]


def test_kolam_yang_pernah_dilampaui_tidak_meredam():
    assert technical.jalankan()["hasil"]["jakon"]["kurva_s"] is None


def test_tanpa_kolam_tidak_disambung():
    assert technical.jalankan()["hasil"]["iuran"]["kurva_s"] is None
