"""Lapisan lokal dan makro: data eksternal terbaca, bobot sah, dan pilihan greedy konsisten dengan deviasi-error."""
import numpy as np
import pytest

from simtarget import config
from simtarget.infra import external_repo, kantor_repo
from simtarget.services import lokal, macro

ada_kantor = pytest.mark.skipif(not config.load().kantor_xlsx.exists(), reason="data kantor tidak ada")


def test_semua_kantor_punya_provinsi():
    peta = external_repo.kantor_provinsi()
    master = kantor_repo.master()
    assert set(master["kode"]) <= set(peta.index)
    prov = set(external_repo.provinsi()["provinsi"])
    assert set(peta.unique()) <= prov


@ada_kantor
@pytest.mark.parametrize("metode", list(lokal.LABEL))
def test_bobot_lokal_ternormal(metode):
    p = kantor_repo.panel("tk_jkk")
    w, _ = lokal.bobot("tk_jkk", 2025, metode, p.index)
    assert np.isclose(w.sum(), 1.0) and (w >= 0).all()


@ada_kantor
@pytest.mark.parametrize("key", config.INDIKATOR)
def test_uji_lokal_memilih_galat_terkecil_dari_pembanding(key):
    u = lokal.uji(key)
    pilih = next(s for s in u["langkah"] if s["metode"] == u["terpilih"])
    assert u["terpilih"] == "proporsional" or pilih["diterima"]


def test_makro_tidak_mengklaim_lebih_baik_tanpa_variabel():
    if external_repo.makro().empty:
        pytest.skip("makro.csv kosong")
    for h in macro.jalankan()["hasil"].values():
        if not h["variabel"]:
            assert not h["lebih_baik"]
