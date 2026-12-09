"""Target tiap kanwil untuk semua program (TK JKK, JHT, JP, dan iuran), untuk halaman dan animasi Kanwil.

Setiap program dihitung dengan breakdown dua tingkat yang sama (services/breakdown.py, metode kanwil) dan dijumlahkan per
kanwil dari target kantor; jadi tiap program punya skenario kanwil terbaiknya sendiri menurut uji mundur, kecuali
pengguna memilih satu skenario untuk semua. Jakon hanya ada pada TK total KPJ (tk_jkk) dan ikut di target_total. Setiap program wajib dibedah per segmen
(PPU, PBPU, PMI; JP hanya PPU karena data BPU dan PMI JP nol) dan tiap kanwil memuat segmennya.
"""
from simtarget import config
from simtarget.services import breakdown, observasi, uji_urutan_skala


def hitung(opsi: dict) -> dict:
    """opsi per indikator: argumen breakdown.hitung (sama dengan services/kantor_rinci.rinci)."""
    program, tahun = [], None
    for key in config.INDIKATOR:
        d = breakdown.hitung(key, **opsi[key])
        tahun, sk, s = d["tahun"], d["skenario_kanwil"], observasi.seri(key)
        kw = sorted(({"kanwil": r["kanwil"], "realisasi": float(r["realisasi"]), "baseline": float(r["baseline"]), "gap": float(r["alokasi_gap"]),
                      "target": float(r["target"]), "target_jakon": float(r["target_jakon"]), "baseline_jakon": float(r["baseline_jakon"]), "target_total": float(r["target_total"])}
                     for r in d["kanwil"] if r["realisasi"] > 0 or r["target"] > 0), key=lambda x: -x["target_total"])
        rc = {r["kanwil"]: r for r in (sk or {}).get("rinci", [])}
        for x in kw:
            x["segmen"] = [{k: v for k, v in b.items() if k in ("kode", "nama", "realisasi", "baseline", "target")} for b in rc.get(x["kanwil"], {}).get("segmen", [])]
        tot = {k: sum(x[k] for x in kw) for k in ("realisasi", "baseline", "gap", "target", "target_jakon", "target_total")}
        program.append({"key": key, "nama": s.nama, "satuan": s.satuan, "tahun_realisasi": d["tahun_realisasi"], "jakon": bool(d["jakon"]),
                        "skenario": {"dipakai": sk["dipakai"], "label": sk["label"], "mode": sk["mode"]} if sk else None,
                        "kanwil": kw, "total": tot, "nasional": d["nasional"], "segmen_nasional": [{"kode": b["kode"], "nama": b["nama"], "target": b["target"], "baseline": b["baseline"], "sumber": b["sumber"]} for b in d["segmen"]["segmen"]], "uji_urutan": uji_urutan_skala.uji(key)})
    return {"tahun": tahun, "program": program}
