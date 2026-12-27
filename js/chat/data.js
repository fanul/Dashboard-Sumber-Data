// Pemuat data untuk tool asisten. Path dihitung dari lokasi modul ini, jadi jalan di halaman utama
// maupun halaman analisa. Data dimuat sekali lalu disimpan di memori.

const ROOT = new URL("../../", import.meta.url);
const url = (p) => new URL(p, ROOT).href;
let lpp = null, grace = null, komposisi = null, bulanan = null;

async function getJson(p) {
  const res = await fetch(url(p), { cache: "no-cache" });
  if (!res.ok) throw new Error(`Gagal memuat ${p} (HTTP ${res.status})`);
  return res.json();
}

/** Katalog LPP dan rekaman terbaru per tahun: { katalog, records: { id: { tahun: rekaman } } }. */
export function loadLpp() {
  lpp ??= (async () => {
    const [katalog, manifest] = await Promise.all([getJson("data/katalog.json"), getJson("data/manifest.json")]);
    const records = {};
    const jobs = [];
    for (const ind of katalog.indikator) {
      records[ind.id] = {};
      const latest = {};
      for (const t of manifest.indikator[ind.id] || []) {
        const y = t.slice(0, 4);
        if (!latest[y] || t > latest[y]) latest[y] = t;
      }
      for (const [y, t] of Object.entries(latest)) {
        const [yy, mm, dd] = t.split("-");
        jobs.push(getJson(`data/${ind.id}/${yy}/${mm}/${ind.id}_${yy}_${mm}_${dd}.json`).then((r) => { records[ind.id][y] = r; }));
      }
    }
    await Promise.all(jobs);
    return { katalog, records };
  })().catch((e) => { lpp = null; throw e; });
  return lpp;
}

/** Data Analisa TK Grace BPU (MIS internal): periode, kanwil, kantor, catatan, temuan. */
export function loadGrace() {
  grace ??= getJson("analisa/tk-grace/data.json").catch((e) => { grace = null; throw e; });
  return grace;
}

/** Data Komposisi TK Aktif per kantor (Desember 2022 sampai 2026). */
export function loadKomposisi() {
  komposisi ??= getJson("analisa/komposisi-tk/data.json").catch((e) => { komposisi = null; throw e; });
  return komposisi;
}

/** Data Monitoring Bulanan (TK aktif, TK keluar, iuran, piutang per bulan, segmen, wilayah, skala). */
export function loadBulanan() {
  bulanan ??= getJson("analisa/monitoring-bulanan/data.json").catch((e) => { bulanan = null; throw e; });
  return bulanan;
}

/** Ringkas satu rekaman LPP untuk jawaban tool: buang kunci kosong. */
export function slimRecord(r) {
  const out = { tanggal: r.tanggal, nilai: r.nilai };
  for (const k of ["sumber", "keterangan", "info", "asumsi", "tidak_sebanding", "perbedaan", "catatan_rincian", "rincian", "proporsi"]) {
    if (r[k] != null) out[k] = r[k];
  }
  return out;
}

/** Konteks halaman yang sedang dibuka, untuk prompt sistem. */
export function pageContext() {
  const p = location.pathname;
  if (p.includes("/analisa/tk-grace")) return "Pengguna sedang membuka halaman Analisa TK Grace BPU (data internal MIS).";
  if (p.includes("/analisa/komposisi-tk")) return "Pengguna sedang membuka halaman Komposisi TK Aktif per segmen, program, skala usaha, kanwil, dan kantor (data internal per kantor).";
  if (p.includes("/analisa/monitoring-bulanan")) return "Pengguna sedang membuka halaman Monitoring Bulanan: grafik garis TK aktif, TK keluar, dan penerimaan iuran per bulan, satu garis per tahun, dengan filter segmen, wilayah, dan skala usaha (data internal Januari 2016 sampai Desember 2026).";
  return "Pengguna sedang membuka halaman utama dasbor Sumber Data (angka LPP 2014 sampai 2025).";
}
