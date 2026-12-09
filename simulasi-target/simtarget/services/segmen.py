"""Target nasional per program per segmen dengan kunci yang bisa dilepas pasang (soft-lock).

Setiap sel program x segmen punya dua keadaan:
- dikunci: nilainya dipakai apa adanya (bawaan: rincian ICK tahun ICK, atau isian pengguna);
- dilepas: nilainya dihitung aplikasi. Bila total program dikunci, sel yang dilepas berbagi sisa total menurut
  proyeksinya (memproporsi). Bila total tidak dikunci, sel yang dilepas = proyeksinya sendiri (gap nol).
Proyeksi segmen = proyeksi nasional program x porsi segmen tahun target. Porsi segmen dipilih uji mundur satu tahun:
porsi tahun terakhir atau tren linear porsi, mana yang deviasi-error-nya lebih kecil (data per kantor 2022 sampai tahun akhir).
Target program = jumlah targetnya per segmen, sehingga breakdown per segmen habis terbagi ke target program.
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget.infra import kantor_repo, seed_repo

KODE = {"PU": "PPU", "BPU": "PBPU", "TKI": "PMI"}
NAMA = {"PPU": "Penerima Upah (PPU)", "PBPU": "Bukan Penerima Upah (PBPU)", "PMI": "Pekerja Migran (PMI)", "Total": "Total"}
PROGRAM = {"tk_jkk": ["PPU", "PBPU", "PMI"], "tk_jht": ["PPU", "PBPU", "PMI"], "tk_jp": ["PPU"], "iuran": ["Total"]}
TOTAL = "_total"


@lru_cache(maxsize=16)
def panel(key: str, tahun: int) -> pd.DataFrame:
    """Realisasi per kantor per segmen pada satu tahun: index kode kantor, kolom segmen program."""
    seg = PROGRAM[key]
    if seg == ["Total"]:
        return kantor_repo.panel(key)[[tahun]].set_axis(["Total"], axis=1)
    df = kantor_repo.raw()
    df = df[df["tahun"] == tahun]
    p = df.pivot_table(index="kode_kantor", columns="kode_segmen", values=kantor_repo.KOLOM[key], aggfunc="sum")
    return p.rename(columns=KODE).reindex(columns=seg).fillna(0.0)


def _porsi_tahun(key: str) -> pd.DataFrame:
    th = sorted(int(t) for t in kantor_repo.panel(key).columns)
    s = pd.DataFrame({t: panel(key, t).sum() for t in th}).T
    return s.div(s.sum(axis=1), axis=0)


def _tren(p: pd.DataFrame, ke: int) -> np.ndarray:
    x = p.index.to_numpy(float)
    est = np.array([np.polyval(np.polyfit(x, p[c].to_numpy(float), 1), ke) for c in p.columns]) if len(x) >= 3 else p.iloc[-1].to_numpy()
    est = np.clip(est, 0, None)
    return est / est.sum() if est.sum() > 0 else p.iloc[-1].to_numpy()


@lru_cache(maxsize=32)
def porsi(key: str, tahun: int) -> dict:
    """Porsi segmen untuk tahun target, cara terpilih, dan deviasi-error uji mundur satu tahun kedua cara."""
    p = _porsi_tahun(key)
    if len(p.columns) == 1:
        return {"porsi": {p.columns[0]: 1.0}, "cara": "tunggal", "galat": {}}
    latih, uji = p.iloc[:-1], p.iloc[-1].to_numpy()
    galat = {"porsi": float(np.abs(latih.iloc[-1].to_numpy() - uji).sum()), "tren": float(np.abs(_tren(latih, p.index[-1]) - uji).sum())}
    cara = min(galat, key=galat.get)
    est = p.iloc[-1].to_numpy() if cara == "porsi" else _tren(p, tahun)
    return {"porsi": dict(zip(p.columns, map(float, est))), "cara": cara, "galat": galat}


def _ick(key: str, tahun: int) -> dict:
    ick = seed_repo.ick()
    if tahun != ick["tahun"]:
        return {}
    t = ick["target"].get(key, {})
    if PROGRAM.get(key) == ["Total"]:
        return {} if t.get("nilai") is None else {"Total": float(t["nilai"])}
    return {KODE.get(k, k): float(v) for k, v in (t.get("rincian") or {}).items()}


def target(key: str, base_n: float, tahun: int, kunci: dict | None = None, total: float | None = None) -> dict:
    """Target per segmen. kunci: {segmen: angka (dikunci) atau null (dilepas)}; segmen yang tidak disebut memakai ICK."""
    kunci, seg, ick = dict(kunci or {}), PROGRAM[key], _ick(key, tahun)
    total = kunci.pop(TOTAL, total)
    ps = porsi(key, tahun)
    proy = {s: base_n * ps["porsi"].get(s, 0.0) for s in seg}
    nilai = {s: (kunci[s] if s in kunci else ick.get(s)) for s in seg}
    lepas = [s for s in seg if nilai[s] is None]
    catatan = []
    if total is not None and lepas:
        sisa = float(total) - sum(v for v in nilai.values() if v is not None)
        bobot = np.array([proy[s] for s in lepas])
        bobot = bobot / bobot.sum() if bobot.sum() > 0 else np.full(len(lepas), 1 / len(lepas))
        for s, b in zip(lepas, bobot):
            nilai[s] = sisa * b
        sumber_lepas = "sisa total dikunci"
    else:
        if total is not None:
            catatan.append("Semua segmen dikunci, jadi total program = jumlah segmen; isian total diabaikan.")
        for s in lepas:
            nilai[s] = proy[s]
        sumber_lepas = "proyeksi"
    baris = [{"kode": s, "nama": NAMA[s], "target": float(nilai[s]), "baseline": proy[s], "kunci": s not in lepas,
              "ick": ick.get(s), "sumber": sumber_lepas if s in lepas else ("isian" if s in kunci else "ICK"),
              "porsi": ps["porsi"].get(s, 0.0)} for s in seg]
    if any(b["target"] < 0 for b in baris):
        catatan.append("Ada segmen bertarget negatif: kunci melebihi total program. Periksa isian kunci.")
    return {"segmen": baris, "target": sum(b["target"] for b in baris), "baseline": base_n,
            "total_kunci": total, "porsi_cara": ps["cara"], "porsi_galat": ps["galat"], "catatan": catatan}
