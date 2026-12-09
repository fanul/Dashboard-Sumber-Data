"""Lapisan ekonometrika lokal: data provinsi BPS diturunkan ke kantor, lalu diuji dengan backtest.

Pertanyaan yang diuji: bila kenaikan nasional tahun t ke t+1 sudah diketahui, bobot mana yang paling
tepat membaginya ke kantor? Pembanding adalah porsi realisasi (proporsional). Bobot lokal dicoba satu
per satu (greedy) dan hanya dipakai bila deviasi-error backtest turun, sama seperti lapisan makro.

- potensi: penduduk bekerja provinsi dikurangi TK JKK aktif provinsi (belum terlindungi), dibagi ke
  kantor di provinsi itu sesuai porsi realisasinya.
- pdrb: porsi realisasi x laju PDRB riil provinsi (nilai negatif dianggap nol).
- campuran: rata-rata bobot proporsional dan bobot potensi.
- kolam, kolam_kanwil, kolam_campuran: sisa potensi kabupaten/kota (lihat services/kolam.py).
Deviasi-error: WAPE kenaikan = jumlah |kenaikan dugaan - kenaikan aktual| / jumlah |kenaikan aktual|.
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget.infra import external_repo, kantor_repo
from simtarget.services import allocation, kolam

LABEL = {
    "proporsional": "Porsi realisasi (pembanding)",
    "potensi": "Potensi pekerja belum terlindungi per provinsi (BPS Sakernas)",
    "pdrb": "Porsi x laju PDRB riil provinsi (BPS)",
    "campuran": "Rata-rata porsi dan potensi",
    **kolam.LABEL,
}


def _nilai(var: str, tahun: int) -> tuple[pd.Series, int]:
    """Nilai provinsi untuk tahun itu, atau tahun terakhir sebelumnya bila belum terbit."""
    prov = external_repo.provinsi()
    if prov.empty or var not in prov["variabel"].values:
        raise ValueError(f"data {var} provinsi belum ada")
    d = prov[(prov["variabel"] == var) & (prov["tahun"] <= tahun)]
    if d.empty:
        raise ValueError(f"data {var} provinsi belum ada untuk {tahun}")
    th = int(d["tahun"].max())
    return d[d["tahun"] == th].set_index("provinsi")["nilai"], th


def bobot(key: str, tahun: int, metode: str, kode: pd.Index) -> tuple[np.ndarray, dict]:
    """Bobot kenaikan per kantor (dinormalkan) dan keterangan tahun data yang dipakai."""
    real = kantor_repo.panel(key).reindex(kode).fillna(0.0)[tahun].to_numpy()
    porsi = allocation.bobot_normal(real)
    if metode == "proporsional":
        return porsi, {}
    if metode in kolam.LABEL:
        return kolam.bobot(key, tahun, metode, kode), {"potensi": "kabupaten/kota (sheet potensi)"}
    prov = external_repo.kantor_provinsi().reindex(kode)
    if metode == "pdrb":
        g, th = _nilai("pdrb_growth_pct", tahun)
        w = real * np.clip(prov.map(g).to_numpy(dtype=float), 0, None)
        return allocation.bobot_normal(w), {"pdrb_growth_pct": th}
    bekerja, th = _nilai("bekerja", tahun)
    jkk = kantor_repo.panel("tk_jkk").reindex(kode).fillna(0.0)
    jkk_t = jkk[min(tahun, int(jkk.columns.max()))]
    terlindungi = jkk_t.groupby(prov.to_numpy()).sum()
    ruang = (bekerja - terlindungi.reindex(bekerja.index).fillna(0)).clip(lower=0)
    share = pd.Series(real, index=kode).groupby(prov.to_numpy()).transform(lambda s: s / s.sum() if s.sum() else s)
    pot = allocation.bobot_normal((share * prov.map(ruang)).to_numpy(dtype=float))
    if metode == "potensi":
        return pot, {"bekerja": th}
    return allocation.bobot_normal(porsi + pot), {"bekerja": th}


def calon(key: str, asal: int, metode: str) -> tuple[np.ndarray, np.ndarray] | None:
    """Bobot calon dari data tahun asal dan kenaikan nyata tiap kantor ke tahun berikutnya (urut panel); None bila data kurang."""
    p = kantor_repo.panel(key)
    try:
        w, _ = bobot(key, asal, metode, p.index)
    except ValueError:
        return None
    return w, (p[asal + 1] - p[asal]).to_numpy()


def _wape(key: str, asal: int, metode: str) -> float | None:
    c = calon(key, asal, metode)
    if c is None:
        return None
    w, naik = c
    return float(np.abs(naik.sum() * w - naik).sum() / np.abs(naik).sum())


@lru_cache(maxsize=8)
def uji(key: str) -> dict:
    if external_repo.provinsi().empty or external_repo.kantor_provinsi().empty:
        return {"status": "menunggu_data", "terpilih": "proporsional", "langkah": []}
    p = kantor_repo.panel(key)
    asal = [int(t) for t in p.columns if t + 1 in p.columns and t >= 2023]
    langkah, terbaik, pilih = [], None, "proporsional"
    for m in LABEL:
        per = {t: _wape(key, t, m) for t in asal}
        ada = [v for v in per.values() if v is not None]
        rata = float(np.mean(ada)) if ada else float("inf")
        if terbaik is None:
            ok, banding = False, None
        else:  # bandingkan hanya pada titik asal yang sama-sama punya data
            sama = [t for t in asal if per[t] is not None and terbaik[t] is not None]
            banding = float(np.mean([terbaik[t] for t in sama])) if sama else None
            ok = bool(sama) and float(np.mean([per[t] for t in sama])) < banding
        langkah.append({"metode": m, "label": LABEL[m], "wape": rata, "per_asal": per, "wape_pembanding": banding,
                        "diterima": ok, "alasan": "pembanding" if terbaik is None else
                        ("deviasi-error turun" if ok else "deviasi-error tidak turun")})
        if terbaik is None or ok:
            terbaik, pilih = per, m
    return {"status": "siap", "terpilih": pilih, "label": LABEL[pilih], "asal": asal, "langkah": langkah}
