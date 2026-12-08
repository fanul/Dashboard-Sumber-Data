"""Ekspor komposisi realisasi TK aktif per kantor ke data.json halaman analisa Dashboard Sumber Data.

Pakai: .venv/bin/python scripts/ekspor_komposisi.py <path data.json tujuan>

Sumber: file kantor (blth_proses, posisi Desember) yang dibaca simtarget.infra.kantor_repo. Isi per kantor per periode,
semuanya orang (TK aktif):
  [0:3]   TK aktif JKK per segmen PU, BPU, PMI
  [3:6]   TK aktif JHT per segmen PU, BPU, PMI
  [6]     TK aktif JP (hanya PU)
  [7:13]  TK aktif JKK per skala 0 sampai 5
  [13:19] TK aktif JHT per skala 0 sampai 5
  [19:25] TK aktif JP per skala 0 sampai 5
Kode skala dicocokkan dengan LPP 2025 (Audited) Tabel III.8 halaman PDF 126: jumlah PU Desember 2025 per kode cocok
dengan Besar, Menengah, Kecil, Mikro, Non ASN (selisih di bawah 0,1%). Kode 0 hanya berisi BPU dan PMI.
"""
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from simtarget.infra import kantor_repo, seed_repo  # noqa: E402

SEGMEN = [("PU", "Penerima Upah (PU)"), ("BPU", "Bukan Penerima Upah (BPU)"), ("TKI", "Pekerja Migran Indonesia (PMI)")]
SKALA = ["Bukan pemberi kerja (BPU dan PMI)", "Usaha besar", "Usaha menengah", "Usaha kecil", "Usaha mikro", "Non ASN"]
PROG = {"jkk": "sum(tk_aktif_jkk)", "jht": "sum(tk_aktif_jht)", "jp": "sum(tk_aktif_jpn)"}


def _pivot(df, kolom, by, kunci):
    p = df.pivot_table(index=["kode_kantor", "tahun"], columns=by, values=kolom, aggfunc="sum").reindex(columns=kunci)
    return p.fillna(0.0)


def bangun() -> dict:
    df = kantor_repo.raw().copy()
    # Baris BPU dan PMI tanpa kode skala (hanya di 2022) masuk kode 0: segmen ini memang tidak punya pemberi kerja.
    isi = df["skala_usaha"].isna() & df["kode_segmen"].isin(["BPU", "TKI"])
    nol = int(isi.sum())
    df["skala"] = df["skala_usaha"].mask(isi, 0).fillna(-1).astype(int)
    tahun = sorted(df["tahun"].unique().tolist())
    seg = [k for k, _ in SEGMEN]
    blok = [_pivot(df, PROG["jkk"], "kode_segmen", seg), _pivot(df, PROG["jht"], "kode_segmen", seg),
            _pivot(df[df["kode_segmen"] == "PU"], PROG["jp"], "kode_segmen", ["PU"])]
    blok += [_pivot(df, PROG[p], "skala", list(range(6))) for p in ("jkk", "jht", "jp")]
    idx = blok[0].index.union(blok[1].index)
    mat = np.hstack([b.reindex(idx).fillna(0.0).to_numpy() for b in blok]).round().astype(int)
    hilang = int((df["skala"] == -1).sum())
    m = seed_repo.kantor_master()
    info = {k["k"]: k for k in m["kantor"]}
    kantor = []
    for kode in sorted({i[0] for i in idx}):
        v = [mat[idx.get_loc((kode, t))].tolist() if (kode, t) in idx else [0] * mat.shape[1] for t in tahun]
        k = info.get(kode, {})
        kantor.append({"k": kode, "n": k.get("n", "(belum ada di daftar kantor)"), "w": k.get("w", 0), "kl": k.get("kl", ""), "v": v})
    return {
        "judul": "Komposisi TK Aktif",
        "subjudul": f"Realisasi TK aktif posisi Desember {tahun[0]} sampai {tahun[-1]} per segmen, program, skala usaha, kanwil, "
                    "dan kantor cabang. Data internal per kantor, bukan LPP; tanpa Jasa Konstruksi.",
        "periode": [{"label": str(t), "blth": f"{t}-12"} for t in tahun],
        "segmen": [{"kode": k, "nama": n} for k, n in SEGMEN],
        "skala": [{"kode": i, "nama": n} for i, n in enumerate(SKALA)],
        "kanwil": m["kanwil"],
        "kantor": kantor,
        "sumber": f"File kantor {kantor_repo.ringkasan()['file']} (kolom blth_proses, kode_segmen, skala_usaha, sum tk_aktif_jkk/jht/jpn). "
                  "Label skala usaha dari LPP 2025 (Audited) Tabel III.8, halaman PDF 126.",
        "catatan": [
            "TK aktif JKK sama dengan TK aktif JKM: setiap peserta aktif ikut JKK dan JKM.",
            "Jasa Konstruksi (Jakon) tidak ada di file kantor, jadi tidak masuk halaman ini. Target ICK 2027 untuk Jakon (angka target).",
            "JP hanya untuk Penerima Upah. JHT BPU dan PMI bersifat sukarela, jadi kecil.",
            "Kode skala usaha 1 sampai 5 dicocokkan dengan LPP 2025 Tabel III.8 (Besar, Menengah, Kecil, Mikro, Non ASN); "
            "jumlah PU Desember 2025 per kode selisih kurang dari 0,1% dari LPP. Kode 0 hanya berisi BPU dan PMI.",
            f"Posisi Desember tahun terakhir diambil saat Desember masih berjalan (sekitar satu bulan sebelumnya).",
            f"{nol} baris BPU dan PMI di 2022 tidak punya kode skala; baris ini dimasukkan ke kode 0 (bukan pemberi kerja). "
            f"Baris PU tanpa kode skala: {hilang}.",
        ],
        "kolom": "jkk[PU,BPU,PMI], jht[PU,BPU,PMI], jp[PU], jkk[skala0..5], jht[skala0..5], jp[skala0..5]",
    }


if __name__ == "__main__":
    out = Path(sys.argv[1])
    d = bangun()
    out.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{out}: {len(d['kantor'])} kantor, {len(d['periode'])} periode, {out.stat().st_size // 1024} KB")
