"""Animasi hitungan target satu kantor cabang: ramalan kantor, porsi baseline, bagian gap, lalu target.

Data (JSON di ANIMASI_DATA): baris kantor dari breakdown.hitung (kode, nama, kanwil, model, mape, lolos, realisasi,
porsi_dasar, bobot_gap, baseline, alokasi_gap, target, proyeksi_kantor, riwayat) plus tahun_riwayat, tahun,
tahun_realisasi, satuan, dasar, metode_label, dan nasional {target, baseline, gap}.
Render: manim -qm animasi/hitung_kantor.py HitungKantor
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from manim import (DOWN, LEFT, RIGHT, UP, Arrow, Axes, Create, DashedLine, Dot, FadeIn, FadeOut, GrowFromEdge,  # noqa: E402
                   LaggedStart, Line, Rectangle, RoundedRectangle, Transform, VGroup, VMobject, Write)

from gaya import KARTU, L, P, REDUP, TINTA, Adegan, lengkap, muat, nf, pct, rapikan, ringkas, teks  # noqa: E402

LEBAR = 11.0


def chip(s: str, pair: str, uk: float = 22) -> VGroup:
    t = teks(s, uk, TINTA, tebal=True)
    kotak = RoundedRectangle(width=t.width + 0.4, height=t.height + 0.28, corner_radius=0.12,
                             fill_color=L[pair], fill_opacity=1, stroke_color=P[pair], stroke_width=2)
    return VGroup(kotak, t.move_to(kotak))


class HitungKantor(Adegan):
    def construct(self):
        d = muat()
        self.d, self.s = d, d["satuan"]
        self.judul(f"Dari target nasional ke {d['nama']}", f"Kanwil {d['kanwil']} · target {d['tahun']} · metode {d['metode_label']}")
        self.ramalan()
        base = self.potong(1, d["nasional"]["baseline"], d["porsi_dasar"], d["baseline"], "hijau",
                           f"Proyeksi nasional {d['tahun']}", "Baseline kantor")
        gap = self.potong(2, d["nasional"]["gap"], d["bobot_gap"], d["alokasi_gap"], "pink",
                          f"Gap nasional = target {ringkas(d['nasional']['target'], self.s)} − proyeksi "
                          f"{ringkas(d['nasional']['baseline'], self.s)}", "Bagian gap")
        self.kolom(base, gap)

    def ramalan(self):
        d, s = self.d, self.s
        th = [t for t, v in zip(d["tahun_riwayat"], d["riwayat"]) if v]
        y = [v for v in d["riwayat"] if v]
        if not y:
            return
        semua = y + [d["proyeksi_kantor"] or y[-1]]
        lo, hi, step, dec = rapikan(min(semua) * 0.9, max(semua) * 1.06, 4)
        ax = Axes(x_range=[th[0] - 0.5, d["tahun"] + 0.5, 1], y_range=[lo, hi, step], x_length=6.4, y_length=3.6, tips=False,
                  axis_config={"color": REDUP, "stroke_width": 2, "include_ticks": False}).shift(LEFT * 2.6 + DOWN * 1.2)
        lab = VGroup(*[teks(str(t), 15, REDUP).next_to(ax.c2p(t, lo), DOWN, buff=0.12) for t in range(th[0], d["tahun"] + 1)])
        laby = VGroup(*[teks(ringkas(lo + j * step, s), 14, REDUP).next_to(ax.c2p(th[0] - 0.5, lo + j * step), LEFT, buff=0.1)
                        for j in range(int(round((hi - lo) / step)) + 1)])
        garis = VMobject(color=P["ungu"], stroke_width=4).set_points_as_corners([ax.c2p(t, v) for t, v in zip(th, y)])
        titik = VGroup(*[Dot(ax.c2p(t, v), radius=0.07, color=P["ungu"]) for t, v in zip(th, y)])
        self.keterangan("Langkah 1: riwayat kantor ini dan ramalan dari rumusnya sendiri.")
        self.play(Create(ax), FadeIn(lab), FadeIn(laby), run_time=0.8)
        self.play(Create(garis), LaggedStart(*[FadeIn(t, scale=0.5) for t in titik], lag_ratio=0.15), run_time=1.2)
        grup = VGroup(ax, lab, laby, garis, titik)
        info = [f"Rumus kantor: {d['model']}"]
        if d["proyeksi_kantor"] is not None:
            ujung = ax.c2p(d["tahun"], d["proyeksi_kantor"])
            putus = DashedLine(ax.c2p(th[-1], y[-1]), ujung, color=P["oranye"], stroke_width=4, dash_length=0.1)
            dot = Dot(ujung, radius=0.08, color=P["oranye"])
            self.play(Create(putus), FadeIn(dot, scale=0.5), run_time=0.9)
            grup.add(putus, dot)
            info.append(f"Ramalan {d['tahun']}: {lengkap(d['proyeksi_kantor'], s)}")
        if d["mape"] is not None:
            info.append(f"Meleset saat uji mundur: {pct(d['mape'], 1)}")
            info.append("lulus uji" if d["lolos"] else "tidak lulus; dipakai karena paling kecil melesetnya")
        kartu = VGroup(*[teks(x, 20 if k else 22, TINTA if k < 3 else REDUP, tebal=k == 0) for k, x in enumerate(info)])
        kartu.arrange(DOWN, aligned_edge=LEFT, buff=0.16).next_to(ax, RIGHT, buff=0.7).shift(UP * 0.4)
        self.play(LaggedStart(*[FadeIn(x, shift=LEFT * 0.15) for x in kartu], lag_ratio=0.25), run_time=1.2)
        self.wait(1.6)
        self.play(FadeOut(grup), FadeOut(kartu), run_time=0.5)

    def potong(self, no, total, porsi, hasil, pair, label, nama):
        """Batang angka nasional, potongan milik kantor, rumus kali, lalu chip hasil."""
        d, s = self.d, self.s
        sumber = ("bagian kantor dari jumlah ramalan semua kantor" if d["dasar"] == "tren"
                  else "bagian kantor dari realisasi semua kantor") if no == 1 else "bobot gap kantor"
        self.keterangan(f"Langkah {no + 1}: {nama.lower()} = angka nasional × {sumber}.")
        batang = Rectangle(width=LEBAR, height=0.6, fill_color=L["ungu"], fill_opacity=1, stroke_color=P["ungu"], stroke_width=2)
        batang.move_to(UP * 0.2)
        judul = teks(f"{label} = {ringkas(total, s)}", 22, TINTA, tebal=True).next_to(batang, UP, buff=0.2, aligned_edge=LEFT)
        self.play(GrowFromEdge(batang, LEFT), FadeIn(judul), run_time=0.9)
        lebar = max(LEBAR * abs(porsi), 0.05)
        iris = Rectangle(width=lebar, height=0.6, fill_color=P[pair], fill_opacity=1, stroke_width=0)
        iris.align_to(batang, LEFT).align_to(batang, UP)
        self.play(GrowFromEdge(iris, LEFT), run_time=0.7)
        zoom = Rectangle(width=2.6, height=0.6, fill_color=P[pair], fill_opacity=1, stroke_width=0).next_to(batang, DOWN, buff=0.9)
        zoom.align_to(batang, LEFT)
        tali = VGroup(Line(iris.get_corner(DOWN + LEFT), zoom.get_corner(UP + LEFT), color=P[pair], stroke_width=2),
                      Line(iris.get_corner(DOWN + RIGHT), zoom.get_corner(UP + RIGHT), color=P[pair], stroke_width=2))
        tz = teks(pct(porsi, 3), 22, "#ffffff", tebal=True).move_to(zoom)
        self.play(Create(tali), FadeIn(zoom), FadeIn(tz), run_time=0.8)
        rumus = teks(f"{ringkas(total, s)} × {pct(porsi, 3)} = {lengkap(hasil, s)}", 28, TINTA).next_to(zoom, RIGHT, buff=0.5)
        self.play(Write(rumus), run_time=1.0)
        if no == 2 and total < 0:
            self.keterangan("Gap negatif: target nasional di bawah proyeksi, jadi bagian ini mengurangi baseline.", P["pink"])
        c = chip(f"{nama}: {lengkap(hasil, s)}", pair).next_to(rumus, DOWN, buff=0.35, aligned_edge=LEFT)
        self.play(FadeIn(c, shift=UP * 0.1), run_time=0.5)
        self.wait(1.4)
        self.play(FadeOut(VGroup(batang, judul, iris, zoom, tali, tz, rumus)), run_time=0.5)
        self.remove(c)
        return c

    def kolom(self, base, gap):
        d, s = self.d, self.s
        self.keterangan(f"Langkah 4: target = baseline + bagian gap, dibandingkan dengan realisasi {d['tahun_realisasi']}.")
        nilai = [d["realisasi"] or 0, d["baseline"], d["target"], d["proyeksi_kantor"] or 0]
        skala = 2.7 / max(nilai)
        dasar_y = -2.9

        def batang(x, h, pair, bawah=0.0, isi=1.0):
            r = Rectangle(width=1.6, height=max(h * skala, 0.02), fill_color=P[pair], fill_opacity=isi,
                          stroke_color=P[pair], stroke_width=2)
            return r.move_to([x, dasar_y + bawah * skala + r.height / 2, 0])

        real = batang(-4.4, d["realisasi"] or 0, "ungu")
        lr = VGroup(teks(f"Realisasi {d['tahun_realisasi']}", 18, REDUP), teks(lengkap(d["realisasi"] or 0, s), 20, TINTA, tebal=True))
        lr.arrange(DOWN, buff=0.06).next_to(real, DOWN, buff=0.12)
        self.play(GrowFromEdge(real, DOWN), FadeIn(lr), run_time=0.8)
        alok = d["alokasi_gap"]
        b = batang(-0.6, d["target"] if alok < 0 else d["baseline"], "hijau")
        g = batang(-0.6, abs(alok), "pink", bawah=min(d["baseline"], d["target"]), isi=0.35 if alok < 0 else 1.0)
        for c, rect in ((base, b), (gap, g)):
            self.add(c)
            self.play(c.animate.scale(0.7).next_to(rect, RIGHT, buff=0.3), GrowFromEdge(rect, DOWN), run_time=0.8)
        lt = VGroup(teks(f"Target {d['tahun']}", 18, REDUP), teks(lengkap(d["target"], s), 24, TINTA, tebal=True))
        lt.arrange(DOWN, buff=0.06).next_to(VGroup(b, g), UP, buff=0.12)
        self.play(FadeIn(lt, shift=DOWN * 0.1), run_time=0.5)
        if d["proyeksi_kantor"]:
            yk = dasar_y + d["proyeksi_kantor"] * skala
            garis = DashedLine([-5.4, yk, 0], [0.4, yk, 0], color=P["oranye"], stroke_width=3, dash_length=0.12)
            lg = VGroup(teks("ramalan kantor", 15, P["oranye"]), teks(lengkap(d["proyeksi_kantor"], s), 16, P["oranye"], tebal=True))
            lg.arrange(DOWN, buff=0.04, aligned_edge=RIGHT).next_to(garis, LEFT, buff=0.15)
            self.play(Create(garis), FadeIn(lg), run_time=0.7)
        if d["realisasi"]:
            naik = d["target"] / d["realisasi"] - 1
            panah = Arrow([-3.55, dasar_y + 0.55, 0], [-1.45, dasar_y + 0.55, 0], buff=0, color=P["violet"], stroke_width=5,
                          max_tip_length_to_length_ratio=0.18)
            lp = VGroup(teks("perlu tumbuh", 16, P["violet"]), teks(f"{'+' if naik >= 0 else ''}{pct(naik, 1)}", 24, P["violet"], tebal=True))
            lp.arrange(DOWN, buff=0.04).next_to(panah, UP, buff=0.1)
            self.play(Create(panah), FadeIn(lp), run_time=0.8)
        akhir = f"{lengkap(d['baseline'], s)} {'+' if alok >= 0 else '−'} {lengkap(abs(alok), s)} = {lengkap(d['target'], s)}"
        self.keterangan(f"Target kantor = baseline + bagian gap = {akhir}", P["hijau"])
        self.wait(3)
