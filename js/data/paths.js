// Konvensi lokasi file data. Harus sama dengan scripts/datalib.py.
import { DATA_ROOT } from "../config.js";

export const katalogUrl = () => `${DATA_ROOT}/katalog.json`;
export const bundleUrl = () => `${DATA_ROOT}/bundle.json`;
export const manifestUrl = () => `${DATA_ROOT}/manifest.json`;

/** data/<indikator>/<tahun>/<bulan>/<indikator>_<tahun>_<bulan>_<hari>.json */
export function recordUrl(id, tanggal) {
  const [y, m, d] = tanggal.split("-");
  return `${DATA_ROOT}/${id}/${y}/${m}/${id}_${y}_${m}_${d}.json`;
}
