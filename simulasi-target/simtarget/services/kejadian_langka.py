"""Kejadian langka untuk Monte Carlo: durian runtuh (sebaran miring ke kanan) dan bencana (miring ke kiri).

Monte Carlo normal (services/monte_carlo.py) mengacak proyeksi nasional dengan lonceng simetris, jadi ekornya tipis dan
hampir tidak pernah memunculkan tahun seperti 2020 (pandemi) atau lonjakan sekali jalan. Algoritma yang dipakai di sini
adalah campuran rezim dengan lompatan acak (jump-diffusion ala Merton 1976, bentuk diskretnya): tiap putaran lahir
tahun biasa (lonceng normal seperti sebelumnya), tahun bencana, atau tahun durian runtuh. Tahun bencana dan durian
tidak dikarang: dibaca dari laju tumbuh tahunan nasional. Laju tumbuh yang menyimpang dari median lebih dari
AMBANG x simpangan robust (1,4826 x MAD) dihitung sebagai kejadian; peluangnya = banyak tahun kejadian / banyak tahun,
besar dampaknya = diambil acak dari kejadian yang benar-benar tercatat: (1 + laju kejadian) / (1 + laju median) - 1.
Alasan tidak memakai skew-normal, skew-t, atau teori nilai ekstrem (GPD): semuanya butuh puluhan kejadian ekor,
sedangkan seri nasional hanya belasan tahun. Dampak mengenai tingkat nasional (sistemik), sehingga semua kantor ikut
bergeser; porsi antarkantor tetap dari simulasi normal.
"""
import numpy as np

from simtarget.services import observasi

AMBANG, MAKS_TAHUN, SEED = 1.5, 10, 2028


def parameter(key: str) -> dict:
    """Peluang dan dampak bencana dan durian runtuh dari laju tumbuh nasional (maksimal MAKS_TAHUN tahun terakhir)."""
    s = observasi.seri(key)
    th, v = np.array(s.tahun)[-MAKS_TAHUN - 1:], np.array(s.nilai, float)[-MAKS_TAHUN - 1:]
    g = v[1:] / v[:-1] - 1
    med = float(np.median(g))
    sig = float(1.4826 * np.median(np.abs(g - med)))
    kiri, kanan = np.where(g < med - AMBANG * sig)[0], np.where(g > med + AMBANG * sig)[0]
    dampak = lambda idx: [float((1 + g[i]) / (1 + med) - 1) for i in idx]
    ev = lambda idx: {"tahun": [int(th[1:][i]) for i in idx], "laju": [float(g[i]) for i in idx], "dampak": dampak(idx), "peluang": len(idx) / len(g)}
    return {"ambang": AMBANG, "n_tahun": int(len(g)), "tahun_awal": int(th[1]), "tahun_akhir": int(th[-1]), "median": med, "sigma": sig,
            "laju": [{"tahun": int(t), "laju": float(x)} for t, x in zip(th[1:], g)], "bencana": ev(kiri), "durian": ev(kanan)}


def lompatan(prm: dict, n: int) -> np.ndarray:
    """Pengali dampak (1 + J) untuk n putaran: 1 bila tahun biasa, selain itu dampak acak dari kejadian tercatat."""
    rng = np.random.default_rng(SEED)
    u, J = rng.random(n), np.zeros(n)
    pb, pd_ = prm["bencana"]["peluang"], prm["durian"]["peluang"]
    for sisi, lo, hi in (("bencana", 0.0, pb), ("durian", pb, pb + pd_)):
        idx = np.where((u >= lo) & (u < hi))[0]
        if len(idx):
            J[idx] = rng.choice(prm[sisi]["dampak"], size=len(idx))
    return 1 + J


def ringkas(N: np.ndarray, target: float, tepi: np.ndarray) -> dict:
    """Ringkasan sebaran nasional dengan ekor: kuantil, kerugian rata-rata di 5% terburuk, kemiringan, histogram (tepi bersama)."""
    q = np.percentile(N, [5, 10, 50, 90, 95])
    z = (N - N.mean()) / (N.std() or 1)
    hist, _ = np.histogram(N, bins=tepi)
    return {"peluang": float((N >= target).mean()), "p5": float(q[0]), "p10": float(q[1]), "p50": float(q[2]), "p90": float(q[3]), "p95": float(q[4]),
            "es5": float(N[N <= q[0]].mean()), "miring": float((z ** 3).mean()), "histogram": hist.tolist(), "tepi": tepi.tolist()}
