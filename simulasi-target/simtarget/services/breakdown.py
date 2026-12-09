"""Breakdown target nasional ke seluruh kantor cabang.

target_kantor = baseline_kantor + gap_nasional x bobot_gap_kantor, dengan
baseline_kantor = proyeksi nasional x porsi dasar kantor. Porsi dasar: porsi realisasi terakhir, porsi tren (forecast uji
greedy per kantor dibagi jumlahnya), atau MinT (services/mint.py); bawaan API "uji" memilih yang deviasi-error pembagiannya
paling kecil pada uji mundur. Pembulatan sisa terbesar
menjamin jumlah target kantor tepat sama dengan target nasional (gap habis terbagi).
"""
import numpy as np
import pandas as pd

from simtarget import config
from simtarget.infra import external_repo, kantor_repo
from simtarget.services import (allocation, bagi_segmen, iterasi_kanwil, jakon, rinci_kanwil, kantor_technical, kolam, lokal, mint, national,
                                segmen, skenario)

METODE = {
    "proporsional": "Gap dibagi sesuai porsi realisasi kantor.",
    "ruang": "Gap dibagi sesuai ruang naik program: JHT menurut TK JKK yang belum ikut JHT, "
             "JP menurut TK PU ber-JHT yang belum ikut JP. TK JKK dan iuran memakai porsi realisasi.",
    "campuran": "Rata-rata bobot proporsional dan bobot ruang (50:50).",
    "kanwil": "Dua tingkat: gap nasional dibagi ke kanwil menurut skenario terpilih (otomatis menurut uji mundur atau manual di "
              "halaman Kanwil), lalu ke kantor di dalam kanwil menurut porsi realisasi, dengan pemeriksaan potensi dari bawah.",
    "potensi_lokal": "Gap dibagi dengan bobot terbaik hasil backtest: sisa potensi kabupaten/kota (per kantor atau "
                     "per kanwil), potensi pekerja belum terlindungi provinsi (BPS), porsi x laju PDRB provinsi, campurannya, "
                     "atau tetap porsi bila tidak ada yang lebih tepat.",
}


def metode_aktif() -> dict:
    """Metode yang ditawarkan; potensi lokal hanya bila lapisan_lokal di config/app.json bernilai true."""
    return {k: v for k, v in METODE.items() if k != "potensi_lokal" or config.load().lapisan_lokal}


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
        if col is not None:  # isian manual lokal.csv didahulukan
            w = lok[col].reindex(df["kode"]).to_numpy()
            return allocation.bobot_normal(w), [f"Bobot dari lokal.csv kolom {col}."]
        u = lokal.uji(key)
        w, th = lokal.bobot(key, kantor_repo.tahun_akhir(key), u["terpilih"], pd.Index(df["kode"]))
        data = ", ".join(f"{k} {v}" for k, v in th.items())
        return w, [f"Bobot lokal terpilih dari backtest: {u.get('label', 'porsi realisasi')}" + (f" (data {data})." if data else ".")]
    raise ValueError(f"metode tidak dikenal: {metode}")


DASAR = {
    "porsi": "Baseline kantor = proyeksi nasional x porsi realisasi tahun terakhir.",
    "tren": "Baseline kantor = proyeksi uji greedy per kantor (2022 sampai tahun terakhir), diskalakan agar jumlahnya sama dengan proyeksi nasional.",
    "mint": "Baseline kantor = rekonsiliasi MinT: forecast nasional, kanwil, dan kantor digabung dengan bobot ketepatan masing-masing "
            "(Wickramasuriya, Athanasopoulos, Hyndman 2019), lalu disetarakan dengan proyeksi nasional.",
    "uji": "Dasar baseline dipilih uji mundur: porsi realisasi, porsi tren, atau MinT, mana yang deviasi-error pembagiannya paling kecil.",
}


def _porsi_dasar(key, dasar, kode, tahun, rumus_k, porsi) -> tuple[str, np.ndarray]:
    if dasar == "uji":
        dasar = mint.uji(key)["terbaik"]
    if dasar == "tren":
        return dasar, kantor_technical.porsi_tren(key, kode, tahun, rumus_k)
    if dasar == "mint":
        return dasar, mint.porsi(key, kode, tahun)
    return dasar, porsi


def _riwayat(key, kode):
    p = kantor_repo.panel(key).reindex(kode).fillna(0.0)
    return [int(c) for c in p.columns], p.to_numpy().tolist()


def hitung(key: str, metode: str = "proporsional", lapisan: str = "teknikal", override: dict | None = None,
           dasar: str = "tren", tahun: int | None = None, model_n: str | None = None, rumus_k: str | None = None,
           kunci: dict | None = None, skenario_kw: str | None = None) -> dict:
    tahun = national.tahun_sah(tahun)
    kunci = kunci or {}
    g = national.gap(key, override, tahun, model_n, kunci)
    base_n = g["makro"] if lapisan == "makro" and g["makro"] is not None else g["teknikal"]
    gj = national.gap("jakon", override, tahun) if key == "tk_jkk" else None
    dasar_n = {key: base_n, **({"jakon": gj["makro"] if lapisan == "makro" and gj["makro"] is not None else gj["teknikal"]} if gj else {})}
    rc = national.rencana(override, tahun, kunci, dasar_n)
    sg = rc["program"][key]
    sg["catatan"] = sg["catatan"] + rc["catatan"]
    target_n = sg["target"]
    df = kantor_repo.per_kantor().sort_values("kode").reset_index(drop=True)
    porsi = allocation.bobot_normal(df[key].to_numpy())
    w, notes = (porsi, []) if metode == "kanwil" else _bobot(df, key, metode)
    kt = kantor_technical.jalankan(key, tahun, rumus_k).reindex(df["kode"])
    dasar_pilihan = dasar
    dasar, dasar_porsi = _porsi_dasar(key, dasar, df["kode"], tahun, rumus_k, porsi)
    total = int(sum(round(b["target"]) for b in sg["segmen"]))
    jk = jakon.bagi(pd.Index(df["kode"]), df[key].to_numpy(), lapisan, override, tahun,
                    rc["program"]["jakon"]["target"], rc["program"]["jakon"]["segmen"][0]) if key == "tk_jkk" else None
    tj = np.zeros(len(df)) if jk is None else jk["target"]
    pos = {k: i for i, k in enumerate(df["kode"])}
    kk = {pos[k]: float(v) - tj[pos[k]] for k, v in (kunci.get("kantor") or {}).items() if k in pos and v is not None}
    real = segmen.panel(key, kantor_repo.tahun_akhir(key)).reindex(df["kode"]).fillna(0.0).to_numpy(float)
    real_lalu = segmen.panel(key, kantor_repo.tahun_akhir(key) - 1).reindex(df["kode"]).fillna(0.0).to_numpy(float)
    bagi = lambda ww: bagi_segmen.bagi(real, base_n * dasar_porsi, ww, np.array([b["baseline"] for b in sg["segmen"]]),
                                       np.array([b["target"] for b in sg["segmen"]]), kk)
    if metode == "kanwil":
        bs, sk, w = iterasi_kanwil.dua_tingkat(key, kantor_repo.tahun_akhir(key), pd.Index(df["kode"]), df["nama"], base_n * dasar_porsi,
                                            target_n - base_n, skenario_kw, bagi, tahun)
        it = sk["iterasi"]
        pindah = f"{sum(x['dalam_kanwil'] + x['antar_kanwil'] for x in it):,.0f}".replace(",", ".")
        cek = (f"Pemeriksaan potensi dari bawah: {len(it)} putaran, {sum(len(x['penuh']) for x in it)} penahanan kantor, {pindah} dipindah "
               "sampai tidak ada kantor yang melewati potensinya." if it else "Pemeriksaan potensi dari bawah: tidak ada kantor yang melewati potensinya, 0 putaran.")
        notes = [f"Skenario kanwil: {sk['label']} ({'dipilih manual' if sk['mode'] == 'manual' else 'terbaik menurut uji mundur'}).", cek]
    else:
        bs, sk = bagi(w), None
    base_k, target_k = bs["baseline"].sum(axis=1), bs["target"].sum(axis=1)
    kode_s = [b["kode"] for b in sg["segmen"]]
    for j, b in enumerate(sg["segmen"]):
        b.update(jumlah_kantor=int(bs["target"][:, j].sum()), baseline_kantor=int(bs["baseline"][:, j].sum()))
    tahun_r, hist = _riwayat(key, df["kode"])
    df = df.assign(porsi=porsi, bobot_gap=w, baseline=base_k, target=target_k, alokasi_gap=target_k - base_k,
                   riwayat=hist, model=kt["model"].fillna("nol").to_numpy(), mape=kt["mape"].to_numpy(),
                   lolos=kt["lolos"].fillna(False).to_numpy(),
                   proyeksi_kantor=kt["proyeksi"].to_numpy(), porsi_dasar=dasar_porsi, dikunci=bs["terkunci"],
                   segmen=[dict(zip(kode_s, map(int, t))) for t in bs["target"]],
                   segmen_mentah=[dict(zip(kode_s, map(float, t))) for t in bs["mentah"]],
                   segmen_baseline=[dict(zip(kode_s, map(int, t))) for t in bs["baseline"]],
                   segmen_real=[dict(zip(kode_s, map(float, t))) for t in real],
                   segmen_lalu=[dict(zip(kode_s, map(float, t))) for t in real_lalu])
    kl = kolam.ringkas(key, pd.Index(df["kode"]), df[key])
    df = df.assign(kolam=None if kl is None else kl["kolam"].round().to_numpy())
    df = df.assign(target_jakon=0 if jk is None else jk["target"], baseline_jakon=0 if jk is None else jk["baseline"])
    df = df.assign(target_total=df["target"] + df["target_jakon"])
    rows = df[["kode", "nama", "kanwil", "kelas", key, "porsi", "bobot_gap", "baseline", "alokasi_gap", "target",
               "riwayat", "model", "mape", "lolos", "proyeksi_kantor", "porsi_dasar", "kolam",
               "target_jakon", "baseline_jakon", "target_total", "dikunci", "segmen", "segmen_mentah", "segmen_baseline",
               "segmen_real", "segmen_lalu"]]
    rows = rows.rename(columns={key: "realisasi"})
    kanwil = rows.groupby("kanwil")[["realisasi", "porsi", "baseline", "alokasi_gap", "target",
                                     "target_jakon", "baseline_jakon", "target_total", "dikunci"]].sum()
    kanwil["kolam"] = None if kl is None else rows.groupby("kanwil")["kolam"].sum()
    kanwil = kanwil.reset_index()
    notes += sg["catatan"] + ([f"{bs['negatif']} kantor bertarget negatif karena kunci kantor lain terlalu besar."] if bs["negatif"] else [])
    if g["target"] is None and all(not b["kunci"] for b in sg["segmen"]):
        notes.append("Belum ada target nasional untuk indikator ini; target kantor = baseline. Isi target di halaman Target Nasional.")
    if lapisan == "makro" and g["makro"] is None:
        notes.append("Proyeksi makro belum tersedia; baseline memakai proyeksi teknikal.")
    if sk:
        sk["rinci"] = rinci_kanwil.rinci(key, rows)
    return {
        "indikator": key,
        "metode": metode,
        "metode_label": METODE[metode],
        "dasar": dasar,
        "dasar_label": (DASAR["uji"] + " Terpilih: " if dasar_pilihan == "uji" else "") + DASAR[dasar],
        "dasar_pilihan": dasar_pilihan, "uji_dasar": mint.uji(key),
        "tahun_riwayat": tahun_r,
        "uji_kantor": kantor_technical.ringkasan(key, tahun),
        "uji_lokal": {**lokal.uji(key), "sumber": external_repo.provinsi_sumber()} if config.load().lapisan_lokal else None,
        "lapisan": lapisan if (lapisan != "makro" or g["makro"] is not None) else "teknikal",
        "tahun": tahun,
        "tahun_pilihan": [config.load().tahun_target, config.load().tahun_maks],
        "tahun_realisasi": kantor_repo.tahun_akhir(key),
        "nasional": {"target": target_n, "baseline": base_n, "gap": target_n - base_n},
        "segmen": {**sg, "kunci_kantor": {k: v for k, v in (kunci.get("kantor") or {}).items() if k in pos}},
        "tk_total": rc["tk_total"],
        "jakon": None if jk is None else {"target": jk["target_n"], "baseline": jk["baseline_n"], "dasar": jk["dasar"], "kunci": jk["kunci"],
                                          "sumber": jk["sumber"], "ick": jk["ick"],
                                          "target_total": target_n + jk["target_n"], "jumlah_total": int(df["target_total"].sum())},
        "cek": {
            "jumlah_target": int(target_k.sum()), "target_bulat": total,
            "jumlah_gap": int((target_k - base_k).sum()), "seimbang": int(target_k.sum()) == total,
        },
        "kantor": rows.to_dict("records"),
        "kanwil": kanwil.to_dict("records"), "skenario_kanwil": sk,
        "catatan": notes,
        "sumber_kolam": None if kl is None else external_repo.SUMBER_KOLAM,
        "model_nasional": skenario.proyeksi(key, model_n)[1], "rumus_kantor": rumus_k or "terpilih",
        "pilihan_model": skenario.KODE, "pilihan_rumus": kantor_technical.RUMUS,
        "sumber_porsi": kantor_repo.ringkasan(),
    }
