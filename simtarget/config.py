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

# Indikator yang bisa dibagi ke kantor; Jakon hanya nasional karena tidak ada di data per kantor.
INDIKATOR = ("tk_jkk", "tk_jht", "tk_jp", "iuran")
NASIONAL = ("tk_jkk", "jakon", "tk_jht", "tk_jp", "iuran")
# Urutan bersarang: peserta JP pasti ikut JHT, peserta JHT pasti ikut JKK dan JKM.
NESTED = (("tk_jht", "tk_jkk"), ("tk_jp", "tk_jht"))


@dataclass(frozen=True)
class UjiConfig:
    mape_maks: float
    alpha: float
    asal_backtest_awal: int
    horizon: int


@dataclass(frozen=True)
class UjiKantorConfig:
    mape_maks: float
    asal_backtest_awal: int
    bias_min: float = 0.02
    autokorelasi_min: float = 0.2


@dataclass(frozen=True)
class AppConfig:
    kantor_xlsx: Path
    iuran_bulan: dict[int, int]
    lapisan_lokal: bool
    uji_kantor: UjiKantorConfig
    sumber_data_dir: Path
    tahun_target: int
    tahun_maks: int
    uji: UjiConfig
    kurva_s_mulai: int | None = None
    kurva_s_transisi: int = 5


@lru_cache(maxsize=1)
def load() -> AppConfig:
    raw = json.loads((ROOT / "config" / "app.json").read_text(encoding="utf-8"))
    files = raw["kantor_xlsx"] if isinstance(raw["kantor_xlsx"], list) else [raw["kantor_xlsx"]]
    xlsx = next((ROOT / f for f in files if (ROOT / f).exists()), ROOT / files[0])
    return AppConfig(
        kantor_xlsx=xlsx.resolve(),
        iuran_bulan={int(k): int(v) for k, v in raw.get("kantor_iuran_bulan", {}).items()},
        lapisan_lokal=bool(raw.get("lapisan_lokal", True)),
        uji_kantor=UjiKantorConfig(**raw["uji_kantor"]),
        sumber_data_dir=(ROOT / raw["sumber_data_dir"]).resolve(),
        tahun_target=int(raw["tahun_target"]),
        tahun_maks=int(raw.get("tahun_maks", raw["tahun_target"])),
        uji=UjiConfig(**raw["uji"]),
        kurva_s_mulai=raw.get("kurva_s", {}).get("mulai"),
        kurva_s_transisi=int(raw.get("kurva_s", {}).get("transisi", 5)),
    )
