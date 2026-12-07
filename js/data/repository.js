// Akses data: hanya modul ini yang memanggil fetch.
import { katalogUrl, manifestUrl, recordUrl } from "./paths.js";

async function getJson(url) {
  // no-cache: browser tetap memakai cache, tetapi selalu bertanya ke server
  // apakah file berubah, sehingga pembaruan harian langsung terlihat.
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`Gagal memuat ${url} (HTTP ${res.status})`);
  return res.json();
}

/** Tanggal terakhir per tahun, misalnya { "2025": "2025-12-31" }. */
export function latestPerYear(dates) {
  const out = {};
  for (const tanggal of dates) {
    const year = tanggal.slice(0, 4);
    if (!out[year] || tanggal > out[year]) out[year] = tanggal;
  }
  return out;
}

/**
 * Muat katalog, manifest, dan rekaman terbaru setiap tahun per indikator.
 * Hasil: { katalog, records } dengan records[id][tahun] = isi file JSON.
 */
export async function loadAll() {
  const [katalog, manifest] = await Promise.all([getJson(katalogUrl()), getJson(manifestUrl())]);
  const jobs = [];
  const records = {};
  for (const ind of katalog.indikator) {
    records[ind.id] = {};
    const latest = latestPerYear(manifest.indikator[ind.id] || []);
    for (const [year, tanggal] of Object.entries(latest)) {
      jobs.push(getJson(recordUrl(ind.id, tanggal)).then((rec) => (records[ind.id][year] = rec)));
    }
  }
  await Promise.all(jobs);
  return { katalog, records };
}
