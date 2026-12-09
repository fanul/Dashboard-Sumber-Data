"""Kunci TK aktif total di tingkat nasional: komposisi program dan segmen yang tidak diisi menyesuaikan otomatis."""
from simtarget.infra import seed_repo
from simtarget.services import breakdown, kunci_nasional, national, technical

# Angka target ada di data/seed lokal (tidak ikut git), jadi tes membacanya dari sana.
ICK = seed_repo.ick()
TOTAL, JHT, JAKON = ICK["target_total"]["tk_aktif"]["nilai"], ICK["target"]["tk_jht"]["nilai"], ICK["target"]["jakon"]["nilai"]
P = {k: technical.proyeksi(k).at(2027) for k in ("tk_jkk", "jakon", "tk_jht", "tk_jp", "iuran")}


def test_tanpa_kunci_tahun_ick_sama_dengan_ick():
    r = kunci_nasional.selesaikan({}, 2027, P)
    assert round(r["tk_total"]["target"]) == TOTAL
    assert round(r["program"]["tk_jht"]["target"]) == JHT


def test_tk_total_dikunci_komposisi_mengikuti_ick():
    r = kunci_nasional.selesaikan({"tk_total": {"_total": 70_000_000}}, 2027, P)
    f = 70_000_000 / TOTAL
    assert abs(r["tk_total"]["target"] - 70_000_000) < 1
    assert abs(r["program"]["jakon"]["target"] - JAKON * f) < 1
    assert abs(r["program"]["tk_jht"]["target"] - JHT * f) < 1
    assert r["program"]["tk_jht"]["sumber_total"] == "komposisi TK total"


def test_isian_anak_tetap_dan_sisanya_dibagi():
    r = kunci_nasional.selesaikan({"tk_total": {"_total": 70_000_000}, "jakon": {"Jakon": 8_000_000}}, 2027, P)
    assert r["program"]["jakon"]["target"] == 8_000_000
    assert abs(r["program"]["tk_jkk"]["target"] - 62_000_000) < 1


def test_tahun_lain_tanpa_kunci_tidak_punya_target_nasional():
    assert national.target("tk_jht", None, 2030) is None
    assert national.target("tk_jht", None, 2030, {"tk_total": {"_total": 80_000_000}}) is not None


def test_breakdown_dan_halaman_nasional_memakai_kunci_yang_sama():
    k = {"tk_total": {"_total": 70_000_000}}
    d = breakdown.hitung("tk_jkk", "proporsional", "teknikal", None, "porsi", 2027, kunci=k)
    assert d["jakon"]["jumlah_total"] == 70_000_000
    j = breakdown.hitung("tk_jht", "proporsional", "teknikal", None, "porsi", 2027, kunci=k)
    assert j["cek"]["jumlah_target"] == round(national.payload(None, 2027, k)["indikator"][2]["gap"]["target"])
