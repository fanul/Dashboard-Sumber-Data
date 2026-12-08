"""Sambungan jangka panjang: proyeksi terpilih greedy dipakai sampai tahun `mulai`, lalu berpindah bertahap ke kurva S.

Izza 8 Des 2026: tren TK JKK yang diteruskan sampai 2050 meledak (549 juta, di atas kolam potensi 82,6 juta), jadi
untuk tahun simulasi jauh kurva S dengan plafon kolam potensi menjadi bawaan. Kurva yang dipakai adalah Gompertz atau
logistik dengan MAPE uji mundur lebih kecil. Kurva ditambatkan ke proyeksi terpilih di tahun `mulai` dalam bentuk
sisa ruang ke plafon K: tambat_t = K - (K - terpilih_mulai) x (K - kurva_t) / (K - kurva_mulai), jadi kurva memakai
laju penutupan ruang kurva S tetapi berangkat dari level terpilih. Lalu laju tumbuh beralih linear selama `transisi`
tahun (mencampur nilai langsung bisa turun bila proyeksi terpilih sudah menembus plafon):
  g_t = (1 - λ_t) x g_terpilih_t + λ_t x g_tambat_t,  nilai_t = min(K, nilai_{t-1} x (1 + g_t)),  λ_t = min(1, (t - mulai) / transisi)
sehingga tidak ada lompatan, tidak ada penurunan, dan tidak melewati plafon. Rentang 80% mengikuti lebar relatif proyeksi terpilih di tahun itu, tanpa dipotong plafon, karena plafon
sendiri belum pasti (potensi dianggap posisi terkini 2026 dan dipakai tetap sampai 2050, padahal angkatan kerja
terus bertambah) dan Monte Carlo membaca simpangan dari rentang ini.
Hanya untuk indikator yang punya kolam potensi; iuran dan indikator yang kurvanya gagal dicocokkan tidak disambung.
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


def sambung(s: Series, proy: Proyeksi, cfg: AppConfig) -> dict | None:
    """Ubah proy di tempat (tahun > mulai) dan kembalikan ringkasan sambungan; None bila tidak disambung."""
    k = plafon.aktif()
    mulai, transisi = cfg.kurva_s_mulai, cfg.kurva_s_transisi
    if k is None or not mulai or proy.tahun[-1] <= mulai:
        return None
    terbaik = _kurva_terbaik(s, cfg)
    if terbaik is None:
        proy.catatan.append(f"Kurva S tidak bisa dicocokkan (realisasi melewati kolam potensi), jadi setelah {mulai} tetap memakai {proy.model}.")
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
    proy.catatan.append(f"Setelah {mulai} proyeksi beralih bertahap ke kurva {kode} (plafon kolam potensi {k:,.0f}), penuh mulai {akhir}.")
    return {"model": kode, "mape": mape, "mulai": mulai, "penuh": akhir, "plafon": k}
