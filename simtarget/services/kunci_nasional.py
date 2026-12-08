"""Kunci target nasional bertingkat (soft-lock): TK aktif total (KPJ) -> program -> segmen.

Izza 8 Des 2026: kunci dipasang di tingkat nasional, lalu breakdown dan animasi mengikuti. Bila TK total dikunci,
komposisi yang tidak diisi menyesuaikan otomatis. Aturan per sel (program, segmen):
- isian pengguna (angka) selalu dipakai; null berarti dilepas;
- tidak disebut: ikut ICK di tahun ICK, kecuali induknya diisi pengguna, maka dilepas supaya bisa menyesuaikan.
Anak TK total = segmen TK JKK non-Jakon (PPU, PBPU, PMI) dan Jakon. Bila TK total dikunci, anak yang dilepas berbagi
sisa (TK total - anak dikunci) menurut komposisi acuan: angka ICK di tahun ICK, proyeksi di tahun lain. JHT dan JP
adalah bagian dari TK total: bila totalnya tidak diisi tetapi TK total diisi, total program = TK total x komposisi
acuan program terhadap TK total (ICK di tahun ICK, proyeksi di tahun lain). Tanpa total, sel
yang dilepas memakai proyeksinya sendiri. Iuran berdiri sendiri. Kunci lama tk_jkk._total (non-Jakon) tetap dibaca.
"""
from numbers import Number

import numpy as np

from simtarget.services import segmen

TK, T = "tk_total", segmen.TOTAL
NAMA_JAKON = "Jasa Konstruksi (Jakon)"


def _angka(v) -> bool:
    return isinstance(v, Number) and not isinstance(v, bool)


def dari_override(kunci: dict | None, override: dict | None) -> dict:
    """Isian target lama per indikator (parameter target) dibaca sebagai kunci total program bila belum dikunci."""
    k = {a: dict(b) if isinstance(b, dict) else b for a, b in (kunci or {}).items()}
    for key, v in (override or {}).items():
        if v is None:
            continue
        sel = "Jakon" if key == "jakon" else T
        k.setdefault(key, {}).setdefault(sel, float(v))
    return k


def _sel(key: str, base: float, tahun: int) -> tuple[list[str], dict, dict, dict]:
    if key == "jakon":
        return ["Jakon"], {"Jakon": base}, segmen._ick("jakon", tahun), {"porsi": {"Jakon": 1.0}, "cara": "-", "galat": None}
    ps = segmen.porsi(key, tahun)
    seg = segmen.PROGRAM[key]
    return seg, {s: base * ps["porsi"].get(s, 0.0) for s in seg}, segmen._ick(key, tahun), ps


def _awal(u: dict, key: str, s: str, ick: dict, induk_diisi: bool):
    uk = u.get(key) or {}
    if s in uk:
        return (float(uk[s]), "isian") if _angka(uk[s]) else (None, None)
    if induk_diisi or ick.get(s) is None:
        return None, None
    return ick[s], "ICK"


def _bagi(sel: dict, proy: dict, total: float | None, sumber_sisa: str, catatan: list, acuan: dict | None = None) -> None:
    """Isi sel yang dilepas: berbagi sisa total menurut acuan (ICK atau proyeksi), atau proyeksinya sendiri bila
    total tidak ada."""
    lepas = [c for c, (v, _) in sel.items() if v is None]
    if total is not None and lepas:
        sisa = total - sum(v for v, _ in sel.values() if v is not None)
        b = np.array([(acuan or proy).get(c, proy[c]) or proy[c] for c in lepas])
        b = b / b.sum() if b.sum() > 0 else np.full(len(lepas), 1 / len(lepas))
        for c, w in zip(lepas, b):
            sel[c] = (sisa * w, sumber_sisa)
        if sisa < 0:
            catatan.append(f"Kunci anak melebihi totalnya ({sumber_sisa}): ada bagian bertarget negatif. Periksa isian kunci.")
        return
    if total is not None and abs(total - sum(v for v, _ in sel.values())) > 0.5:
        catatan.append(f"Semua bagian dikunci, jadi total = jumlah bagiannya; isian total diabaikan ({sumber_sisa}).")
    for c in lepas:
        sel[c] = (proy[c], "proyeksi")


def _bulat(sel: dict) -> None:
    """Pembulatan sisa terbesar (Hamilton) agar jumlah sel = pembulatan jumlahnya: TK total 70.000.000 tetap utuh."""
    kunci = list(sel)
    v = np.array([sel[c][0] for c in kunci], dtype=float)
    if not np.all(np.isfinite(v)):
        return
    lantai = np.floor(v)
    sisa = int(round(v.sum() - lantai.sum()))
    for i in np.argsort(-(v - lantai))[:max(sisa, 0)]:
        lantai[i] += 1
    for c, x in zip(kunci, lantai):
        sel[c] = (float(x), sel[c][1])


def _program(key, seg, proy, ick, ps, sel, base, total, sumber_total) -> dict:
    nama = {"Jakon": NAMA_JAKON, **segmen.NAMA}
    baris = [{"kode": s, "nama": nama.get(s, s), "target": float(sel[s][0]), "baseline": proy[s],
              "kunci": sel[s][1] in ("isian", "ICK"), "ick": ick.get(s), "sumber": sel[s][1], "porsi": ps["porsi"].get(s, 0.0)}
             for s in seg]
    return {"segmen": baris, "target": sum(b["target"] for b in baris), "baseline": base, "total_kunci": total,
            "sumber_total": sumber_total, "porsi_cara": ps["cara"], "porsi_galat": ps["galat"],
            "ada_kunci": total is not None or any(b["kunci"] for b in baris), "catatan": []}


def selesaikan(kunci: dict | None, tahun: int, proy: dict[str, float]) -> dict:
    """Target semua program dan segmen untuk satu tahun. proy: proyeksi nasional per indikator (orang atau rupiah)."""
    u, catatan, prog = kunci or {}, [], {}
    t_isi = (u.get(TK) or {}).get(T)
    t_on, k_isi = _angka(t_isi), (u.get("tk_jkk") or {}).get(T)
    k_on = _angka(k_isi)
    info = {key: _sel(key, proy[key], tahun) for key in ("tk_jkk", "jakon")}
    sel = {(key, s): _awal(u, key, s, info[key][2], t_on or (k_on and key == "tk_jkk")) for key in info for s in info[key][0]}
    p_sel = {(key, s): info[key][1][s] for key in info for s in info[key][0]}
    a_sel = {(key, s): info[key][2].get(s) or p_sel[(key, s)] for key in info for s in info[key][0]}
    if k_on:
        jkk = {c: v for c, v in sel.items() if c[0] == "tk_jkk"}
        _bagi(jkk, p_sel, float(k_isi), "bagian total TK JKK non-Jakon", catatan, a_sel)
        sel.update(jkk)
        if sel[("jakon", "Jakon")][0] is None and t_on:
            sel[("jakon", "Jakon")] = (float(t_isi) - float(k_isi), "bagian TK total dikunci")
    _bagi(sel, p_sel, float(t_isi) if t_on and not k_on else None, "bagian TK total dikunci", catatan, a_sel)
    _bulat(sel)
    for key in info:
        seg, p, ick, ps = info[key]
        prog[key] = _program(key, seg, p, ick, ps, {s: sel[(key, s)] for s in seg}, proy[key],
                             float(k_isi) if key == "tk_jkk" and k_on else None, "isian" if key == "tk_jkk" and k_on else None)
        prog[key]["ada_kunci"] = prog[key]["ada_kunci"] or t_on
    t_final = prog["tk_jkk"]["target"] + prog["jakon"]["target"]
    p_tk = proy["tk_jkk"] + proy["jakon"]
    ick_tk = segmen._ick("tk_jkk", tahun), segmen._ick("jakon", tahun)
    a_tk = sum(ick_tk[0].values()) + sum(ick_tk[1].values()) if all(ick_tk) else None
    for key in ("tk_jht", "tk_jp", "iuran"):
        p_isi = (u.get(key) or {}).get(T)
        if _angka(p_isi):
            total, sumber = float(p_isi), "isian"
        seg, p, ick, ps = _sel(key, proy[key], tahun)
        if not _angka(p_isi) and t_on and key != "iuran" and p_tk > 0:
            komp = sum(ick.values()) / a_tk if a_tk and ick else proy[key] / p_tk
            total, sumber = t_final * komp, "komposisi TK total"
        elif not _angka(p_isi):
            total, sumber = None, None
        s_sel = {s: _awal(u, key, s, ick, total is not None) for s in seg}
        _bagi(s_sel, p, total, "bagian total program", catatan, {c: v for c, v in ick.items() if v})
        if key != "iuran":
            _bulat(s_sel)
        prog[key] = _program(key, seg, p, ick, ps, s_sel, proy[key], total, sumber)
    tk = {"nama": "TK aktif total (KPJ)", "target": t_final, "baseline": p_tk, "kunci": t_on, "isian": t_isi if t_on else None,
          "ick": a_tk,
          "ada_kunci": t_on or prog["tk_jkk"]["ada_kunci"] or prog["jakon"]["ada_kunci"]}
    return {"tk_total": tk, "program": prog, "catatan": catatan}
