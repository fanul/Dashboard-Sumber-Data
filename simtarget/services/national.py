"""Halaman Target Nasional: riwayat, proyeksi teknikal dan makro, target ICK, dan gap."""
from simtarget import config
from simtarget.infra import seed_repo
from simtarget.services import macro, technical


def target(key: str, override: dict | None = None) -> float | None:
    """Target nasional tahun target: dari ICK, atau isian pengguna (misalnya target iuran RKAT)."""
    if override and override.get(key) is not None:
        return float(override[key])
    return seed_repo.ick()["target"][key]["nilai"]


def gap(key: str, override: dict | None = None) -> dict:
    t = target(key, override)
    tahun = config.load().tahun_target
    base = technical.proyeksi(key).at(tahun)
    mk = macro.jalankan()
    mp = (mk.get("hasil", {}).get(key, {}) or {}).get("proyeksi")
    makro_v = mp["nilai"][mp["tahun"].index(tahun)] if mp else None
    return {
        "target": t,
        "teknikal": base,
        "gap_teknikal": None if t is None else t - base,
        "makro": makro_v,
        "gap_makro": None if (t is None or makro_v is None) else t - makro_v,
    }


def payload(override: dict | None = None) -> dict:
    cfg = config.load()
    tek = technical.jalankan()
    ick = seed_repo.ick()
    indikator = []
    for key in config.INDIKATOR:
        h = tek["hasil"][key]
        s = h["seri"]
        indikator.append({
            "key": key,
            "nama": s.nama,
            "satuan": s.satuan,
            "riwayat": {"tahun": s.tahun, "nilai": s.nilai, "sumber": s.sumber},
            "uji": [x.to_dict() for x in h["langkah"]],
            "proyeksi": h["proyeksi"].to_dict(),
            "ick": ick["target"][key],
            "gap": gap(key, override),
        })
    return {
        "tahun_target": cfg.tahun_target,
        "aturan_uji": cfg.uji.__dict__,
        "indikator": indikator,
        "rekonsiliasi": tek["rekonsiliasi"],
        "paket": technical.komposisi_paket(cfg.tahun_target),
        "makro": macro.jalankan(),
        "catatan": seed_repo.catatan_nasional(),
        "sumber_ick": ick["sumber"],
    }
