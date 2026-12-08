"""Konfigurasi aplikasi: lokasi folder dan ambang uji statistik dari config/app.json."""
import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
SEED = DATA / "seed"
EKSTERNAL = DATA / "eksternal"
CACHE = DATA / "cache"
WEB = ROOT / "web"

INDIKATOR = ("tk_jkk", "tk_jht", "tk_jp", "iuran")
# Urutan bersarang: peserta JP pasti ikut JHT, peserta JHT pasti ikut JKK dan JKM.
NESTED = (("tk_jht", "tk_jkk"), ("tk_jp", "tk_jht"))


@dataclass(frozen=True)
class UjiConfig:
    mape_maks: float
    alpha: float
    asal_backtest_awal: int
    horizon: int


@dataclass(frozen=True)
class AppConfig:
    kantor_xlsx: Path
    sumber_data_dir: Path
    tahun_target: int
    uji: UjiConfig


@lru_cache(maxsize=1)
def load() -> AppConfig:
    raw = json.loads((ROOT / "config" / "app.json").read_text(encoding="utf-8"))
    return AppConfig(
        kantor_xlsx=(ROOT / raw["kantor_xlsx"]).resolve(),
        sumber_data_dir=(ROOT / raw["sumber_data_dir"]).resolve(),
        tahun_target=int(raw["tahun_target"]),
        uji=UjiConfig(**raw["uji"]),
    )
