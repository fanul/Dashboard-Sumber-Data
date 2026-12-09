"""Seri nasional yang dipakai model: LPP posisi Desember, dilengkapi data per kantor untuk tahun yang belum ada LPP-nya.

Data per kantor (blth_proses) cocok dengan LPP 2023 sampai 2025 (TK kurang dari 0,1%, iuran sekitar 1%), jadi
tahun 2026 dari file itu dipakai: pertumbuhannya dirangkai ke level LPP tahun terakhir. Jakon tidak ada di data per kantor.
"""
from simtarget import config
from simtarget.domain.types import Series
from simtarget.infra import kantor_repo, seed_repo


def seri(key: str) -> Series:
    """Seri untuk model: tahun sebelum mulai_model (data tidak sebanding, misalnya Jakon open polis) dibuang."""
    s = lengkap(key)
    mulai = seed_repo.patahan(key)["mulai_model"]
    if mulai:
        i = next((k for k, t in enumerate(s.tahun) if t >= mulai), len(s.tahun))
        s.tahun, s.nilai, s.sumber = s.tahun[i:], s.nilai[i:], s.sumber[i:]
    return s


def lengkap(key: str) -> Series:
    """Seri utuh untuk ditampilkan di grafik riwayat, termasuk tahun yang tidak dipakai model."""
    s = seed_repo.series(key)
    if key not in kantor_repo.KOLOM or not config.load().kantor_xlsx.exists():
        return s
    sumber = f"{config.load().kantor_xlsx.name}, blth_proses Desember (jumlah semua kantor)"
    kantor = kantor_repo.nasional(key)
    akhir, nilai_akhir = s.tahun[-1], s.nilai[-1]
    rasio = nilai_akhir / kantor[akhir] if kantor.get(akhir) else 1.0  # rangkai pertumbuhan kantor ke level LPP
    if rasio != 1.0:
        sumber += f", dirangkai ke LPP {akhir} (x {rasio:.4f})"
    for th, v in sorted(kantor.items()):
        if th > akhir:
            s.tahun.append(th)
            s.nilai.append(v * rasio)
            bln = config.load().iuran_bulan.get(th) if key == "iuran" else None
            s.sumber.append(sumber + (f", {bln} bulan disetahunkan x 12/{bln}" if bln else ""))
    return s


def kecocokan(key: str) -> list[dict]:
    """Bandingkan jumlah kantor dengan LPP pada tahun yang sama (bukti bahwa kedua sumber setara)."""
    if key not in kantor_repo.KOLOM or not config.load().kantor_xlsx.exists():
        return []
    lpp = dict(zip(*(lambda s: (s.tahun, s.nilai))(seed_repo.series(key))))
    return [{"tahun": th, "lpp": lpp[th], "kantor": v, "selisih": v / lpp[th] - 1}
            for th, v in sorted(kantor_repo.nasional(key).items()) if th in lpp]
