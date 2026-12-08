"""Animasi uji mundur nasional: tutup masa depan, ramal, buka kenyataan, ukur meleset, lalu proyeksi dengan rentang 80%.

Data (JSON di ANIMASI_DATA): nama, satuan, model, dipilih, tahun, nilai, bt [{asal, h, aktual, prediksi}],
mape, mape_maks, lolos, proyeksi {tahun, nilai, bawah, atas}. Render: manim -qm animasi/uji_mundur.py UjiMundur
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from manim import (DOWN, LEFT, RIGHT, UL, UP, Axes, Create, DashedLine, Dot, FadeIn, FadeOut, LaggedStart,  # noqa: E402
                   Line, Polygon, Rectangle, SurroundingRectangle, Transform, VGroup, VMobject, Write)

from gaya import L, LATAR, P, REDUP, TINTA, Adegan, muat, nf, pct, rapikan, ringkas, skala, teks  # noqa: E402


class UjiMundur(Adegan):
    def construct(self):
        d = muat()
        s, pr = d["satuan"], d["proyeksi"]
        f, su = skala(s)
        th, y = d["tahun"], [v / f for v in d["nilai"]]
        pr_t = pr["tahun"]
        pr_y = [v / f for v in pr["nilai"]]
        band = pr.get("bawah") and all(v is not None for v in pr["bawah"])
        semua = y + pr_y + [b["prediksi"] / f for b in d["bt"]]
        if band:
            semua += [v / f for v in pr["bawah"] + pr["atas"]]
        pad = (max(semua) - min(semua)) * 0.06
        lo, hi, step, dec = rapikan(min(semua) - pad, max(semua) + pad)
        x0, x1 = th[0], max(pr_t + [th[-1]])
        self.judul(f"Uji mundur rumus {d['model']}", f"{d['nama']}: seberapa jauh rumus ini meleset kalau dipakai di masa lalu?")

        ax = Axes(x_range=[x0 - 0.5, x1 + 0.5, 1], y_range=[lo, hi, step], x_length=10.6, y_length=4.3, tips=False,
                  axis_config={"color": REDUP, "stroke_width": 2, "include_ticks": False}).to_edge(DOWN, buff=0.55).shift(RIGHT * 0.45)
        bantu = VGroup(*[Line(ax.c2p(x0 - 0.5, v), ax.c2p(x1 + 0.5, v), color=REDUP, stroke_width=1, stroke_opacity=0.18)
                         for v in self._rentang(lo, hi, step)])
        lab_y = VGroup(*[teks(f"{nf(v, dec)} {su}", 15, REDUP).next_to(ax.c2p(x0 - 0.5, v), LEFT, buff=0.12)
                         for v in self._rentang(lo, hi, step)])
        jarak = 1 if x1 - x0 <= 12 else 2
        lab_x = VGroup(*[teks(str(t), 15, REDUP).next_to(ax.c2p(t, lo), DOWN, buff=0.14) for t in range(x0, x1 + 1, jarak)])
        garis = VMobject(color=P["ungu"], stroke_width=4).set_points_as_corners([ax.c2p(t, v) for t, v in zip(th, y)])
        titik = VGroup(*[Dot(ax.c2p(t, v), radius=0.065, color=P["ungu"]) for t, v in zip(th, y)])
        self.play(Create(ax), FadeIn(bantu), FadeIn(lab_y), FadeIn(lab_x), run_time=1)
        self.keterangan(f"Titik ungu: realisasi {th[0]} sampai {th[-1]}.")
        self.play(Create(garis), LaggedStart(*[FadeIn(t, scale=0.5) for t in titik], lag_ratio=0.08), run_time=1.6)
        self.wait(0.4)

        asal = sorted({b["asal"] for b in d["bt"]})
        tally = None
        pojok = ax.c2p(x0 - 0.3, hi)
        pes = []
        for k, a in enumerate(asal):
            pelan = k == 0
            titik_bt = [b for b in d["bt"] if b["asal"] == a]
            ia = th.index(a)
            xl, xr = ax.c2p(a + 0.5, lo)[0], ax.c2p(x1 + 0.5, lo)[0]
            yb, yt = ax.c2p(x0, lo)[1], ax.c2p(x0, hi)[1]
            tutup = Rectangle(width=xr - xl, height=yt - yb, fill_color=LATAR, fill_opacity=0.92, stroke_width=0)
            tutup.move_to([(xl + xr) / 2, (yb + yt) / 2, 0])
            if pelan:
                self.keterangan(f"Langkah 1: pura-pura sekarang tahun {a}. Data sesudahnya ditutup.")
            self.play(FadeIn(tutup), run_time=0.6 if pelan else 0.25)
            ram = [ax.c2p(a, y[ia])] + [ax.c2p(b["asal"] + b["h"], b["prediksi"] / f) for b in titik_bt]
            putus = VGroup(*[DashedLine(ram[j], ram[j + 1], color=P["oranye"], stroke_width=3, dash_length=0.08) for j in range(len(ram) - 1)])
            tram = VGroup(*[Dot(p, radius=0.06, color=P["oranye"]) for p in ram[1:]])
            if pelan:
                self.keterangan(f"Langkah 2: rumus {d['model']} meramal {a + 1} dari data sampai {a} saja (oranye).")
            self.play(Create(putus), FadeIn(tram), run_time=1.0 if pelan else 0.35)
            if pelan:
                self.keterangan("Langkah 3: buka kenyataan, ukur jarak ramalan ke realisasi (garis pink).")
            self.play(FadeOut(tutup), run_time=0.5 if pelan else 0.2)
            galat = VGroup()
            for b, p in zip(titik_bt, ram[1:]):
                nyata = ax.c2p(b["asal"] + b["h"], b["aktual"] / f)
                pe = (b["prediksi"] - b["aktual"]) / b["aktual"]
                pes.append(abs(pe))
                galat.add(Line(p, nyata, color=P["pink"], stroke_width=5))
                if pelan or k == len(asal) - 1:
                    galat.add(teks(pct(abs(pe), 1), 15, P["pink"], tebal=True).next_to(Line(p, nyata), RIGHT, buff=0.08))
            baru = teks(f"Titik diuji: {len(pes)}   Rata-rata meleset: {pct(sum(pes) / len(pes), 2)}", 20, tebal=True)
            baru.move_to(pojok, aligned_edge=UL)
            ganti = FadeIn(baru) if tally is None else Transform(tally, baru)
            tally = tally or baru
            self.play(Create(galat), ganti, run_time=0.9 if pelan else 0.35)
            if pelan:
                self.wait(0.8)
                self.keterangan("Ulangi untuk setiap tahun di masa lalu.", REDUP)
            self.play(FadeOut(putus), FadeOut(tram), FadeOut(galat), run_time=0.4 if pelan else 0.2)

        lulus = d["mape"] <= d["mape_maks"]
        warna = P["hijau"] if lulus else P["pink"]
        rumus = teks("MAPE = rata-rata dari |ramalan − nyata| ÷ nyata", 26)
        hasil = VGroup(teks("MAPE =", 30), teks(pct(d["mape"], 2), 30, warna, tebal=True),
                       teks(f"{'≤' if lulus else '>'} batas {pct(d['mape_maks'], 0)}", 30)).arrange(RIGHT, buff=0.18)
        for m in (rumus, hasil):
            m.move_to(pojok, aligned_edge=UL)
        self.hapus_keterangan()
        self.play(FadeOut(tally), Write(rumus), run_time=1.2)
        self.wait(0.6)
        self.play(Transform(rumus, hasil), run_time=1)
        cap = teks("lulus batas akurasi" if lulus else "di atas batas akurasi", 20, warna, tebal=True).next_to(rumus, DOWN, aligned_edge=LEFT, buff=0.12)
        kotak = SurroundingRectangle(VGroup(rumus, cap), color=warna, buff=0.15, corner_radius=0.12)
        self.play(FadeIn(cap), Create(kotak), run_time=0.6)
        self.wait(1.2)
        self.play(FadeOut(VGroup(rumus, cap, kotak)), run_time=0.4)
        self._proyeksi(d, ax, th, y, pr_t, pr_y, band, f, s)

    def _rentang(self, lo, hi, step):
        n = int(round((hi - lo) / step))
        return [lo + j * step for j in range(n + 1)]

    def _proyeksi(self, d, ax, th, y, pr_t, pr_y, band, f, s):
        if not pr_t:
            return
        awal = ax.c2p(th[-1], y[-1])
        pita = None
        if band:
            atas = [awal] + [ax.c2p(t, v / f) for t, v in zip(pr_t, d["proyeksi"]["atas"])]
            bawah = [ax.c2p(t, v / f) for t, v in zip(pr_t, d["proyeksi"]["bawah"])][::-1]
            pita = Polygon(*atas, *bawah, stroke_width=0, fill_color=P["biru"], fill_opacity=0.22)
            self.keterangan("Pita biru: rentang keyakinan 80%, lebarnya dari besar meleset saat uji mundur.")
            self.play(FadeIn(pita), run_time=0.9)
        else:
            self.keterangan(f"Ramalan rumus {d['model']} dengan semua data. Rentang 80% hanya dihitung untuk rumus yang dipakai.")
        jalur = VGroup(*[DashedLine(a, b, color=P["biru"], stroke_width=4, dash_length=0.1)
                         for a, b in zip([awal] + [ax.c2p(t, v) for t, v in zip(pr_t, pr_y)],
                                         [ax.c2p(t, v) for t, v in zip(pr_t, pr_y)])])
        akhir = Dot(ax.c2p(pr_t[-1], pr_y[-1]), radius=0.09, color=P["biru"])
        self.play(Create(jalur), FadeIn(akhir, scale=0.5), run_time=1)
        baris = [teks(f"Proyeksi {pr_t[-1]}: {ringkas(d['proyeksi']['nilai'][-1], s)}", 20, P["biru"], tebal=True)]
        if band:
            baris.append(teks(f"80% yakin antara {ringkas(d['proyeksi']['bawah'][-1], s)} dan {ringkas(d['proyeksi']['atas'][-1], s)}", 17, TINTA))
        lab = VGroup(*baris).arrange(DOWN, aligned_edge=RIGHT, buff=0.08).next_to(akhir, UP + LEFT, buff=0.15)
        lab.add_background_rectangle(color=L["biru"], opacity=0.85, buff=0.1)
        self.play(FadeIn(lab, shift=DOWN * 0.1), run_time=0.6)
        self.wait(2.5)
