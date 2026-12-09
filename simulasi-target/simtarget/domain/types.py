"""Tipe data domain: seri waktu, hasil uji model, proyeksi, dan alokasi kantor."""
from dataclasses import dataclass, field, asdict
from typing import Optional


@dataclass
class Series:
    key: str
    nama: str
    satuan: str
    tahun: list[int]
    nilai: list[float]
    sumber: list[str] = field(default_factory=list)


@dataclass
class UjiModel:
    """Satu langkah uji greedy: metrik backtest, uji residual, dan keputusan lolos atau tidak."""
    urutan: int
    model: str
    keluarga: str
    deskripsi: str
    metrik: dict
    uji: dict
    lolos: bool
    alasan: list[str]
    dipilih: bool = False

    def to_dict(self) -> dict:
        return asdict(self)


@dataclass
class Proyeksi:
    tahun: list[int]
    nilai: list[float]
    bawah: list[float]
    atas: list[float]
    model: str
    lapisan: str = "teknikal"
    catatan: list[str] = field(default_factory=list)

    def at(self, year: int) -> Optional[float]:
        return self.nilai[self.tahun.index(year)] if year in self.tahun else None

    def to_dict(self, sampai: Optional[int] = None) -> dict:
        d = asdict(self)
        if sampai is not None:
            n = sum(1 for t in self.tahun if t <= sampai)
            for k in ("tahun", "nilai", "bawah", "atas"):
                d[k] = d[k][:n]
        return d


@dataclass
class BarisAlokasi:
    kode: str
    nama: str
    kanwil: str
    realisasi: float
    porsi: float
    bobot_gap: float
    baseline: int
    alokasi_gap: int
    target: int
