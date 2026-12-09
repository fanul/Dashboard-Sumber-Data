"""Analisa cabang lima lapis (services/analisa_layer.py)."""
import pytest
from fastapi.testclient import TestClient

from simtarget.api.app import app

C = TestClient(app)


@pytest.fixture(scope="module")
def d():
    r = C.get("/api/analisa-layer")
    assert r.status_code == 200
    return r.json()


def test_setiap_kantor_punya_satu_lapis(d):
    assert d["kantor"] and all(r["lapis"] in d["lapis"] for r in d["kantor"])
    assert {r["segmen"] for r in d["kantor"]} == {"PU", "BPU"}


def test_jumlah_per_lapis_sama_dengan_kantor(d):
    for s, n in d["nasional"].items():
        assert sum(n["per_lapis"].values()) == n["kantor"] == len([r for r in d["kantor"] if r["segmen"] == s])


def test_aktif_nasional_sama_dengan_data(d):
    from simtarget.infra import kantor_repo
    a = kantor_repo.panel_segmen("tk_jkk", "aktif")
    th = d["tahun_realisasi"]
    assert d["nasional"]["PU"]["aktif"] == pytest.approx(a.xs("PU", level=1)[th].sum())


def test_kantor_data_tidak_didiagnosis_lapis(d):
    for r in d["kantor"]:
        if r["lapis"] != "DATA":
            assert r["kolam"] and r["cakupan"] is not None and r["cakupan"] <= 1


def test_tak_tersedia_diungkap(d):
    assert any("L2" in t for t in d["tak_tersedia"]) and any("Gemini" in t for t in d["tak_tersedia"])


def test_riwayat_kenaikan_bersih(d):
    n = d["nasional"]["BPU"]["net_riwayat"]
    assert str(d["tahun_realisasi"]) in n and n[str(d["tahun_realisasi"])] > 0
