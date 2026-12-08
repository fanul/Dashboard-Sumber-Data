"""Animasi Manim untuk naskah akademik: data diambil dari layanan yang sama dengan API, dirender sekali, lalu disimpan.

Manim dipasang di .venv-manim (scripts/pasang_manim.sh) agar dependensinya tidak bercampur dengan server. Video disimpan
di data/cache/animasi/<kunci>.mp4; kunci adalah hash dari data dan isi berkas adegan, jadi angka atau adegan yang berubah
otomatis menghasilkan video baru.
"""
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import threading
from pathlib import Path

import numpy as np

from simtarget import config
from simtarget.services import breakdown, observasi, technical
from simtarget.stats import backtest
from simtarget.stats.candidates import DAFTAR

ADEGAN = {"uji_mundur": "UjiMundur", "hitung_kantor": "HitungKantor"}
FOLDER = config.ROOT / "animasi"
SIMPAN = config.CACHE / "animasi"
_kunci: dict[str, threading.Lock] = {}
_kunci_global = threading.Lock()


class ManimTidakAda(RuntimeError):
    pass


def manim_bin() -> Path:
    bawaan = config.ROOT / ".venv-manim" / ("Scripts/manim.exe" if os.name == "nt" else "bin/manim")
    return Path(os.environ.get("MANIM_BIN", bawaan))


def data_nasional(key: str, model: str | None, tahun: int) -> dict:
    """Seri nasional, titik uji mundur rumus yang diminta (atau yang dipakai), dan proyeksinya."""
    cfg = config.load()
    s = observasi.seri(key)
    years, y = np.array(s.tahun), np.array(s.nilai, dtype=float)
    proy = technical.proyeksi(key)
    model = model if model in {k.kode for k in DAFTAR} else proy.model
    k = next(x for x in DAFTAR if x.kode == model)
    bt = backtest.jalankan(k, years, y, cfg.uji.asal_backtest_awal, cfg.uji.horizon)
    if model == proy.model:
        pr = proy.to_dict(sampai=tahun)
        pr = {c: pr[c] for c in ("tahun", "nilai", "bawah", "atas")}
    else:
        h = tahun - int(years[-1])
        f = k.fit(years, y).forecast(h) if h > 0 else np.array([])
        pr = {"tahun": list(range(int(years[-1]) + 1, tahun + 1)), "nilai": [float(v) for v in f], "bawah": None, "atas": None}
    pe = np.abs((np.array(bt.prediksi) - np.array(bt.aktual)) / np.array(bt.aktual)) if bt.aktual else np.array([])
    return {
        "nama": s.nama, "satuan": s.satuan, "model": model, "dipilih": model == proy.model,
        "tahun": [int(t) for t in years], "nilai": [float(v) for v in y],
        "bt": [{"asal": a, "h": hh, "aktual": ak, "prediksi": p} for a, hh, ak, p in zip(bt.asal, bt.horizon, bt.aktual, bt.prediksi)],
        "mape": float(pe.mean()) if pe.size else None, "mape_maks": cfg.uji.mape_maks, "proyeksi": pr,
    }


def data_kantor(key: str, kode: str, metode: str, lapisan: str, override: dict | None, dasar: str, tahun: int) -> dict:
    """Satu baris kantor dari hasil breakdown yang sama dengan tabel, plus angka nasional yang dibaginya."""
    h = breakdown.hitung(key, metode, lapisan, override, dasar, tahun)
    r = next((x for x in h["kantor"] if x["kode"] == kode), None)
    if r is None:
        raise KeyError(kode)
    return {
        **{c: r[c] for c in ("kode", "nama", "kanwil", "model", "mape", "lolos", "realisasi", "porsi_dasar", "bobot_gap",
                             "baseline", "alokasi_gap", "target", "proyeksi_kantor")},
        "riwayat": r["riwayat"], "tahun_riwayat": h["tahun_riwayat"], "tahun": h["tahun"],
        "tahun_realisasi": h["tahun_realisasi"], "satuan": "rupiah" if key == "iuran" else "orang",
        "dasar": dasar, "metode_label": h["metode_label"], "nasional": h["nasional"],
    }


def _bersih(o):
    if isinstance(o, dict):
        return {str(k): _bersih(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [_bersih(v) for v in o]
    if hasattr(o, "item"):
        o = o.item()
    if isinstance(o, float) and not np.isfinite(o):
        return None
    return o


def render(adegan: str, data: dict, kualitas: str = "m") -> Path:
    """Kembalikan jalur MP4; render dengan Manim bila belum ada di simpanan."""
    if adegan not in ADEGAN:
        raise ValueError(adegan)
    teks = json.dumps(_bersih(data), sort_keys=True, ensure_ascii=False)
    sumber = (FOLDER / f"{adegan}.py").read_bytes() + (FOLDER / "gaya.py").read_bytes()
    kunci = hashlib.sha256(sumber + teks.encode() + kualitas.encode()).hexdigest()[:20]
    hasil = SIMPAN / f"{adegan}-{kunci}.mp4"
    if hasil.exists():
        return hasil
    with _kunci_global:
        lock = _kunci.setdefault(kunci, threading.Lock())
    with lock:
        if hasil.exists():
            return hasil
        if not manim_bin().exists():
            raise ManimTidakAda("Manim belum terpasang. Jalankan scripts/pasang_manim.sh lalu coba lagi.")
        SIMPAN.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as tmp:
            berkas = Path(tmp) / "data.json"
            berkas.write_text(teks, encoding="utf-8")
            cmd = [str(manim_bin()), f"-q{kualitas}", "--disable_caching", "--media_dir", tmp, "-o", kunci,
                   str(FOLDER / f"{adegan}.py"), ADEGAN[adegan]]
            env = {**os.environ, "ANIMASI_DATA": str(berkas)}
            run = subprocess.run(cmd, capture_output=True, text=True, env=env, timeout=600)
            mp4 = next(Path(tmp).rglob(f"{kunci}.mp4"), None)
            if run.returncode != 0 or mp4 is None:
                raise RuntimeError(f"Manim gagal: {(run.stderr or run.stdout)[-600:]}")
            shutil.move(str(mp4), hasil)
    return hasil
