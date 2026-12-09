"""Target tiap kanwil sampai ke segmen dan skala usaha, untuk halaman dan animasi Kanwil.

Segmen: jumlah target, baseline, dan realisasi segmen semua kantor di kanwil (hasil bagi_segmen yang sudah dibulatkan).
Skala usaha: target segmen PU (PPU) kanwil dibagi menurut komposisi realisasi PU per skala tahun terakhir kanwil itu,
dibulatkan sisa terbesar; carranya sama dengan pop up kantor (kantor_rinci._skala), yang pada uji mundur
(services/uji_porsi.py) terbukti paling tepat per kantor. Iuran: target total dibagi menurut komposisi PU skala 1 sampai 5,
BPU, dan PMI. Program yang tidak punya data skala (tanpa kolom skala_usaha) hanya memuat segmen.
"""
import numpy as np
import pandas as pd

from simtarget.infra import kantor_repo
from simtarget.services import allocation, kantor_rinci

NAMA = {"PPU": "Penerima upah", "PBPU": "Bukan penerima upah", "PMI": "Pekerja migran", "Total": "Total"}


def _skala(key: str, kode: list, target: float, hanya_pu: bool) -> list[dict]:
    g = kantor_rinci._grup(key, kantor_repo.tahun_akhir(key))
    if g.empty:
        return []
    r = g.reindex(kode).fillna(0.0).sum()
    r = r[[c for c in r.index if c.startswith("PU-")]] if hanya_pu else r
    r = r[r > 0]
    if r.empty or target <= 0:
        return []
    t = allocation.bulatkan(r.to_numpy() / r.sum() * target, int(round(target)))
    out = [{"kode": c, "nama": kantor_rinci._nama_grup(c), "realisasi": float(v), "porsi": float(v / r.sum()), "target": int(x)}
           for c, v, x in zip(r.index, r.to_numpy(), t)]
    return sorted(out, key=lambda x: -x["target"])


def rinci(key: str, rows: pd.DataFrame) -> list[dict]:
    """Satu baris per kanwil: target, baseline, gap, segmen, dan skala usaha."""
    out = []
    for kw, g in rows.groupby("kanwil"):
        if g["realisasi"].sum() <= 0:
            continue
        seg = []
        for s in (g["segmen"].iloc[0] or {}):
            seg.append({"kode": s, "nama": NAMA.get(s, s), "realisasi": float(sum(d[s] for d in g["segmen_real"])),
                        "baseline": float(sum(d[s] for d in g["segmen_baseline"])), "target": float(sum(d[s] for d in g["segmen"]))})
        pu = next((x["target"] for x in seg if x["kode"] == "PPU"), None)
        skala = _skala(key, list(g["kode"]), pu, True) if pu is not None else _skala(key, list(g["kode"]), float(g["target"].sum()), False)
        out.append({"kanwil": kw, "realisasi": float(g["realisasi"].sum()), "baseline": float(g["baseline"].sum()), "gap": float(g["alokasi_gap"].sum()),
                    "target": float(g["target"].sum()), "segmen": seg, "skala": skala, "skala_dari": "PU" if pu is not None else "total"})
    return sorted(out, key=lambda x: -x["target"])
