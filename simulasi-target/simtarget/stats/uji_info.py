"""Uji tambahan dari review statistik (9 Des 2026). Sebagian besar hanya informasi, bukan gerbang.

- sMAPE dan WAPE: deviasi-error persen simetris dan deviasi-error tertimbang besar seri (Hyndman dan Koehler 2006).
- Hit rate arah: seberapa sering forecast menebak arah naik/turun dari tahun asal dengan benar (naive tidak menebak arah).
- Pita 80% conformal (Vovk dkk. 2005; Lei dkk. 2018): lebar = kuantil ke-ceil((n+1) x 0,8)/n dari |deviasi-error persen|
  backtest per horizon, tanpa anggapan sebaran normal. Dipakai untuk rentang proyeksi.
- Cakupan dan skor Winkler (Winkler 1972; Gneiting dan Raftery 2007): tiap titik backtest diberi pita dari titik lain
  (leave-one-out), lalu dihitung berapa yang jatuh di dalam pita. Dibandingkan pita normal lama (1,2816 x RMSPE).
- Uji Chow (Chow 1960): apakah tren garis lurus log seri (laju tumbuh tetap) patah di tahun pandemi (2020 atau 2021).
"""
import numpy as np
from scipy import stats

Z80, ALFA = 1.2816, 0.2


def kuantil(e: np.ndarray, level: float = 0.8) -> float | None:
    """Kuantil conformal |e|: peringkat ceil((n+1) x level); bila melebihi n, pakai nilai terbesar."""
    e = np.sort(np.abs(e[np.isfinite(e)]))
    if e.size == 0:
        return None
    r = int(np.ceil((e.size + 1) * level))
    return float(e[min(r, e.size) - 1])


def info(bt, years: np.ndarray, y: np.ndarray) -> dict:
    a, p, hz = np.array(bt.aktual), np.array(bt.prediksi), np.array(bt.horizon)
    if a.size == 0:
        return {}
    pe = (p - a) / a
    out = {
        "smape": float(np.mean(2 * np.abs(p - a) / (np.abs(p) + np.abs(a)))),
        "wape": float(np.sum(np.abs(p - a)) / np.sum(np.abs(a))),
    }
    pos = {int(t): float(v) for t, v in zip(years, y)}
    arah = [np.sign(pr - pos[o]) == np.sign(ak - pos[o]) for o, ak, pr in zip(bt.asal, a, p) if o in pos and ak != pos[o] and pr != pos[o]]
    out["arah"] = float(np.mean(arah)) if arah else None
    for h in sorted(set(bt.horizon)):
        out[f"conformal_h{h}"] = kuantil(pe[hz == h])
    masuk_c, masuk_n, wink = [], [], []
    for j in range(a.size):
        lain = (hz == hz[j]) & (np.arange(a.size) != j)
        if lain.sum() < 2:
            continue
        qc, qn = kuantil(pe[lain]), Z80 * float(np.sqrt(np.mean(pe[lain] ** 2)))
        lo, hi = p[j] * (1 - qc), p[j] * (1 + qc)
        masuk_c.append(lo <= a[j] <= hi)
        masuk_n.append(p[j] * (1 - qn) <= a[j] <= p[j] * (1 + qn))
        luar = (lo - a[j]) if a[j] < lo else (a[j] - hi) if a[j] > hi else 0.0
        wink.append(((hi - lo) + 2 / ALFA * luar) / a[j])
    if masuk_c:
        out.update(cakupan80=float(np.mean(masuk_c)), cakupan80_normal=float(np.mean(masuk_n)),
                   winkler=float(np.mean(wink)), n_cakupan=len(masuk_c))
    return out


def _rss(t: np.ndarray, v: np.ndarray) -> float:
    b = np.polyfit(t, v, 1)
    return float(np.sum((v - np.polyval(b, t)) ** 2))


def chow(years, y, patah: int, k: int = 2) -> dict | None:
    """F Chow untuk tren linear: segmen sebelum `patah` dan mulai `patah`. Butuh paling sedikit k+1 titik tiap sisi."""
    t, v = np.asarray(years, float), np.log(np.asarray(y, float))
    a, b = t < patah, t >= patah
    n = t.size
    if a.sum() < k + 1 or b.sum() < k + 1 or n - 2 * k <= 0:
        return None
    rp, r1, r2 = _rss(t, v), _rss(t[a], v[a]), _rss(t[b], v[b])
    if r1 + r2 <= 0:
        return None
    f = ((rp - r1 - r2) / k) / ((r1 + r2) / (n - 2 * k))
    return {"patah": patah, "f": float(f), "p": float(stats.f.sf(f, k, n - 2 * k)), "n_awal": int(a.sum()), "n_akhir": int(b.sum())}
