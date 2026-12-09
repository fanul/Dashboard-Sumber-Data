"""Simulasi teknikal nasional: uji greedy per indikator lalu jaga urutan bersarang JKK >= JHT >= JP."""
from functools import lru_cache

from simtarget import config
from simtarget.domain.types import Proyeksi
from simtarget.services import kolam, observasi, sambung
from simtarget.stats import greedy, plafon, uji_info


def _rekonsiliasi(hasil: dict) -> list[str]:
    """Peserta JP pasti ikut JHT, peserta JHT pasti ikut JKK: proyeksi anak tidak boleh melebihi induknya."""
    catatan = []
    for anak, induk in config.NESTED:
        pa, pi = hasil[anak]["proyeksi"], hasil[induk]["proyeksi"]
        for i, th in enumerate(pa.tahun):
            batas = pi.at(th)
            if batas is not None and pa.nilai[i] > batas:
                catatan.append(f"{anak} {th} dipangkas ke {induk} ({pa.nilai[i]:,.0f} menjadi {batas:,.0f})")
                pa.nilai[i] = batas
                pa.atas[i] = min(pa.atas[i], pi.atas[i])
    return catatan


@lru_cache(maxsize=1)
def jalankan() -> dict:
    cfg = config.load()
    hasil = {}
    for key in config.NASIONAL:
        s = observasi.seri(key)
        with plafon.pakai(kolam.nasional(key)):
            langkah, proy = greedy.pilih(s, cfg.uji, cfg.tahun_maks)
            kurva = sambung.sambung(s, proy, cfg)
        chow = [c for c in (uji_info.chow(s.tahun, s.nilai, t) for t in (2020, 2021)) if c]
        hasil[key] = {"seri": s, "langkah": langkah, "proyeksi": proy, "kurva_s": kurva, "chow": chow}
    return {"hasil": hasil, "rekonsiliasi": _rekonsiliasi(hasil)}


def proyeksi(key: str) -> Proyeksi:
    return jalankan()["hasil"][key]["proyeksi"]


def komposisi_paket(tahun: int) -> dict:
    """Pecah TK JKK menjadi paket: hanya JKK+JKM, +JHT tanpa JP, dan lengkap +JP (selisih bersarang)."""
    p = {k: proyeksi(k).at(tahun) for k in ("tk_jkk", "tk_jht", "tk_jp")}
    if None in p.values():
        return {}
    return {
        "jkk_jkm_saja": p["tk_jkk"] - p["tk_jht"],
        "jht_tanpa_jp": p["tk_jht"] - p["tk_jp"],
        "lengkap_jp": p["tk_jp"],
    }
