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


def test_tuas_hanya_menambah_peluang(d):
    for k, r in d["ringkas"].items():
        assert r["peluang_kini"] <= r["peluang_separuh"] + 1e-9 <= r["peluang_utama"] + 2e-9 <= r["peluang_semua"] + 3e-9, k
        assert 0 <= r["peluang_kini"] <= 1 and r["gain_utama"] <= r["gain_semua"] + 1e-6


def test_ringkas_unik_per_kantor(d):
    r = d["ringkas"]
    assert len(r) > 300 and d["harapan_tercapai"]["peluang_semua"] > d["harapan_tercapai"]["peluang_kini"]
    assert len({tuple(x["rekomendasi"]) for x in r.values() if x["rekomendasi"]}) > 100  # bukan teks seragam


def test_geser_tidak_mengubah_peluang_dasar():
    from simtarget.services import breakdown, monte_carlo
    b = breakdown.hitung("tk_jkk", metode="kanwil", dasar="uji")
    a = monte_carlo.jalankan(b, None)["kantor"][0]
    z = monte_carlo.jalankan(b, None, geser={a["kode"]: {"x": 1e6}})["kantor"][0]
    assert a["peluang"] == z["peluang"] and z["peluang_tuas"]["x"] >= a["peluang"]
