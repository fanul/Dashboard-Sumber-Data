"""Target per tahun untuk grafik: ICK penetapan DJSN (2027 basis KPJ, bukan NIK) dan RKAT LPP sebagai acuan."""
from simtarget.infra import seed_repo
from simtarget.services import national


def test_ick_2027_basis_kpj():
    ick = seed_repo.ick()
    jkk = ick["target"]["tk_jkk"]["nilai"] + ick["target"]["jakon"]["nilai"]
    assert jkk == ick["target_total"]["tk_aktif"]["nilai"]  # P2.1 + P2.2 + P2.3 + P2.4 = P1.1 KPJ, bukan P1.2 NIK
    assert "KPJ" in ick["target_total"]["tk_aktif"]["dasar"]


def test_target_rkat_tetap_dari_lpp():
    s = national.target_seri("tk_jkk")
    assert s["tahun"] == sorted(s["tahun"]) and 2027 not in s["tahun"]
    assert s["nilai"][s["tahun"].index(2022)] == seed_repo.target_riwayat("tk_jkk")[2022][0]
    assert all(len(x) for x in s["sumber"])


def test_ick_seri_penetapan_djsn_dan_kpj():
    s = national.ick_seri("tk_jkk", seed_repo.ick())
    assert s["tahun"] == [2023, 2024, 2025, 2026, 2027]
    assert s["nilai"][1] == seed_repo.ick_riwayat("tk_jkk")[2024][0]  # ICK 2024 PPU + PBPU
    assert "KPJ" in s["sumber"][-1]
    jakon = national.ick_seri("jakon", seed_repo.ick())
    assert jakon["nilai"][jakon["tahun"].index(2025)] == seed_repo.ick_riwayat("jakon")[2025][0]  # KEP DJSN 04/2024


def test_target_iuran_tanpa_ick_2027():
    s = national.ick_seri("iuran", seed_repo.ick())
    assert s["tahun"] == [2018, 2019]
    r = national.target_seri("iuran")
    assert r["nilai"][r["tahun"].index(2024)] == seed_repo.target_riwayat("iuran")[2024][0]


def test_ick_2026_usulan_bpjs():
    s = national.ick_seri("tk_jkk", seed_repo.ick())
    k = s["tahun"].index(2026)
    assert s["nilai"][k] == seed_repo.ick_riwayat("tk_jkk")[2026][0] and "usulan" in s["sumber"][k]
    jakon = national.ick_seri("jakon", seed_repo.ick())
    assert jakon["nilai"][jakon["tahun"].index(2026)] == seed_repo.ick_riwayat("jakon")[2026][0]
