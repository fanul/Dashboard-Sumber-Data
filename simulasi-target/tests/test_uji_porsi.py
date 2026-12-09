import pytest

from simtarget import config
from simtarget.services import uji_porsi

pytestmark = pytest.mark.skipif(not config.load().kantor_xlsx.exists(), reason="sumber_data.xlsx tidak ada")


@pytest.mark.parametrize("tingkat", ["segmen", "skala"])
def test_uji_porsi_tiga_cara_dan_terbaik(tingkat):
    u = uji_porsi.uji("tk_jkk", tingkat)
    assert u["ada"] and [x["cara"] for x in u["langkah"]] == list(uji_porsi.CARA)
    assert all(x["rata_kantor"] >= 0 and x["rata_nasional"] >= 0 for x in u["langkah"])
    assert u["terbaik"]["kantor"] in uji_porsi.CARA and u["cukup"] == (u["terbaik"]["kantor"] == "terakhir")
    for c in u["contoh"].values():  # tebakan komposisi berjumlah 1
        assert sum(c["terakhir"].values()) == pytest.approx(1)


def test_program_satu_segmen_tidak_diuji_iuran_kini_diuji():
    assert not uji_porsi.uji("tk_jp", "segmen")["ada"] and uji_porsi.uji("iuran", "segmen")["ada"]
