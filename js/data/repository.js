// Akses data: hanya modul ini yang memanggil fetch.
import { bundleUrl, katalogUrl, manifestUrl, recordUrl } from "./paths.js";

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
 * onProgress(selesai, total) dipanggil setiap satu file selesai; total baru
 * diketahui setelah manifest terbaca, jadi panggilan pertama memakai total 0.
 * Hasil: { katalog, records } dengan records[id][tahun] = isi file JSON.
 */
export async function loadAll(onProgress = () => {}) {
  onProgress(0, 0);
  // Satu permintaan bundle.json memuat semua rekaman; bila tidak ada atau belum lengkap, sisanya dimuat per file.
  const [katalog, manifest, bundle] = await Promise.all([getJson(katalogUrl()), getJson(manifestUrl()), getJson(bundleUrl()).catch(() => null)]);
  const plan = [];
  for (const ind of katalog.indikator) {
    const latest = latestPerYear(manifest.indikator[ind.id] || []);
    for (const [year, tanggal] of Object.entries(latest)) plan.push([ind.id, year, tanggal]);
  }
  const total = plan.length + 2;
  let done = 2;
  onProgress(done, total);
  const records = Object.fromEntries(katalog.indikator.map((ind) => [ind.id, {}]));
  await Promise.all(plan.map(async ([id, year, tanggal]) => {
    records[id][year] = bundle?.rekaman?.[id]?.[tanggal] ?? await getJson(recordUrl(id, tanggal));
    onProgress(++done, total);
  }));
  return { katalog, records };
}
