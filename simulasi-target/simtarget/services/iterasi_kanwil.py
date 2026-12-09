"""Pemeriksaan dari bawah untuk breakdown dua tingkat (services/skenario_kanwil.py): kantor yang targetnya melewati
potensinya (kolam) ditahan di batas itu, kelebihannya dipindah ke kantor lain di kanwil yang sama, atau ke kanwil lain
bila seluruh kanwil penuh, lalu dihitung ulang dengan baseline sebenarnya dan diulang sampai tidak ada yang terlampaui.
"""
import numpy as np
import pandas as pd

from simtarget.infra import kantor_repo
from simtarget.services import kolam, pindah_kanwil, proyeksi_kanwil
from simtarget.services.skenario_kanwil import LABEL, PERLU_POTENSI, _kanwil, bobot_kantor, pilih, porsi_kanwil, uji


def batas(key: str, tahun: int, kode: pd.Index) -> np.ndarray:
    """Batas target tiap kantor = potensinya; tak terbatas (inf) bila potensi tidak ada atau sudah di bawah realisasi
    (kantor DKI dan Banten mencatat peserta menurut alamat pemberi kerja, jadi potensi domisili tidak bisa jadi batas)."""
    try:
        k = kolam.ukuran(key, kode).to_numpy()
    except ValueError:
        return np.full(len(kode), np.inf)
    real = kantor_repo.panel(key).reindex(kode).fillna(0.0)[tahun].to_numpy()
    return np.where(k > real, k, np.inf)


def iterasi(baseline: np.ndarray, w: np.ndarray, gap: float, cap: np.ndarray, kw: np.ndarray, kode, nama, maks: int = 30):
    """Tahan kantor yang targetnya melewati cap, pindahkan kelebihannya, ulangi. Mengembalikan (gap kantor, langkah)."""
    g, beku, langkah = gap * w, np.zeros(len(w), bool), []
    for i in range(1, maks + 1):
        lebih = np.where(~beku & (baseline + g > cap))[0]
        if not len(lebih) or gap <= 0:
            break
        sisa = {}
        for j in lebih:  # yang dipindah hanya bagian gap; baseline sendiri yang sudah melewati batas tidak bisa dipindah
            tetap = max(cap[j] - baseline[j], 0.0)
            sisa[int(j)], g[j], beku[j] = float(g[j] - tetap), tetap, True
        dalam = antar = 0.0
        for kwi in sorted({kw[j] for j in lebih}):
            e = sum(v for j, v in sisa.items() if kw[j] == kwi)
            bebas = np.where(~beku & (kw == kwi) & (w > 0))[0]
            if len(bebas):
                g[bebas] += e * w[bebas] / w[bebas].sum()
                dalam += e
            else:
                sisa_antar = np.where(~beku & (w > 0))[0]
                if not len(sisa_antar):
                    break
                g[sisa_antar] += e * w[sisa_antar] / w[sisa_antar].sum()
                antar += e
        langkah.append({"putaran": i, "penuh": [{"kode": str(kode[j]), "nama": str(nama[j]), "kanwil": str(kw[j]), "kelebihan": v}
                                                for j, v in sisa.items()], "dalam_kanwil": dalam, "antar_kanwil": antar})
    return g, langkah


def ringkas(key: str, tahun: int, kode: pd.Index, dipakai: str, pilihan: str | None, gap: float, g_awal: np.ndarray,
            g_akhir: np.ndarray, langkah: list, lewat: list, ke: int | None = None) -> dict:
    """Payload untuk halaman kanwil dan animasi: uji, porsi tiap skenario, gap kanwil sebelum dan sesudah iterasi."""
    kw, real = _kanwil(kode), kantor_repo.panel(key).reindex(kode).fillna(0.0)[tahun]
    per = {k: porsi_kanwil(key, tahun, k, kode, ke) for k in LABEL if k not in PERLU_POTENSI or key in kolam.KOLOM}
    grup = lambda v: pd.Series(v, index=kode).groupby(kw.to_numpy()).sum()
    awal, akhir, rl = grup(g_awal), grup(g_akhir), grup(real.to_numpy())
    baris = [{"kanwil": k, "realisasi": float(rl[k]), "porsi": {s: float(v.get(k, 0.0)) for s, v in per.items()},
              "gap_awal": float(awal[k]), "gap_akhir": float(akhir[k])} for k in rl.index if rl[k] > 0]
    pj = proyeksi_kanwil.proyeksi(key, tahun, ke or tahun + 1)
    proyeksi = {"ke": ke or tahun + 1, "gabungan": proyeksi_kanwil.gabungan(key),
                "kanwil": [{"kanwil": k, "model": r["model"], "mape": None if pd.isna(r["mape"]) else float(r["mape"]), "lolos": bool(r["lolos"]),
                            "dicoba": int(r["dicoba"]), "realisasi": float(rl.get(k, 0.0)), "proyeksi": float(r["proyeksi"])} for k, r in pj.iterrows() if rl.get(k, 0) > 0]}
    return {"uji": uji(key), "proyeksi": proyeksi, "dipakai": dipakai, "mode": "manual" if pilihan and pilihan == dipakai else "uji", "label": LABEL[dipakai],
            "skenario": {k: LABEL[k] for k in per}, "gap": gap, "kanwil": baris, "iterasi": langkah, "lewat": lewat}


def dua_tingkat(key: str, tahun: int, kode: pd.Index, nama: pd.Series, base_k: np.ndarray, gap: float, pilihan: str | None, bagi, ke: int | None = None):
    """Bagi gap per kanwil lalu per kantor; bagi(w) membagi per segmen dan mengembalikan hasil bagi_segmen.
    Mengembalikan (hasil bagi akhir, payload kanwil, bobot gap kantor akhir)."""
    dipakai = pilih(key, pilihan)
    w0, cap, kw = bobot_kantor(key, tahun, dipakai, kode, ke), batas(key, tahun, kode), _kanwil(kode).to_numpy()
    g_awal = max(gap, 0.0) * w0
    g, langkah = iterasi(base_k, w0, gap, cap, kw, kode, nama.to_numpy())
    w = g / gap if gap > 0 else w0
    bs, beku = bagi(w), np.zeros(len(w), bool)
    for _ in range(8):  # dari bawah: hasil sebenarnya (setelah RAS per segmen) dibanding batas, bobot kantor yang melewati diperkecil
        t, b = bs["target"].sum(axis=1), bs["baseline"].sum(axis=1)
        lebih = np.where((t > cap + 1) & (b < cap) & (t > b) & ~bs["terkunci"] & (w > 0))[0]
        if gap <= 0 or not len(lebih):
            break
        w2, hasil = w.copy(), []
        for j in lebih:
            w2[j] = w[j] * (cap[j] - b[j]) / (t[j] - b[j])
            hasil.append({"kode": str(kode[j]), "nama": str(nama.iloc[j]), "kanwil": str(kw[j]), "kelebihan": float(t[j] - cap[j])})
        beku[lebih] = True
        dalam = antar = 0.0
        for kwi in sorted({kw[j] for j in lebih}):
            lepas = float(sum(w[j] - w2[j] for j in lebih if kw[j] == kwi))
            bebas = np.where(~beku & (kw == kwi) & (w > 0))[0]
            tujuan = bebas if len(bebas) else np.where(~beku & (w > 0))[0]
            if len(tujuan):
                w2[tujuan] += lepas * w[tujuan] / w[tujuan].sum()
            dalam, antar = (dalam + lepas * gap, antar) if len(bebas) else (dalam, antar + lepas * gap)
        langkah.append({"putaran": len(langkah) + 1, "penuh": hasil, "dalam_kanwil": dalam, "antar_kanwil": antar, "dari_bawah": True})
        w = w2 / w2.sum()
        bs = bagi(w)
    g = gap * w if gap > 0 else g_awal
    t = bs["target"].sum(axis=1)
    b = bs["baseline"].sum(axis=1)
    lewat = [{"kode": str(kode[j]), "nama": str(nama.iloc[j]), "target": float(t[j]), "batas": float(cap[j]), "baseline": float(b[j]),
              "dari_baseline": bool(b[j] >= cap[j])} for j in np.where((t > cap + 1) & ~bs["terkunci"])[0]]
    out = ringkas(key, tahun, kode, dipakai, pilihan, gap, g_awal, g, langkah, lewat, ke)
    out["pindah"] = pindah_kanwil.rincian(kode.to_numpy(), nama.to_numpy(), kw, base_k, gap, w0, cap, langkah, lewat, bs["terkunci"])
    return bs, out, w
