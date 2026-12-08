"""Pemilihan model secara greedy: uji kandidat satu per satu, berhenti pada model pertama yang lolos semua uji.

Gerbang (semua harus lolos):
  1. Akurasi  : MAPE backtest <= mape_maks
  2. Nilai tambah: deviasi-error absolut rata-rata lebih kecil dari pembanding naive (relatif_naive < 1)
  3. Residual tidak berautokorelasi: Ljung-Box p > alpha
  4. Residual normal: Shapiro-Wilk p > alpha
  5. Tidak bias: uji t deviasi-error persen backtest p > alpha
Bila tidak ada yang lolos, dipilih MAPE backtest terendah dan diberi peringatan.
"""
import numpy as np

from simtarget.config import UjiConfig
from simtarget.domain.types import Proyeksi, Series, UjiModel
from simtarget.stats import backtest, diagnostics
from simtarget.stats.candidates import DAFTAR, Kandidat

Z80 = 1.2816


def _id(teks: str) -> str:
    """Desimal gaya Indonesia (koma) untuk teks alasan yang tampil di aplikasi."""
    return teks.replace(".", ",")


def _gerbang(m: dict, u: dict, cfg: UjiConfig, pembanding: bool) -> list[str]:
    alasan = []
    if m.get("n", 0) == 0:
        return ["Tidak ada titik backtest (data terlalu pendek)"]
    if m["mape"] > cfg.mape_maks:
        alasan.append(_id(f"MAPE backtest {m['mape']:.2%} di atas batas {cfg.mape_maks:.0%}"))
    if pembanding:
        alasan.append("Model pembanding (naive), dipakai sebagai patokan")
    elif m.get("relatif_naive") is None or m["relatif_naive"] >= 1:
        alasan.append("Tidak lebih akurat dari naive")
    for key, label in (("ljung_box_p", "Residual berautokorelasi (Ljung-Box)"),
                       ("shapiro_p", "Residual tidak normal (Shapiro-Wilk)"),
                       ("bias_p", "Proyeksi bias (uji t deviasi-error backtest)")):
        p = u.get(key)
        if p is None:
            alasan.append(f"{label}: tidak bisa diuji")
        elif p <= cfg.alpha:
            alasan.append(_id(f"{label}: p = {p:.3f}"))
    return alasan


def uji_satu(urutan: int, k: Kandidat, years, y, cfg: UjiConfig, base_bt) -> tuple[UjiModel, object]:
    bt = backtest.jalankan(k, years, y, cfg.asal_backtest_awal, cfg.horizon)
    m = backtest.metrik(bt, base_bt, float(np.mean(np.abs(np.diff(y)))) if len(y) > 1 else None)
    try:
        resid = k.fit(years, y).resid
    except Exception:
        resid = np.array([])
    u = diagnostics.jalankan(resid, bt.pe())
    alasan = _gerbang(m, u, cfg, k.kode == "naive")
    return UjiModel(urutan, k.kode, k.keluarga, k.deskripsi, m, u, not alasan, alasan), bt


def pilih(s: Series, cfg: UjiConfig, tahun_akhir: int) -> tuple[list[UjiModel], Proyeksi]:
    years, y = np.array(s.tahun), np.array(s.nilai, dtype=float)
    langkah: list[UjiModel] = []
    base_bt = None
    chosen = None
    for i, k in enumerate(DAFTAR, start=1):
        step, bt = uji_satu(i, k, years, y, cfg, base_bt)
        if k.kode == "naive":
            base_bt = bt
        langkah.append(step)
        if step.lolos:
            chosen = step
            break
    catatan = []
    if chosen is None:
        ok = [x for x in langkah if x.metrik.get("n") and x.model != "naive"]
        chosen = min(ok, key=lambda x: x.metrik["mape"])
        catatan.append("Tidak ada model yang lolos semua uji; dipilih MAPE backtest terendah. Baca alasan gagal di tabel uji.")
    chosen.dipilih = True
    return langkah, proyeksi(s, chosen, tahun_akhir, catatan)


def proyeksi(s: Series, chosen: UjiModel, tahun_akhir: int, catatan: list[str]) -> Proyeksi:
    k = next(x for x in DAFTAR if x.kode == chosen.model)
    h = tahun_akhir - s.tahun[-1]
    f = k.fit(np.array(s.tahun), np.array(s.nilai, dtype=float)).forecast(h)
    tahun = list(range(s.tahun[-1] + 1, tahun_akhir + 1))
    lo, hi = [], []
    for i, v in enumerate(f, start=1):
        e = chosen.metrik.get(f"rmspe_h{min(i, 2)}", chosen.metrik.get("rmspe", 0.0)) * np.sqrt(max(i, 2) / 2)
        lo.append(float(v * (1 - Z80 * e)))
        hi.append(float(v * (1 + Z80 * e)))
    catatan.append("Rentang 80% dari RMSPE backtest per horizon; setelah 2 tahun dilebarkan x akar(h/2).")
    return Proyeksi(tahun, [float(v) for v in f], lo, hi, chosen.model, "teknikal", catatan)
