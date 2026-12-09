"""Proyeksi komponen peserta: aktif akhir tahun = (aktif awal + peserta baru) x (1 - laju keluar).

Data hanya punya aktif Desember (A_t) dan peserta keluar selama tahun itu (K_t), jadi peserta baru tersirat
B_t = A_t - A_{t-1} + K_t (termasuk yang aktif kembali). Laju keluar c_t = K_t / (A_t + K_t): dari semua yang pernah
aktif di tahun itu, berapa bagian yang keluar. Bentuk ini tetap di bawah 100% walau BPU keluar-masuk berkali-kali
dalam setahun. Proyeksi: c = rata-rata tiga tahun terakhir, B = tren garis lurus peserta baru (atau angka terakhir
bila baru dua titik). Semua fungsi murni numpy supaya bisa dipakai untuk nasional, segmen, dan kantor.
"""
import numpy as np

JENDELA = 3


def urai(tahun: list[int], aktif: np.ndarray, keluar: np.ndarray) -> dict:
    """Peserta baru dan laju keluar per tahun mulai tahun kedua."""
    a, k = np.asarray(aktif, float), np.asarray(keluar, float)
    baru = a[1:] - a[:-1] + k[1:]
    laju = np.divide(k[1:], a[1:] + k[1:], out=np.zeros(len(a) - 1), where=(a[1:] + k[1:]) > 0)
    return {"tahun": list(tahun[1:]), "aktif": a[1:].tolist(), "keluar": k[1:].tolist(), "baru": baru.tolist(), "laju": laju.tolist()}


def _maju(a0: float, baru: np.ndarray, laju: np.ndarray, h: int) -> tuple[float, float, float]:
    """Laju keluar rata-rata dan tren peserta baru, lalu aktif h tahun ke depan. Hasil: (aktif, baru tahun h, laju)."""
    c = float(np.mean(laju[-JENDELA:]))
    n = len(baru)
    if n >= 3:
        b1, b0 = np.polyfit(np.arange(n), baru, 1)
        bs = [max(b0 + b1 * (n - 1 + j), 0.0) for j in range(1, h + 1)]
    else:
        bs = [float(baru[-1])] * h
    a = a0
    for b in bs:
        a = (a + b) * (1 - c)
    return a, bs[-1], c


def proyeksi(tahun: list[int], aktif, keluar, sampai: int) -> dict | None:
    """Proyeksi aktif tahun `sampai` dari data sampai tahun terakhir."""
    u = urai(tahun, aktif, keluar)
    h = sampai - tahun[-1]
    if len(u["baru"]) < 2 or h < 1:
        return None
    a, b, c = _maju(float(aktif[-1]), np.array(u["baru"]), np.array(u["laju"]), h)
    return {"aktif": a, "baru": b, "laju": c, "h": h}


def butuh(a0: float, laju: float, target: float, h: int, baru_kini: float) -> dict:
    """Peserta baru per tahun yang dibutuhkan agar aktif = target setelah h tahun (laju keluar tetap), dan tuas laju."""
    f = 1 - laju
    # a_h = a0 f^h + B (f + f^2 + ... + f^h); cari B
    s = sum(f ** j for j in range(1, h + 1))
    b = (target - a0 * f ** h) / s if s > 0 else None
    tuas = (a0 + baru_kini) * 0.01  # tambahan aktif tahun depan bila laju keluar turun 1 poin
    return {"baru_perlu": b, "kali_baru_kini": b / baru_kini if b is not None and baru_kini > 0 else None, "tuas_1poin": tuas}


def backtest(tahun: list[int], aktif, keluar, horizon: int = 2) -> dict:
    """Uji mundur: asal mulai saat sudah ada dua tahun peserta baru. Dibanding naive (aktif tetap)."""
    pe_k, pe_n, pasang = [], [], []
    for i in range(2, len(tahun) - 1):
        for h in range(1, horizon + 1):
            if i + h >= len(tahun):
                continue
            p = proyeksi(tahun[: i + 1], aktif[: i + 1], keluar[: i + 1], tahun[i] + h)
            act = float(aktif[i + h])
            if p is None or act <= 0:
                continue
            pe_k.append(abs(p["aktif"] / act - 1))
            pe_n.append(abs(float(aktif[i]) / act - 1))
            pasang.append([tahun[i], tahun[i] + h])
    return {"mape": float(np.mean(pe_k)) if pe_k else None, "mape_naive": float(np.mean(pe_n)) if pe_n else None,
            "n": len(pe_k), "pasang": pasang}
