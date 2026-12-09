"""Server lokal: API JSON di /api dan halaman web statis di /."""
import json
import math

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from simtarget import config
from simtarget.services import (analisa_layer, breakdown, kantor_rinci, program_kanwil, kantor_technical, lokal, macro, monte_carlo, national, skenario, technical,
                                uji_kantor, uji_mundur, uji_porsi)

app = FastAPI(title="Simulasi Target BPJS Ketenagakerjaan", docs_url="/api/docs")


@app.middleware("http")
async def _revalidasi(request, call_next):
    """Halaman statis selalu dicek ulang ke server, agar perubahan JS/CSS langsung terlihat."""
    resp = await call_next(request)
    if not request.url.path.startswith("/api"):
        resp.headers["Cache-Control"] = "no-cache"
    return resp


def _clean(o):
    """Ganti NaN dan tak hingga dengan null agar JSON sah."""
    if isinstance(o, float):
        return o if math.isfinite(o) else None
    if isinstance(o, dict):
        return {str(k): _clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [_clean(v) for v in o]
    if hasattr(o, "item"):
        return _clean(o.item())
    return o


def _override(raw: str | None) -> dict | None:
    if not raw:
        return None
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as err:
        raise HTTPException(400, f"target tidak sah: {err}") from err
    return {k: v for k, v in data.items() if k in config.NASIONAL}


def _kunci(raw: str | None) -> dict | None:
    """Kunci target: {program: {segmen atau _total: angka atau null}, "jakon": {"Jakon": ...}, "kantor": {kode: angka}}."""
    if not raw:
        return None
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as err:
        raise HTTPException(400, f"kunci tidak sah: {err}") from err
    ok = lambda v: v is None or (isinstance(v, (int, float)) and v >= 0)  # noqa: E731
    if not isinstance(data, dict) or not all(isinstance(v, dict) and all(ok(x) for x in v.values()) for v in data.values()):
        raise HTTPException(400, "kunci harus berisi angka >= 0 atau null")
    return data


def _tahun(tahun: int | None) -> int:
    try:
        return national.tahun_sah(tahun)
    except ValueError as err:
        raise HTTPException(400, str(err)) from err


@app.get("/api/nasional")
def get_nasional(target: str | None = Query(None, description='JSON, misal {"iuran": 125e12}'), tahun: int | None = None,
                 kunci: str | None = Query(None, description='JSON, misal {"tk_total": {"_total": 70000000}}')):
    k = {a: b for a, b in (_kunci(kunci) or {}).items() if a != "kantor"}
    return JSONResponse(_clean(national.payload(_override(target), _tahun(tahun), k)))


def _cek_breakdown(indikator: str, metode: str, dasar: str) -> None:
    if indikator not in config.INDIKATOR:
        raise HTTPException(400, f"indikator tidak dikenal: {indikator}")
    if metode not in breakdown.metode_aktif():
        raise HTTPException(400, f"metode tidak dikenal: {metode}")
    if dasar not in breakdown.DASAR:
        raise HTTPException(400, f"dasar tidak dikenal: {dasar}")


def _hitung(indikator, metode, lapisan, dasar, target, tahun, model, rumus, kunci=None, skw=None) -> dict:
    _cek_breakdown(indikator, metode, dasar)
    if model and model not in skenario.KODE:
        raise HTTPException(400, f"model nasional tidak dikenal: {model}")
    if rumus and rumus not in kantor_technical.RUMUS:
        raise HTTPException(400, f"rumus kantor tidak dikenal: {rumus}")
    return breakdown.hitung(indikator, metode, lapisan, _override(target), dasar, _tahun(tahun), model or None, rumus or None,
                            _kunci(kunci), skw or None)


@app.get("/api/breakdown")
def get_breakdown(indikator: str = "tk_jkk", metode: str = "kanwil", lapisan: str = "teknikal", dasar: str = "uji",
                  target: str | None = None, tahun: int | None = None, model: str | None = None, rumus: str | None = None,
                  kunci: str | None = Query(None, description='JSON, misal {"tk_jkk": {"PBPU": null}, "kantor": {"K13": 800000}}'),
                  skenario_kw: str | None = Query(None, description="skenario kanwil (metode kanwil); kosong = terbaik menurut uji")):
    return JSONResponse(_clean(_hitung(indikator, metode, lapisan, dasar, target, tahun, model, rumus, kunci, skenario_kw)))


def _opsi_semua(metode, lapisan, dasar, target, tahun, model, rumus, kunci, skenario_kw, indikator) -> dict:
    """Argumen breakdown.hitung untuk setiap indikator. Kunci memuat kantor per indikator; model dan rumus hanya berlaku
    untuk `indikator` yang sedang tampil."""
    k = _kunci(kunci) or {}
    opsi = {}
    for key in config.INDIKATOR:
        _cek_breakdown(key, metode, dasar)
        kk = {**{a: b for a, b in k.items() if a != "kantor"}, "kantor": (k.get("kantor") or {}).get(key) or {}}
        opsi[key] = {"metode": metode, "lapisan": lapisan, "override": _override(target), "dasar": dasar, "tahun": _tahun(tahun),
                     "model_n": model if key == indikator and model in skenario.KODE else None,
                     "rumus_k": rumus if key == indikator and rumus in kantor_technical.RUMUS else None, "kunci": kk,
                     "skenario_kw": skenario_kw or None}
    return opsi


@app.get("/api/kantor-rinci")
def get_kantor_rinci(kode: str, indikator: str = "tk_jkk", metode: str = "kanwil", lapisan: str = "teknikal",
                     dasar: str = "uji", target: str | None = None, tahun: int | None = None, model: str | None = None,
                     rumus: str | None = None, kunci: str | None = None, skenario_kw: str | None = None):
    """Satu kantor, semua program: target per program, segmen, dan skala usaha."""
    opsi = _opsi_semua(metode, lapisan, dasar, target, tahun, model, rumus, kunci, skenario_kw, indikator)
    try:
        return JSONResponse(_clean(kantor_rinci.rinci(kode, opsi)))
    except KeyError as err:
        raise HTTPException(404, f"kantor tidak ditemukan: {kode}") from err


@app.get("/api/kanwil-program")
def get_kanwil_program(indikator: str = "tk_jkk", metode: str = "kanwil", lapisan: str = "teknikal", dasar: str = "uji",
                       target: str | None = None, tahun: int | None = None, model: str | None = None, rumus: str | None = None,
                       kunci: str | None = None, skenario_kw: str | None = None):
    """Target tiap kanwil untuk semua program (services/program_kanwil.py)."""
    return JSONResponse(_clean(program_kanwil.hitung(_opsi_semua(metode, lapisan, dasar, target, tahun, model, rumus, kunci, skenario_kw, indikator))))


@app.get("/api/analisa-layer")
def get_analisa_layer():
    """Diagnosis lapis terikat per kantor dan segmen dengan kerangka lima lapis (services/analisa_layer.py)."""
    return JSONResponse(_clean(analisa_layer.hitung()))


@app.get("/api/monte-carlo")
def get_monte_carlo(indikator: str = "tk_jkk", metode: str = "kanwil", lapisan: str = "teknikal", dasar: str = "uji",
                    target: str | None = None, tahun: int | None = None, model: str | None = None, rumus: str | None = None,
                    kunci: str | None = None, skenario_kw: str | None = None):
    """Rentang target dan peluang tercapai per kantor dan kanwil dari 2.000 putaran acak (services/monte_carlo.py)."""
    d = _hitung(indikator, metode, lapisan, dasar, target, tahun, model, rumus, kunci, skenario_kw)
    return JSONResponse(_clean(monte_carlo.jalankan(d, model or None)))


@app.get("/api/uji-mundur")
def get_uji_mundur(indikator: str = "tk_jkk", model: str | None = None, tahun: int | None = None):
    """Titik uji mundur satu rumus nasional dan proyeksinya, untuk animasi di pop up naskah."""
    if indikator not in config.NASIONAL:
        raise HTTPException(400, f"indikator tidak dikenal: {indikator}")
    return JSONResponse(_clean(uji_mundur.data(indikator, model, _tahun(tahun))))


@app.get("/api/uji-kantor")
def get_uji_kantor(kode: str, indikator: str = "tk_jkk", tahun: int | None = None, target_kantor: float | None = None):
    """Rumus kandidat yang dicoba untuk satu kantor beserta titik uji mundur dan forecast-nya, untuk animasi."""
    if indikator not in config.INDIKATOR:
        raise HTTPException(400, f"indikator tidak dikenal: {indikator}")
    try:
        return JSONResponse(_clean(uji_kantor.rincian(indikator, kode, _tahun(tahun), target_kantor)))
    except KeyError as err:
        raise HTTPException(404, f"kantor tidak ditemukan: {kode}") from err


@app.get("/api/uji-porsi")
def get_uji_porsi(indikator: str = "tk_jkk"):
    """Uji mundur tiga cara menebak komposisi segmen dan skala usaha, nasional dan per kantor, untuk panel dan animasi."""
    if indikator not in config.INDIKATOR:
        raise HTTPException(400, f"indikator tidak dikenal: {indikator}")
    return JSONResponse(_clean({t: uji_porsi.uji(indikator, t) for t in uji_porsi.TINGKAT}))


@app.get("/api/metode")
def get_metode():
    return {**breakdown.metode_aktif(), **{f"dasar_{k}": v for k, v in breakdown.DASAR.items()}}


@app.post("/api/muat-ulang")
def reload_cache():
    """Hitung ulang setelah data eksternal atau seed diganti, tanpa menghentikan server."""
    technical.jalankan.cache_clear()
    kantor_technical.jalankan.cache_clear()
    macro.jalankan.cache_clear()
    lokal.uji.cache_clear()
    return {"ok": True}


app.mount("/", StaticFiles(directory=config.WEB, html=True), name="web")
