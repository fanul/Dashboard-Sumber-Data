"""Server lokal: API JSON di /api dan halaman web statis di /."""
import json
import math

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from simtarget import config
from simtarget.services import animasi, breakdown, kantor_technical, lokal, macro, national, technical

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


def _tahun(tahun: int | None) -> int:
    try:
        return national.tahun_sah(tahun)
    except ValueError as err:
        raise HTTPException(400, str(err)) from err


@app.get("/api/nasional")
def get_nasional(target: str | None = Query(None, description='JSON, misal {"iuran": 125e12}'), tahun: int | None = None):
    return JSONResponse(_clean(national.payload(_override(target), _tahun(tahun))))


def _cek_breakdown(indikator: str, metode: str, dasar: str) -> None:
    if indikator not in config.INDIKATOR:
        raise HTTPException(400, f"indikator tidak dikenal: {indikator}")
    if metode not in breakdown.metode_aktif():
        raise HTTPException(400, f"metode tidak dikenal: {metode}")
    if dasar not in breakdown.DASAR:
        raise HTTPException(400, f"dasar tidak dikenal: {dasar}")


@app.get("/api/breakdown")
def get_breakdown(indikator: str = "tk_jkk", metode: str = "proporsional",
                  lapisan: str = "teknikal", dasar: str = "porsi", target: str | None = None, tahun: int | None = None):
    _cek_breakdown(indikator, metode, dasar)
    return JSONResponse(_clean(breakdown.hitung(indikator, metode, lapisan, _override(target), dasar, _tahun(tahun))))


def _video(buat) -> FileResponse:
    try:
        return FileResponse(buat(), media_type="video/mp4")
    except animasi.ManimTidakAda as err:
        raise HTTPException(503, str(err)) from err
    except RuntimeError as err:
        raise HTTPException(500, str(err)) from err


@app.get("/api/animasi/nasional")
def get_animasi_nasional(indikator: str = "tk_jkk", model: str | None = None, tahun: int | None = None):
    """Video uji mundur dan proyeksi satu indikator nasional, dirender Manim sekali lalu disimpan."""
    if indikator not in config.NASIONAL:
        raise HTTPException(400, f"indikator tidak dikenal: {indikator}")
    th = _tahun(tahun)
    return _video(lambda: animasi.render("uji_mundur", animasi.data_nasional(indikator, model, th)))


@app.get("/api/animasi/kantor")
def get_animasi_kantor(kode: str, indikator: str = "tk_jkk", metode: str = "proporsional", lapisan: str = "teknikal",
                       dasar: str = "porsi", target: str | None = None, tahun: int | None = None):
    """Video hitungan target satu kantor dengan parameter yang sama dengan /api/breakdown."""
    _cek_breakdown(indikator, metode, dasar)
    try:
        data = animasi.data_kantor(indikator, kode, metode, lapisan, _override(target), dasar, _tahun(tahun))
    except KeyError as err:
        raise HTTPException(404, f"kantor tidak ditemukan: {kode}") from err
    return _video(lambda: animasi.render("hitung_kantor", data))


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
