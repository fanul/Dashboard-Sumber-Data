"""Seri nasional yang dipakai model: LPP posisi Desember, dilengkapi data per kantor untuk tahun yang belum ada LPP-nya.

Data per kantor (blth_proses) cocok dengan LPP 2023 sampai 2025 dalam selisih kurang dari 0,1%, jadi tahun
2026 dari file itu dipakai sebagai realisasi terakhir. Jakon tidak ada di data per kantor.
"""
from simtarget import config
from simtarget.domain.types import Series
from simtarget.infra import kantor_repo, seed_repo


def seri(key: str) -> Series:
    s = seed_repo.series(key)
    if key not in kantor_repo.KOLOM or not config.load().kantor_xlsx.exists():
        return s
    sumber = f"{config.load().kantor_xlsx.name}, blth_proses Desember (jumlah semua kantor)"
    for th, v in sorted(kantor_repo.nasional(key).items()):
        if th > s.tahun[-1]:
            s.tahun.append(th)
            s.nilai.append(v)
            s.sumber.append(sumber)
    return s


def kecocokan(key: str) -> list[dict]:
    """Bandingkan jumlah kantor dengan LPP pada tahun yang sama (bukti bahwa kedua sumber setara)."""
    if key not in kantor_repo.KOLOM or not config.load().kantor_xlsx.exists():
        return []
    lpp = dict(zip(*(lambda s: (s.tahun, s.nilai))(seed_repo.series(key))))
    return [{"tahun": th, "lpp": lpp[th], "kantor": v, "selisih": v / lpp[th] - 1}
            for th, v in sorted(kantor_repo.nasional(key).items()) if th in lpp]
