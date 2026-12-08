"""Plafon (batas jenuh) untuk kandidat kurva S, berlaku selama satu blok `with pakai(nilai)`.

Fungsi cocokan kandidat hanya menerima tahun dan nilai, jadi plafon indikator yang sedang diuji dititipkan lewat
ContextVar. Layanan yang mencocokkan model nasional (technical, skenario, uji_mundur, mint) membungkus
pemanggilannya dengan pakai(kolam.nasional(key)). Tanpa plafon, kurva S menaksir plafonnya sendiri dari data.
"""
from contextlib import contextmanager
from contextvars import ContextVar

_AKTIF: ContextVar[float | None] = ContextVar("plafon", default=None)


def aktif() -> float | None:
    return _AKTIF.get()


@contextmanager
def pakai(nilai: float | None):
    tok = _AKTIF.set(float(nilai) if nilai else None)
    try:
        yield
    finally:
        _AKTIF.reset(tok)
