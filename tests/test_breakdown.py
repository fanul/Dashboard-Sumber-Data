"""Breakdown: jumlah target kantor sama persis dengan target nasional untuk semua indikator dan metode."""
import pytest

from simtarget import config
from simtarget.services import breakdown, national

pytestmark = pytest.mark.skipif(not config.load().kantor_xlsx.exists(), reason="sumber_data.xlsx tidak ada")


@pytest.mark.parametrize("key", config.INDIKATOR)
@pytest.mark.parametrize("metode", ["proporsional", "ruang", "campuran", "potensi_lokal"])  # potensi_lokal tetap diuji walau tidak ditawarkan
def test_gap_habis_terbagi(key, metode):
    b = breakdown.hitung(key, metode)
    assert b["cek"]["seimbang"]
    assert sum(r["target"] for r in b["kantor"]) == b["cek"]["target_bulat"]


def test_override_target_iuran():
    g = national.gap("iuran", {"iuran": 130e12})
    assert g["target"] == 130e12
    b = breakdown.hitung("iuran", "proporsional", override={"iuran": 130e12})
    assert b["cek"]["jumlah_target"] == 130_000_000_000_000


def test_proyeksi_bersarang():
    from simtarget.services import technical
    for th in (2027,):
        jkk, jht, jp = (technical.proyeksi(k).at(th) for k in ("tk_jkk", "tk_jht", "tk_jp"))
        assert jkk >= jht >= jp
