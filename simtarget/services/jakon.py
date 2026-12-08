"""Bagian Jakon dari target TK aktif KPJ, dibagi ke kantor supaya yang terbagi adalah total P1.1 ((angka target) di ICK 2027).

File kantor tidak memuat peserta Jasa Konstruksi, jadi Jakon tidak punya realisasi atau ramalan per kantor. Target dan
proyeksi Jakon nasional dibagi menurut porsi potensi Jakon kabupaten/kota yang dilayani kantor (kolom POT_JAKON sheet
potensi). Bila sheet potensi tidak ada, dipakai porsi realisasi TK JKK non-Jakon. Pembulatan sisa terbesar menjaga
jumlahnya tepat sama dengan target Jakon nasional.
"""
import numpy as np
import pandas as pd

from simtarget.infra import external_repo
from simtarget.services import allocation, national

DASAR_POTENSI = "porsi potensi Jakon kabupaten/kota yang dilayani kantor (sheet potensi)"
DASAR_PORSI = "porsi realisasi TK JKK non-Jakon (sheet potensi tidak tersedia)"


def bobot(kode: pd.Index, cadangan: np.ndarray) -> tuple[np.ndarray, str]:
    """Bobot Jakon per kantor dan keterangannya."""
    try:
        w = external_repo.kolam()["jakon"].reindex(kode).fillna(0.0).to_numpy(float)
    except (FileNotFoundError, KeyError):
        w = np.zeros(len(kode))
    if w.sum() > 0:
        return allocation.bobot_normal(w), DASAR_POTENSI
    return allocation.bobot_normal(cadangan), DASAR_PORSI


def bagi(kode: pd.Index, cadangan: np.ndarray, lapisan: str, override: dict | None, tahun: int, kunci="ick",
         sel: dict | None = None) -> dict:
    """Target dan baseline Jakon per kantor serta angka nasionalnya. kunci: "ick" (bawaan: ICK atau isian target),
    angka (target hasil kunci nasional, services/kunci_nasional.py), atau None (dilepas: target = proyeksi Jakon).
    sel: baris Jakon dari kunci nasional (status dikunci dan sumbernya) bila ada."""
    g = national.gap("jakon", override, tahun)
    base = g["makro"] if lapisan == "makro" and g["makro"] is not None else g["teknikal"]
    if kunci == "ick":
        target = g["target"] if g["target"] is not None else base
    else:
        target = base if kunci is None else float(kunci)
    w, dasar = bobot(kode, cadangan)
    return {
        "bobot": w, "dasar": dasar, "target_n": target, "baseline_n": base, "ick": g["target"],
        "kunci": sel["kunci"] if sel else kunci is not None and (kunci != "ick" or g["target"] is not None),
        "sumber": sel["sumber"] if sel else None,
        "target": allocation.bulatkan(target * w, int(round(target))),
        "baseline": allocation.bulatkan(base * w, int(round(base))),
    }
