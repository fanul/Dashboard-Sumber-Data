"""Analisa cabang dengan kerangka lima lapis (ALCT) dari chat Gemini, hanya dari data yang benar-benar ada di repo.

Lapis dari kiri (substrat) ke kanan (hasil): L1 demografi dan makro, L2 regulasi dan penegakan, L3 kanal dan sistem,
L4 literasi dan kemauan bayar, L5 kepesertaan aktif dan retensi. Kapasitas sistem ditentukan lapis terlemah (hukum minimum
Liebig). Yang bisa diukur per kantor hanya L1 (kolam potensi, kemiskinan pasar kerja provinsi) dan L5 (aktif, keluar,
peserta baru). L2 sampai L4 tidak punya data per kantor; efek gabungan L3 dan L4 terlihat pada laju peserta baru.

Per kantor dan segmen (PU = PPU, BPU = PBPU; kolam potensi tidak ada untuk PMI) dihitung:
cakupan = aktif / kolam, churn = keluar tahun terakhir / aktif tahun sebelumnya, akuisisi = peserta baru / kolam, dengan
peserta baru = aktif - aktif tahun sebelumnya + keluar. Kolam tetap per kantor: kolam Jabodetabek bersama sudah diuji dan
ditolak (lihat learning kolam), kantor yang aktifnya melebihi kolam ditandai DATA. Ambang memakai persentil data sendiri per segmen, bukan angka karangan.
Lapis terikat dipilih berurutan: L1 bila target tahun depan melebihi ruang (kolam - aktif); L5 bila churn di atas
persentil 75 segmen; L3/L4 bila akuisisi di bawah persentil 25; selain itu tumbuh wajar.
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from simtarget.infra import external_repo, kantor_repo
from simtarget.services import analisa_kantor, breakdown

SEG = {"PU": "PPU", "BPU": "PBPU"}
LAPIS = {"L1": "L1 Demografi dan makro", "L5": "L5 Retensi", "L34": "L3/L4 Kanal dan literasi", "OK": "Tidak ada lapis yang mengikat", "DATA": "Data kolam perlu dikoreksi"}
TAK_TERSEDIA = [
    "L2 penegakan hukum dan sanksi: tidak ada data per kantor atau provinsi (jumlah inspeksi, Perda, subsidi iuran Pemda).",
    "L3 kanal: jumlah agen Perisai, pengguna JMO, kepesertaan auto-debit per kantor tidak ada di data internal yang diberikan.",
    "L4 literasi dan kemauan bayar: tidak ada survei per daerah; hanya bisa diamati lewat laju peserta baru dan churn.",
    "Alasan peserta keluar (PHK, pindah, tidak mampu bayar, lupa bayar): kolom keluar tidak memuat sebabnya.",
    "Pendapatan pekerja informal per provinsi (BPS): tabel gagal dimuat oleh situs BPS, tidak diambil.",
    "Kemiskinan dan PHK per provinsi: hanya angka nasional dan media, tabel BPS provinsi tidak berhasil dibaca; tidak dipakai.",
    "Angka simulasi Gemini (43 juta aktif, 12 sampai 15 tahun menuju universal, plafon retensi 55 sampai 58 persen) adalah asumsi di chat itu, tidak diverifikasi.",
]


def _provinsi_kantor() -> pd.DataFrame:
    p = external_repo.provinsi()
    last = p.sort_values("tahun").groupby(["provinsi", "variabel"]).tail(1).pivot(index="provinsi", columns="variabel", values="nilai")
    out = external_repo.kantor_provinsi().rename("provinsi").to_frame().join(last, on="provinsi")
    out["rasio_upah_ump"] = out["upah_buruh"] / out["ump"]
    return out


def _blok(seg: str, tahun: int, target: pd.Series) -> pd.DataFrame:
    a = kantor_repo.panel_segmen("tk_jkk", "aktif").xs(seg, level=1)
    x = kantor_repo.panel_segmen("tk_jkk", "keluar").xs(seg, level=1)
    k = external_repo.kolam()
    kol = k["pu" if seg == "PU" else "bpu"]
    d = pd.DataFrame({"aktif": a[tahun], "aktif_lalu": a[tahun - 1], "keluar": x[tahun]}).fillna(0.0)
    d["kolam"] = kol.reindex(d.index)
    d["baru"] = (d["aktif"] - d["aktif_lalu"] + d["keluar"]).clip(lower=0)
    d["target"] = target.reindex(d.index)
    d["cakupan"] = d["aktif"] / d["kolam"].replace(0, np.nan)
    d["ruang"] = d["kolam"] - d["aktif"]
    d["churn"] = d["keluar"] / d["aktif_lalu"].replace(0, np.nan)
    d["akuisisi"] = d["baru"] / d["kolam"].replace(0, np.nan)
    return d


def _diagnosa(d: pd.DataFrame) -> pd.DataFrame:
    ok = d[(d["aktif_lalu"] > 0) & (d["kolam"] > 0) & (d["cakupan"] <= 1)]
    hi, lo = ok["churn"].quantile(.75), ok["akuisisi"].quantile(.25)
    med_c, med_a = ok["churn"].median(), ok["akuisisi"].median()
    d = d.assign(net_perlu=d["target"] - d["aktif"])
    d["lapis"] = "OK"
    d.loc[d["akuisisi"] < lo, "lapis"] = "L34"
    d.loc[d["churn"] > hi, "lapis"] = "L5"
    d.loc[d["net_perlu"] > d["ruang"].clip(lower=0), "lapis"] = "L1"
    d.loc[d["kolam"].isna() | (d["kolam"] <= 0) | (d["cakupan"] > 1), "lapis"] = "DATA"
    d["gain_retensi"] = ((d["churn"] - med_c).clip(lower=0) * d["aktif"]).fillna(0)
    d["gain_akuisisi"] = ((med_a - d["akuisisi"]).clip(lower=0) * d["kolam"]).fillna(0)
    d["gross_perlu"] = d["net_perlu"].clip(lower=0) + d["churn"].fillna(med_c) * d["aktif"]
    d["pengali_upaya"] = d["gross_perlu"] / d["baru"].replace(0, np.nan)
    d.attrs.update(ambang={"churn_tinggi": float(hi), "akuisisi_rendah": float(lo), "churn_median": float(med_c), "akuisisi_median": float(med_a), "kantor_dasar": int(len(ok))})
    return d


@lru_cache(maxsize=1)
def hitung() -> dict:
    ref = breakdown.hitung("tk_jkk", metode="kanwil", dasar="uji")
    th, kant = ref["tahun_realisasi"], ref["kantor"]
    kw = {r["kode"]: r["kanwil"] for r in kant}
    nama = {r["kode"]: r["nama"] for r in kant}
    ctx = _provinsi_kantor()
    rows, ambang = [], {}
    for seg, kode in SEG.items():
        tgt = pd.Series({r["kode"]: float(r["segmen"].get(kode, 0)) for r in kant})
        d = _diagnosa(_blok(seg, th, tgt))
        ambang[seg] = d.attrs["ambang"]
        for kd, r in d.iterrows():
            if r["aktif"] <= 0 and r["target"] <= 0:
                continue
            c = ctx.loc[kd] if kd in ctx.index else pd.Series(dtype=float)
            rows.append({"kode": kd, "nama": nama.get(kd, kd), "kanwil": kw.get(kd), "segmen": seg, "provinsi": c.get("provinsi"),
                         **{k: (None if pd.isna(r[k]) else float(r[k])) for k in ("aktif", "baru", "kolam", "cakupan", "ruang", "churn", "akuisisi", "target", "net_perlu", "gain_retensi", "gain_akuisisi", "gross_perlu", "pengali_upaya")},
                         "lapis": r["lapis"], "informal_pct": _f(c.get("informal_pct")), "tpt_pct": _f(c.get("tpt_pct")), "rasio_upah_ump": _f(c.get("rasio_upah_ump"))})
    df = pd.DataFrame(rows)
    ringkas = (df.groupby(["kanwil", "segmen", "lapis"]).size().unstack(fill_value=0).reset_index().to_dict("records"))
    nas = {s: {**_nasional(df[df["segmen"] == s]), "net_riwayat": _net(s)} for s in SEG}
    ringkas = analisa_kantor.ringkas(df, ref, {s: dict(v) for s, v in ambang.items()})
    harap = {k: float(sum(x[k] for x in ringkas.values())) for k in ("peluang_kini", "peluang_separuh", "peluang_utama", "peluang_semua")}
    return {"tahun_realisasi": th, "ringkas": ringkas, "harapan_tercapai": {**harap, "kantor": len(ringkas)}, "tahun_target": ref["tahun"], "lapis": LAPIS, "ambang": ambang, "nasional": nas, "kantor": rows, "kanwil": ringkas,
            "tak_tersedia": TAK_TERSEDIA, "sumber_provinsi": external_repo.provinsi_sumber()}


def _net(seg: str) -> dict:
    """Kenaikan bersih aktif nasional per tahun (data kantor, TK JKK)."""
    a = kantor_repo.panel_segmen("tk_jkk", "aktif").xs(seg, level=1).sum()
    return {str(int(y)): float(a[y] - a[y - 1]) for y in a.index if y - 1 in a.index}


def _f(v) -> float | None:
    return None if v is None or pd.isna(v) else float(v)


def _nasional(d: pd.DataFrame) -> dict:
    ok = d[d["lapis"] != "DATA"]
    return {"aktif": float(d["aktif"].sum()), "kolam": float(d["kolam"].sum()), "kantor": int(len(d)), "per_lapis": d["lapis"].value_counts().to_dict(),
            "gain_retensi": float(ok.loc[ok["lapis"] == "L5", "gain_retensi"].sum()), "gain_akuisisi": float(ok.loc[ok["lapis"] == "L34", "gain_akuisisi"].sum()),
            "net_perlu": float(d["net_perlu"].clip(lower=0).sum()),
            "baru": float(d["baru"].sum()), "gross_perlu": float(d["gross_perlu"].sum()), "churn_median": float(d["churn"].median())}
