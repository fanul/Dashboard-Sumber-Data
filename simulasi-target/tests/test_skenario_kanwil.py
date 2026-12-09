import numpy as np
import pytest

from simtarget.infra import external_repo, kantor_repo
from simtarget.services import breakdown, skenario_kanwil

pytestmark = pytest.mark.skipif(not external_repo.POTENSI_KAB.exists(), reason="data potensi internal tidak ada")


def test_porsi_tiap_skenario_jumlah_satu_dan_uji_memilih_satu():
    th = kantor_repo.tahun_akhir("tk_jkk")
    for s in skenario_kanwil.LABEL:
        p = skenario_kanwil.porsi_kanwil("tk_jkk", th, s)
        assert p.sum() == pytest.approx(1) and (p >= 0).all()
    u = skenario_kanwil.uji("tk_jkk")
    assert [x["skenario"] for x in u["langkah"]] == list(skenario_kanwil.LABEL)
    assert sum(x["terbaik"] for x in u["langkah"]) == 1


def test_iuran_hanya_skenario_tanpa_potensi():
    d = breakdown.hitung("iuran", metode="kanwil", dasar="uji", skenario_kw="potensi")
    assert d["skenario_kanwil"]["dipakai"] in ("porsi", "naik_lalu")  # potensi tidak sah untuk iuran, jatuh ke terbaik uji


def test_dua_tingkat_seimbang_dan_hanya_baseline_yang_melewati_potensi():
    d = breakdown.hitung("tk_jkk", metode="kanwil", dasar="uji", skenario_kw="porsi")
    sk = d["skenario_kanwil"]
    assert d["cek"]["seimbang"] and sk["mode"] == "manual" and sk["dipakai"] == "porsi"
    assert all(x["dari_baseline"] for x in sk["lewat"])  # kelebihan karena gap sudah dipindah, sisanya baseline sendiri
    assert sum(k["gap_akhir"] for k in sk["kanwil"]) == pytest.approx(sum(k["gap_awal"] for k in sk["kanwil"]), rel=1e-6)
    assert all(k["target"] >= 0 for k in d["kantor"])


def test_iterasi_memindah_kelebihan_dalam_kanwil_dulu():
    base, w = np.array([10.0, 10.0, 10.0]), np.array([0.5, 0.25, 0.25])
    g, langkah = skenario_kanwil_iter(base, w, 40.0, np.array([25.0, np.inf, np.inf]), np.array(["a", "a", "b"]))
    assert g.sum() == pytest.approx(40.0) and g[0] == pytest.approx(15.0)
    assert langkah[0]["dalam_kanwil"] == pytest.approx(5.0) and langkah[0]["antar_kanwil"] == 0


def skenario_kanwil_iter(base, w, gap, cap, kw):
    from simtarget.services import iterasi_kanwil
    k = np.array(["k1", "k2", "k3"])
    return iterasi_kanwil.iterasi(base, w, gap, cap, kw, k, k)


def test_proyeksi_kanwil_mengikuti_gerbang_gabungan():
    from simtarget.services import proyeksi_kanwil
    gab = proyeksi_kanwil.gabungan("tk_jkk")
    ok = {r for r, g in gab.items() if g["lolos"]}
    p = proyeksi_kanwil.proyeksi("tk_jkk", kantor_repo.tahun_akhir("tk_jkk"), 2027)
    pakai = p[p["lolos"]]
    assert len(pakai) and set(pakai["model"]) <= ok  # kanwil yang lolos hanya memakai rumus yang lolos gerbang gabungan
    d = breakdown.hitung("tk_jkk", metode="kanwil", dasar="uji", skenario_kw="proyeksi")
    assert d["cek"]["seimbang"] and len(d["skenario_kanwil"]["proyeksi"]["kanwil"]) >= 10
