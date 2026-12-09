"""Pemilihan model: semua kandidat diuji berurutan dari yang paling sederhana, lalu dipakai yang paling akurat
(MAPE backtest terendah) di antara yang lolos semua gerbang. Sejak review statistik 9 Des 2026 (pilihan Izza):
batas MAPE 15%, pembanding naive memakai Theil U, dan rentang 80% memakai pita conformal.

Gerbang (semua harus lolos):
  1. Akurasi  : MAPE backtest <= mape_maks
  2. Nilai tambah: Theil U < 1 (RMSE backtest lebih kecil dari naive pada titik yang sama)
  3. Residual tidak berautokorelasi: Ljung-Box p > alpha
  4. Residual normal: Shapiro-Wilk p > alpha
  5. Tidak bias: uji t deviasi-error persen backtest p > alpha
Bila tidak ada yang lolos, dipilih MAPE backtest terendah, naive ikut dihitung (seri pendek seperti Jakon 2021 ke atas
bisa paling jujur di-forecast naive), dan diberi peringatan.
"""
import numpy as np

from simtarget.config import UjiConfig
from simtarget.domain.types import Proyeksi, Series, UjiModel
from simtarget.stats import backtest, diagnostics, uji_info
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
    elif m.get("theil_u") is None or m["theil_u"] >= 1:
        alasan.append(_id(f"Tidak lebih akurat dari naive (Theil U {m['theil_u']:.2f})") if m.get("theil_u") is not None
                      else "Tidak lebih akurat dari naive")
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
    m.update(uji_info.info(bt, years, y))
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
    catatan = []
    lolos = [x for x in langkah if x.lolos]
    if lolos:
        chosen = min(lolos, key=lambda x: x.metrik["mape"])
    else:
        ok = [x for x in langkah if x.metrik.get("n")]
        chosen = min(ok, key=lambda x: x.metrik["mape"])
        catatan.append("Tidak ada model yang lolos semua uji; dipilih MAPE backtest terendah. Baca alasan gagal di tabel uji.")
    chosen.dipilih = True
    return langkah, proyeksi(s, chosen, tahun_akhir, catatan)


def proyeksi(s: Series, chosen: UjiModel, tahun_akhir: int, catatan: list[str]) -> Proyeksi:
    k = next(x for x in DAFTAR if x.kode == chosen.model)
    h = tahun_akhir - s.tahun[-1]
    f = k.fit(np.array(s.tahun), np.array(s.nilai, dtype=float)).forecast(h)
    tahun = list(range(s.tahun[-1] + 1, tahun_akhir + 1))
    lo, hi = pita(f, chosen.metrik)
    catatan.append("Rentang 80% conformal: kuantil deviasi-error backtest per horizon; setelah 2 tahun dilebarkan x akar(h/2).")
    return Proyeksi(tahun, [float(v) for v in f], lo, hi, chosen.model, "teknikal", catatan)


def lebar(m: dict, i: int) -> float:
    """Setengah lebar relatif pita 80% untuk tahun ke-i: conformal per horizon (cadangan 1,2816 x RMSPE), diambil yang
    terbesar sampai horizon itu supaya pita tidak menyempit di tahun berikutnya."""
    def q(h):
        c = m.get(f"conformal_h{h}")
        return c if c is not None else Z80 * m.get(f"rmspe_h{h}", m.get("rmspe", 0.0))
    return max(q(h) for h in range(1, min(i, 2) + 1)) * np.sqrt(max(i, 2) / 2)


def pita(f, m: dict) -> tuple[list[float], list[float]]:
    e = [lebar(m, i) for i in range(1, len(f) + 1)]
    return [float(v * (1 - x)) for v, x in zip(f, e)], [float(v * (1 + x)) for v, x in zip(f, e)]
