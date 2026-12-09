"""Simulasi Monte Carlo atas hasil breakdown: rentang target dan peluang tercapai per kantor, kanwil, dan nasional.

Setiap putaran mengacak dua sumber ketidakpastian yang sudah diukur oleh uji mundur:
- proyeksi nasional: normal dengan simpangan baku relatif dari rentang 80% rumus nasional ((atas - nilai) / z80);
- forecast tiap kantor: normal dengan simpangan baku relatif MAPE backtest kantor x akar(pi/2) (MAPE = rata-rata
  deviasi-error mutlak; untuk deviasi-error normal, simpangan baku = MAPE x akar(pi/2)), dibatasi 2% sampai 60%.
Hasil alami kantor (tanpa usaha tambahan) = proyeksi nasional acak x porsi forecast acak. Peluang tercapai = bagian
putaran yang hasil alaminya >= target resmi. Target acak = baseline acak + gap acak x bobot gap: menunjukkan seberapa
jauh target kantor bisa bergeser bila proyeksinya meleset. Deviasi-error antarkantor dianggap saling bebas; seed tetap
supaya hasil bisa diulang.
"""
import numpy as np
import pandas as pd

from simtarget.services import kejadian_langka, peluang_banding, skenario

PUTARAN, SEED = 2000, 2027
PERSEN = (10, 50, 90)
TITIK = 20  # plot titik kuantil (Kay dkk. 2016): 20 titik, masing-masing mewakili 5% putaran


def _ringkas(hasil: np.ndarray, target: np.ndarray, alami: np.ndarray, titik: bool = False) -> list[dict]:
    th = np.percentile(target, PERSEN, axis=0)
    ah = np.percentile(alami, PERSEN, axis=0)
    q = np.quantile(alami, (np.arange(TITIK) + 0.5) / TITIK, axis=0) if titik else None
    return [{**({"alami_titik": q[:, j].tolist()} if titik else {}), "target_p10": float(th[0, j]), "target_p50": float(th[1, j]), "target_p90": float(th[2, j]),
             "alami_p10": float(ah[0, j]), "alami_p50": float(ah[1, j]), "alami_p90": float(ah[2, j]),
             "peluang": float((alami[:, j] >= hasil[j]).mean())} for j in range(len(hasil))]


def jalankan(d: dict, model_n: str | None = None, n: int = PUTARAN, geser: dict | None = None) -> dict:
    """d = hasil breakdown.hitung untuk indikator, tahun, metode, dan rumus yang sama. geser = {kode: {nama: tambahan peserta}}:
    peluang tercapai bila hasil alami kantor ditambah tuas itu, dikembalikan di kantor[].peluang_tuas."""
    rng = np.random.default_rng(SEED)
    nas, tahun = d["nasional"], d["tahun"]
    p, _ = skenario.proyeksi(d["indikator"], model_n)
    sd_n = skenario.sd_relatif(p, tahun)
    k = pd.DataFrame(d["kantor"])
    k = k[(k["target"] > 0) | (k["proyeksi_kantor"].fillna(0) > 0)].reset_index(drop=True)
    pk = k["proyeksi_kantor"].fillna(0).to_numpy(float)
    mape = k["mape"].astype(float)
    sd_k = np.clip(mape.fillna(mape.median()).to_numpy() * np.sqrt(np.pi / 2), 0.02, 0.6)
    N = nas["baseline"] * (1 + sd_n * rng.standard_normal(n))
    P = np.clip(pk * (1 + sd_k * rng.standard_normal((n, len(k)))), 0, None)
    S = P / P.sum(axis=1, keepdims=True)
    alami = N[:, None] * S
    dasar = S if d["dasar"] in ("tren", "mint") else k["porsi_dasar"].to_numpy(float)[None, :]
    target = N[:, None] * dasar + (nas["target"] - N)[:, None] * k["bobot_gap"].to_numpy(float)[None, :]
    kw = pd.get_dummies(k["kanwil"]).astype(float)
    M = kw.to_numpy()
    resmi = k["target"].to_numpy(float)
    nama_tuas = sorted({t for v in (geser or {}).values() for t in v})
    tuas = {t: (alami + np.array([(geser or {}).get(c, {}).get(t, 0.0) for c in k["kode"]])[None, :] >= resmi).mean(axis=0) for t in nama_tuas}
    hist, tepi = np.histogram(N, bins=28)
    prm = kejadian_langka.parameter(d["indikator"])
    N2 = N * kejadian_langka.lompatan(prm, n)
    alami2 = N2[:, None] * S
    bersama = np.linspace(min(N.min(), N2.min()), max(N.max(), N2.max()), 29)
    pl, pk_ = (alami2 >= resmi).mean(axis=0), (alami2 @ M >= resmi @ M).mean(axis=0)
    return {
        "putaran": n, "seed": SEED, "sd_nasional": sd_n, "model_nasional": p.model,
        "nasional": {"peluang": float((N >= nas["target"]).mean()), "target": nas["target"],
                     "p10": float(np.percentile(N, 10)), "p50": float(np.percentile(N, 50)), "p90": float(np.percentile(N, 90)),
                     "histogram": hist.tolist(), "tepi": tepi.tolist()},
        "langka": {"parameter": prm, "normal": kejadian_langka.ringkas(N, nas["target"], bersama), "campuran": kejadian_langka.ringkas(N2, nas["target"], bersama)},
        "kantor": [{"kode": c, "sd": float(sd), "peluang_langka": float(q), "peluang_tuas": {t: float(tuas[t][j]) for t in nama_tuas}, **r, **b} for j, (c, sd, q, r, b) in
                   enumerate(zip(k["kode"], sd_k, pl, _ringkas(resmi, target, alami, True),
                       peluang_banding.hitung(d, k, pk, sd_n, sd_k, p.model, np.percentile(alami, 50, axis=0), n, rng)))],
        "kanwil": [{"kanwil": c, "peluang_langka": float(q), **r} for c, q, r in zip(kw.columns, pk_, _ringkas(resmi @ M, target @ M, alami @ M))],
    }
