"""Proyeksi komponen peserta: aktif akhir tahun = (aktif awal + peserta baru) x (1 - laju keluar).

Data hanya punya aktif Desember (A_t) dan peserta keluar selama tahun itu (K_t), jadi peserta baru tersirat
B_t = A_t - A_{t-1} + K_t (termasuk yang aktif kembali). Laju keluar c_t = K_t / (A_t + K_t): dari semua yang pernah
aktif di tahun itu, berapa bagian yang keluar. Bentuk ini tetap di bawah 100% walau BPU keluar-masuk berkali-kali
dalam setahun. Proyeksi tiap komponen punya tiga cara (angka terakhir, rata-rata tiga tahun, tren garis lurus); kesembilan
kombinasinya diuji mundur dan dipakai yang MAPE-nya terkecil, sama seperti pemilihan model nasional. Semua fungsi murni numpy supaya bisa dipakai untuk nasional, segmen, dan kantor.
"""
import numpy as np

JENDELA = 3


def urai(tahun: list[int], aktif: np.ndarray, keluar: np.ndarray) -> dict:
    """Peserta baru dan laju keluar per tahun mulai tahun kedua."""
    a, k = np.asarray(aktif, float), np.asarray(keluar, float)
    baru = a[1:] - a[:-1] + k[1:]
    laju = np.divide(k[1:], a[1:] + k[1:], out=np.zeros(len(a) - 1), where=(a[1:] + k[1:]) > 0)
    return {"tahun": list(tahun[1:]), "aktif": a[1:].tolist(), "keluar": k[1:].tolist(), "baru": baru.tolist(), "laju": laju.tolist()}


def _tren(v: np.ndarray, h: int) -> list[float]:
    n = len(v)
    if n < 3:
        return [float(v[-1])] * h
    b1, b0 = np.polyfit(np.arange(n), v, 1)
    return [float(b0 + b1 * (n - 1 + j)) for j in range(1, h + 1)]


# Cara memproyeksikan tiap komponen h tahun ke depan. Semua kombinasi diuji mundur, lalu dipakai MAPE terkecil.
CARA_LAJU = {
    "terakhir": lambda v, h: [float(v[-1])] * h,
    "rata3": lambda v, h: [float(np.mean(v[-JENDELA:]))] * h,
    "tren": lambda v, h: [min(max(x, 0.0), 0.95) for x in _tren(v, h)],
}
CARA_BARU = {
    "terakhir": lambda v, h: [float(v[-1])] * h,
    "rata3": lambda v, h: [float(np.mean(v[-JENDELA:]))] * h,
    "tren": lambda v, h: [max(x, 0.0) for x in _tren(v, h)],
}
BAWAAN = ("rata3", "tren")


def _maju(a0: float, baru: np.ndarray, laju: np.ndarray, h: int, cara=BAWAAN) -> tuple[float, float, float]:
    """Aktif h tahun ke depan dengan cara (laju, baru). Hasil: (aktif, baru tahun h, laju tahun h)."""
    cs, bs = CARA_LAJU[cara[0]](laju, h), CARA_BARU[cara[1]](baru, h)
    a = a0
    for b, c in zip(bs, cs):
        a = (a + b) * (1 - c)
    return a, bs[-1], cs[-1]


def proyeksi(tahun: list[int], aktif, keluar, sampai: int, cara=BAWAAN) -> dict | None:
    """Proyeksi aktif tahun `sampai` dari data sampai tahun terakhir."""
    u = urai(tahun, aktif, keluar)
    h = sampai - tahun[-1]
    if len(u["baru"]) < 2 or h < 1:
        return None
    a, b, c = _maju(float(aktif[-1]), np.array(u["baru"]), np.array(u["laju"]), h, cara)
    return {"aktif": a, "baru": b, "laju": c, "h": h, "cara": list(cara)}


def butuh(a0: float, laju: float, target: float, h: int, baru_kini: float) -> dict:
    """Peserta baru per tahun yang dibutuhkan agar aktif = target setelah h tahun (laju keluar tetap), dan tuas laju."""
    f = 1 - laju
    # a_h = a0 f^h + B (f + f^2 + ... + f^h); cari B
    s = sum(f ** j for j in range(1, h + 1))
    b = (target - a0 * f ** h) / s if s > 0 else None
    tuas = (a0 + baru_kini) * 0.01  # tambahan aktif tahun depan bila laju keluar turun 1 poin
    return {"baru_perlu": b, "kali_baru_kini": b / baru_kini if b is not None and baru_kini > 0 else None, "tuas_1poin": tuas}


def backtest(tahun: list[int], aktif, keluar, horizon: int = 2, cara=BAWAAN) -> dict:
    """Uji mundur: asal mulai saat sudah ada dua tahun peserta baru. Dibanding naive (aktif tetap)."""
    pe_k, pe_n, pasang, hz = [], [], [], []
    for i in range(2, len(tahun) - 1):
        for h in range(1, horizon + 1):
            if i + h >= len(tahun):
                continue
            p = proyeksi(tahun[: i + 1], aktif[: i + 1], keluar[: i + 1], tahun[i] + h, cara)
            act = float(aktif[i + h])
            if p is None or act <= 0:
                continue
            pe_k.append(p["aktif"] / act - 1)
            pe_n.append(float(aktif[i]) / act - 1)
            pasang.append([tahun[i], tahun[i] + h])
            hz.append(h)
    ak, an = np.abs(pe_k), np.abs(pe_n)
    mh = lambda j: float(np.mean([x for x, h in zip(ak, hz) if h == j])) if j in hz else None
    theil = float(np.sqrt(np.mean(np.square(pe_k))) / np.sqrt(np.mean(np.square(pe_n)))) if pe_k and np.any(pe_n) else None
    return {"mape": float(np.mean(ak)) if pe_k else None, "mape_naive": float(np.mean(an)) if pe_n else None,
            "mape_h1": mh(1), "mape_h2": mh(2), "theil_u": theil, "bias": float(np.mean(pe_k)) if pe_k else None,
            "n": len(pe_k), "pasang": pasang, "cara": list(cara)}


def pilih(tahun: list[int], aktif, keluar, horizon: int = 2) -> dict:
    """Uji mundur setiap kombinasi cara laju keluar x cara peserta baru; dipakai MAPE terkecil (seri bila sama: bawaan)."""
    hasil = [backtest(tahun, aktif, keluar, horizon, (cl, cb)) for cl in CARA_LAJU for cb in CARA_BARU]
    ok = [x for x in hasil if x["mape"] is not None]
    if not ok:
        return {"cara": list(BAWAAN), "kandidat": hasil}
    ok.sort(key=lambda x: (round(x["mape"], 6), tuple(x["cara"]) != BAWAAN))
    return {"cara": ok[0]["cara"], "kandidat": ok}
