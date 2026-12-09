"""Rincian cara pemindahan gap pada pemeriksaan dari bawah (services/iterasi_kanwil.py), untuk halaman dan animasi Kanwil.

Pemindahan bukan undian dan bukan tebakan: kelebihan sebuah kantor dibagikan ke kantor lain di kanwil yang sama sebanding
dengan bobot gap kantor penerima (bobot dari skenario kanwil dan porsi peserta kantor), seperti pembagian awal. Bila seluruh
kanwil penuh, kelebihan pindah ke kanwil lain dengan aturan bobot yang sama. Yang tidak bisa diselesaikan metode:
1. kantor yang baseline-nya sendiri sudah di atas potensi (kelebihannya bukan gap, jadi tidak ada yang bisa dipindah);
2. kantor tanpa batas (DKI, Banten, atau potensinya tidak ada): tidak diperiksa;
3. kantor yang targetnya dikunci pengguna: nilainya tetap, tidak ikut bergeser.
"""
import numpy as np


def rincian(kode, nama, kw: np.ndarray, base_k: np.ndarray, gap: float, w0: np.ndarray, cap: np.ndarray, langkah: list, lewat: list, terkunci: np.ndarray) -> dict:
    tanpa = np.isinf(cap)
    per_kw = {}
    for k in kw[tanpa]:
        per_kw[str(k)] = per_kw.get(str(k), 0) + 1
    pindah = float(sum(x["dalam_kanwil"] + x["antar_kanwil"] for x in langkah))
    kelebihan = float(sum(max(x["target"] - x["batas"], 0.0) for x in lewat))
    contoh = None
    if langkah and langkah[0]["penuh"] and gap > 0:
        p = max(langkah[0]["penuh"], key=lambda x: x["kelebihan"])
        penuh = {x["kode"] for x in langkah[0]["penuh"]}
        bebas = [j for j in range(len(kode)) if kw[j] == p["kanwil"] and str(kode[j]) not in penuh and w0[j] > 0]
        tot = float(sum(w0[j] for j in bebas)) or 1.0
        j0 = next(j for j in range(len(kode)) if str(kode[j]) == p["kode"])
        terima = sorted(({"nama": str(nama[j]), "bobot": float(w0[j] / tot), "tambah": float(p["kelebihan"] * w0[j] / tot)} for j in bebas), key=lambda x: -x["bobot"])
        contoh = {"nama": p["nama"], "kanwil": p["kanwil"], "kelebihan": p["kelebihan"], "batas": float(cap[j0]), "baseline": float(base_k[j0]),
                  "gap_awal": float(gap * w0[j0]), "n_penerima": len(terima), "penerima": terima[:5], "sisa_bobot": float(sum(x["bobot"] for x in terima[5:]))}
    return {"acak": False, "gap": float(gap), "dipindah": pindah, "putaran": len(langkah),
            "tanpa_batas": {"n": int(tanpa.sum()), "kanwil": [{"kanwil": k, "n": n} for k, n in sorted(per_kw.items(), key=lambda x: -x[1])]},
            "terkunci": int(np.sum(terkunci)), "di_atas_potensi": {"n": len(lewat), "kelebihan": kelebihan},
            "persen_metode": float(max(0.0, 1 - kelebihan / gap)) if gap > 0 else 1.0, "n_kantor": int(len(kode)), "contoh": contoh}
