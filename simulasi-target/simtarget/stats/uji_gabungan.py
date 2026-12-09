"""Uji gabungan seluruh kantor per rumus: padanan gerbang residual nasional untuk seri kantor yang pendek.

Satu kantor hanya punya 1 sampai 3 titik uji mundur, terlalu sedikit untuk Ljung-Box, Shapiro, atau uji t bias. Tetapi
316 kantor bersama-sama punya ratusan titik, jadi uji dijalankan atas deviasi-error persen gabungan per rumus:
- bias      : uji t satu sampel, apakah rata-rata deviasi-error persen = 0 (gerbang, sama dengan nasional);
- autokorelasi: korelasi Pearson deviasi-error asal t dan t+1 di kantor yang sama (padanan Ljung-Box lag 1, gerbang);
- normalitas: Jarque-Bera (informasi saja: dengan ratusan titik hampir selalu menolak, dan deviasi-error kantor berekor tebal);
- Diebold-Mariano: uji t berpasangan selisih deviasi-error persen kuadrat rumus dan naive (informasi);
- MASE median terhadap naive (informasi).
Dengan ratusan titik, p-value menolak efek sekecil apa pun, jadi gerbang gagal hanya bila signifikan (p <= alpha) dan
cukup besar: |rata-rata deviasi-error persen| >= bias_min, |r| >= auto_min (config uji_kantor). Rumus yang gagal gerbang
gabungan tidak dihitung lolos di kantor mana pun, seperti model nasional yang gagal uji residual.
"""
import numpy as np
from scipy import stats


def _p(fn, *a):
    try:
        v = float(fn(*a).pvalue)
        return v if np.isfinite(v) else None
    except Exception:
        return None


def jalankan(per_kantor: dict[str, dict], urutan: list[str], alpha: float = 0.05, n_min: int = 30,
             bias_min: float = 0.02, auto_min: float = 0.2) -> dict:
    """per_kantor: {kode: {rumus: (HasilBacktest, metrik)}} termasuk 'naive'. Hasil: {rumus: ringkasan + lolos}."""
    rumus = [r for r in urutan if any(r in h for h in per_kantor.values())]
    out = {}
    for r in rumus:
        pe, pasang, d, mase = [], [], [], []
        for h in per_kantor.values():
            if r not in h:
                continue
            bt, m = h[r]
            e = bt.pe()
            pe.extend(e)
            urut = np.argsort(bt.asal)
            pasang.extend(zip(e[urut][:-1], e[urut][1:]))
            if m.get("mase") is not None:
                mase.append(m["mase"])
            if r != "naive" and "naive" in h:
                nb = {a: x for a, x in zip(h["naive"][0].asal, h["naive"][0].pe())}
                d.extend(x ** 2 - nb[a] ** 2 for a, x in zip(bt.asal, e) if a in nb)
        pe, d = np.array(pe), np.array(d)
        x = np.array(pasang) if pasang else np.empty((0, 2))
        bias = _p(stats.ttest_1samp, pe, 0.0) if pe.size >= 3 else None
        auto = _p(stats.pearsonr, x[:, 0], x[:, 1]) if len(x) >= 3 and x.std(axis=0).min() > 0 else None
        alasan = []
        if pe.size < n_min:
            alasan.append(f"titik uji gabungan hanya {pe.size}")
        mpe = float(np.mean(pe)) if pe.size else 0.0
        r_auto = float(np.corrcoef(x[:, 0], x[:, 1])[0, 1]) if auto is not None else 0.0
        if bias is not None and bias <= alpha and abs(mpe) >= bias_min:
            alasan.append(f"bias gabungan {mpe:+.1%} (uji t p = {bias:.3f})".replace(".", ","))
        if auto is not None and auto <= alpha and abs(r_auto) >= auto_min:
            alasan.append(f"deviasi-error berautokorelasi antar tahun r = {r_auto:.2f} (p = {auto:.3f})".replace(".", ","))
        out[r] = {
            "n": int(pe.size), "mape": float(np.mean(np.abs(pe))) if pe.size else None,
            "mpe": float(np.mean(pe)) if pe.size else None, "bias_p": bias, "autokorelasi_p": auto,
            "autokorelasi_r": r_auto if auto is not None else None,
            "jarque_bera_p": _p(stats.jarque_bera, pe) if pe.size >= 8 else None,
            "dm_p": _p(stats.ttest_1samp, d, 0.0) if d.size >= 3 and d.std() > 0 else None,
            "dm_arah": None if not d.size else ("lebih jitu dari naive" if d.mean() < 0 else "kalah dari naive"),
            "mase_median": float(np.median(mase)) if mase else None,
            "lolos": r == "naive" or not alasan, "alasan": alasan,
        }
    return out
