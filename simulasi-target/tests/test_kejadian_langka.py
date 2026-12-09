import numpy as np
import pytest

from simtarget.infra import external_repo
from simtarget.services import breakdown, kejadian_langka as kl, monte_carlo


def test_parameter_dari_laju_nasional():
    p = kl.parameter("tk_jkk")
    assert p["n_tahun"] >= 5 and p["sigma"] > 0
    assert 2020 in p["bencana"]["tahun"] and all(x < 0 for x in p["bencana"]["dampak"])
    assert all(x > 0 for x in p["durian"]["dampak"])
    assert abs(p["bencana"]["peluang"] - len(p["bencana"]["tahun"]) / p["n_tahun"]) < 1e-9


def test_lompatan_menghormati_peluang_dan_tetap():
    p = kl.parameter("tk_jkk")
    a = kl.lompatan(p, 20000)
    assert np.array_equal(a, kl.lompatan(p, 20000))  # seed tetap
    assert abs((a < 1).mean() - p["bencana"]["peluang"]) < 0.01
    assert abs((a > 1).mean() - p["durian"]["peluang"]) < 0.01
    assert abs(((a == 1).mean()) - (1 - p["bencana"]["peluang"] - p["durian"]["peluang"])) < 0.01


def test_campuran_melebarkan_ekor_dan_payload_lengkap():
    d = breakdown.hitung("tk_jkk", metode="kanwil", tahun=2027)
    m = monte_carlo.jalankan(d, n=1500)
    L = m["langka"]
    assert L["campuran"]["p5"] < L["normal"]["p5"] and L["campuran"]["p95"] > L["normal"]["p95"]
    assert len(L["normal"]["histogram"]) == len(L["campuran"]["histogram"]) and L["normal"]["tepi"] == L["campuran"]["tepi"]
    assert all("peluang_langka" in k for k in m["kantor"]) and all("peluang_langka" in k for k in m["kanwil"])


@pytest.mark.skipif(not external_repo.POTENSI_KAB.exists(), reason="data potensi internal tidak ada")
def test_rinci_dan_pindah_kanwil_konsisten():
    d = breakdown.hitung("tk_jkk", metode="kanwil", tahun=2027)
    sk = d["skenario_kanwil"]
    assert sk["pindah"]["acak"] is False and 0 <= sk["pindah"]["persen_metode"] <= 1
    assert sk["pindah"]["di_atas_potensi"]["n"] == len(sk["lewat"])
    c = sk["pindah"]["contoh"]
    assert c and abs(sum(x["bobot"] for x in c["penerima"]) + c["sisa_bobot"] - 1) < 1e-6
    for r in sk["rinci"]:
        assert abs(sum(x["target"] for x in r["segmen"]) - r["target"]) < 1
        assert abs(sum(x["target"] for x in r["skala"]) - next(x["target"] for x in r["segmen"] if x["kode"] == "PPU")) < 1
