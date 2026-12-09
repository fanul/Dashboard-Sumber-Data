"""Baca seri nasional LPP, target ICK, dan daftar kantor dari data/seed."""
import json
from functools import lru_cache

from simtarget.config import SEED
from simtarget.domain.types import Series


def _read(name: str) -> dict:
    return json.loads((SEED / name).read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def nasional() -> dict:
    return _read("nasional_lpp.json")


def series(key: str) -> Series:
    raw = nasional()["seri"][key]
    years = sorted(int(y) for y in raw["data"])
    return Series(
        key=key,
        nama=raw["nama"],
        satuan=raw["satuan"],
        tahun=years,
        nilai=[float(raw["data"][str(y)][0]) for y in years],
        sumber=[raw["data"][str(y)][1] for y in years],
    )


def patahan(key: str) -> dict:
    """Awal tahun yang dipakai model dan rentang yang tidak sebanding (misalnya Jakon open polis sebelum 2021)."""
    raw = nasional()["seri"][key]
    return {"mulai_model": raw.get("mulai_model"), "patahan": raw.get("patahan")}


def catatan_nasional() -> list[str]:
    return nasional()["catatan"]


@lru_cache(maxsize=1)
def ick() -> dict:
    return _read("ick_2027.json")


@lru_cache(maxsize=1)
def _target_riwayat() -> dict:
    return _read("target_riwayat.json")


def target_riwayat(key: str) -> dict[int, tuple[float, str]]:
    """Target tahun-tahun lalu dari kolom Target/RKAT LPP: {tahun: (nilai, sumber)}."""
    return {int(y): (float(v[0]), v[1]) for y, v in _target_riwayat()["seri"].get(key, {}).items()}


@lru_cache(maxsize=1)
def _ick_riwayat() -> dict:
    return _read("ick_riwayat.json")


def ick_riwayat(key: str) -> dict[int, tuple[float, str]]:
    """Target ICK penetapan DJSN tahun-tahun sebelum tahun ICK aplikasi: {tahun: (nilai, sumber)}."""
    return {int(y): (float(v[0]), v[1]) for y, v in _ick_riwayat()["seri"].get(key, {}).items()}


@lru_cache(maxsize=1)
def kantor_master() -> dict:
    return _read("kantor_master.json")
