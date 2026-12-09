"""Breakdown per segmen ke kantor: baseline diseimbangkan dua arah (RAS), gap tiap segmen dibagi, kunci kantor dihormati.

1. Baseline: baseline program per kantor (hasil uji dasar, bottom-up) dipecah menurut campuran segmen kantor, lalu
   diseimbangkan dengan RAS (penyeimbangan biproporsional, Stone 1961): jumlah baris = baseline kantor, jumlah kolom =
   proyeksi nasional segmen. Kedua sisi terpenuhi sekaligus, jadi baseline nasional, kanwil, dan kantor saling cocok.
2. Gap segmen = target segmen - proyeksi segmen, dibagi menurut bobot gap kantor x campuran segmennya.
3. Kunci kantor: target kantor yang dikunci tetap; selisihnya dipikul kantor lain di setiap segmen sesuai bobot gap
   (carry). Pembulatan sisa terbesar per segmen menjaga jumlahnya tepat sama dengan target segmen nasional.
"""
import numpy as np

from simtarget.services import allocation


def ras(m0: np.ndarray, baris: np.ndarray, kolom: np.ndarray, putaran: int = 200, toleransi: float = 1e-6) -> np.ndarray:
    """Skala baris dan kolom m0 bergantian sampai jumlah baris = baris dan jumlah kolom = kolom."""
    m = np.clip(np.asarray(m0, float), 0, None)
    kolom = kolom * (baris.sum() / kolom.sum()) if kolom.sum() > 0 else kolom
    for _ in range(putaran):
        c = m.sum(axis=0)
        m = m * np.divide(kolom, c, out=np.zeros_like(c), where=c > 0)
        r = m.sum(axis=1)
        m = m * np.divide(baris, r, out=np.zeros_like(r), where=r > 0)[:, None]
        if np.abs(m.sum(axis=0) - kolom).max() <= toleransi * max(kolom.max(), 1):
            break
    return m


def _bobot(w: np.ndarray, campur: np.ndarray) -> np.ndarray:
    """Bobot gap per kantor per segmen: bobot gap program x campuran segmen, dinormalkan per segmen."""
    b = w[:, None] * campur
    return np.column_stack([allocation.bobot_normal(b[:, j] if b[:, j].sum() > 0 else campur[:, j]) for j in range(b.shape[1])])


def bagi(real: np.ndarray, base_k: np.ndarray, w: np.ndarray, base_s: np.ndarray, target_s: np.ndarray,
         kunci: dict[int, float] | None = None) -> dict:
    """real: realisasi kantor x segmen; base_k: baseline program per kantor; w: bobot gap program per kantor;
    base_s, target_s: proyeksi dan target nasional per segmen; kunci: {indeks kantor: target program dikunci}."""
    nas = real.sum(axis=0)
    mix_nas = nas / nas.sum() if nas.sum() > 0 else np.full(real.shape[1], 1 / real.shape[1])
    tot = real.sum(axis=1, keepdims=True)
    campur = np.where(tot > 0, np.divide(real, tot, out=np.zeros_like(real), where=tot > 0), mix_nas)
    base = ras(base_k[:, None] * campur, base_k.astype(float), base_s.astype(float))
    W = _bobot(w, campur)
    mentah = base + (target_s - base.sum(axis=0))[None, :] * W
    total_s = np.asarray(allocation.bulatkan(np.asarray(target_s, float), int(round(float(np.sum(target_s))))), dtype=np.int64)
    kunci = {i: v for i, v in (kunci or {}).items() if 0 <= i < len(base_k)}
    terkunci = np.zeros(len(base_k), bool)
    hasil = np.zeros_like(mentah, dtype=np.int64)
    akhir = np.zeros_like(mentah, dtype=float)  # nilai pecahan tepat sebelum pembulatan sisa terbesar
    for i, v in kunci.items():
        r = np.clip(mentah[i], 0, None)
        p = r / r.sum() if r.sum() > 0 else campur[i]
        akhir[i] = v * p
        hasil[i] = allocation.bulatkan(v * p, int(round(v)))
        terkunci[i] = True
    bebas = ~terkunci
    for j in range(mentah.shape[1]):
        sisa = total_s[j] - hasil[terkunci, j].sum()
        if not bebas.any():
            continue
        bw = W[bebas, j] / W[bebas, j].sum() if W[bebas, j].sum() > 0 else np.full(bebas.sum(), 1 / bebas.sum())
        akhir[bebas, j] = base[bebas, j] + (sisa - base[bebas, j].sum()) * bw
        hasil[bebas, j] = allocation.bulatkan(akhir[bebas, j], int(sisa))
    base_bulat = np.column_stack([allocation.bulatkan(base[:, j], int(round(base[:, j].sum()))) for j in range(base.shape[1])])
    return {"target": hasil, "mentah": akhir, "baseline": base_bulat, "bobot": W, "campur": campur, "terkunci": terkunci,
            "negatif": int((hasil.sum(axis=1) < 0).sum())}
