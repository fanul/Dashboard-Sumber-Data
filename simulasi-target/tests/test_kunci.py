"""Kunci target per segmen dan per kantor: dilepas pasang, jumlah tetap habis terbagi, RAS menyeimbangkan dua arah."""
import json

import numpy as np
from fastapi.testclient import TestClient

from simtarget.api.app import app
from simtarget.infra import seed_repo
from simtarget.services import bagi_segmen, breakdown, segmen

client = TestClient(app)
# Angka target ada di data/seed lokal (tidak ikut git), jadi tes membacanya dari sana.
TOTAL = seed_repo.ick()["target_total"]["tk_aktif"]["nilai"]
PPU = seed_repo.ick()["target"]["tk_jkk"]["rincian"]["PPU"]


def _seg(d):
    return {b["kode"]: b for b in d["segmen"]["segmen"]}


def test_bawaan_ick_per_segmen_dan_total_kpj():
    d = breakdown.hitung("tk_jkk", "proporsional", "teknikal", None, "porsi", 2027)
    s = _seg(d)
    assert all(b["kunci"] and b["sumber"] == "ICK" for b in s.values())
    assert sum(b["target"] for b in s.values()) == d["nasional"]["target"]
    assert all(b["jumlah_kantor"] == round(b["target"]) for b in s.values())
    assert d["jakon"]["jumlah_total"] == TOTAL


def test_segmen_dilepas_memakai_proyeksi():
    d = breakdown.hitung("tk_jkk", "proporsional", "teknikal", None, "porsi", 2027, kunci={"tk_jkk": {"PBPU": None}})
    s = _seg(d)
    assert not s["PBPU"]["kunci"] and s["PBPU"]["sumber"] == "proyeksi"
    assert abs(s["PBPU"]["target"] - s["PBPU"]["baseline"]) < 1  # dibulatkan ke orang
    assert d["cek"]["seimbang"]


def test_total_dikunci_membagi_sisa_ke_segmen_dilepas():
    k = {"tk_jkk": {"_total": 60_000_000, "PPU": PPU}}
    d = breakdown.hitung("tk_jkk", "proporsional", "teknikal", None, "porsi", 2027, kunci=k)
    s = _seg(d)
    assert abs(d["nasional"]["target"] - 60_000_000) < 1
    assert s["PPU"]["target"] == PPU and s["PBPU"]["sumber"] == "bagian total TK JKK non-Jakon"
    assert d["cek"]["jumlah_target"] == 60_000_000


def test_kunci_kantor_tetap_dan_sisanya_dipikul_kantor_lain():
    k = {"kantor": {"K13": 900_000}}
    d = breakdown.hitung("tk_jkk", "proporsional", "teknikal", None, "porsi", 2027, kunci=k)
    r = next(x for x in d["kantor"] if x["kode"] == "K13")
    assert r["dikunci"] and r["target_total"] == 900_000
    assert d["jakon"]["jumlah_total"] == TOTAL and d["cek"]["seimbang"]


def test_ras_memenuhi_jumlah_baris_dan_kolom():
    rng = np.random.default_rng(1)
    m0 = rng.uniform(1, 10, (6, 3))
    baris, kolom = np.array([10, 20, 30, 15, 5, 20.0]), np.array([50, 30, 20.0])
    m = bagi_segmen.ras(m0, baris, kolom)
    assert np.allclose(m.sum(axis=1), baris, rtol=1e-4) and np.allclose(m.sum(axis=0), kolom, rtol=1e-4)


def test_porsi_segmen_dipilih_uji_mundur():
    p = segmen.porsi("tk_jkk", 2027)
    assert p["cara"] in ("porsi", "tren") and abs(sum(p["porsi"].values()) - 1) < 1e-9


def test_api_kunci_dan_tolak_isian_salah():
    q = {"indikator": "tk_jp", "metode": "proporsional", "dasar": "porsi", "kunci": json.dumps({"tk_jp": {"PPU": 21_000_000}})}
    r = client.get("/api/breakdown", params=q)
    assert r.status_code == 200 and r.json()["cek"]["jumlah_target"] == 21_000_000
    bad = client.get("/api/breakdown", params={**q, "kunci": json.dumps({"tk_jp": {"PPU": -5}})})
    assert bad.status_code == 400
