"""Data animasi uji mundur memakai angka yang sama dengan tabel uji dan proyeksi server."""
from fastapi.testclient import TestClient

from simtarget import config
from simtarget.api.app import app
from simtarget.services import technical, uji_mundur


def test_data_sama_dengan_proyeksi_server():
    th = config.load().tahun_target
    d = uji_mundur.data("tk_jkk", None, th)
    p = technical.proyeksi("tk_jkk")
    assert d["model"] == p.model and d["dipilih"]
    assert d["proyeksi"]["nilai"] == p.to_dict(sampai=th)["nilai"]
    assert d["bt"] and all(b["asal"] < b["asal"] + b["h"] <= d["tahun"][-1] for b in d["bt"])


def test_rumus_lain_tanpa_rentang():
    d = uji_mundur.data("tk_jkk", "naive", config.load().tahun_target)
    assert d["model"] == "naive" and d["proyeksi"]["bawah"] is None
    assert d["proyeksi"]["nilai"][-1] == d["nilai"][-1]


def test_endpoint():
    c = TestClient(app)
    r = c.get("/api/uji-mundur", params={"indikator": "jakon", "model": "drift"})
    assert r.status_code == 200 and r.json()["model"] == "drift"
    assert c.get("/api/uji-mundur", params={"indikator": "x"}).status_code == 400
