"""Target per tahun untuk grafik: Target/RKAT LPP, lalu ICK 2027 basis KPJ (bukan NIK)."""
from simtarget.infra import seed_repo
from simtarget.services import national


def test_ick_2027_basis_kpj():
    ick = seed_repo.ick()
    assert ick["target_total"]["tk_aktif"]["nilai"] == (angka target)  # P1.1 KPJ, bukan P1.2 NIK (angka target)
    jkk = ick["target"]["tk_jkk"]["nilai"] + ick["target"]["jakon"]["nilai"]
    assert jkk == (angka target)  # P2.1 + P2.2 + P2.3 + P2.4 = P1.1 KPJ


def test_target_seri_riwayat_dan_ick():
    s = national.target_seri("tk_jkk", seed_repo.ick())
    assert s["tahun"] == sorted(s["tahun"]) and 2022 in s["tahun"] and s["tahun"][-1] == 2027
    assert s["nilai"][s["tahun"].index(2022)] == (angka target)
    assert "KPJ" in s["sumber"][-1]
    assert all(len(x) for x in s["sumber"])


def test_target_iuran_tanpa_ick():
    s = national.target_seri("iuran", seed_repo.ick())
    assert 2027 not in s["tahun"] and s["nilai"][s["tahun"].index(2024)] == (angka target)e6
