"""Rincian satu kantor untuk semua program sekaligus: target per program, per segmen, dan per skala usaha.

Target program dan segmen diambil dari breakdown yang sama dengan tabel (services/breakdown.py), satu kali per
indikator. Target per skala usaha belum ada di breakdown, jadi dibuat di sini: target segmen PU kantor dibagi ke skala
menurut porsi realisasi PU kantor itu per skala pada tahun realisasi terakhir, dibulatkan sisa terbesar sehingga
jumlahnya tepat sama dengan target PU. Iuran tidak punya target per segmen, jadi target totalnya dibagi ke
PU per skala, BPU, dan PMI dengan cara yang sama.

Nama skala dari kode skala_usaha 1 sampai 5 disimpulkan dari rata-rata peserta per pemberi kerja dan rincian LPP 2025
Tabel III.8 (besar, menengah, kecil, mikro, non ASN); belum dikonfirmasi pemilik data.
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget import config
from simtarget.infra import kantor_repo
from simtarget.services import allocation, breakdown, observasi, segmen

SKALA = {1: "Besar", 2: "Menengah", 3: "Kecil", 4: "Mikro", 5: "Non ASN"}
SEG_NAMA = {"PPU": "Penerima upah", "PBPU": "Bukan penerima upah", "PMI": "Pekerja migran", "Total": "Total"}


@lru_cache(maxsize=16)
def _grup(key: str, tahun: int) -> pd.DataFrame:
    """Realisasi per kantor x grup (PU-1 sampai PU-5, BPU, TKI) pada satu tahun."""
    df = kantor_repo.raw()
    df = df[df["tahun"] == tahun]
    if "skala_usaha" not in df.columns:
        return pd.DataFrame()
    sk = df["skala_usaha"].fillna(0).astype(int).astype(str)
    g = np.where(df["kode_segmen"] == "PU", "PU-" + sk, df["kode_segmen"])
    p = df.assign(grup=g).pivot_table(index="kode_kantor", columns="grup", values=kantor_repo.KOLOM[key], aggfunc="sum").fillna(0.0)
    bln = config.load().iuran_bulan.get(tahun) if key == "iuran" else None
    return p * 12 / bln if bln else p  # iuran tahun berjalan disetahunkan, sama dengan kantor_repo.panel


def _nama_grup(g: str) -> str:
    if g.startswith("PU-"):
        return SKALA.get(int(g[3:]), f"Skala {g[3:]}")
    return {"BPU": "Bukan penerima upah", "TKI": "Pekerja migran"}.get(g, g)


def _tahun(key: str) -> list[int]:
    return [int(t) for t in kantor_repo.panel(key).columns]


def _riwayat_segmen(key: str, kode: str, seg: str) -> list[float]:
    out = []
    for y in _tahun(key):
        p = segmen.panel(key, y)
        out.append(float(p.loc[kode].get(seg, 0.0)) if kode in p.index else 0.0)
    return out


def _skala(key: str, kode: str, target: float, hanya_pu: bool) -> list[dict]:
    th = kantor_repo.tahun_akhir(key)
    now, lalu = _grup(key, th), _grup(key, th - 1)
    if now.empty or kode not in now.index:
        return []
    r = now.loc[kode]
    r = r[[c for c in r.index if c.startswith("PU-")]] if hanya_pu else r
    r = r[r > 0]
    if r.empty or r.sum() <= 0:
        return []
    t = allocation.bulatkan(r.to_numpy() / r.sum() * target, int(round(target)))
    l = lalu.loc[kode] if kode in lalu.index else pd.Series(dtype=float)
    th_all = _tahun(key)
    hist = {y: _grup(key, y) for y in th_all}
    rw = lambda g: [float(hist[y].loc[kode].get(g, 0.0)) if kode in hist[y].index else 0.0 for y in th_all]
    out = [{"kode": g, "nama": _nama_grup(g), "realisasi": float(v), "lalu": float(l.get(g, 0.0)), "target": int(x),
            "porsi": float(v / r.sum()), "riwayat": rw(g)} for g, v, x in zip(r.index, r.to_numpy(), t)]
    return sorted(out, key=lambda x: -x["target"])


def rinci(kode: str, opsi: dict) -> dict:
    """opsi per indikator: argumen breakdown.hitung (metode, lapisan, override, dasar, tahun, model_n, rumus_k, kunci)."""
    program, tahun = [], None
    for key in config.INDIKATOR:
        d = breakdown.hitung(key, **opsi[key])
        r = next((x for x in d["kantor"] if x["kode"] == kode), None)
        if r is None:
            raise KeyError(kode)
        tahun = d["tahun"]
        s = observasi.seri(key)
        seg = [{"kode": k, "nama": SEG_NAMA.get(k, k), "target": v, "baseline": r["segmen_baseline"].get(k),
                "realisasi": r["segmen_real"].get(k), "lalu": r["segmen_lalu"].get(k),
                "riwayat": _riwayat_segmen(key, kode, k)} for k, v in r["segmen"].items()]
        if d["jakon"]:
            seg.append({"kode": "Jakon", "nama": "Jasa konstruksi", "target": r["target_jakon"], "baseline": r["baseline_jakon"],
                        "realisasi": None, "lalu": None})
        pu = next((x for x in seg if x["kode"] == "PPU"), None)
        skala = _skala(key, kode, pu["target"], True) if pu else _skala(key, kode, r["target"], False)
        program.append({
            "key": key, "nama": s.nama, "satuan": s.satuan, "target": r["target"], "target_total": r["target_total"],
            "realisasi": r["realisasi"], "baseline": r["baseline"], "alokasi_gap": r["alokasi_gap"],
            "riwayat": r["riwayat"], "tahun_riwayat": d["tahun_riwayat"], "porsi": r["porsi"], "bobot_gap": r["bobot_gap"],
            "proyeksi_kantor": r["proyeksi_kantor"], "model": r["model"], "mape": r["mape"],
            "lolos": r["lolos"], "dikunci": r["dikunci"], "segmen": seg, "skala": skala,
            "skala_dari": "PU" if pu else "total", "tahun_realisasi": d["tahun_realisasi"],
        })
    m = next(x for x in breakdown.hitung("tk_jkk", **opsi["tk_jkk"])["kantor"] if x["kode"] == kode)
    return {"kode": kode, "nama": m["nama"], "kanwil": m["kanwil"], "kelas": m["kelas"], "tahun": tahun, "program": program,
            "skala_catatan": "Target per skala = target PU kantor x porsi realisasi PU per skala tahun terakhir, dibulatkan sisa "
                             "terbesar. Iuran: target total x porsi realisasi per skala PU, BPU, dan PMI. Nama skala dari kode "
                             "1 sampai 5 masih dugaan (rata-rata peserta per pemberi kerja dan LPP 2025 Tabel III.8)."}
