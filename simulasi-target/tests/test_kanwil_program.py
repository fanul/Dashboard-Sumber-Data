"""Target tiap kanwil untuk semua program (services/program_kanwil.py)."""
import pytest
from fastapi.testclient import TestClient

from simtarget.api.app import app

C = TestClient(app)


@pytest.fixture(scope="module")
def d():
    r = C.get("/api/kanwil-program", params={"tahun": 2027})
    assert r.status_code == 200
    return r.json()


def test_empat_program(d):
    assert [p["key"] for p in d["program"]] == ["tk_jkk", "tk_jht", "tk_jp", "iuran"]


def test_jumlah_kanwil_sama_dengan_nasional(d):
    for p in d["program"]:
        assert p["total"]["target"] == pytest.approx(p["nasional"]["target"], rel=1e-6)


def test_target_total_termasuk_jakon_hanya_jkk(d):
    p = {x["key"]: x for x in d["program"]}
    assert p["tk_jkk"]["jakon"] and p["tk_jkk"]["total"]["target_jakon"] > 0
    assert not p["tk_jht"]["jakon"] and p["tk_jht"]["total"]["target_jakon"] == 0


def test_uji_urutan_skala_langsung_tidak_kalah_jauh(d):
    for p in d["program"]:
        h = p["uji_urutan"]["hasil"]
        assert h and p["uji_urutan"]["n_kantor"] > 100
        assert all(x["langsung"] <= x["skala_dulu"] + 0.01 for x in h)


def test_setiap_program_dibedah_per_segmen(d):
    for p in d["program"]:
        assert p["segmen_nasional"], p["key"]
        assert {b["kode"] for b in p["segmen_nasional"]} == ({"PPU"} if p["key"] == "tk_jp" else {"PPU", "PBPU", "PMI"})
        for x in p["kanwil"]:
            assert x["segmen"], (p["key"], x["kanwil"])
            assert sum(b["target"] for b in x["segmen"]) == pytest.approx(x["target"], rel=1e-9, abs=1)


def test_iuran_segmen_habis_terbagi_ke_target():
    from simtarget.services import breakdown

    b = breakdown.hitung("iuran", "kanwil", override={"iuran": 130e12})
    assert [s["kode"] for s in b["segmen"]["segmen"]] == ["PPU", "PBPU", "PMI"]
    assert sum(sum(k["segmen"].values()) for k in b["kantor"]) == 130_000_000_000_000
