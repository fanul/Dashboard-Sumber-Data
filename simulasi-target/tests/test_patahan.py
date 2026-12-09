"""Jakon sebelum 2021 dicatat open polis: grafik memuat semua tahun, model hanya 2021 ke atas."""
from simtarget.infra import seed_repo
from simtarget.services import observasi


def test_model_jakon_mulai_2021():
    assert observasi.seri("jakon").tahun[0] == 2021
    assert observasi.lengkap("jakon").tahun[0] == 2014


def test_patahan_hanya_untuk_jakon():
    assert seed_repo.patahan("jakon")["patahan"]["sampai"] == 2020
    assert seed_repo.patahan("tk_jkk") == {"mulai_model": None, "patahan": None}
    assert observasi.seri("tk_jkk").tahun[0] == observasi.lengkap("tk_jkk").tahun[0]
