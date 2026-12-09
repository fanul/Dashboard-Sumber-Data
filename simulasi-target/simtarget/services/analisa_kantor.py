"""Analisa unik tiap kantor untuk memperbesar peluang tercapai target (melengkapi services/analisa_layer.py).

Tiap kantor punya tuas sendiri dari angkanya: retensi (churn segmen diturunkan ke median segmen) dan akuisisi (peserta baru /
kolam dinaikkan ke median segmen), hanya untuk kantor yang kolamnya bisa dipercaya. Tuas utama = tuas lapis yang mengikat
kantor itu. Peluang tercapai dihitung ulang oleh Monte Carlo (services/monte_carlo.py, parameter geser) dengan hasil alami
kantor ditambah tuas: peluang_kini (tanpa tuas), peluang_separuh (separuh tuas utama, lebih realistis), peluang_utama (tuas utama saja), peluang_semua (semua tuas ke median).
Tuas adalah skenario "bila kantor mencapai median segmen", bukan ramalan bahwa upaya itu pasti berhasil.
"""
import pandas as pd

from simtarget.services import monte_carlo

NAMA = {"PU": "PPU", "BPU": "PBPU"}
_n = lambda v: f"{v:,.0f}".replace(",", ".")
_p = lambda v, d=0: f"{v * 100:.{d}f}%".replace(".", ",")


def tuas_kantor(rows: pd.DataFrame, ambang: dict) -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = {}
    for r in rows.itertuples():
        if r.lapis in ("DATA", "L1"):
            continue
        a = ambang[r.segmen]
        for jenis, gain, dari, ke, lap in (("retensi", r.gain_retensi, r.churn, a["churn_median"], "L5"), ("akuisisi", r.gain_akuisisi, r.akuisisi, a["akuisisi_median"], "L34")):
            if gain and gain > 0:
                out.setdefault(r.kode, []).append({"segmen": r.segmen, "jenis": jenis, "dari": float(dari), "ke": float(ke), "gain": float(gain), "utama": r.lapis == lap})
    return {k: sorted(v, key=lambda t: -t["gain"]) for k, v in out.items()}


def _kalimat(t: dict) -> str:
    if t["jenis"] == "retensi":
        return f"{NAMA[t['segmen']]}: turunkan churn dari {_p(t['dari'])} ke median segmen {_p(t['ke'])}, menahan sekitar {_n(t['gain'])} peserta."
    return f"{NAMA[t['segmen']]}: naikkan peserta baru dari {_p(t['dari'], 1)} ke median segmen {_p(t['ke'], 1)} dari kolam, menambah sekitar {_n(t['gain'])} peserta."


def _masalah(r) -> str | None:
    if r.lapis == "L1":
        return f"{NAMA[r.segmen]}: kenaikan yang dituntut {_n(r.net_perlu)} melebihi sisa kolam {_n(max(r.ruang, 0))}; periksa target atau kolam."
    if r.lapis == "DATA":
        return f"{NAMA[r.segmen]}: aktif melebihi kolam atau kolam kosong; koreksi data kolam sebelum didiagnosis."
    return None


def ringkas(df: pd.DataFrame, ref: dict, ambang: dict) -> dict[str, dict]:
    tuas = tuas_kantor(df, ambang)
    geser = {k: {"utama": sum(t["gain"] for t in v if t["utama"]), "semua": sum(t["gain"] for t in v)} for k, v in tuas.items()}
    for v in geser.values():
        v["separuh"] = v["utama"] / 2
    mc = {m["kode"]: m for m in monte_carlo.jalankan(ref, None, geser=geser)["kantor"]}
    kt = {r["kode"]: r for r in ref["kantor"]}
    out = {}
    for kode, m in mc.items():
        sub = df[df["kode"] == kode]
        t, tw = tuas.get(kode, []), kt[kode]
        pt = m["peluang_tuas"]
        out[kode] = {
            "target": float(tw["target"]), "alami_p50": m["alami_p50"], "kekurangan": float(tw["target"]) - m["alami_p50"],
            "peluang_kini": m["peluang"], "peluang_separuh": pt.get("separuh", m["peluang"]), "peluang_utama": pt.get("utama", m["peluang"]), "peluang_semua": pt.get("semua", m["peluang"]),
            "gain_utama": geser.get(kode, {}).get("utama", 0.0), "gain_semua": geser.get(kode, {}).get("semua", 0.0),
            "tuas": t, "rekomendasi": [_kalimat(x) for x in t[:3]] + [x for x in (_masalah(r) for r in sub.itertuples()) if x],
        }
    return out
