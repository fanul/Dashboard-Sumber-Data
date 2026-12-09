"""Komposisi nasional per segmen dan per skala usaha untuk tiap program: realisasi tiap tahun (jumlah semua kantor)
dan target tahun simulasi.

Realisasi segmen dan skala dari data kantor query-impala (PU per skala_usaha 1 besar sampai 5 non ASN, BPU, PMI);
Jakon dari LPP karena data kantor tidak memuatnya. Target segmen dari rencana nasional (kunci, ICK, atau proyeksi).
Target skala = target PU x porsi realisasi PU per skala tahun terakhir, sama dengan pop up kantor. Iuran tidak punya
target per segmen, jadi target totalnya dibagi menurut porsi realisasi segmen tahun terakhir.
"""
from simtarget import config
from simtarget.infra import kantor_repo
from simtarget.services import kantor_rinci, observasi

SEG = {"PU": "PPU", "BPU": "PBPU", "TKI": "PMI"}


def _seri(key: str, tahun: list[int]) -> tuple[dict, dict]:
    seg, sk = {v: [] for v in SEG.values()}, {}
    for y in tahun:
        g = kantor_rinci._grup(key, y).sum()
        pu = float(sum(v for k, v in g.items() if k.startswith("PU-")))
        seg["PPU"].append(pu)
        seg["PBPU"].append(float(g.get("BPU", 0.0)))
        seg["PMI"].append(float(g.get("TKI", 0.0)))
        for k, v in g.items():
            if k.startswith("PU-"):
                sk.setdefault(k, []).append(float(v))
    for k in sk:
        sk[k] = sk[k] + [0.0] * (len(tahun) - len(sk[k]))
    return {k: v for k, v in seg.items() if any(v)}, sk


def _porsi(d: dict) -> dict:
    akhir = {k: v[-1] for k, v in d.items()}
    tot = sum(akhir.values())
    return {k: (v / tot if tot else 0.0) for k, v in akhir.items()}


def hitung(rencana: dict) -> dict | None:
    if not config.load().kantor_xlsx.exists():
        return None
    out = {}
    for key in config.INDIKATOR:
        tahun = [int(t) for t in kantor_repo.panel(key).columns]
        seg, sk = _seri(key, tahun)
        if not seg:
            continue
        pr = rencana["program"][key]
        tseg = {b["kode"]: float(b["target"]) for b in pr["segmen"] if b["kode"] in seg}
        if not tseg:  # iuran: target total dibagi porsi segmen
            tseg = {k: float(pr["target"]) * w for k, w in _porsi(seg).items()}
        if key == "tk_jkk":
            j = observasi.lengkap("jakon")
            m = dict(zip(j.tahun, j.nilai))
            seg["Jakon"] = [float(m.get(y, 0.0)) for y in tahun]
            tseg["Jakon"] = float(rencana["program"]["jakon"]["target"])
        tsk = {k: tseg.get("PPU", 0.0) * w for k, w in _porsi(sk).items()}
        out[key] = {
            "tahun": tahun, "segmen": seg, "skala": sk, "target_segmen": tseg, "target_skala": tsk,
            "nama_skala": {k: kantor_rinci._nama_grup(k) for k in sk},
        }
    return out
