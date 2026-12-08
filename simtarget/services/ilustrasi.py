"""Angka satu kantor untuk menjelaskan asal deviasi-error di animasi: uji dasar baseline (bab 3) dan uji bobot gap (bab 4).

Deviasi-error di kedua uji adalah WAPE: jumlah selisih mutlak perkiraan dan kenyataan semua kantor dibagi jumlah kenyataan.
Fungsi di sini mengambil satu baris dari hitungan yang sama (mint.calon, lokal.calon) supaya animasi bisa menunjukkan
sumbangan kantor yang diklik ke angka WAPE itu, pada tahun uji terakhir.
"""
import numpy as np

from simtarget.infra import kantor_repo
from simtarget.services import lokal, mint


def _posisi(key: str, kode: str) -> int | None:
    idx = list(kantor_repo.panel(key).index)
    return idx.index(kode) if kode in idx else None


def dasar(key: str, kode: str) -> dict | None:
    """Uji tiga cara membagi baseline pada tahun asal terakhir: porsi kantor, perkiraan, kenyataan, dan selisihnya."""
    u = mint.uji(key)
    i = _posisi(key, kode)
    if i is None or not u["asal"]:
        return None
    asal = u["asal"][-1]
    act, cand = mint.calon(key, asal)
    cara = {}
    for m, w in cand.items():
        porsi = float(w[i] / w.sum()) if w.sum() else 0.0
        pred = porsi * float(act.sum())
        cara[m] = {"porsi": porsi, "perkiraan": pred, "selisih": abs(pred - float(act[i])), "wape": u["per_asal"][m][-1],
                   "jumlah_selisih": float(np.abs(w / w.sum() * act.sum() - act).sum())}
    return {"asal": asal, "uji": asal + 1, "aktual": float(act[i]), "total": float(act.sum()), "cara": cara,
            "terbaik": u["terbaik"], "wape_rata": u["wape"]}


def bobot(key: str, kode: str) -> dict | None:
    """Uji calon bobot gap pada tahun asal terakhir: kenaikan nasional x bobot kantor dibanding kenaikan nyata kantor."""
    u = lokal.uji(key)
    i = _posisi(key, kode)
    if i is None or not u.get("asal"):
        return None
    asal = u["asal"][-1]
    cara = {}
    for x in u["langkah"]:
        c = lokal.calon(key, asal, x["metode"])
        if c is None:
            continue
        w, naik = c
        bagian = float(naik.sum() * w[i])
        cara[x["metode"]] = {"bobot": float(w[i]), "bagian": bagian, "selisih": abs(bagian - float(naik[i])),
                             "jumlah_selisih": float(np.abs(naik.sum() * w - naik).sum()), "wape": x["per_asal"].get(asal)}
    p = kantor_repo.panel(key)
    naik = (p[asal + 1] - p[asal]).to_numpy()
    return {"asal": asal, "uji": asal + 1, "naik": float(naik[i]), "naik_total": float(naik.sum()),
            "naik_mutlak": float(np.abs(naik).sum()), "cara": cara}
