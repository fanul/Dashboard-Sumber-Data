"""Monte Carlo dan simulasi model lain: hasil tetap (seed), peluang masuk akal, pilihan model divalidasi API."""
import pytest
from fastapi.testclient import TestClient

from simtarget import config
from simtarget.api.app import app
from simtarget.services import breakdown, monte_carlo, skenario

pytestmark = pytest.mark.skipif(not config.load().kantor_xlsx.exists(), reason="sumber_data.xlsx tidak ada")


def test_monte_carlo_tetap_dan_wajar():
    d = breakdown.hitung("tk_jkk", "proporsional")
    a, b = monte_carlo.jalankan(d, n=300), monte_carlo.jalankan(d, n=300)
    assert a["nasional"]["peluang"] == b["nasional"]["peluang"]
    n = a["nasional"]
    assert 0 <= n["peluang"] <= 1 and n["p10"] <= n["p50"] <= n["p90"]
    assert sum(n["histogram"]) == 300 and len(n["tepi"]) == len(n["histogram"]) + 1
    aktif = [r for r in d["kantor"] if r["target"] > 0 or (r["proyeksi_kantor"] or 0) > 0]
    assert len(a["kantor"]) == len(aktif)
    for r in a["kanwil"]:
        assert r["target_p10"] <= r["target_p50"] <= r["target_p90"] and 0 <= r["peluang"] <= 1


def test_model_lain_diuji_dan_ditandai():
    p, info = skenario.proyeksi("tk_jkk", "linear")
    assert info["model"] == "linear" and info["terpilih"] is False and p.model == "linear"
    _, sendiri = skenario.proyeksi("tk_jkk")
    assert sendiri["terpilih"] is True
    with pytest.raises(ValueError):
        skenario.proyeksi("tk_jkk", "bukan_model")


def test_rumus_kantor_dipaksa_tetap_seimbang():
    d = breakdown.hitung("tk_jkk", "proporsional", model_n="linear", rumus_k="drift")
    assert d["cek"]["seimbang"] and d["rumus_kantor"] == "drift"
    assert sum(r["target"] for r in d["kantor"]) == d["cek"]["target_bulat"]


def test_endpoint_pilihan():
    c = TestClient(app)
    r = c.get("/api/monte-carlo", params={"indikator": "tk_jp", "metode": "proporsional", "model": "drift"})
    assert r.status_code == 200 and r.json()["model_nasional"] == "drift"
    assert c.get("/api/breakdown", params={"model": "xx"}).status_code == 400
    assert c.get("/api/breakdown", params={"rumus": "xx"}).status_code == 400


def test_mint_koheren_dan_uji_dasar():
    import numpy as np
    from simtarget.services import mint
    b = mint.rekonsiliasi(100.0, 1.0, np.array([60.0, 50.0]), np.array([5.0, 5.0]),
                          np.array([30.0, 30.0, 50.0]), np.array([3.0, 3.0, 3.0]), np.array([0, 0, 1]))
    assert abs(b.sum() - 100.0) < 1  # nasional paling jitu, jadi jumlah kantor mendekati forecast nasional
    u = mint.uji("tk_jp")
    assert set(u["wape"]) == {"porsi", "tren", "mint"} and u["terbaik"] in u["wape"]
    d = breakdown.hitung("tk_jp", "proporsional", dasar="uji")
    assert d["dasar"] == u["terbaik"] and d["dasar_pilihan"] == "uji" and d["cek"]["seimbang"]
    assert breakdown.hitung("tk_jp", "proporsional", dasar="mint")["cek"]["seimbang"]


def test_theta_dan_kombinasi_meramal_naik():
    import numpy as np
    from simtarget.stats.candidates import DAFTAR
    yr = np.arange(2014, 2027)
    y = 1e6 * 1.05 ** np.arange(13)
    for kode in ("theta", "kombinasi"):
        k = next(x for x in DAFTAR if x.kode == kode)
        f = k.fit(yr, y).forecast(2)
        assert f[0] > y[-1] and f[1] > f[0] and abs(f[0] / y[-1] - 1.05) < 0.03, kode
