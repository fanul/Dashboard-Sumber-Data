"""Uji mundur porsi segmen dan porsi skala usaha: tiga cara menebak komposisi tahun depan dari data sampai tahun asal.

Cara: terakhir (komposisi tahun asal), rata-rata tiga tahun terakhir, tren linear komposisi (butuh tiga titik; kurang dari itu
sama dengan terakhir). Dua ukuran, keduanya jarak total |tebakan - nyata| per jumlah nyata (makin kecil makin tepat):
- nasional: komposisi seluruh kantor, yang dipakai menebak porsi segmen nasional;
- kantor: komposisi tiap kantor dikali jumlah kantor itu tahun berikutnya, yang dipakai membagi target segmen dan skala ke kantor.
Pembagian target ke kantor memakai porsi terakhir kantor itu, jadi cara terbaik pada ukuran kantor menunjukkan apakah itu cukup.
Segmen: PPU, PBPU, PMI. Skala: skala usaha 1 besar sampai 5 non ASN di dalam PU (kantor_rinci).
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget.infra import kantor_repo
from simtarget.services import kantor_rinci, segmen

CARA = {"terakhir": "Komposisi tahun asal", "rata2": "Rata-rata tiga tahun terakhir", "tren": "Tren linear komposisi"}
TINGKAT = {"segmen": "segmen", "skala": "skala usaha"}


def _tebak(p: pd.DataFrame, cara: str, ke: int) -> np.ndarray:
    if cara == "terakhir" or len(p) < 2 or (cara == "tren" and len(p) < 3):
        return p.iloc[-1].to_numpy(float)
    if cara == "rata2":
        return p.iloc[-3:].mean().to_numpy(float)
    x = p.index.to_numpy(float)
    e = np.clip([np.polyval(np.polyfit(x, p[c].to_numpy(float), 1), ke) for c in p.columns], 0, None)
    return e / e.sum() if e.sum() > 0 else p.iloc[-1].to_numpy(float)


def _data(key: str, tingkat: str) -> dict[int, pd.DataFrame]:
    th = sorted(int(t) for t in kantor_repo.panel(key).columns)
    if tingkat == "segmen":
        return {t: segmen.panel(key, t) for t in th}
    g = {t: kantor_rinci._grup(key, t) for t in th}
    return {t: v[[c for c in v.columns if c.startswith("PU-")]] for t, v in g.items() if not v.empty}


@lru_cache(maxsize=16)
def uji(key: str, tingkat: str) -> dict:
    d = _data(key, tingkat)
    th = sorted(d)
    kolom = sorted(set().union(*[set(v.columns) for v in d.values()])) if d else []
    if len(kolom) < 2 or len(th) < 2:
        return {"ada": False, "alasan": "program ini hanya punya satu kelompok, jadi tidak ada komposisi yang diuji"}
    d = {t: v.reindex(columns=kolom).fillna(0.0) for t, v in d.items()}
    asal = [t for t in th[:-1]]
    hasil = {c: {"nasional": {}, "kantor": {}} for c in CARA}
    contoh = {}
    for a in asal:
        ke = a + 1
        tot = pd.DataFrame({t: d[t].sum() for t in th if t <= a}).T
        pn = tot.div(tot.sum(axis=1), axis=0)
        nyata = d[ke].sum() / d[ke].sum().sum()
        riw = {k: pd.DataFrame({t: d[t].loc[k] for t in th if t <= a and k in d[t].index}).T for k in d[ke].index}
        for cara in CARA:
            hasil[cara]["nasional"][a] = float(np.abs(_tebak(pn, cara, ke) - nyata.to_numpy()).sum())
            num = den = 0.0
            for k, m in riw.items():
                m = m[m.sum(axis=1) > 0]
                if m.empty:
                    continue
                e = _tebak(m.div(m.sum(axis=1), axis=0), cara, ke) * d[ke].loc[k].sum()
                num += np.abs(e - d[ke].loc[k].to_numpy()).sum()
                den += d[ke].loc[k].sum()
            hasil[cara]["kantor"][a] = float(num / den) if den else None
        contoh[a] = {"nyata": dict(zip(kolom, map(float, nyata))), **{c: dict(zip(kolom, map(float, _tebak(pn, c, ke)))) for c in CARA}}
    rata = lambda ukuran, c: float(np.mean([v for v in hasil[c][ukuran].values() if v is not None]))
    langkah = [{"cara": c, "label": CARA[c], "nasional": hasil[c]["nasional"], "kantor": hasil[c]["kantor"],
                "rata_nasional": rata("nasional", c), "rata_kantor": rata("kantor", c)} for c in CARA]
    tb = {u: min(langkah, key=lambda x: (x["rata_" + u], x["cara"] != "terakhir"))["cara"] for u in ("nasional", "kantor")}
    riwayat = {t: dict(zip(kolom, map(float, d[t].sum() / d[t].sum().sum()))) for t in th}
    return {"ada": True, "tingkat": tingkat, "kolom": kolom, "riwayat": riwayat, "asal": asal, "langkah": langkah, "terbaik": tb, "contoh": contoh,
            "dipakai": "terakhir", "cukup": tb["kantor"] == "terakhir"}
