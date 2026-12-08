"""Halaman Target Nasional: riwayat, proyeksi teknikal dan makro, target ICK, dan gap."""
from simtarget import config
from simtarget.infra import external_repo, seed_repo
from simtarget.services import kantor_technical, macro, observasi, skenario, technical


def tahun_sah(tahun: int | None) -> int:
    cfg = config.load()
    tahun = cfg.tahun_target if tahun is None else int(tahun)
    if not cfg.tahun_target <= tahun <= cfg.tahun_maks:
        raise ValueError(f"tahun simulasi harus {cfg.tahun_target} sampai {cfg.tahun_maks}")
    return tahun


def target(key: str, override: dict | None = None, tahun: int | None = None) -> float | None:
    """Target nasional: isian pengguna untuk tahun itu, atau ICK bila tahunnya tahun ICK (2027)."""
    if override and override.get(key) is not None:
        return float(override[key])
    ick = seed_repo.ick()
    return ick["target"][key]["nilai"] if tahun_sah(tahun) == ick["tahun"] else None


def gap(key: str, override: dict | None = None, tahun: int | None = None, model: str | None = None) -> dict:
    tahun = tahun_sah(tahun)
    t = target(key, override, tahun)
    base = skenario.proyeksi(key, model)[0].at(tahun)
    mk = macro.jalankan()
    mp = (mk.get("hasil", {}).get(key, {}) or {}).get("proyeksi")
    makro_v = mp["nilai"][mp["tahun"].index(tahun)] if mp and tahun in mp["tahun"] else None
    return {
        "target": t,
        "teknikal": base,
        "gap_teknikal": None if t is None else t - base,
        "makro": makro_v,
        "gap_makro": None if (t is None or makro_v is None) else t - makro_v,
    }


def _seri(t: dict[int, tuple[float, str]]) -> dict:
    th = sorted(t)
    return {"tahun": th, "nilai": [t[y][0] for y in th], "sumber": [t[y][1] for y in th]}


def target_seri(key: str) -> dict:
    """Target RKAT per tahun dari LPP, sebagai acuan tambahan di grafik."""
    return _seri(seed_repo.target_riwayat(key))


def ick_seri(key: str, ick: dict) -> dict:
    """Target ICK per tahun untuk grafik: penetapan DJSN tahun lalu, lalu ICK tahun ICK (basis KPJ)."""
    t = seed_repo.ick_riwayat(key)
    if ick["target"][key]["nilai"] is not None:
        t[ick["tahun"]] = (float(ick["target"][key]["nilai"]), f"ICK {ick['tahun']} basis KPJ: {ick['target'][key]['dasar']}")
    return _seri(t)


def total(override: dict | None = None, tahun: int | None = None) -> dict:
    """TK aktif total (dasar target KPJ ICK) = TK JKK non-Jakon + Jakon."""
    a, b = gap("tk_jkk", override, tahun), gap("jakon", override, tahun)
    ick = seed_repo.ick()
    t = ick["target_total"]["tk_aktif"]
    if a["target"] is not None and b["target"] is not None and (override or tahun_sah(tahun) != ick["tahun"]):
        nilai, dasar = a["target"] + b["target"], "jumlah target TK JKK non-Jakon dan Jakon"
    else:
        nilai, dasar = (t["nilai"], t["dasar"]) if tahun_sah(tahun) == ick["tahun"] else (None, "belum ada target")
    tek = a["teknikal"] + b["teknikal"]
    return {"nama": "TK aktif total (KPJ)", "target": nilai, "dasar": dasar, "teknikal": tek,
            "gap_teknikal": None if nilai is None else nilai - tek}


def payload(override: dict | None = None, tahun: int | None = None) -> dict:
    cfg = config.load()
    tahun = tahun_sah(tahun)
    tek = technical.jalankan()
    ick = seed_repo.ick()
    indikator = []
    for key in config.NASIONAL:
        h = tek["hasil"][key]
        s = h["seri"]
        indikator.append({
            "key": key,
            "nama": s.nama,
            "satuan": s.satuan,
            "riwayat": {"tahun": s.tahun, "nilai": s.nilai, "sumber": s.sumber},
            "uji": [x.to_dict() for x in h["langkah"]],
            "proyeksi": h["proyeksi"].to_dict(tahun),
            "kurva_s": h.get("kurva_s"),
            "ick": ick["target"][key],
            "target_seri": target_seri(key),
            "ick_seri": ick_seri(key, ick),
            "gap": gap(key, override, tahun),
            "kecocokan_kantor": observasi.kecocokan(key),
            "uji_kantor": kantor_technical.ringkasan(key, tahun) if key in config.INDIKATOR and cfg.kantor_xlsx.exists() else None,
        })
    return {
        "tahun_target": tahun,
        "tahun_ick": ick["tahun"],
        "tahun_pilihan": [cfg.tahun_target, cfg.tahun_maks],
        "aturan_uji": cfg.uji.__dict__,
        "indikator": indikator,
        "total": total(override, tahun),
        "rekonsiliasi": tek["rekonsiliasi"],
        "paket": technical.komposisi_paket(tahun),
        "peringatan": _peringatan(indikator, total(override, tahun), tahun),
        "makro": _makro_sampai(tahun),
        "catatan": seed_repo.catatan_nasional(),
        "sumber_ick": ick["sumber"],
    }


def _makro_sampai(tahun: int) -> dict:
    """Hasil lapisan makro dengan proyeksi dipotong sampai tahun simulasi."""
    mk = macro.jalankan()
    if mk.get("status") != "siap":
        return mk
    hasil = {}
    for k, h in mk["hasil"].items():
        h = dict(h)
        if h.get("proyeksi"):
            p = h["proyeksi"]
            n = sum(1 for t in p["tahun"] if t <= tahun)
            h["proyeksi"] = {**p, **{c: p[c][:n] for c in ("tahun", "nilai", "bawah", "atas")}} if n else None
            if not n or p["tahun"][n - 1] != tahun:
                h["catatan"] = f"Data makro baru tersedia sampai {h.get('tahun_data_akhir')}; proyeksi makro {tahun} belum bisa dibuat."
                h["proyeksi"] = None
        hasil[k] = h
    return {**mk, "hasil": hasil}


def _peringatan(indikator: list[dict], tot: dict, tahun: int) -> list[str]:
    """Proyeksi TK aktif tidak mungkin melebihi jumlah penduduk bekerja (BPS Sakernas, data terakhir)."""
    prov = external_repo.provinsi()
    out = []
    if tahun - config.load().tahun_target >= 5:
        out.append(f"Proyeksi {tahun} adalah ekstrapolasi tren {tahun - 2026} tahun dari data terakhir; "
                   "model statistik jangka pendek makin tidak pasti untuk horizon panjang. Baca sebagai skenario, bukan ramalan.")
    if prov.empty:
        return out
    b = prov[prov["variabel"] == "bekerja"]
    th = int(b["tahun"].max())
    kerja = float(b[b["tahun"] == th]["nilai"].sum())
    for nama, v in [(tot["nama"], tot["teknikal"])] + [(i["nama"], i["gap"]["teknikal"]) for i in indikator if i["satuan"] == "orang"]:
        if v and v > kerja:
            out.append(f"{nama} {tahun} ({_juta(v)} juta) melebihi seluruh penduduk bekerja {th} ({_juta(kerja)} juta, BPS Sakernas). "
                       "Tren pertumbuhan masa lalu tidak bisa diteruskan selama itu.")
    return out


def _juta(v: float) -> str:
    return f"{v / 1e6:,.1f}".replace(",", "X").replace(".", ",").replace("X", ".")
