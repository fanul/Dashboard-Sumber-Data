"""Setiap model kandidat dan uji yang tampil di aplikasi punya naskah akademik di web/naskah/uji.json."""
import json

from simtarget import config
from simtarget.stats.candidates import DAFTAR


def _naskah() -> dict:
    return json.loads((config.WEB / "naskah" / "uji.json").read_text(encoding="utf-8"))["naskah"]


def test_semua_model_kandidat_punya_naskah():
    n = _naskah()
    assert [k.kode for k in DAFTAR if k.kode not in n] == []


def test_uji_dan_prosedur_punya_naskah_lengkap():
    n = _naskah()
    for kode in ("greedy", "mape", "relatif_naive", "ljung_box", "shapiro", "bias", "rentang80", "makro", "greedy_kantor", "nol", "uji_gabungan", "pool_kanwil", "pool_nasional"):
        d = n[kode]
        assert d["judul"] and d["ringkas"] and d["awam"] and d["teknis"] and d["rujukan"], kode


def test_breakdown_memuat_angka_untuk_simulasi_per_kantor():
    from simtarget.services import breakdown
    d = breakdown.hitung("tk_jkk")
    r = d["kantor"][0]
    assert {"proyeksi_kantor", "porsi_dasar", "baseline", "bobot_gap", "alokasi_gap", "target"} <= set(r)
    assert abs(sum(k["porsi_dasar"] for k in d["kantor"]) - 1) < 1e-9
