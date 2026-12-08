"""Gaya bersama animasi Manim: warna dasbor, format angka Indonesia, dan data dari berkas JSON di ANIMASI_DATA.

Berkas ini dijalankan oleh Manim di .venv-manim, bukan oleh server. Semua angka datang dari berkas data yang ditulis
simtarget/services/animasi.py; adegan tidak menghitung angka baru selain rata-rata dan selisih yang ditampilkan.
"""
import json
import math
import os
from pathlib import Path

from manim import BOLD, DOWN, LEFT, NORMAL, UP, FadeIn, FadeOut, Line, Scene, Text, Transform, VGroup, Write

LATAR = "#f3eeff"
KARTU = "#ffffff"
TINTA = "#2b2350"
REDUP = "#7d7599"
# Delapan pasangan aksen dasbor (aksen, latar), sama dengan PASTEL di web/js/ui/icons.js.
P = {"ungu": "#8b74e8", "pink": "#ee6f92", "kuning": "#eaa92a", "biru": "#5b8def",
     "hijau": "#3fb27a", "oranye": "#f0874a", "cyan": "#2fb0d6", "violet": "#b56ee0"}
L = {"ungu": "#ece6ff", "pink": "#ffe3ea", "kuning": "#fff1cf", "biru": "#e1ecff",
     "hijau": "#dcf5e6", "oranye": "#ffe6d6", "cyan": "#dbf3fb", "violet": "#f5e3ff"}
FONT = "Avenir Next"


def muat() -> dict:
    return json.loads(Path(os.environ["ANIMASI_DATA"]).read_text(encoding="utf-8"))


def nf(v: float, d: int = 0) -> str:
    """1234567.8 menjadi 1.234.568 (atau 1.234.567,8 dengan d=1)."""
    s = f"{abs(v):,.{d}f}".replace(",", "_").replace(".", ",").replace("_", ".")
    return ("−" if v < 0 else "") + s


def pct(v: float, d: int = 1) -> str:
    return f"{nf(v * 100, d)}%"


def skala(satuan: str) -> tuple[float, str]:
    """Pembagi sumbu dan akhiran: juta orang atau triliun rupiah."""
    return (1e12, "T") if satuan == "rupiah" else (1e6, "jt")


def ringkas(v: float, satuan: str) -> str:
    if satuan == "rupiah":
        return f"Rp{nf(v / 1e12, 2)} T" if abs(v) >= 1e12 else f"Rp{nf(v / 1e9, 1)} M"
    return f"{nf(v / 1e6, 2)} jt" if abs(v) >= 1e6 else nf(v)


def lengkap(v: float, satuan: str) -> str:
    return ("Rp" if satuan == "rupiah" else "") + nf(v)


def rapikan(lo: float, hi: float, n: int = 5) -> tuple[float, float, float, int]:
    """Batas sumbu dan jarak garis bantu yang bulat, plus jumlah desimal labelnya."""
    raw = max((hi - lo) / n, 1e-9)
    mag = 10 ** math.floor(math.log10(raw))
    step = next(m * mag for m in (1, 2, 2.5, 5, 10) if m * mag >= raw)
    dec = max(0, -math.floor(math.log10(step)) + (1 if step / mag == 2.5 else 0))
    return math.floor(lo / step) * step, math.ceil(hi / step) * step, step, dec


def teks(s: str, uk: float = 26, warna: str = TINTA, tebal: bool = False) -> Text:
    return Text(s, font=FONT, font_size=uk, color=warna, weight=BOLD if tebal else NORMAL)


class Adegan(Scene):
    """Adegan dengan latar dasbor, judul dua baris, dan satu baris keterangan yang bisa diganti."""

    def setup(self):
        self.camera.background_color = LATAR
        self.ket = None

    def judul(self, atas: str, bawah: str) -> VGroup:
        g = VGroup(teks(atas, 34, tebal=True), teks(bawah, 22, REDUP))
        for t in g:
            if t.width > 13:
                t.scale_to_fit_width(13)
        g.arrange(DOWN, buff=0.12)
        g.to_edge(UP, buff=0.3)
        garis = Line(LEFT * 6.6, -LEFT * 6.6, color=P["ungu"], stroke_width=2, stroke_opacity=0.35)
        garis.next_to(g, DOWN, buff=0.15)
        self.play(Write(g[0]), FadeIn(g[1], shift=UP * 0.15), run_time=1.2)
        self.add(garis)
        self.kepala = VGroup(g, garis)
        return self.kepala

    def keterangan(self, s: str, warna: str = TINTA, run_time: float = 0.6):
        """Ganti teks penjelas di bawah judul."""
        baru = teks(s, 22, warna)
        if baru.width > 13:
            baru.scale_to_fit_width(13)
        baru.next_to(self.kepala, DOWN, buff=0.18)
        if self.ket is None:
            self.play(FadeIn(baru, shift=DOWN * 0.1), run_time=run_time)
        else:
            self.play(Transform(self.ket, baru), run_time=run_time)
            return
        self.ket = baru

    def hapus_keterangan(self):
        if self.ket is not None:
            self.play(FadeOut(self.ket), run_time=0.3)
            self.ket = None
