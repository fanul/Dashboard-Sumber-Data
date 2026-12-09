"""Sambungan jangka panjang: proyeksi terpilih greedy dipakai sampai tahun `mulai`, lalu berpindah bertahap ke kurva S.

Izza 8 Des 2026: tren TK JKK yang diteruskan sampai 2050 meledak (549 juta, di atas potensi 82,6 juta), jadi
untuk tahun simulasi jauh kurva S dengan plafon potensi menjadi bawaan. Kurva yang dipakai adalah Gompertz atau
logistik dengan MAPE uji mundur lebih kecil. Kurva ditambatkan ke proyeksi terpilih di tahun `mulai` dalam bentuk
sisa ruang ke plafon K: tambat_t = K - (K - terpilih_mulai) x (K - kurva_t) / (K - kurva_mulai), jadi kurva memakai
laju penutupan ruang kurva S tetapi berangkat dari level terpilih. Lalu laju tumbuh beralih linear selama `transisi`
tahun (mencampur nilai langsung bisa turun bila proyeksi terpilih sudah menembus plafon):
  g_t = (1 - λ_t) x g_terpilih_t + λ_t x g_tambat_t,  nilai_t = min(K, nilai_{t-1} x (1 + g_t)),  λ_t = min(1, (t - mulai) / transisi)
sehingga tidak ada lompatan, tidak ada penurunan, dan tidak melewati plafon. Rentang 80% mengikuti lebar relatif proyeksi terpilih di tahun itu, tanpa dipotong plafon, karena plafon
sendiri belum pasti (potensi dianggap posisi terkini 2026 dan dipakai tetap sampai 2050, padahal angkatan kerja
terus bertambah) dan Monte Carlo membaca simpangan dari rentang ini.
Hanya untuk indikator yang punya potensi; iuran dan indikator yang kurvanya gagal dicocokkan tidak disambung.
"""
import numpy as np

from simtarget.config import AppConfig
from simtarget.domain.types import Proyeksi, Series
from simtarget.stats import backtest, greedy, plafon
from simtarget.stats.candidates import DAFTAR

KURVA = ("gompertz", "logistik")


def _kurva_terbaik(s: Series, cfg: AppConfig):
    years, y = np.array(s.tahun), np.array(s.nilai, dtype=float)
    bt_n = backtest.jalankan(DAFTAR[0], years, y, cfg.uji.asal_backtest_awal, cfg.uji.horizon)
    calon = []
    for i, k in enumerate(DAFTAR, start=1):
        if k.kode not in KURVA:
            continue
        u, _ = greedy.uji_satu(i, k, years, y, cfg.uji, bt_n)
        try:
            fit = k.fit(years, y)
        except Exception:
            continue
        if u.metrik.get("n"):
            calon.append((u.metrik["mape"], k.kode, fit))
    return min(calon, key=lambda c: c[0]) if calon else None


def redam(s: Series, proy: Proyeksi, k: float | None) -> dict | None:
    """Perlambatan (diminishing return) sejak tahun proyeksi pertama, di tempat:
    v_t = v_{t-1} x (1 + g_t x (K - v_{t-1}) / (K - y_T)), g_t laju model terpilih, y_T realisasi terakhir.
    Tahun pertama tidak berubah (ruang = 1); makin dekat ke kolam, laju makin kecil dan tidak pernah melewati K.
    Uji mundur 2017-2025 (8 Des 2026): MAPE h2 TK JKK 9,84% -> 9,43%, h3 7,74% -> 6,45%; JP h2 17,97% -> 16,93%; JHT sama."""
    y_t = float(s.nilai[-1])
    if k is None or max(s.nilai) >= k:  # kolam yang pernah dilampaui realisasi (Jakon 2017-2019) bukan plafon
        return None
    asli, sebelum, v = list(proy.nilai), y_t, y_t
    for i, th in enumerate(proy.tahun):
        if th <= s.tahun[-1] or not asli[i]:
            continue
        g = asli[i] / sebelum - 1
        sebelum, v = asli[i], v * (1 + g * max(k - v, 0.0) / (k - y_t))
        proy.bawah[i], proy.atas[i] = v * proy.bawah[i] / asli[i], v * proy.atas[i] / asli[i]
        proy.nilai[i] = v
    return {"terisi": y_t / k, "plafon": k}


def sambung(s: Series, proy: Proyeksi, cfg: AppConfig) -> dict | None:
    """Ubah proy di tempat (tahun > mulai) dan kembalikan ringkasan sambungan; None bila tidak disambung."""
    k = plafon.aktif()
    mulai, transisi = cfg.kurva_s_mulai, cfg.kurva_s_transisi
    rd = redam(s, proy, k)
    if rd:
        proy.catatan.append(f"Laju tumbuh diperlambat sebanding sisa ruang potensi {k:,.0f} (kini terisi {rd['terisi']:.0%}).")
    if k is None or not mulai or proy.tahun[-1] <= mulai:
        return None
    terbaik = _kurva_terbaik(s, cfg)
    if terbaik is None:
        sebab = "realisasi melewati potensi" if max(s.nilai) >= k else "data terlalu pendek untuk backtest"
        proy.catatan.append(f"Kurva S tidak bisa dicocokkan ({sebab}), jadi setelah {mulai} tetap memakai {proy.model}.")
        return None
    mape, kode, fit = terbaik
    f = fit.forecast(proy.tahun[-1] - s.tahun[-1])
    kurva = lambda th: float(f[th - s.tahun[-1] - 1]) if th > s.tahun[-1] else float(fit.fitted[s.tahun.index(th)])
    v_mulai = proy.at(mulai) if mulai in proy.tahun else float(s.nilai[-1])
    ruang = (k - v_mulai) / max(k - kurva(mulai), 1e-9)
    tambat = lambda th: k - ruang * (k - kurva(th))
    asli = list(proy.nilai)
    sebelum = {th: v for th, v in zip(proy.tahun, asli)}
    sebelum[s.tahun[-1]] = float(s.nilai[-1])
    v = v_mulai
    for i, th in enumerate(proy.tahun):
        if th <= mulai:
            continue
        lam = min(1.0, (th - mulai) / transisi)
        g = (1 - lam) * (asli[i] / sebelum[th - 1] - 1) + lam * (tambat(th) / tambat(th - 1) - 1)
        v0, v = asli[i], min(v * (1 + max(g, 0.0)), k)
        if v0:
            proy.bawah[i], proy.atas[i] = v * proy.bawah[i] / v0, v * proy.atas[i] / v0
        proy.nilai[i] = v
    akhir = mulai + transisi
    proy.catatan.append(f"Setelah {mulai} proyeksi beralih bertahap ke kurva {kode} (plafon potensi {k:,.0f}), penuh mulai {akhir}.")
    return {"model": kode, "mape": mape, "mulai": mulai, "penuh": akhir, "plafon": k, "redam": bool(rd)}
