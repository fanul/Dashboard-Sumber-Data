"""Regresi panel laju tumbuh kantor untuk menilai kewajaran target (dipakai sebagai pembanding peluang).

Model (OLS gabungan semua kantor dan tahun, galat baku biasa):
    g_{k,t} = b0 + b1 g_{k,t-1} + b2 z(log y_{k,t-1}) + b3 r_k + e_{k,t},   e ~ N(0, s^2)
g = laju log tahunan realisasi Desember, z(log y) = ukuran kantor dibakukan, r_k = log(1 + sisa potensi / realisasi)
(0 bila tidak ada data potensi). Laju yang dibutuhkan target: g_perlu = log(target / realisasi) / h, h = jarak tahun.
Peluang = P(g >= g_perlu) dengan g ~ N(prediksi, s^2 / h). Persentil = bagian semua pasangan kantor-tahun yang
pernah tumbuh secepat g_perlu (patokan empiris tanpa model).
"""
import numpy as np
from scipy import stats


def _fitur(g_lalu, logy, rasio, mu, sd):
    return np.column_stack([np.ones_like(g_lalu), g_lalu, (logy - mu) / sd, rasio])


def cocokkan(panel: np.ndarray, rasio: np.ndarray) -> dict | None:
    """panel: kantor x tahun (realisasi Desember berurutan); rasio: r_k per kantor. Hasil koefisien dan sebaran residu."""
    y = np.where(panel > 0, panel, np.nan)
    g = np.diff(np.log(y), axis=1)
    if g.shape[1] < 2:
        return None
    gt, gl, ly = g[:, 1:].ravel(), g[:, :-1].ravel(), np.log(y[:, 1:-1]).ravel()
    rr = np.repeat(rasio, g.shape[1] - 1)
    ok = np.isfinite(gt) & np.isfinite(gl) & np.isfinite(ly) & (np.abs(gt) < 1.5)
    if ok.sum() < 30:
        return None
    mu, sd = float(ly[ok].mean()), float(ly[ok].std() or 1.0)
    X = _fitur(gl[ok], ly[ok], rr[ok], mu, sd)
    b, *_ = np.linalg.lstsq(X, gt[ok], rcond=None)
    e = gt[ok] - X @ b
    s = float(np.sqrt(e @ e / max(ok.sum() - X.shape[1], 1)))
    r2 = float(1 - (e @ e) / (((gt[ok] - gt[ok].mean()) ** 2).sum() or 1))
    semua = g[np.isfinite(g) & (np.abs(g) < 1.5)]
    return {"b": b.tolist(), "s": s, "r2": r2, "n": int(ok.sum()), "mu": mu, "sd": sd, "semua": np.sort(semua)}


def nilai(m: dict, y_akhir: float, y_lalu: float, rasio: float, target: float, h: int) -> dict | None:
    """Prediksi laju kantor, laju yang dibutuhkan target, peluang, dan persentil empirisnya."""
    if m is None or y_akhir <= 0 or target <= 0 or h < 1:
        return None
    g_lalu = float(np.log(y_akhir / y_lalu)) if y_lalu > 0 else 0.0
    x = _fitur(np.array([g_lalu]), np.array([np.log(y_akhir)]), np.array([rasio]), m["mu"], m["sd"])
    pred = float((x @ np.array(m["b"]))[0])
    perlu = float(np.log(target / y_akhir) / h)
    peluang = float(1 - stats.norm.cdf((perlu - pred) / (m["s"] / np.sqrt(h))))
    semua = m["semua"]
    pers = float(1 - np.searchsorted(semua, perlu) / len(semua)) if len(semua) else None
    return {"tumbuh_model": float(np.expm1(pred)), "tumbuh_perlu": float(np.expm1(perlu)), "peluang": peluang,
            "pernah": pers, "s": m["s"], "r2": m["r2"], "n": m["n"]}
