"""Data animasi Manim memakai angka yang sama dengan API, dan server menjawab jelas bila Manim belum dipasang."""
import pytest
from fastapi.testclient import TestClient

from simtarget import config
from simtarget.api.app import app
from simtarget.services import animasi, breakdown, technical


def test_data_nasional_sama_dengan_proyeksi_server():
    d = animasi.data_nasional("tk_jkk", None, config.load().tahun_target)
    p = technical.proyeksi("tk_jkk")
    assert d["model"] == p.model and d["dipilih"]
    assert d["proyeksi"]["nilai"] == p.to_dict(sampai=config.load().tahun_target)["nilai"]
    assert d["bt"] and all(b["asal"] < b["asal"] + b["h"] <= d["tahun"][-1] for b in d["bt"])


def test_data_nasional_rumus_lain_tanpa_rentang():
    d = animasi.data_nasional("tk_jkk", "naive", config.load().tahun_target)
    assert d["model"] == "naive" and d["proyeksi"]["bawah"] is None
    assert d["proyeksi"]["nilai"][-1] == d["nilai"][-1]


def test_data_kantor_sama_dengan_tabel_breakdown():
    if not config.load().kantor_xlsx.exists():
        pytest.skip("data kantor tidak ada")
    h = breakdown.hitung("tk_jkk")
    r = h["kantor"][0]
    d = animasi.data_kantor("tk_jkk", r["kode"], "proporsional", "teknikal", None, "porsi", h["tahun"])
    assert d["target"] == r["target"] and d["baseline"] + d["alokasi_gap"] == d["target"]
    assert d["nasional"] == h["nasional"]


def test_tanpa_manim_jawab_503(monkeypatch, tmp_path):
    monkeypatch.setenv("MANIM_BIN", str(tmp_path / "tidak-ada"))
    monkeypatch.setattr(animasi, "SIMPAN", tmp_path)
    r = TestClient(app).get("/api/animasi/nasional", params={"indikator": "jakon"})
    assert r.status_code == 503 and "pasang_manim" in r.json()["detail"]


def test_kantor_tidak_dikenal_404():
    if not config.load().kantor_xlsx.exists():
        pytest.skip("data kantor tidak ada")
    assert TestClient(app).get("/api/animasi/kantor", params={"kode": "TIDAK_ADA"}).status_code == 404
