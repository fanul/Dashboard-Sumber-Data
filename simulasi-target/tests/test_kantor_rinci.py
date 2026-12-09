"""Rincian kantor: target per skala habis terbagi ke target PU (atau total untuk iuran)."""
import pytest

from simtarget import config
from simtarget.services import kantor_rinci

OPSI = {k: {"metode": "potensi_lokal", "lapisan": "teknikal", "override": None, "dasar": "uji", "tahun": 2027,
            "model_n": None, "rumus_k": None, "kunci": {}} for k in config.INDIKATOR}


@pytest.mark.skipif(not config.load().kantor_xlsx.exists(), reason="data kantor internal tidak ada")
def test_skala_habis_terbagi():
    d = kantor_rinci.rinci("K03", OPSI)
    for p in d["program"]:
        if not p["skala"]:
            continue
        acuan = next((s["target"] for s in p["segmen"] if s["kode"] == "PPU"), p["target"])
        assert sum(s["target"] for s in p["skala"]) == acuan
