"""Server lokal: API JSON di /api dan halaman web statis di /."""
import json
import math

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from simtarget import config
from simtarget.services import breakdown, kantor_technical, lokal, macro, national, technical

app = FastAPI(title="Simulasi Target BPJS Ketenagakerjaan", docs_url="/api/docs")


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
    return {k: v for k, v in data.items() if k in config.INDIKATOR}


@app.get("/api/nasional")
def get_nasional(target: str | None = Query(None, description='JSON, misal {"iuran": 125e12}')):
    return JSONResponse(_clean(national.payload(_override(target))))


@app.get("/api/breakdown")
def get_breakdown(indikator: str = "tk_jkk", metode: str = "proporsional",
                  lapisan: str = "teknikal", dasar: str = "porsi", target: str | None = None):
    if indikator not in config.INDIKATOR:
        raise HTTPException(400, f"indikator tidak dikenal: {indikator}")
    if metode not in breakdown.metode_aktif():
        raise HTTPException(400, f"metode tidak dikenal: {metode}")
    if dasar not in breakdown.DASAR:
        raise HTTPException(400, f"dasar tidak dikenal: {dasar}")
    return JSONResponse(_clean(breakdown.hitung(indikator, metode, lapisan, _override(target), dasar)))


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
