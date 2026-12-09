import numpy as np
import pandas as pd
import pytest

from simtarget.infra import external_repo, kantor_repo
from simtarget.services import kolam

pytestmark = pytest.mark.skipif(not external_repo.POTENSI_KAB.exists(), reason="data potensi internal tidak ada")


def test_kolam_bagi_rata_kabupaten_bersama():
    k = external_repo.kolam()
    assert k.loc["J05", "pu"] == pytest.approx(94185 / 7)  # Jakarta Selatan dilayani tujuh kantor
    assert k.loc["000", "pu"] > 0  # kode angka ditulis tiga digit


def test_bobot_kolam_jumlah_satu_dan_semua_kantor_aktif_punya_kolam():
    df = kantor_repo.per_kantor()
    kode = pd.Index(df["kode"])
    aktif = df.loc[df["tk_jkk"] > 0, "kode"]
    assert (kolam.ukuran("tk_jkk", pd.Index(aktif)) > 0).all()
    th = kantor_repo.tahun_akhir("tk_jkk")
    for m in kolam.LABEL:
        w = kolam.bobot("tk_jkk", th, m, kode)
        assert np.isclose(w.sum(), 1) and (w >= 0).all()
    with pytest.raises(ValueError):
        kolam.ukuran("iuran", kode)


def test_jakon_ikut_dibagi_sampai_total_kpj():
    from simtarget.services import breakdown
    d = breakdown.hitung("tk_jkk", "proporsional")
    j = d["jakon"]
    assert sum(r["target_jakon"] for r in d["kantor"]) == round(j["target"])
    assert j["jumlah_total"] == round(d["nasional"]["target"] + j["target"])
    assert sum(r["target_total"] for r in d["kanwil"]) == j["jumlah_total"]
    assert breakdown.hitung("tk_jp", "proporsional")["jakon"] is None
