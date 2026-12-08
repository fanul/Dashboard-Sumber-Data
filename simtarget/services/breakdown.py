"""Breakdown target nasional ke seluruh kantor cabang.

target_kantor = baseline_kantor + gap_nasional x bobot_gap_kantor, dengan
baseline_kantor = proyeksi nasional x porsi realisasi kantor. Pembulatan sisa terbesar
menjamin jumlah target kantor tepat sama dengan target nasional (gap habis terbagi).
"""
import numpy as np

from simtarget import config
from simtarget.infra import external_repo, kantor_repo
from simtarget.services import allocation, national

METODE = {
    "proporsional": "Gap dibagi sesuai porsi realisasi kantor.",
    "ruang": "Gap dibagi sesuai ruang naik program: JHT menurut TK JKK yang belum ikut JHT, "
             "JP menurut TK PU ber-JHT yang belum ikut JP. TK JKK dan iuran memakai porsi realisasi.",
    "campuran": "Rata-rata bobot proporsional dan bobot ruang (50:50).",
    "potensi_lokal": "Gap dibagi sesuai variabel potensi di data/eksternal/lokal.csv (misalnya pekerja belum terlindungi).",
}


def _ruang(df, key):
    if key == "tk_jht":
        return (df["tk_jkk"] - df["tk_jht"]).to_numpy()
    if key == "tk_jp":
        return (df["tk_jht_pu"] - df["tk_jp"]).to_numpy()
    return df[key].to_numpy()


def _bobot(df, key, metode) -> tuple[np.ndarray, list[str]]:
    porsi = allocation.bobot_normal(df[key].to_numpy())
    if metode == "proporsional":
        return porsi, []
    if metode in ("ruang", "campuran"):
        r = allocation.bobot_normal(_ruang(df, key))
        note = [] if key in ("tk_jht", "tk_jp") else ["Indikator ini belum punya ukuran ruang; dipakai porsi realisasi."]
        return (r if metode == "ruang" else allocation.bobot_normal(porsi + r)), note
    if metode == "potensi_lokal":
        lok = external_repo.lokal()
        col = next((c for c in (f"potensi_{key}", "potensi") if c in lok.columns), None)
        if col is None:
            return porsi, ["Belum ada variabel potensi di lokal.csv; dipakai porsi realisasi."]
        w = lok[col].reindex(df["kode"]).to_numpy()
        miss = int(np.isnan(w).sum())
        note = [f"{miss} kantor tanpa nilai potensi diberi bobot 0."] if miss else []
        return allocation.bobot_normal(w), note
    raise ValueError(f"metode tidak dikenal: {metode}")


def hitung(key: str, metode: str = "proporsional", lapisan: str = "teknikal", override: dict | None = None) -> dict:
    g = national.gap(key, override)
    base_n = g["makro"] if lapisan == "makro" and g["makro"] is not None else g["teknikal"]
    target_n = g["target"] if g["target"] is not None else base_n
    df = kantor_repo.per_kantor().sort_values("kode").reset_index(drop=True)
    porsi = allocation.bobot_normal(df[key].to_numpy())
    w, notes = _bobot(df, key, metode)
    total = int(round(target_n))
    base_k = allocation.bulatkan(base_n * porsi, int(round(base_n)))
    target_k = allocation.bulatkan(base_n * porsi + (target_n - base_n) * w, total)
    df = df.assign(porsi=porsi, bobot_gap=w, baseline=base_k, target=target_k, alokasi_gap=target_k - base_k)
    rows = df[["kode", "nama", "kanwil", "kelas", key, "porsi", "bobot_gap", "baseline", "alokasi_gap", "target"]]
    rows = rows.rename(columns={key: "realisasi"})
    kanwil = rows.groupby("kanwil")[["realisasi", "porsi", "baseline", "alokasi_gap", "target"]].sum().reset_index()
    if g["target"] is None:
        notes.append("Belum ada target nasional untuk indikator ini; target kantor = baseline. Isi target di halaman Target Nasional.")
    if lapisan == "makro" and g["makro"] is None:
        notes.append("Proyeksi makro belum tersedia; baseline memakai proyeksi teknikal.")
    return {
        "indikator": key,
        "metode": metode,
        "metode_label": METODE[metode],
        "lapisan": lapisan if (lapisan != "makro" or g["makro"] is not None) else "teknikal",
        "tahun": config.load().tahun_target,
        "nasional": {"target": target_n, "baseline": base_n, "gap": target_n - base_n},
        "cek": {
            "jumlah_target": int(target_k.sum()), "target_bulat": total,
            "jumlah_gap": int((target_k - base_k).sum()), "seimbang": int(target_k.sum()) == total,
        },
        "kantor": rows.to_dict("records"),
        "kanwil": kanwil.to_dict("records"),
        "catatan": notes,
        "sumber_porsi": kantor_repo.ringkasan(),
    }
